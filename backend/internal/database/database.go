package database

import (
	"fmt"
	"log"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"auto-parts-backend/internal/models"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func sanitizeDatabaseURL(raw string) string {
	raw = strings.TrimSpace(raw)
	raw = strings.Trim(raw, `"'`)
	if _, err := url.Parse(raw); err == nil {
		return raw
	}

	schemeIdx := strings.Index(raw, "://")
	if schemeIdx == -1 {
		return raw
	}
	scheme := raw[:schemeIdx]
	rest := raw[schemeIdx+3:]

	authority := rest
	pathAndQuery := ""
	if slashIdx := strings.Index(rest, "/"); slashIdx != -1 {
		authority = rest[:slashIdx]
		pathAndQuery = rest[slashIdx:]
	}

	lastAt := strings.LastIndex(authority, "@")
	if lastAt == -1 {
		return raw
	}
	userinfo := authority[:lastAt]
	hostPort := authority[lastAt+1:]

	colonIdx := strings.Index(userinfo, ":")
	if colonIdx == -1 {
		return raw
	}
	user := userinfo[:colonIdx]
	pass := userinfo[colonIdx+1:]

	return fmt.Sprintf("%s://%s@%s%s", scheme, url.UserPassword(user, pass).String(), hostPort, pathAndQuery)
}

func Connect(databaseURL string) (*gorm.DB, error) {
	gormCfg := &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	}

	var db *gorm.DB
	var err error

	if strings.TrimSpace(databaseURL) != "" {
		dsn := sanitizeDatabaseURL(databaseURL)
		// PreferSimpleProtocol: true is required for Supabase PgBouncer / Transaction Pooler
		db, err = gorm.Open(postgres.New(postgres.Config{
			DSN:                  dsn,
			PreferSimpleProtocol: true,
		}), gormCfg)
		if err == nil {
			if err := AutoMigrate(db); err != nil {
				return nil, err
			}
			log.Println("Connected to Supabase PostgreSQL & migrations completed")
			return db, nil
		}
		log.Printf("WARNING: Supabase PostgreSQL connection failed (%v). Falling back to local SQLite (./data/autoparts.db) so you can use the app immediately.", err)
	} else {
		log.Println("DATABASE_URL not set. Using local SQLite (./data/autoparts.db).")
	}

	if mkErr := os.MkdirAll("data", 0o755); mkErr != nil {
		return nil, mkErr
	}
	sqlitePath := filepath.Join("data", "autoparts.db")
	db, err = gorm.Open(sqlite.Open(sqlitePath), gormCfg)
	if err != nil {
		return nil, fmt.Errorf("failed to open local SQLite fallback: %w", err)
	}

	if err := AutoMigrate(db); err != nil {
		return nil, err
	}

	log.Printf("Connected to local SQLite (%s) & migrations completed", sqlitePath)
	return db, nil
}

func AutoMigrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&models.User{},
		&models.Category{},
		&models.Unit{},
		&models.Brand{},
		&models.Vehicle{},
		&models.Part{},
		&models.PriceHistory{},
		&models.Supplier{},
		&models.PurchaseOrder{},
		&models.PurchaseOrderItem{},
		&models.Customer{},
		&models.Sale{},
		&models.SaleItem{},
		&models.StockMovement{},
	)
}
