package handlers

import (
	"auto-parts-backend/internal/middleware"
	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type StockHandler struct {
	DB *gorm.DB
}

func (h *StockHandler) Movements(c *fiber.Ctx) error {
	partID := c.Query("part_id")
	moveType := c.Query("type")

	query := h.DB.Preload("Part").Preload("User")
	if partID != "" {
		query = query.Where("part_id = ?", partID)
	}
	if moveType != "" {
		query = query.Where("type = ?", moveType)
	}

	var movements []models.StockMovement
	if err := query.Order("created_at DESC").Limit(150).Find(&movements).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"data": movements})
}

func (h *StockHandler) Adjust(c *fiber.Ctx) error {
	var body struct {
		PartID    uint   `json:"part_id"`
		Type      string `json:"type"` // adjust | return | in | out
		QtyChange int    `json:"qty_change"`
		Note      string `json:"note"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	if body.PartID == 0 || body.QtyChange == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາເລືອກອາໄຫຼ່ ແລະ ຈຳນວນທີ່ປ່ຽນແປງ"})
	}
	if body.Type == "" {
		body.Type = "adjust"
	}

	var movement models.StockMovement
	err := h.DB.Transaction(func(tx *gorm.DB) error {
		var part models.Part
		if err := tx.First(&part, body.PartID).Error; err != nil {
			return err
		}

		qtyBefore := part.StockQty
		qtyAfter := qtyBefore + body.QtyChange
		if qtyAfter < 0 {
			qtyAfter = 0
		}

		if err := tx.Model(&part).Update("stock_qty", qtyAfter).Error; err != nil {
			return err
		}

		movement = models.StockMovement{
			PartID:        part.ID,
			UserID:        middleware.GetUserID(c),
			Type:          body.Type,
			QtyChange:     body.QtyChange,
			QtyBefore:     qtyBefore,
			QtyAfter:      qtyAfter,
			ReferenceType: "manual",
			Note:          body.Note,
		}
		return tx.Create(&movement).Error
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	h.DB.Preload("Part").Preload("User").First(&movement, movement.ID)
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": movement})
}
