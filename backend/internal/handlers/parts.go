package handlers

import (
	"strconv"
	"strings"

	"auto-parts-backend/internal/middleware"
	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type PartHandler struct {
	DB *gorm.DB
}

func (h *PartHandler) List(c *fiber.Ctx) error {
	q := strings.TrimSpace(c.Query("q"))
	categoryID := c.Query("category_id")
	vehicleID := c.Query("vehicle_id")
	lowStock := c.Query("low_stock")

	query := h.DB.Model(&models.Part{}).
		Preload("Category").
		Preload("Brand").
		Preload("Vehicles").
		Where("parts.is_active = ?", true)

	if q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		query = query.Where(
			"LOWER(parts.name) LIKE ? OR LOWER(parts.sku) LIKE ? OR LOWER(parts.oem_number) LIKE ? OR LOWER(parts.barcode) LIKE ? OR LOWER(parts.rack_location) LIKE ?",
			pattern, pattern, pattern, pattern, pattern,
		)
	}
	if categoryID != "" {
		query = query.Where("parts.category_id = ?", categoryID)
	}
	if vehicleID != "" {
		query = query.Joins("JOIN part_vehicle_compatibilities pvc ON pvc.part_id = parts.id").
			Where("pvc.vehicle_id = ?", vehicleID)
	}
	if lowStock == "true" {
		query = query.Where("parts.stock_qty <= parts.min_stock")
	}

	var parts []models.Part
	if err := query.Order("parts.updated_at DESC").Find(&parts).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	if middleware.GetUserRole(c) == "cashier" {
		for i := range parts {
			parts[i].CostPrice = 0
		}
	}

	return c.JSON(fiber.Map{"data": parts})
}

func (h *PartHandler) Get(c *fiber.Ctx) error {
	var part models.Part
	if err := h.DB.Preload("Category").Preload("Brand").Preload("Vehicles").First(&part, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບອາໄຫຼ່"})
	}
	if middleware.GetUserRole(c) == "cashier" {
		part.CostPrice = 0
	}
	return c.JSON(fiber.Map{"data": part})
}

type partInput struct {
	SKU            string  `json:"sku"`
	OEMNumber      string  `json:"oem_number"`
	Barcode        string  `json:"barcode"`
	Name           string  `json:"name"`
	CategoryID     *uint   `json:"category_id"`
	BrandID        *uint   `json:"brand_id"`
	Unit           string  `json:"unit"`
	RackLocation   string  `json:"rack_location"`
	Currency       string  `json:"currency"` // LAK | THB
	CostPrice      float64 `json:"cost_price"`
	RetailPrice    float64 `json:"retail_price"`
	WholesalePrice float64 `json:"wholesale_price"`
	StockQty       int     `json:"stock_qty"`
	MinStock       int     `json:"min_stock"`
	ImageURL       string  `json:"image_url"`
	VehicleIDs     []uint  `json:"vehicle_ids"`
}

func (h *PartHandler) Create(c *fiber.Ctx) error {
	var body partInput
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	if body.SKU == "" || body.Name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນ SKU ແລະ ຊື່ອາໄຫຼ່"})
	}
	if body.Unit == "" {
		body.Unit = "ອັນ"
	}
	if body.Currency != "THB" {
		body.Currency = "LAK"
	}

	part := models.Part{
		SKU:            body.SKU,
		OEMNumber:      body.OEMNumber,
		Barcode:        body.Barcode,
		Name:           body.Name,
		CategoryID:     body.CategoryID,
		BrandID:        body.BrandID,
		Unit:           body.Unit,
		RackLocation:   body.RackLocation,
		Currency:       body.Currency,
		CostPrice:      body.CostPrice,
		RetailPrice:    body.RetailPrice,
		WholesalePrice: body.WholesalePrice,
		StockQty:       body.StockQty,
		MinStock:       body.MinStock,
		ImageURL:       body.ImageURL,
		IsActive:       true,
	}

	if len(body.VehicleIDs) > 0 {
		var vehicles []models.Vehicle
		h.DB.Where("id IN ?", body.VehicleIDs).Find(&vehicles)
		part.Vehicles = vehicles
	}

	if err := h.DB.Create(&part).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ບໍ່ສາມາດບັນທຶກອາໄຫຼ່ໄດ້ (SKU ອາດຊ້ຳ): " + err.Error()})
	}

	h.DB.Preload("Category").Preload("Brand").Preload("Vehicles").First(&part, part.ID)
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": part})
}

func (h *PartHandler) Update(c *fiber.Ctx) error {
	var part models.Part
	if err := h.DB.First(&part, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບອາໄຫຼ່"})
	}

	var body partInput
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}

	oldCost, oldRetail, oldWholesale := part.CostPrice, part.RetailPrice, part.WholesalePrice

	part.SKU = body.SKU
	part.OEMNumber = body.OEMNumber
	part.Barcode = body.Barcode
	part.Name = body.Name
	part.CategoryID = body.CategoryID
	part.BrandID = body.BrandID
	if body.Unit != "" {
		part.Unit = body.Unit
	}
	part.RackLocation = body.RackLocation
	if body.Currency == "THB" || body.Currency == "LAK" {
		part.Currency = body.Currency
	}
	part.CostPrice = body.CostPrice
	part.RetailPrice = body.RetailPrice
	part.WholesalePrice = body.WholesalePrice
	part.MinStock = body.MinStock
	part.ImageURL = body.ImageURL

	if err := h.DB.Save(&part).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	if body.VehicleIDs != nil {
		var vehicles []models.Vehicle
		if len(body.VehicleIDs) > 0 {
			h.DB.Where("id IN ?", body.VehicleIDs).Find(&vehicles)
		}
		_ = h.DB.Model(&part).Association("Vehicles").Replace(vehicles)
	}

	if oldCost != part.CostPrice || oldRetail != part.RetailPrice || oldWholesale != part.WholesalePrice {
		h.DB.Create(&models.PriceHistory{
			PartID:            part.ID,
			UserID:            middleware.GetUserID(c),
			OldCostPrice:      oldCost,
			NewCostPrice:      part.CostPrice,
			OldRetailPrice:    oldRetail,
			NewRetailPrice:    part.RetailPrice,
			OldWholesalePrice: oldWholesale,
			NewWholesalePrice: part.WholesalePrice,
			Reason:            "manual_update",
		})
	}

	h.DB.Preload("Category").Preload("Brand").Preload("Vehicles").First(&part, part.ID)
	return c.JSON(fiber.Map{"data": part})
}

func (h *PartHandler) UpdatePrices(c *fiber.Ctx) error {
	var part models.Part
	if err := h.DB.First(&part, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບອາໄຫຼ່"})
	}

	var body struct {
		CostPrice      float64 `json:"cost_price"`
		RetailPrice    float64 `json:"retail_price"`
		WholesalePrice float64 `json:"wholesale_price"`
		Reason         string  `json:"reason"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	if body.Reason == "" {
		body.Reason = "manual_update"
	}

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		history := models.PriceHistory{
			PartID:            part.ID,
			UserID:            middleware.GetUserID(c),
			OldCostPrice:      part.CostPrice,
			NewCostPrice:      body.CostPrice,
			OldRetailPrice:    part.RetailPrice,
			NewRetailPrice:    body.RetailPrice,
			OldWholesalePrice: part.WholesalePrice,
			NewWholesalePrice: body.WholesalePrice,
			Reason:            body.Reason,
		}
		if err := tx.Create(&history).Error; err != nil {
			return err
		}

		part.CostPrice = body.CostPrice
		part.RetailPrice = body.RetailPrice
		part.WholesalePrice = body.WholesalePrice
		return tx.Save(&part).Error
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(fiber.Map{"data": part})
}

func (h *PartHandler) PriceHistory(c *fiber.Ctx) error {
	id, _ := strconv.Atoi(c.Params("id"))
	var history []models.PriceHistory
	h.DB.Preload("User").Where("part_id = ?", id).Order("created_at DESC").Find(&history)
	return c.JSON(fiber.Map{"data": history})
}

func (h *PartHandler) Delete(c *fiber.Ctx) error {
	if err := h.DB.Model(&models.Part{}).Where("id = ?", c.Params("id")).Update("is_active", false).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບອາໄຫຼ່ສຳເລັດ"})
}
