package handlers

import (
	"fmt"
	"strings"
	"time"

	"auto-parts-backend/internal/middleware"
	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type SaleHandler struct {
	DB *gorm.DB
}

func (h *SaleHandler) List(c *fiber.Ctx) error {
	q := strings.TrimSpace(c.Query("q"))
	status := c.Query("status")
	customerID := c.Query("customer_id")
	fromStr := c.Query("from")
	toStr := c.Query("to")

	query := h.DB.Model(&models.Sale{}).
		Preload("Customer").
		Preload("User").
		Preload("Items.Part")

	if q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		query = query.Joins("LEFT JOIN customers ON customers.id = sales.customer_id").
			Where("LOWER(sales.invoice_no) LIKE ? OR LOWER(customers.name) LIKE ? OR LOWER(customers.phone) LIKE ?", pattern, pattern, pattern)
	}
	if status != "" {
		query = query.Where("sales.status = ?", status)
	}
	if customerID != "" {
		query = query.Where("sales.customer_id = ?", customerID)
	}
	if from, err := time.Parse("2006-01-02", fromStr); err == nil {
		query = query.Where("sales.created_at >= ?", from)
	}
	if to, err := time.Parse("2006-01-02", toStr); err == nil {
		query = query.Where("sales.created_at < ?", to.Add(24*time.Hour))
	}

	var sales []models.Sale
	if err := query.Order("sales.created_at DESC").Limit(200).Find(&sales).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"data": sales})
}

func (h *SaleHandler) Cancel(c *fiber.Ctx) error {
	var sale models.Sale
	if err := h.DB.Preload("Items").First(&sale, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບໃບບິນ"})
	}
	if sale.Status == "cancelled" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ໃບບິນນີ້ຖືກຍົກເລີກແລ້ວ"})
	}

	userID := middleware.GetUserID(c)
	err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&sale).Update("status", "cancelled").Error; err != nil {
			return err
		}

		saleID := sale.ID
		for _, item := range sale.Items {
			var part models.Part
			if err := tx.First(&part, item.PartID).Error; err != nil {
				continue
			}
			qtyBefore := part.StockQty
			qtyAfter := qtyBefore + item.Qty
			if err := tx.Model(&part).Update("stock_qty", qtyAfter).Error; err != nil {
				return err
			}
			if err := tx.Create(&models.StockMovement{
				PartID:        part.ID,
				UserID:        userID,
				Type:          "return",
				QtyChange:     item.Qty,
				QtyBefore:     qtyBefore,
				QtyAfter:      qtyAfter,
				ReferenceType: "sale",
				ReferenceID:   &saleID,
				Note:          "ຄືນສະຕັອກຈາກການຍົກເລີກບິນ " + sale.InvoiceNo,
			}).Error; err != nil {
				return err
			}
		}

		if sale.CustomerID != nil && sale.TotalAmount > sale.PaidAmount {
			unpaid := sale.TotalAmount - sale.PaidAmount
			_ = tx.Model(&models.Customer{}).Where("id = ?", *sale.CustomerID).
				Update("credit_balance", gorm.Expr("CASE WHEN credit_balance >= ? THEN credit_balance - ? ELSE 0 END", unpaid, unpaid)).Error
		}

		return nil
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	h.DB.Preload("Customer").Preload("User").Preload("Items.Part").First(&sale, sale.ID)
	return c.JSON(fiber.Map{"data": sale})
}

func (h *SaleHandler) Get(c *fiber.Ctx) error {
	var sale models.Sale
	if err := h.DB.Preload("Customer").Preload("User").Preload("Items.Part").First(&sale, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບໃບບິນ"})
	}
	return c.JSON(fiber.Map{"data": sale})
}

func (h *SaleHandler) Create(c *fiber.Ctx) error {
	var body struct {
		CustomerID    *uint   `json:"customer_id"`
		PriceMode     string  `json:"price_mode"` // retail | wholesale
		Discount      float64 `json:"discount"`
		RedeemPoints  float64 `json:"redeem_points"`
		PaidAmount    float64 `json:"paid_amount"`
		PaymentMethod string  `json:"payment_method"` // cash | transfer | credit
		Currency      string  `json:"currency"`       // LAK | THB
		ExchangeRate  float64 `json:"exchange_rate"`
		Note          string  `json:"note"`
		Items         []struct {
			PartID    uint    `json:"part_id"`
			Qty       int     `json:"qty"`
			UnitPrice float64 `json:"unit_price"`
			Discount  float64 `json:"discount"`
		} `json:"items"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	if len(body.Items) == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາເພີ່ມອາໄຫຼ່ໃນກະຕ່າ"})
	}
	if body.PaymentMethod == "" {
		body.PaymentMethod = "cash"
	}
	if body.Currency == "" {
		body.Currency = "LAK"
	}
	rate := body.ExchangeRate
	if rate <= 0 {
		rate = 650
	}

	var sale models.Sale
	userID := middleware.GetUserID(c)

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		useWholesale := body.PriceMode == "wholesale"
		if !useWholesale && body.CustomerID != nil {
			var cust models.Customer
			if err := tx.First(&cust, *body.CustomerID).Error; err == nil && cust.Type == "garage" {
				useWholesale = true
			}
		}

		var subtotalLAK float64
		var totalLAK float64
		var totalTHB float64
		saleItems := make([]models.SaleItem, 0, len(body.Items))
		type pendingStock struct {
			part      models.Part
			qtyBefore int
			qty       int
		}
		var stocks []pendingStock

		for _, it := range body.Items {
			if it.Qty <= 0 {
				return fmt.Errorf("ຈຳນວນຕ້ອງຫຼາຍກວ່າ 0")
			}
			var part models.Part
			if err := tx.First(&part, it.PartID).Error; err != nil {
				return fmt.Errorf("ບໍ່ພົບອາໄຫຼ່ ID %d", it.PartID)
			}
			if part.StockQty < it.Qty {
				return fmt.Errorf("ສະຕັອກ '%s' ບໍ່ພຽງພໍ (ຄົງເຫຼືອ %d)", part.Name, part.StockQty)
			}

			itemCurr := part.Currency
			if itemCurr != "THB" {
				itemCurr = "LAK"
			}

			// Always use authoritative price from database (general retail or wholesale)
			price := part.RetailPrice
			if useWholesale && part.WholesalePrice > 0 {
				price = part.WholesalePrice
			}
			lineSub := float64(it.Qty)*price - it.Discount
			if lineSub < 0 {
				lineSub = 0
			}

			if itemCurr == "THB" {
				totalTHB += lineSub
				subtotalLAK += lineSub * rate
			} else {
				totalLAK += lineSub
				subtotalLAK += lineSub
			}

			saleItems = append(saleItems, models.SaleItem{
				PartID:    part.ID,
				Qty:       it.Qty,
				Currency:  itemCurr,
				UnitPrice: price,
				CostPrice: part.CostPrice,
				Discount:  it.Discount,
				Subtotal:  lineSub,
			})
			stocks = append(stocks, pendingStock{part: part, qtyBefore: part.StockQty, qty: it.Qty})
		}

		saleCurrency := body.Currency
		if totalLAK > 0 && totalTHB > 0 {
			saleCurrency = "MIXED"
		} else if totalTHB > 0 {
			saleCurrency = "THB"
		} else if body.Currency == "THB" {
			saleCurrency = "THB"
		} else {
			saleCurrency = "LAK"
		}

		totalAmount := subtotalLAK - body.Discount
		if totalAmount < 0 {
			totalAmount = 0
		}
		netLAK := totalLAK - body.Discount
		if netLAK < 0 {
			netLAK = 0
		}

		paid := body.PaidAmount
		status := "paid"
		if body.PaymentMethod == "credit" {
			if paid <= 0 {
				status = "unpaid"
			} else if paid < totalAmount {
				status = "partial"
			}
		} else if paid == 0 {
			paid = totalAmount
		}

		now := time.Now()
		invoiceNo := fmt.Sprintf("INV-%s-%04d", now.Format("20060102"), now.Unix()%10000)

		sale = models.Sale{
			InvoiceNo:     invoiceNo,
			CustomerID:    body.CustomerID,
			UserID:        userID,
			Subtotal:      subtotalLAK,
			Discount:      body.Discount,
			TotalAmount:   totalAmount,
			TotalLAK:      netLAK,
			TotalTHB:      totalTHB,
			PaidAmount:    paid,
			PaymentMethod: body.PaymentMethod,
			Currency:      saleCurrency,
			ExchangeRate:  rate,
			Status:        status,
			Note:          body.Note,
			Items:         saleItems,
		}
		if err := tx.Create(&sale).Error; err != nil {
			return err
		}

		saleID := sale.ID
		for _, st := range stocks {
			qtyAfter := st.qtyBefore - st.qty
			if err := tx.Model(&models.Part{}).Where("id = ?", st.part.ID).Update("stock_qty", qtyAfter).Error; err != nil {
				return err
			}
			if err := tx.Create(&models.StockMovement{
				PartID:        st.part.ID,
				UserID:        userID,
				Type:          "out",
				QtyChange:     -st.qty,
				QtyBefore:     st.qtyBefore,
				QtyAfter:      qtyAfter,
				ReferenceType: "sale",
				ReferenceID:   &saleID,
				Note:          "ຂາຍໜ້າຮ້ານ " + invoiceNo,
			}).Error; err != nil {
				return err
			}
		}

		if body.CustomerID != nil {
			var cust models.Customer
			if err := tx.First(&cust, *body.CustomerID).Error; err == nil {
				if totalAmount > paid {
					cust.CreditBalance += (totalAmount - paid)
				}
				if body.RedeemPoints > 0 {
					used := body.RedeemPoints
					if used > cust.LoyaltyPoints {
						used = cust.LoyaltyPoints
					}
					cust.LoyaltyPoints -= used
				}
				// Earn 1% of final bill as redeemable discount points
				earned := float64(int(totalAmount * 0.01))
				if earned > 0 {
					cust.LoyaltyPoints += earned
				}
				if err := tx.Save(&cust).Error; err != nil {
					return err
				}
			}
		}

		return nil
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	h.DB.Preload("Customer").Preload("User").Preload("Items.Part").First(&sale, sale.ID)
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": sale})
}
