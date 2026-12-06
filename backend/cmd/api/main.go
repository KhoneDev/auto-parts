package main

import (
	"log"

	"auto-parts-backend/internal/config"
	"auto-parts-backend/internal/database"
	"auto-parts-backend/internal/handlers"
	"auto-parts-backend/internal/middleware"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

func main() {
	cfg := config.Load()

	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Database connection error: %v", err)
	}

	if err := database.Seed(db); err != nil {
		log.Printf("Seed warning: %v", err)
	}

	app := fiber.New(fiber.Config{
		AppName: "Auto Parts Inventory API v1",
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.CORSOrigins,
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
	}))

	app.Static("/uploads", "./uploads")

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok", "service": "auto-parts-backend"})
	})

	authHandler := &handlers.AuthHandler{DB: db, JWTSecret: cfg.JWTSecret}
	dashboardHandler := &handlers.DashboardHandler{DB: db}
	partHandler := &handlers.PartHandler{DB: db}
	purchaseHandler := &handlers.PurchaseHandler{DB: db}
	saleHandler := &handlers.SaleHandler{DB: db}
	stockHandler := &handlers.StockHandler{DB: db}
	masterHandler := &handlers.MasterHandler{DB: db}
	reportHandler := &handlers.ReportHandler{DB: db}
	uploadHandler := &handlers.UploadHandler{UploadDir: "./uploads"}

	api := app.Group("/api/v1")

	// Public Auth
	api.Post("/auth/login", authHandler.Login)

	// Protected Routes
	protected := api.Group("", middleware.AuthRequired(cfg.JWTSecret))
	protected.Get("/auth/me", authHandler.Me)
	protected.Get("/dashboard/summary", dashboardHandler.Summary)

	// Parts & Pricing
	protected.Get("/parts", partHandler.List)
	protected.Get("/parts/:id", partHandler.Get)
	protected.Post("/parts", middleware.RequireRoles("admin", "stock"), partHandler.Create)
	protected.Put("/parts/:id", middleware.RequireRoles("admin", "stock"), partHandler.Update)
	protected.Patch("/parts/:id/prices", middleware.RequireRoles("admin"), partHandler.UpdatePrices)
	protected.Get("/parts/:id/price-history", middleware.RequireRoles("admin"), partHandler.PriceHistory)
	protected.Delete("/parts/:id", middleware.RequireRoles("admin"), partHandler.Delete)

	// Purchases (ຊື້ເຂົ້າຮ້ານ)
	protected.Get("/purchases", middleware.RequireRoles("admin", "stock"), purchaseHandler.List)
	protected.Post("/purchases", middleware.RequireRoles("admin", "stock"), purchaseHandler.Create)
	protected.Post("/purchases/:id/receive", middleware.RequireRoles("admin", "stock"), purchaseHandler.Receive)
	protected.Patch("/purchases/:id/cancel", middleware.RequireRoles("admin"), purchaseHandler.Cancel)

	// Sales (POS)
	protected.Get("/sales", middleware.RequireRoles("admin", "cashier"), saleHandler.List)
	protected.Get("/sales/:id", middleware.RequireRoles("admin", "cashier"), saleHandler.Get)
	protected.Post("/sales", middleware.RequireRoles("admin", "cashier"), saleHandler.Create)
	protected.Patch("/sales/:id/cancel", middleware.RequireRoles("admin", "cashier"), saleHandler.Cancel)

	// Stock Movements
	protected.Get("/stock/movements", middleware.RequireRoles("admin", "stock"), stockHandler.Movements)
	protected.Post("/stock/adjust", middleware.RequireRoles("admin", "stock"), stockHandler.Adjust)

	// Master Data
	protected.Get("/categories", masterHandler.ListCategories)
	protected.Post("/categories", middleware.RequireRoles("admin", "stock"), masterHandler.CreateCategory)
	protected.Delete("/categories/:id", middleware.RequireRoles("admin", "stock"), masterHandler.DeleteCategory)
	protected.Get("/units", masterHandler.ListUnits)
	protected.Post("/units", middleware.RequireRoles("admin", "stock"), masterHandler.CreateUnit)
	protected.Delete("/units/:id", middleware.RequireRoles("admin", "stock"), masterHandler.DeleteUnit)
	protected.Get("/brands", masterHandler.ListBrands)
	protected.Post("/brands", middleware.RequireRoles("admin", "stock"), masterHandler.CreateBrand)
	protected.Delete("/brands/:id", middleware.RequireRoles("admin", "stock"), masterHandler.DeleteBrand)
	protected.Get("/vehicles", masterHandler.ListVehicles)
	protected.Post("/vehicles", middleware.RequireRoles("admin", "stock"), masterHandler.CreateVehicle)
	protected.Get("/suppliers", masterHandler.ListSuppliers)
	protected.Post("/suppliers", middleware.RequireRoles("admin", "stock"), masterHandler.CreateSupplier)
	protected.Get("/customers", masterHandler.ListCustomers)
	protected.Post("/customers", middleware.RequireRoles("admin", "cashier"), masterHandler.CreateCustomer)
	protected.Put("/customers/:id", middleware.RequireRoles("admin", "cashier"), masterHandler.UpdateCustomer)
	protected.Delete("/customers/:id", middleware.RequireRoles("admin"), masterHandler.DeleteCustomer)
	protected.Get("/users", middleware.RequireRoles("admin"), masterHandler.ListUsers)
	protected.Post("/users", middleware.RequireRoles("admin"), masterHandler.CreateUser)
	protected.Put("/users/:id", middleware.RequireRoles("admin"), masterHandler.UpdateUser)
	protected.Delete("/users/:id", middleware.RequireRoles("admin"), masterHandler.DeleteUser)

	// Reports
	protected.Get("/reports/overview", middleware.RequireRoles("admin"), reportHandler.Overview)

	// Upload Part Image
	protected.Post("/upload", middleware.RequireRoles("admin", "stock"), uploadHandler.UploadImage)

	log.Printf("Go Fiber API listening on http://localhost:%s", cfg.Port)
	log.Fatal(app.Listen(":" + cfg.Port))
}
