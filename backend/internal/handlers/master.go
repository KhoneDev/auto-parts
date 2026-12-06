package handlers

import (
	"fmt"
	"regexp"
	"strings"

	"auto-parts-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var fourDigitRegex = regexp.MustCompile(`^\d{4}$`)

type MasterHandler struct {
	DB *gorm.DB
}

// --- Categories ---
func (h *MasterHandler) ListCategories(c *fiber.Ctx) error {
	var items []models.Category
	h.DB.Order("name ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateCategory(c *fiber.Ctx) error {
	var item models.Category
	if err := c.BodyParser(&item); err != nil || item.Name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ໝວດໝູ່"})
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

func (h *MasterHandler) DeleteCategory(c *fiber.Ctx) error {
	if err := h.DB.Delete(&models.Category{}, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບໝວດໝູ່ສຳເລັດ"})
}

// --- Units ---
func (h *MasterHandler) ListUnits(c *fiber.Ctx) error {
	var items []models.Unit
	h.DB.Order("name ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateUnit(c *fiber.Ctx) error {
	var item models.Unit
	if err := c.BodyParser(&item); err != nil || item.Name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ຫົວໜ່ວຍ"})
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

func (h *MasterHandler) DeleteUnit(c *fiber.Ctx) error {
	if err := h.DB.Delete(&models.Unit{}, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບຫົວໜ່ວຍສຳເລັດ"})
}

// --- Brands ---
func (h *MasterHandler) ListBrands(c *fiber.Ctx) error {
	var items []models.Brand
	h.DB.Order("name ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateBrand(c *fiber.Ctx) error {
	var item models.Brand
	if err := c.BodyParser(&item); err != nil || item.Name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ຍີ່ຫໍ້"})
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

func (h *MasterHandler) DeleteBrand(c *fiber.Ctx) error {
	if err := h.DB.Delete(&models.Brand{}, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບຍີ່ຫໍ້ສຳເລັດ"})
}

// --- Vehicles ---
func (h *MasterHandler) ListVehicles(c *fiber.Ctx) error {
	var items []models.Vehicle
	h.DB.Order("make ASC, model ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateVehicle(c *fiber.Ctx) error {
	var item models.Vehicle
	if err := c.BodyParser(&item); err != nil || item.Make == "" || item.Model == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຍີ່ຫໍ້ ແລະ ລຸ້ນລົດ"})
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

// --- Suppliers ---
func (h *MasterHandler) ListSuppliers(c *fiber.Ctx) error {
	var items []models.Supplier
	h.DB.Order("name ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateSupplier(c *fiber.Ctx) error {
	var item models.Supplier
	if err := c.BodyParser(&item); err != nil || item.Name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ຜູ້ສະໜອງ"})
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

// --- Customers ---
func (h *MasterHandler) ListCustomers(c *fiber.Ctx) error {
	var items []models.Customer
	h.DB.Order("code ASC, id ASC").Find(&items)

	type custAgg struct {
		CustomerID  uint
		TotalVisits int64
		TotalSpent  float64
	}
	var aggs []custAgg
	h.DB.Model(&models.Sale{}).
		Select("customer_id, COUNT(*) as total_visits, COALESCE(SUM(total_amount), 0) as total_spent").
		Where("customer_id IS NOT NULL AND status != ?", "cancelled").
		Group("customer_id").
		Scan(&aggs)

	aggMap := make(map[uint]custAgg, len(aggs))
	for _, a := range aggs {
		aggMap[a.CustomerID] = a
	}

	type customerWithStats struct {
		models.Customer
		TotalVisits int64   `json:"total_visits"`
		TotalSpent  float64 `json:"total_spent"`
	}
	result := make([]customerWithStats, 0, len(items))
	for _, it := range items {
		a := aggMap[it.ID]
		result = append(result, customerWithStats{
			Customer:    it,
			TotalVisits: a.TotalVisits,
			TotalSpent:  a.TotalSpent,
		})
	}
	return c.JSON(fiber.Map{"data": result})
}

func (h *MasterHandler) generateNextCustomerCode() string {
	var existing []models.Customer
	h.DB.Select("code").Find(&existing)
	used := make(map[string]bool, len(existing))
	for _, c := range existing {
		used[c.Code] = true
	}
	for n := 1001; n <= 9999; n++ {
		code := fmt.Sprintf("%04d", n)
		if !used[code] {
			return code
		}
	}
	return "9999"
}

func (h *MasterHandler) CreateCustomer(c *fiber.Ctx) error {
	var item models.Customer
	if err := c.BodyParser(&item); err != nil || strings.TrimSpace(item.Name) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ລູກຄ້າ"})
	}
	item.Name = strings.TrimSpace(item.Name)
	item.Code = strings.TrimSpace(item.Code)
	if item.Code == "" {
		item.Code = h.generateNextCustomerCode()
	} else if !fourDigitRegex.MatchString(item.Code) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ລະຫັດລູກຄ້າຕ້ອງເປັນຕົວເລກ 4 ໂຕ (ເຊັ່ນ 1001)"})
	} else {
		var count int64
		h.DB.Model(&models.Customer{}).Where("code = ?", item.Code).Count(&count)
		if count > 0 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ລະຫັດລູກຄ້າ 4 ໂຕເລກນີ້ມີຢູ່ແລ້ວ (ຫ້າມຊ້ຳ)"})
		}
	}
	if item.Type == "" {
		item.Type = "retail"
	}
	if err := h.DB.Create(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ບໍ່ສາມາດບັນທຶກໄດ້ (ລະຫັດລູກຄ້າອາດຊ້ຳ)"})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": item})
}

func (h *MasterHandler) UpdateCustomer(c *fiber.Ctx) error {
	var item models.Customer
	if err := h.DB.First(&item, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບລູກຄ້າ"})
	}
	var body struct {
		Code  string `json:"code"`
		Name  string `json:"name"`
		Phone string `json:"phone"`
	}
	if err := c.BodyParser(&body); err != nil || strings.TrimSpace(body.Name) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຊື່ລູກຄ້າ"})
	}
	code := strings.TrimSpace(body.Code)
	if code != "" {
		if !fourDigitRegex.MatchString(code) {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ລະຫັດລູກຄ້າຕ້ອງເປັນຕົວເລກ 4 ໂຕ (ເຊັ່ນ 1001)"})
		}
		var count int64
		h.DB.Model(&models.Customer{}).Where("code = ? AND id != ?", code, item.ID).Count(&count)
		if count > 0 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ລະຫັດລູກຄ້າ 4 ໂຕເລກນີ້ມີຢູ່ແລ້ວ (ຫ້າມຊ້ຳ)"})
		}
		item.Code = code
	}
	item.Name = strings.TrimSpace(body.Name)
	item.Phone = strings.TrimSpace(body.Phone)
	if err := h.DB.Save(&item).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"data": item})
}

func (h *MasterHandler) DeleteCustomer(c *fiber.Ctx) error {
	if err := h.DB.Delete(&models.Customer{}, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບລູກຄ້າສຳເລັດ"})
}

// --- Users ---
func (h *MasterHandler) ListUsers(c *fiber.Ctx) error {
	var items []models.User
	h.DB.Order("id ASC").Find(&items)
	return c.JSON(fiber.Map{"data": items})
}

func (h *MasterHandler) CreateUser(c *fiber.Ctx) error {
	var body struct {
		Name     string `json:"name"`
		Username string `json:"username"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}
	if err := c.BodyParser(&body); err != nil || body.Username == "" || body.Password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ"})
	}
	if body.Role == "" {
		body.Role = "cashier"
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(body.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	user := models.User{
		Name:         body.Name,
		Username:     body.Username,
		PasswordHash: string(hash),
		Role:         body.Role,
		IsActive:     true,
	}
	if err := h.DB.Create(&user).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຊື່ຜູ້ໃຊ້ນີ້ມີຢູ່ໃນລະບົບແລ້ວ ຫຼື ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": user})
}

func (h *MasterHandler) UpdateUser(c *fiber.Ctx) error {
	var user models.User
	if err := h.DB.First(&user, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບຜູ້ໃຊ້"})
	}

	var body struct {
		Name     string `json:"name"`
		Role     string `json:"role"`
		IsActive *bool  `json:"is_active"`
		Password string `json:"password"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ຂໍ້ມູນບໍ່ຖືກຕ້ອງ"})
	}

	if body.Name != "" {
		user.Name = body.Name
	}
	if body.Role != "" {
		user.Role = body.Role
	}
	if body.IsActive != nil {
		user.IsActive = *body.IsActive
	}
	if body.Password != "" {
		hash, err := bcrypt.GenerateFromPassword([]byte(body.Password), bcrypt.DefaultCost)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		user.PasswordHash = string(hash)
	}

	if err := h.DB.Save(&user).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"data": user})
}

func (h *MasterHandler) DeleteUser(c *fiber.Ctx) error {
	var user models.User
	if err := h.DB.First(&user, c.Params("id")).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "ບໍ່ພົບຜູ້ໃຊ້"})
	}
	if user.Username == "admin" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "ບໍ່ສາມາດລຶບບັນຊີ admin ຫຼັກໄດ້"})
	}
	if err := h.DB.Delete(&user).Error; err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "ລຶບຜູ້ໃຊ້ສຳເລັດ"})
}
