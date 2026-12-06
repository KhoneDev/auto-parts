package handlers

import (
	"fmt"
	"time"

	"auto-parts-backend/internal/middleware"
	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type PurchaseHandler struct {
	DB *gorm.DB
}

func (h *PurchaseHandler) List(c *fiber.Ctx) error {
	status := c.Query("status")
	supplierID := c.Query("supplier_id")

	query := h.DB.Preload("Supplier").Preload("User").Preload("Items.Part")
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if supplierID != "" {
		query = query.Where("supplier_id = ?", supplierID)
	}

	var orders []models.PurchaseOrder
	if err := query.Order("created_at DESC").Find(&orders).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"data": orders})
}

func (h *PurchaseHandler) Create(c *fiber.Ctx) error {
	var body struct {
		SupplierID        uint    `json:"supplier_id"`
		SupplierInvoiceNo string  `json:"supplier_invoice_no"`
		ShippingCost      float64 `json:"shipping_cost"`
		Discount          float64 `json:"discount"`
		PaymentMethod     string  `json:"payment_method"` // cash | transfer | credit
		Currency          string  `json:"currency"`       // LAK | THB
		ExchangeRate      float64 `json:"exchange_rate"`
		PaymentStatus     string  `json:"payment_status"`
		Note              string  `json:"note"`
		ReceiveNow        bool    `json:"receive_now"`
		Items             []struct {
			PartID         uint    `json:"part_id"`
			Qty            int     `json:"qty"`
			UnitCost       float64 `json:"unit_cost"`
			RetailPrice    float64 `json:"retail_price"`
			WholesalePrice float64 `json:"wholesale_price"`
		} `json:"items"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	if body.SupplierID == 0 || len(body.Items) == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາເລືອກຜູ້ສະໜອງ ແລະ ລາຍການອາໄຫຼ່"})
	}
	if body.PaymentStatus == "" {
		body.PaymentStatus = "paid"
	}
	if body.PaymentMethod == "" {
		body.PaymentMethod = "cash"
	}
	if body.Currency == "" {
		body.Currency = "LAK"
	}
	if body.ExchangeRate <= 0 {
		body.ExchangeRate = 1
	}

	var po models.PurchaseOrder
	userID := middleware.GetUserID(c)

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		var subtotal float64
		items := make([]models.PurchaseOrderItem, 0, len(body.Items))
		for _, it := range body.Items {
			if it.Qty <= 0 {
				return fmt.Errorf("ຈຳນວນຕ້ອງຫຼາຍກວ່າ 0")
			}
			lineSub := float64(it.Qty) * it.UnitCost
			subtotal += lineSub
			items = append(items, models.PurchaseOrderItem{
				PartID:         it.PartID,
				Qty:            it.Qty,
				UnitCost:       it.UnitCost,
				RetailPrice:    it.RetailPrice,
				WholesalePrice: it.WholesalePrice,
				Subtotal:       lineSub,
			})
		}

		totalAmount := subtotal + body.ShippingCost - body.Discount
		if totalAmount < 0 {
			totalAmount = 0
		}

		now := time.Now()
		poNumber := fmt.Sprintf("PO-%s-%04d", now.Format("20060102"), now.Unix()%10000)

		po = models.PurchaseOrder{
			PONumber:          poNumber,
			SupplierInvoiceNo: body.SupplierInvoiceNo,
			SupplierID:        body.SupplierID,
			UserID:            userID,
			Subtotal:          subtotal,
			ShippingCost:      body.ShippingCost,
			Discount:          body.Discount,
			TotalAmount:       totalAmount,
			PaymentMethod:     body.PaymentMethod,
			Currency:          body.Currency,
			ExchangeRate:      body.ExchangeRate,
			PaymentStatus:     body.PaymentStatus,
			Status:            "ordered",
			Note:              body.Note,
			Items:             items,
			OrderedAt:         now,
		}

		if err := tx.Create(&po).Error; err != nil {
			return err
		}

		if body.ReceiveNow {
			if err := h.receiveInTx(tx, &po, userID); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	h.DB.Preload("Supplier").Preload("User").Preload("Items.Part").First(&po, po.ID)
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": po})
}

func (h *PurchaseHandler) Receive(c *fiber.Ctx) error {
	var po models.PurchaseOrder
	if err := h.DB.Preload("Items").First(&po, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບໃບສັ່ງຊື້"})
	}
	if po.Status == "received" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ໃບສັ່ງຊື້ນີ້ຮັບເຂົ້າຄັງແລ້ວ"})
	}
	if po.Status == "cancelled" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ໃບສັ່ງຊື້ນີ້ຖືກຍົກເລີກແລ້ວ"})
	}

	userID := middleware.GetUserID(c)
	err := h.DB.Transaction(func(tx *gorm.DB) error {
		return h.receiveInTx(tx, &po, userID)
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	h.DB.Preload("Supplier").Preload("User").Preload("Items.Part").First(&po, po.ID)
	return c.JSON(fiber.Map{"data": po})
}

func (h *PurchaseHandler) receiveInTx(tx *gorm.DB, po *models.PurchaseOrder, userID uint) error {
	now := time.Now()
	po.Status = "received"
	po.ReceivedAt = &now
	if err := tx.Save(po).Error; err != nil {
		return err
	}

	poID := po.ID
	for _, item := range po.Items {
		var part models.Part
		if err := tx.First(&part, item.PartID).Error; err != nil {
			return fmt.Errorf("ບໍ່ພົບອາໄຫຼ່ ID %d", item.PartID)
		}

		qtyBefore := part.StockQty
		qtyAfter := qtyBefore + item.Qty
		oldCost, oldRetail, oldWholesale := part.CostPrice, part.RetailPrice, part.WholesalePrice

		part.StockQty = qtyAfter
		if item.UnitCost > 0 {
			part.CostPrice = item.UnitCost
		}
		if item.RetailPrice > 0 {
			part.RetailPrice = item.RetailPrice
		}
		if item.WholesalePrice > 0 {
			part.WholesalePrice = item.WholesalePrice
		}

		if part.CostPrice != oldCost || part.RetailPrice != oldRetail || part.WholesalePrice != oldWholesale {
			if err := tx.Create(&models.PriceHistory{
				PartID:            part.ID,
				UserID:            userID,
				OldCostPrice:      oldCost,
				NewCostPrice:      part.CostPrice,
				OldRetailPrice:    oldRetail,
				NewRetailPrice:    part.RetailPrice,
				OldWholesalePrice: oldWholesale,
				NewWholesalePrice: part.WholesalePrice,
				Reason:            "purchase_receive:" + po.PONumber,
			}).Error; err != nil {
				return err
			}
		}

		if err := tx.Save(&part).Error; err != nil {
			return err
		}

		movement := models.StockMovement{
			PartID:        part.ID,
			UserID:        userID,
			Type:          "in",
			QtyChange:     item.Qty,
			QtyBefore:     qtyBefore,
			QtyAfter:      qtyAfter,
			ReferenceType: "po",
			ReferenceID:   &poID,
			Note:          "ຊື້ເຂົ້າຮ້ານ " + po.PONumber,
		}
		if err := tx.Create(&movement).Error; err != nil {
			return err
		}
	}
	return nil
}

func (h *PurchaseHandler) Cancel(c *fiber.Ctx) error {
	var po models.PurchaseOrder
	if err := h.DB.First(&po, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບໃບສັ່ງຊື້"})
	}
	if po.Status == "received" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ບໍ່ສາມາດຍົກເລີກໃບສັ່ງຊື້ທີ່ຮັບເຂົ້າຄັງແລ້ວໄດ້"})
	}
	po.Status = "cancelled"
	h.DB.Save(&po)
	return c.JSON(fiber.Map{"data": po})
}
