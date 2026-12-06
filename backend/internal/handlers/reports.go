package handlers

import (
	"time"

	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type ReportHandler struct {
	DB *gorm.DB
}

func (h *ReportHandler) Overview(c *fiber.Ctx) error {
	fromStr := c.Query("from")
	toStr := c.Query("to")

	now := time.Now()
	from := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
	to := now.Add(24 * time.Hour)

	if parsed, err := time.Parse("2006-01-02", fromStr); err == nil {
		from = parsed
	}
	if parsed, err := time.Parse("2006-01-02", toStr); err == nil {
		to = parsed.Add(24 * time.Hour)
	}

	var totalSales float64
	var totalOrders int64
	h.DB.Model(&models.Sale{}).
		Where("status != ? AND created_at >= ? AND created_at < ?", "cancelled", from, to).
		Select("COALESCE(SUM(total_amount), 0)").Scan(&totalSales)
	h.DB.Model(&models.Sale{}).
		Where("status != ? AND created_at >= ? AND created_at < ?", "cancelled", from, to).
		Count(&totalOrders)

	var totalCost float64
	h.DB.Table("sale_items").
		Joins("JOIN sales ON sales.id = sale_items.sale_id").
		Where("sales.status != ? AND sales.created_at >= ? AND sales.created_at < ?", "cancelled", from, to).
		Select("COALESCE(SUM(sale_items.cost_price * sale_items.qty), 0)").Scan(&totalCost)

	var totalPurchases float64
	h.DB.Model(&models.PurchaseOrder{}).
		Where("status = ? AND received_at >= ? AND received_at < ?", "received", from, to).
		Select("COALESCE(SUM(total_amount), 0)").Scan(&totalPurchases)

	var inventoryCostValue float64
	var inventoryRetailValue float64
	h.DB.Model(&models.Part{}).Where("is_active = ?", true).
		Select("COALESCE(SUM(cost_price * stock_qty), 0)").Scan(&inventoryCostValue)
	h.DB.Model(&models.Part{}).Where("is_active = ?", true).
		Select("COALESCE(SUM(retail_price * stock_qty), 0)").Scan(&inventoryRetailValue)

	type topPart struct {
		PartID   uint    `json:"part_id"`
		PartName string  `json:"part_name"`
		SKU      string  `json:"sku"`
		ImageURL string  `json:"image_url"`
		TotalQty int     `json:"total_qty"`
		Revenue  float64 `json:"revenue"`
		Profit   float64 `json:"profit"`
	}
	var topParts []topPart
	h.DB.Table("sale_items").
		Select("sale_items.part_id, parts.name as part_name, parts.sku, parts.image_url, SUM(sale_items.qty) as total_qty, SUM(sale_items.subtotal) as revenue, SUM((sale_items.unit_price - sale_items.cost_price) * sale_items.qty - sale_items.discount) as profit").
		Joins("JOIN sales ON sales.id = sale_items.sale_id").
		Joins("JOIN parts ON parts.id = sale_items.part_id").
		Where("sales.status != ? AND sales.created_at >= ? AND sales.created_at < ?", "cancelled", from, to).
		Group("sale_items.part_id, parts.name, parts.sku, parts.image_url").
		Order("revenue DESC").
		Limit(10).
		Scan(&topParts)

	// Cashflow breakdown by Payment Method & Currency (Cash LAK, Transfer LAK, Cash THB, Transfer THB)
	type cashflowSummary struct {
		IncomeCashLAK      float64 `json:"income_cash_lak"`
		IncomeTransferLAK  float64 `json:"income_transfer_lak"`
		IncomeCashTHB      float64 `json:"income_cash_thb"`
		IncomeTransferTHB  float64 `json:"income_transfer_thb"`
		IncomeCreditLAK    float64 `json:"income_credit_lak"`
		ExpenseCashLAK     float64 `json:"expense_cash_lak"`
		ExpenseTransferLAK float64 `json:"expense_transfer_lak"`
		ExpenseCashTHB     float64 `json:"expense_cash_thb"`
		ExpenseTransferTHB float64 `json:"expense_transfer_thb"`
	}
	var cf cashflowSummary

	var periodSales []models.Sale
	h.DB.Where("status != ? AND created_at >= ? AND created_at < ?", "cancelled", from, to).Find(&periodSales)
	for _, s := range periodSales {
		curr := s.Currency
		if curr == "" {
			curr = "LAK"
		}
		if s.PaymentMethod == "credit" {
			cf.IncomeCreditLAK += s.TotalAmount
			continue
		}
		if curr == "MIXED" {
			if s.PaymentMethod == "transfer" {
				cf.IncomeTransferLAK += s.TotalLAK
				cf.IncomeTransferTHB += s.TotalTHB
			} else {
				cf.IncomeCashLAK += s.TotalLAK
				cf.IncomeCashTHB += s.TotalTHB
			}
		} else if curr == "THB" {
			thbAmt := s.TotalTHB
			if thbAmt <= 0 {
				rate := s.ExchangeRate
				if rate <= 0 {
					rate = 650
				}
				thbAmt = s.TotalAmount / rate
			}
			if s.PaymentMethod == "transfer" {
				cf.IncomeTransferTHB += thbAmt
			} else {
				cf.IncomeCashTHB += thbAmt
			}
		} else {
			if s.PaymentMethod == "transfer" {
				cf.IncomeTransferLAK += s.TotalAmount
			} else {
				cf.IncomeCashLAK += s.TotalAmount
			}
		}
	}

	var periodPOs []models.PurchaseOrder
	h.DB.Where("status = ? AND received_at >= ? AND received_at < ?", "received", from, to).Find(&periodPOs)
	for _, po := range periodPOs {
		curr := po.Currency
		if curr == "" {
			curr = "LAK"
		}
		if curr == "THB" {
			rate := po.ExchangeRate
			if rate <= 0 {
				rate = 650
			}
			thbAmt := po.TotalAmount / rate
			if po.PaymentMethod == "transfer" {
				cf.ExpenseTransferTHB += thbAmt
			} else {
				cf.ExpenseCashTHB += thbAmt
			}
		} else {
			if po.PaymentMethod == "transfer" {
				cf.ExpenseTransferLAK += po.TotalAmount
			} else {
				cf.ExpenseCashLAK += po.TotalAmount
			}
		}
	}

	return c.JSON(fiber.Map{
		"from":                   from.Format("2006-01-02"),
		"to":                     to.Add(-24 * time.Hour).Format("2006-01-02"),
		"total_sales":            totalSales,
		"total_orders":           totalOrders,
		"total_cost":             totalCost,
		"gross_profit":           totalSales - totalCost,
		"total_purchases":        totalPurchases,
		"inventory_cost_value":   inventoryCostValue,
		"inventory_retail_value": inventoryRetailValue,
		"cashflow":               cf,
		"top_parts":              topParts,
	})
}
