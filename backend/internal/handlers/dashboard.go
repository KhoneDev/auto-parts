package handlers

import (
	"fmt"
	"time"

	"auto-parts-backend/internal/middleware"
	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type DashboardHandler struct {
	DB *gorm.DB
}

type chartPoint struct {
	Label  string  `json:"label"`
	Sales  float64 `json:"sales"`
	Profit float64 `json:"profit"`
	Orders int     `json:"orders"`
}

type paymentStat struct {
	Method string  `json:"method"`
	Amount float64 `json:"amount"`
	Count  int     `json:"count"`
}

func (h *DashboardHandler) Summary(c *fiber.Ctx) error {
	period := c.Query("period", "day") // day | month | year
	now := time.Now()
	loc := now.Location()

	startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, loc)
	startOfMonth := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, loc)
	startOfYear := time.Date(now.Year(), 1, 1, 0, 0, 0, 0, loc)
	fiveYearsAgo := time.Date(now.Year()-4, 1, 1, 0, 0, 0, 0, loc)

	// Load non-cancelled sales with items from the last 5 years (fast & DB-agnostic for Postgres/SQLite)
	var allSales []models.Sale
	h.DB.Preload("Items").
		Where("status != ? AND created_at >= ?", "cancelled", fiveYearsAgo).
		Find(&allSales)

	var todaySales, todayProfit float64
	var todayCount int
	var monthSales, monthProfit float64
	var monthCount int
	var yearSales, yearProfit float64
	var yearCount int

	payMap := map[string]*paymentStat{
		"cash":     {Method: "cash"},
		"transfer": {Method: "transfer"},
		"credit":   {Method: "credit"},
	}

	// Prepare chart buckets
	var series []chartPoint
	bucketIndex := map[string]int{}

	switch period {
	case "month":
		laoMonths := []string{"ມ.ກ.", "ກ.ພ.", "ມີ.ນ.", "ມ.ສ.", "ພ.ພ.", "ມິ.ຖ.", "ກ.ລ.", "ສ.ຫ.", "ກ.ຍ.", "ຕ.ລ.", "ພ.ຈ.", "ທ.ວ."}
		for m := 1; m <= 12; m++ {
			key := fmt.Sprintf("%04d-%02d", now.Year(), m)
			bucketIndex[key] = len(series)
			series = append(series, chartPoint{Label: laoMonths[m-1]})
		}
	case "year":
		for y := now.Year() - 4; y <= now.Year(); y++ {
			key := fmt.Sprintf("%04d", y)
			bucketIndex[key] = len(series)
			series = append(series, chartPoint{Label: key})
		}
	default: // day (last 7 days)
		for i := 6; i >= 0; i-- {
			d := startOfDay.AddDate(0, 0, -i)
			key := d.Format("2006-01-02")
			bucketIndex[key] = len(series)
			series = append(series, chartPoint{Label: d.Format("02/01")})
		}
	}

	for _, s := range allSales {
		var cost float64
		for _, it := range s.Items {
			cost += it.CostPrice * float64(it.Qty)
		}
		profit := s.TotalAmount - cost
		t := s.CreatedAt.In(loc)

		if !t.Before(startOfDay) {
			todaySales += s.TotalAmount
			todayProfit += profit
			todayCount++
		}
		if !t.Before(startOfMonth) {
			monthSales += s.TotalAmount
			monthProfit += profit
			monthCount++
		}
		if !t.Before(startOfYear) {
			yearSales += s.TotalAmount
			yearProfit += profit
			yearCount++

			if ps, ok := payMap[s.PaymentMethod]; ok {
				ps.Amount += s.TotalAmount
				ps.Count++
			}
		}

		var key string
		switch period {
		case "month":
			key = t.Format("2006-01")
		case "year":
			key = t.Format("2006")
		default:
			key = t.Format("2006-01-02")
		}
		if idx, ok := bucketIndex[key]; ok {
			series[idx].Sales += s.TotalAmount
			series[idx].Profit += profit
			series[idx].Orders++
		}
	}

	var monthPurchases float64
	h.DB.Model(&models.PurchaseOrder{}).
		Where("status = ? AND received_at >= ?", "received", startOfMonth).
		Select("COALESCE(SUM(total_amount), 0)").Scan(&monthPurchases)

	var totalParts int64
	var lowStockCount int64
	var inventoryValue float64
	h.DB.Model(&models.Part{}).Where("is_active = ?", true).Count(&totalParts)
	h.DB.Model(&models.Part{}).Where("is_active = ? AND stock_qty <= min_stock", true).Count(&lowStockCount)
	h.DB.Model(&models.Part{}).Where("is_active = ?", true).
		Select("COALESCE(SUM(cost_price * stock_qty), 0)").Scan(&inventoryValue)

	var lowStockParts []models.Part
	h.DB.Preload("Category").Preload("Brand").
		Where("is_active = ? AND stock_qty <= min_stock", true).
		Order("stock_qty ASC").Limit(8).Find(&lowStockParts)

	var recentSales []models.Sale
	h.DB.Preload("Customer").Preload("User").
		Order("created_at DESC").Limit(5).Find(&recentSales)

	role := middleware.GetUserRole(c)
	if role == "cashier" {
		todayProfit = 0
		monthProfit = 0
		yearProfit = 0
		inventoryValue = 0
		for i := range series {
			series[i].Profit = 0
		}
		for i := range lowStockParts {
			lowStockParts[i].CostPrice = 0
		}
	}

	paymentStats := []paymentStat{*payMap["cash"], *payMap["transfer"], *payMap["credit"]}

	return c.JSON(fiber.Map{
		"period":            period,
		"today_sales":       todaySales,
		"today_profit":      todayProfit,
		"today_count":       todayCount,
		"month_sales":       monthSales,
		"month_profit":      monthProfit,
		"month_count":       monthCount,
		"year_sales":        yearSales,
		"year_profit":       yearProfit,
		"year_count":        yearCount,
		"month_purchases":   monthPurchases,
		"total_parts":       totalParts,
		"low_stock_count":   lowStockCount,
		"inventory_value":   inventoryValue,
		"chart_series":      series,
		"payment_breakdown": paymentStats,
		"low_stock_parts":   lowStockParts,
		"recent_sales":      recentSales,
	})
}
