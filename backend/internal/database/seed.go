package database

import (
	"fmt"
	"log"

	"auto-parts-backend/internal/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func Seed(db *gorm.DB) error {
	var userCount int64
	db.Model(&models.User{}).Count(&userCount)
	if userCount == 0 {
		adminHash, _ := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
		cashierHash, _ := bcrypt.GenerateFromPassword([]byte("cashier123"), bcrypt.DefaultCost)
		stockHash, _ := bcrypt.GenerateFromPassword([]byte("stock123"), bcrypt.DefaultCost)

		users := []models.User{
			{Name: "ເຈົ້າຂອງຮ້ານ (Admin)", Username: "admin", PasswordHash: string(adminHash), Role: "admin", IsActive: true},
			{Name: "ພະນັກງານຂາຍ", Username: "cashier", PasswordHash: string(cashierHash), Role: "cashier", IsActive: true},
			{Name: "ພະນັກງານຄັງ", Username: "stock", PasswordHash: string(stockHash), Role: "stock", IsActive: true},
		}
		if err := db.Create(&users).Error; err != nil {
			return err
		}
		log.Println("Seeded default users (admin/admin123, cashier/cashier123, stock/stock123)")
	}

	var catCount int64
	db.Model(&models.Category{}).Count(&catCount)
	if catCount == 0 {
		categories := []models.Category{
			{Name: "ລະບົບເບຣກ", Description: "ຜ້າເບຣກ, ຈານເບຣກ, ນ້ຳມັນເບຣກ"},
			{Name: "ເຄື່ອງຈັກ & ໄສ້ກອງ", Description: "ໄສ້ກອງນ້ຳມັນ, ໄສ້ກອງອາກາດ, ສາຍພານ, ຫົວທຽນ"},
			{Name: "ຊ່ວງລ່າງ & ໂຊ໊ກອັບ", Description: "ໂຊ໊ກອັບ, ລູກໝາກ, ປີກນົກ, ລູກປືນລໍ້"},
			{Name: "ນ້ຳມັນເຄື່ອງ & ນ້ຳຢາ", Description: "ນ້ຳມັນເຄື່ອງ, ນ້ຳມັນເກຍ, ນ້ຳຢາໝໍ້ນ້ຳ"},
			{Name: "ລະບົບໄຟຟ້າ & ແບັດເຕີຣີ", Description: "ແບັດເຕີຣີ, ຫຼອດໄຟ, ໄດສຕາດ, ໄດຊາດ"},
		}
		db.Create(&categories)

		brands := []models.Brand{
			{Name: "Toyota Genuine", Country: "Japan"},
			{Name: "Denso", Country: "Japan"},
			{Name: "Brembo", Country: "Italy"},
			{Name: "KYB", Country: "Japan"},
			{Name: "Castrol", Country: "UK"},
			{Name: "GS Battery", Country: "Japan"},
		}
		db.Create(&brands)

		vehicles := []models.Vehicle{
			{Make: "Toyota", Model: "Hilux Revo", YearFrom: 2015, YearTo: 2024, Engine: "2.4L / 2.8L Diesel"},
			{Make: "Toyota", Model: "Hilux Vigo", YearFrom: 2005, YearTo: 2015, Engine: "2.5L / 3.0L Diesel"},
			{Make: "Toyota", Model: "Fortuner", YearFrom: 2015, YearTo: 2024, Engine: "2.4L / 2.8L Diesel"},
			{Make: "Isuzu", Model: "D-Max", YearFrom: 2012, YearTo: 2024, Engine: "1.9L / 3.0L Ddi"},
			{Make: "Honda", Model: "Civic", YearFrom: 2016, YearTo: 2024, Engine: "1.5L Turbo / 1.8L"},
		}
		db.Create(&vehicles)

		suppliers := []models.Supplier{
			{Name: "ບໍລິສັດ ວຽງຈັນອາໄຫຼ່ລົດ ຈຳກັດ", ContactName: "ທ້າວ ສົມຊາຍ", Phone: "020 5555 1111", Address: "ບ້ານໂພນຕ້ອງ, ນະຄອນຫຼວງວຽງຈັນ"},
			{Name: "ຮ້ານຂາຍສົ່ງອາໄຫຼ່ໄທ-ລາວ", ContactName: "ນາງ ແສງດາວ", Phone: "020 5555 2222", Address: "ບ້ານດົງໂດກ, ນະຄອນຫຼວງວຽງຈັນ"},
		}
		db.Create(&suppliers)

		customers := []models.Customer{
			{Code: "1001", Name: "ລູກຄ້າທົ່ວໄປໜ້າຮ້ານ", Phone: "-", Address: "-", Type: "retail", CreditLimit: 0, CreditBalance: 0},
			{Code: "1002", Name: "ທ້າວ ຄຳພັນ", Phone: "020 9999 3333", Address: "ບ້ານໜອງບອນ, ວຽງຈັນ", Type: "retail", CreditLimit: 0, CreditBalance: 0},
			{Code: "1003", Name: "ນາງ ສຸດາພອນ", Phone: "020 5588 4411", Address: "ບ້ານໂພນສີນວນ, ວຽງຈັນ", Type: "retail", CreditLimit: 0, CreditBalance: 0},
		}
		db.Create(&customers)

		parts := []models.Part{
			{
				SKU: "BRK-REVO-001", OEMNumber: "04465-0K360", Barcode: "885000100001",
				Name: "ຜ້າເບຣກໜ້າ Toyota Hilux Revo / Fortuner",
				CategoryID: &categories[0].ID, BrandID: &brands[2].ID,
				Unit: "ຊຸດ", RackLocation: "A-01-01",
				CostPrice: 320000, RetailPrice: 450000, WholesalePrice: 390000,
				StockQty: 18, MinStock: 5, ImageURL: "/images/parts/brake-pads.jpg", IsActive: true,
				Vehicles: []models.Vehicle{vehicles[0], vehicles[2]},
			},
			{
				SKU: "FLT-TOY-002", OEMNumber: "90915-YZZD2", Barcode: "885000100002",
				Name: "ໄສ້ກອງນ້ຳມັນເຄື່ອງ Toyota (Vigo/Revo/Fortuner)",
				CategoryID: &categories[1].ID, BrandID: &brands[1].ID,
				Unit: "ອັນ", RackLocation: "B-02-01",
				CostPrice: 65000, RetailPrice: 110000, WholesalePrice: 90000,
				StockQty: 45, MinStock: 10, ImageURL: "/images/parts/oil-filter.jpg", IsActive: true,
				Vehicles: []models.Vehicle{vehicles[0], vehicles[1], vehicles[2]},
			},
			{
				SKU: "SUS-KYB-003", OEMNumber: "3410060", Barcode: "885000100003",
				Name: "ໂຊ໊ກອັບໜ້າ KYB Excel-G (D-Max)",
				CategoryID: &categories[2].ID, BrandID: &brands[3].ID,
				Unit: "ຄູ່", RackLocation: "C-01-02",
				CostPrice: 850000, RetailPrice: 1150000, WholesalePrice: 980000,
				StockQty: 4, MinStock: 5, ImageURL: "/images/parts/shock-absorber.jpg", IsActive: true,
				Vehicles: []models.Vehicle{vehicles[3]},
			},
			{
				SKU: "OIL-CAS-004", OEMNumber: "CAS-10W30-6L", Barcode: "885000100004",
				Name: "ນ້ຳມັນເຄື່ອງດີເຊວ Castrol GTX 10W-30 (6L+1L)",
				CategoryID: &categories[3].ID, BrandID: &brands[4].ID,
				Unit: "ແກລອນ", RackLocation: "D-01-01",
				CostPrice: 420000, RetailPrice: 560000, WholesalePrice: 495000,
				StockQty: 24, MinStock: 6, ImageURL: "/images/parts/engine-oil.svg", IsActive: true,
				Vehicles: []models.Vehicle{vehicles[0], vehicles[1], vehicles[3]},
			},
			{
				SKU: "BAT-GS-005", OEMNumber: "GS-LN3-DIN75", Barcode: "885000100005",
				Name: "ແບັດເຕີຣີ GS Maintenance Free 75Ah",
				CategoryID: &categories[4].ID, BrandID: &brands[5].ID,
				Unit: "ໜ່ວຍ", RackLocation: "E-01-01",
				CostPrice: 1350000, RetailPrice: 1750000, WholesalePrice: 1550000,
				StockQty: 3, MinStock: 4, ImageURL: "/images/parts/car-battery.svg", IsActive: true,
				Vehicles: []models.Vehicle{vehicles[0], vehicles[2], vehicles[3]},
			},
		}
		db.Create(&parts)
		log.Println("Seeded sample auto parts, categories, brands, vehicles, suppliers, and customers")
	}

	// Backfill default images for existing seeded parts
	defaultImages := map[string]string{
		"BRK-REVO-001": "/images/parts/brake-pads.jpg",
		"FLT-TOY-002":  "/images/parts/oil-filter.jpg",
		"SUS-KYB-003":  "/images/parts/shock-absorber.jpg",
		"OIL-CAS-004":  "/images/parts/engine-oil.svg",
		"BAT-GS-005":   "/images/parts/car-battery.svg",
	}
	for sku, imgURL := range defaultImages {
		db.Model(&models.Part{}).
			Where("sku = ? AND (image_url = '' OR image_url IS NULL OR image_url LIKE '/images/parts/%.png')", sku).
			Update("image_url", imgURL)
	}

	// Ensure comprehensive auto part categories (all vehicle components)
	allCategories := []models.Category{
		{Name: "ລະບົບເຄື່ອງຈັກ", Description: "ລູກສູບ, ແຫວນ, ປາກເກັນ, ວາວ, ສາຍພານໄທມິ້ງ"},
		{Name: "ໄສ້ກອງທຸກຊະນິດ", Description: "ກອງນ້ຳມັນເຄື່ອງ, ກອງອາກາດ, ກອງແອ, ກອງໂຊລາ"},
		{Name: "ລະບົບເບຣກ", Description: "ຜ້າເບຣກ, ຈານເບຣກ, ແມ່ປ້ຳເບຣກ, ນ້ຳມັນເບຣກ"},
		{Name: "ຊ່ວງລ່າງ & ບັງຄັບລ້ຽວ", Description: "ໂຊ໊ກອັບ, ລູກໝາກ, ປີກນົກ, ແຣັກພວງມາໄລ, ລູກປືນລໍ້"},
		{Name: "ລະບົບສົ່ງກຳລັງ & ເກຍ", Description: "ແຜ່ນຄຣັດ, ຫວີຄຣັດ, ລູກປືນຄຣັດ, ກາກະບາດ, ເພົາຂັບ"},
		{Name: "ລະບົບລະບາຍຄວາມຮ້ອນ", Description: "ໝໍ້ນ້ຳ, ປ້ຳນ້ຳ, ທໍ່ຢາງໝໍ້ນ້ຳ, ວາວນ້ຳ, ພັດລົມ"},
		{Name: "ລະບົບແອລົດ", Description: "ຄອມແອ, ແຜງແອ, ຕູ້ແອ, ໄດເອີ, ນ້ຳຢາແອ"},
		{Name: "ລະບົບໄຟຟ້າ & ແບັດເຕີຣີ", Description: "ແບັດເຕີຣີ, ໄດສຕາດ, ໄດຊາດ, ຫົວທຽນ, ຄອຍ, ເຊັນເຊີ"},
		{Name: "ຕົວຖັງ & ໄຟສ່ອງສະຫວ່າງ", Description: "ໄຟໜ້າ, ໄຟທ້າຍ, ກະຈົກຂ້າງ, ກັນຊົນ, ໃບປັດນ້ຳຝົນ"},
		{Name: "ນ້ຳມັນເຄື່ອງ & ເຄມີພັນ", Description: "ນ້ຳມັນເຄື່ອງ, ນ້ຳມັນເກຍ, ນ້ຳມັນເຟືອງທ້າຍ, ນ້ຳຢາໝໍ້ນ້ຳ"},
		{Name: "ຢາງລົດ & ລໍ້", Description: "ຢາງລົດ, ຈຸບລົມ, ນັອດລໍ້, ກະທະລໍ້"},
		{Name: "ອາໄຫຼ່ທົ່ວໄປ & ອຸປະກອນເສີມ", Description: "ນັອດ-ສະກູ, ຟິວ, ຣີເລ, ທໍ່ໄອເສຍ, ກິ໊ບລັອກ"},
	}
	for _, cat := range allCategories {
		var existing models.Category
		db.Where("name = ?", cat.Name).FirstOrCreate(&existing, cat)
	}

	// Ensure comprehensive auto part brands
	allBrands := []models.Brand{
		{Name: "Toyota Genuine", Country: "Japan"},
		{Name: "Denso", Country: "Japan"},
		{Name: "Brembo", Country: "Italy"},
		{Name: "KYB", Country: "Japan"},
		{Name: "Castrol", Country: "UK"},
		{Name: "GS Battery", Country: "Japan"},
		{Name: "Bosch", Country: "Germany"},
		{Name: "NGK", Country: "Japan"},
		{Name: "Aisin", Country: "Japan"},
		{Name: "555 Japan", Country: "Japan"},
		{Name: "TRW", Country: "Germany"},
		{Name: "Tokico", Country: "Japan"},
		{Name: "Bendix", Country: "Australia"},
		{Name: "Exedy", Country: "Japan"},
		{Name: "PTT Lubricants", Country: "Thailand"},
	}
	for _, br := range allBrands {
		var existing models.Brand
		db.Where("name = ?", br.Name).FirstOrCreate(&existing, br)
	}

	// Ensure comprehensive popular vehicles in Laos (Pickups, SUVs, Sedans, Vans, Trucks, Universal)
	allVehicles := []models.Vehicle{
		{Make: "ທົ່ວໄປ", Model: "ໃຊ້ໄດ້ທຸກລຸ້ນ (Universal)", YearFrom: 2000, YearTo: 2026, Engine: "All"},
		{Make: "Toyota", Model: "Hilux Revo", YearFrom: 2015, YearTo: 2026, Engine: "2.4L / 2.8L Diesel"},
		{Make: "Toyota", Model: "Hilux Vigo", YearFrom: 2005, YearTo: 2015, Engine: "2.5L / 3.0L Diesel"},
		{Make: "Toyota", Model: "Fortuner", YearFrom: 2015, YearTo: 2026, Engine: "2.4L / 2.8L Diesel"},
		{Make: "Toyota", Model: "Land Cruiser / Prado", YearFrom: 2010, YearTo: 2026, Engine: "2.8L / 3.3L / 4.5L"},
		{Make: "Toyota", Model: "Vios / Yaris", YearFrom: 2013, YearTo: 2026, Engine: "1.2L / 1.5L"},
		{Make: "Toyota", Model: "Camry / Altis", YearFrom: 2012, YearTo: 2026, Engine: "1.8L / 2.0L / 2.5L"},
		{Make: "Toyota", Model: "Hiace (ລົດຕູ້)", YearFrom: 2005, YearTo: 2026, Engine: "2.5L / 2.8L / 3.0L"},
		{Make: "Isuzu", Model: "D-Max", YearFrom: 2012, YearTo: 2026, Engine: "1.9L / 3.0L Ddi"},
		{Make: "Isuzu", Model: "MU-X", YearFrom: 2014, YearTo: 2026, Engine: "1.9L / 3.0L Ddi"},
		{Make: "Ford", Model: "Ranger", YearFrom: 2012, YearTo: 2026, Engine: "2.0L / 2.2L / 3.2L"},
		{Make: "Ford", Model: "Everest", YearFrom: 2015, YearTo: 2026, Engine: "2.0L / 2.2L / 3.2L"},
		{Make: "Mitsubishi", Model: "Triton", YearFrom: 2015, YearTo: 2026, Engine: "2.4L / 2.5L MIVEC"},
		{Make: "Mitsubishi", Model: "Pajero Sport", YearFrom: 2015, YearTo: 2026, Engine: "2.4L MIVEC"},
		{Make: "Mitsubishi", Model: "Xpander", YearFrom: 2018, YearTo: 2026, Engine: "1.5L"},
		{Make: "Hyundai", Model: "Porter II (ລົດບັນທຸກນ້ອຍ)", YearFrom: 2008, YearTo: 2026, Engine: "2.5L CRDi"},
		{Make: "Hyundai", Model: "H-1 / Staria", YearFrom: 2010, YearTo: 2026, Engine: "2.2L / 2.5L"},
		{Make: "Kia", Model: "Bongo III (ລົດບັນທຸກນ້ອຍ)", YearFrom: 2008, YearTo: 2026, Engine: "2.5L / 2.9L CRDi"},
		{Make: "Honda", Model: "Civic", YearFrom: 2016, YearTo: 2026, Engine: "1.5L Turbo / 1.8L"},
		{Make: "Honda", Model: "CR-V / City", YearFrom: 2014, YearTo: 2026, Engine: "1.5L / 2.0L"},
		{Make: "Nissan", Model: "Navara", YearFrom: 2014, YearTo: 2026, Engine: "2.3L / 2.5L"},
		{Make: "Mazda", Model: "BT-50 / CX-5", YearFrom: 2013, YearTo: 2026, Engine: "2.0L / 2.2L / 3.0L"},
		{Make: "Hino / Fuso", Model: "ລົດບັນທຸກ 6 ລໍ້ / 10 ລໍ້", YearFrom: 2005, YearTo: 2026, Engine: "Diesel Heavy Duty"},
	}
	for _, veh := range allVehicles {
		var existing models.Vehicle
		db.Where("make = ? AND model = ?", veh.Make, veh.Model).FirstOrCreate(&existing, veh)
	}

	var unitCount int64
	db.Model(&models.Unit{}).Count(&unitCount)
	if unitCount == 0 {
		units := []models.Unit{
			{Name: "ອັນ"},
			{Name: "ຊຸດ"},
			{Name: "ຄູ່"},
			{Name: "ແກລອນ"},
			{Name: "ໜ່ວຍ"},
			{Name: "ກ່ອງ"},
			{Name: "ເສັ້ນ"},
		}
		db.Create(&units)
	}

	// Ensure 15+ additional popular auto parts across all categories (total 20+ items)
	catByName := func(name string) *uint {
		var c models.Category
		if err := db.Where("name = ?", name).First(&c).Error; err == nil {
			return &c.ID
		}
		return nil
	}
	brandByName := func(name string) *uint {
		var b models.Brand
		if err := db.Where("name = ?", name).First(&b).Error; err == nil {
			return &b.ID
		}
		return nil
	}
	vehByModel := func(modelNames ...string) []models.Vehicle {
		var list []models.Vehicle
		if len(modelNames) > 0 {
			db.Where("model IN ?", modelNames).Find(&list)
		}
		return list
	}

	extraParts := []models.Part{
		{
			SKU: "BRK-DMAX-006", OEMNumber: "8-98119272-0", Barcode: "885000100006",
			Name: "ຜ້າເບຣກໜ້າ Isuzu D-Max / MU-X (Bendix)",
			CategoryID: catByName("ລະບົບເບຣກ"), BrandID: brandByName("Bendix"),
			Unit: "ຊຸດ", RackLocation: "A-01-02",
			CostPrice: 280000, RetailPrice: 390000, WholesalePrice: 340000,
			StockQty: 14, MinStock: 5, ImageURL: "/images/parts/brake-pads.jpg", IsActive: true,
			Vehicles: vehByModel("D-Max", "MU-X"),
		},
		{
			SKU: "BRK-RNG-007", OEMNumber: "AB31-2K021-AC", Barcode: "885000100007",
			Name: "ຜ້າເບຣກໜ້າ Ford Ranger / Everest (TRW)",
			CategoryID: catByName("ລະບົບເບຣກ"), BrandID: brandByName("TRW"),
			Unit: "ຊຸດ", RackLocation: "A-01-03",
			CostPrice: 350000, RetailPrice: 480000, WholesalePrice: 420000,
			StockQty: 10, MinStock: 4, ImageURL: "/images/parts/brake-pads.jpg", IsActive: true,
			Vehicles: vehByModel("Ranger", "Everest"),
		},
		{
			SKU: "FLT-AIR-008", OEMNumber: "17801-0L040", Barcode: "885000100008",
			Name: "ໄສ້ກອງອາກາດ Toyota Hilux Revo / Fortuner",
			CategoryID: catByName("ໄສ້ກອງທຸກຊະນິດ"), BrandID: brandByName("Toyota Genuine"),
			Unit: "ອັນ", RackLocation: "B-01-01",
			CostPrice: 120000, RetailPrice: 190000, WholesalePrice: 160000,
			StockQty: 26, MinStock: 6, ImageURL: "/images/parts/air-filter.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Fortuner"),
		},
		{
			SKU: "FLT-CAB-009", OEMNumber: "87139-0K060", Barcode: "885000100009",
			Name: "ໄສ້ກອງແອ Denso (Revo / Fortuner / Vios / Camry)",
			CategoryID: catByName("ລະບົບແອລົດ"), BrandID: brandByName("Denso"),
			Unit: "ອັນ", RackLocation: "B-01-03",
			CostPrice: 85000, RetailPrice: 145000, WholesalePrice: 115000,
			StockQty: 32, MinStock: 8, ImageURL: "/images/parts/air-filter.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Fortuner", "Vios / Yaris", "Camry / Altis"),
		},
		{
			SKU: "FLT-ISZ-010", OEMNumber: "8-98165071-0", Barcode: "885000100010",
			Name: "ໄສ້ກອງນ້ຳມັນເຄື່ອງ Isuzu D-Max 1.9 / 3.0 Ddi",
			CategoryID: catByName("ໄສ້ກອງທຸກຊະນິດ"), BrandID: brandByName("Denso"),
			Unit: "ອັນ", RackLocation: "B-02-02",
			CostPrice: 70000, RetailPrice: 120000, WholesalePrice: 95000,
			StockQty: 38, MinStock: 10, ImageURL: "/images/parts/oil-filter.jpg", IsActive: true,
			Vehicles: vehByModel("D-Max", "MU-X"),
		},
		{
			SKU: "SPK-NGK-011", OEMNumber: "ILZKAR7B11", Barcode: "885000100011",
			Name: "ຫົວທຽນ NGK Iridium IX (ຊຸດ 4 ຫົວ - Civic / Vios / City)",
			CategoryID: catByName("ລະບົບໄຟຟ້າ & ແບັດເຕີຣີ"), BrandID: brandByName("NGK"),
			Unit: "ຊຸດ", RackLocation: "E-02-01",
			CostPrice: 260000, RetailPrice: 380000, WholesalePrice: 320000,
			StockQty: 20, MinStock: 5, ImageURL: "/images/parts/spark-plug.svg", IsActive: true,
			Vehicles: vehByModel("Civic", "Vios / Yaris", "CR-V / City"),
		},
		{
			SKU: "BLT-TOY-012", OEMNumber: "90916-02708", Barcode: "885000100012",
			Name: "ສາຍພານໜ້າເຄື່ອງ Toyota Revo / Fortuner (7PK2120)",
			CategoryID: catByName("ລະບົບເຄື່ອງຈັກ"), BrandID: brandByName("Toyota Genuine"),
			Unit: "ເສັ້ນ", RackLocation: "A-03-01",
			CostPrice: 185000, RetailPrice: 280000, WholesalePrice: 235000,
			StockQty: 15, MinStock: 5, ImageURL: "/images/parts/timing-belt.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Fortuner"),
		},
		{
			SKU: "BLT-VIGO-013", OEMNumber: "13568-39016", Barcode: "885000100013",
			Name: "ຊຸດສາຍພານໄທມິ້ງ Toyota Vigo / Hiace (1KD / 2KD)",
			CategoryID: catByName("ລະບົບເຄື່ອງຈັກ"), BrandID: brandByName("Aisin"),
			Unit: "ຊຸດ", RackLocation: "A-03-02",
			CostPrice: 490000, RetailPrice: 680000, WholesalePrice: 590000,
			StockQty: 9, MinStock: 3, ImageURL: "/images/parts/timing-belt.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Vigo", "Hiace (ລົດຕູ້)"),
		},
		{
			SKU: "CLT-AIS-014", OEMNumber: "DT-124V", Barcode: "885000100014",
			Name: "ແຜ່ນຄຣັດ + ຫວີຄຣັດ Aisin (Toyota Vigo / Revo 2.4)",
			CategoryID: catByName("ລະບົບສົ່ງກຳລັງ & ເກຍ"), BrandID: brandByName("Aisin"),
			Unit: "ຊຸດ", RackLocation: "C-02-01",
			CostPrice: 1450000, RetailPrice: 1890000, WholesalePrice: 1680000,
			StockQty: 6, MinStock: 2, ImageURL: "/images/parts/clutch-kit.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Vigo", "Hilux Revo"),
		},
		{
			SKU: "CLT-EXE-015", OEMNumber: "ISD136U", Barcode: "885000100015",
			Name: "ຊຸດຄຣັດ Exedy (Isuzu D-Max / Hyundai Porter II)",
			CategoryID: catByName("ລະບົບສົ່ງກຳລັງ & ເກຍ"), BrandID: brandByName("Exedy"),
			Unit: "ຊຸດ", RackLocation: "C-02-02",
			CostPrice: 1320000, RetailPrice: 1750000, WholesalePrice: 1550000,
			StockQty: 5, MinStock: 2, ImageURL: "/images/parts/clutch-kit.svg", IsActive: true,
			Vehicles: vehByModel("D-Max", "Porter II (ລົດບັນທຸກນ້ອຍ)"),
		},
		{
			SKU: "SUS-TOK-016", OEMNumber: "U3785", Barcode: "885000100016",
			Name: "ໂຊ໊ກອັບຫຼັງ Tokico (Toyota Hilux Revo / Vigo)",
			CategoryID: catByName("ຊ່ວງລ່າງ & ບັງຄັບລ້ຽວ"), BrandID: brandByName("Tokico"),
			Unit: "ຄູ່", RackLocation: "C-01-03",
			CostPrice: 720000, RetailPrice: 980000, WholesalePrice: 860000,
			StockQty: 12, MinStock: 4, ImageURL: "/images/parts/shock-absorber.jpg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Hilux Vigo"),
		},
		{
			SKU: "SUS-555-017", OEMNumber: "SB-T222", Barcode: "885000100017",
			Name: "ລູກໝາກປີກນົກລຸ່ມ 555 Japan (Revo / Fortuner)",
			CategoryID: catByName("ຊ່ວງລ່າງ & ບັງຄັບລ້ຽວ"), BrandID: brandByName("555 Japan"),
			Unit: "ຄູ່", RackLocation: "C-03-01",
			CostPrice: 380000, RetailPrice: 540000, WholesalePrice: 460000,
			StockQty: 16, MinStock: 4, ImageURL: "/images/parts/shock-absorber.jpg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Fortuner"),
		},
		{
			SKU: "LGT-REV-018", OEMNumber: "81110-0K690", Barcode: "885000100018",
			Name: "ໂຄມໄຟໜ້າ LED Projector Toyota Hilux Revo (ຂ້າງຂວາ)",
			CategoryID: catByName("ຕົວຖັງ & ໄຟສ່ອງສະຫວ່າງ"), BrandID: brandByName("Toyota Genuine"),
			Unit: "ໜ່ວຍ", RackLocation: "F-01-01",
			CostPrice: 1850000, RetailPrice: 2450000, WholesalePrice: 2150000,
			StockQty: 4, MinStock: 2, ImageURL: "/images/parts/headlight.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo"),
		},
		{
			SKU: "OIL-PTT-019", OEMNumber: "PTT-5W30-4L", Barcode: "885000100019",
			Name: "ນ້ຳມັນເຄື່ອງເບນຊິນສັງເຄາະ 100% PTT Performa 5W-30 (4L)",
			CategoryID: catByName("ນ້ຳມັນເຄື່ອງ & ເຄມີພັນ"), BrandID: brandByName("PTT Lubricants"),
			Unit: "ແກລອນ", RackLocation: "D-01-02",
			CostPrice: 340000, RetailPrice: 460000, WholesalePrice: 400000,
			StockQty: 28, MinStock: 6, ImageURL: "/images/parts/engine-oil.svg", IsActive: true,
			Vehicles: vehByModel("ໃຊ້ໄດ້ທຸກລຸ້ນ (Universal)", "Civic", "Vios / Yaris", "CR-V / City"),
		},
		{
			SKU: "OIL-ATF-020", OEMNumber: "08886-80807", Barcode: "885000100020",
			Name: "ນ້ຳມັນເກຍອໍໂຕ້ Toyota ATF WS (4 ລິດ)",
			CategoryID: catByName("ນ້ຳມັນເຄື່ອງ & ເຄມີພັນ"), BrandID: brandByName("Toyota Genuine"),
			Unit: "ແກລອນ", RackLocation: "D-01-03",
			CostPrice: 390000, RetailPrice: 520000, WholesalePrice: 460000,
			StockQty: 19, MinStock: 5, ImageURL: "/images/parts/engine-oil.svg", IsActive: true,
			Vehicles: vehByModel("Hilux Revo", "Fortuner", "Camry / Altis", "Vios / Yaris"),
		},
	}

	for _, p := range extraParts {
		var existing models.Part
		if err := db.Where("sku = ?", p.SKU).First(&existing).Error; err != nil {
			db.Create(&p)
		}
	}

	// Replace legacy garage seed name with normal customer name & backfill unique 4-digit codes
	db.Model(&models.Customer{}).
		Where("name = ?", "ອູ່ສ້ອມແປງລົດ ຊ່າງຄຳ").
		Updates(map[string]any{"name": "ທ້າວ ຄຳພັນ", "type": "retail"})

	var existingCusts []models.Customer
	db.Order("id ASC").Find(&existingCusts)
	usedCodes := map[string]bool{}
	for _, c := range existingCusts {
		if len(c.Code) == 4 {
			usedCodes[c.Code] = true
		}
	}
	nextNum := 1001
	for _, c := range existingCusts {
		if len(c.Code) != 4 {
			for usedCodes[fmt.Sprintf("%04d", nextNum)] {
				nextNum++
			}
			code := fmt.Sprintf("%04d", nextNum)
			usedCodes[code] = true
			db.Model(&models.Customer{}).Where("id = ?", c.ID).Update("code", code)
		}
		// Backfill initial 1% loyalty points for existing customers with past purchases
		if c.LoyaltyPoints == 0 {
			var spent float64
			db.Model(&models.Sale{}).
				Where("customer_id = ? AND status != ?", c.ID, "cancelled").
				Select("COALESCE(SUM(total_amount), 0)").Scan(&spent)
			if spent > 0 {
				db.Model(&models.Customer{}).Where("id = ?", c.ID).Update("loyalty_points", float64(int(spent*0.01)))
			}
		}
	}

	return nil
}
