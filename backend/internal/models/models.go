package models

import "time"

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Name         string    `gorm:"size:120;not null" json:"name"`
	Username     string    `gorm:"size:60;uniqueIndex;not null" json:"username"`
	PasswordHash string    `gorm:"size:255;not null" json:"-"`
	Role         string    `gorm:"size:20;not null;default:cashier" json:"role"` // admin | cashier | stock
	IsActive     bool      `gorm:"not null;default:true" json:"is_active"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Category struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:120;uniqueIndex;not null" json:"name"`
	Description string    `gorm:"size:255" json:"description"`
	CreatedAt   time.Time `json:"created_at"`
}

type Unit struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:60;uniqueIndex;not null" json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

type Brand struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:120;uniqueIndex;not null" json:"name"`
	Country   string    `gorm:"size:80" json:"country"`
	CreatedAt time.Time `json:"created_at"`
}

type Vehicle struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Make      string    `gorm:"size:80;not null;index" json:"make"`
	Model     string    `gorm:"size:120;not null;index" json:"model"`
	YearFrom  int       `gorm:"not null" json:"year_from"`
	YearTo    int       `gorm:"not null" json:"year_to"`
	Engine    string    `gorm:"size:80" json:"engine"`
	CreatedAt time.Time `json:"created_at"`
}

type Part struct {
	ID             uint       `gorm:"primaryKey" json:"id"`
	SKU            string     `gorm:"size:60;uniqueIndex;not null" json:"sku"`
	OEMNumber      string     `gorm:"size:100;index" json:"oem_number"`
	Barcode        string     `gorm:"size:100;index" json:"barcode"`
	Name           string     `gorm:"size:200;not null;index" json:"name"`
	CategoryID     *uint      `gorm:"index" json:"category_id"`
	Category       *Category  `json:"category,omitempty"`
	BrandID        *uint      `gorm:"index" json:"brand_id"`
	Brand          *Brand     `json:"brand,omitempty"`
	Unit           string     `gorm:"size:40;not null;default:ອັນ" json:"unit"`
	RackLocation   string     `gorm:"size:60" json:"rack_location"`
	Currency       string     `gorm:"size:10;not null;default:LAK" json:"currency"` // LAK | THB
	CostPrice      float64    `gorm:"type:numeric(14,2);not null;default:0" json:"cost_price"`
	RetailPrice    float64    `gorm:"type:numeric(14,2);not null;default:0" json:"retail_price"`
	WholesalePrice float64    `gorm:"type:numeric(14,2);not null;default:0" json:"wholesale_price"`
	StockQty       int        `gorm:"not null;default:0" json:"stock_qty"`
	MinStock       int        `gorm:"not null;default:5" json:"min_stock"`
	ImageURL       string     `gorm:"size:500" json:"image_url"`
	IsActive       bool       `gorm:"not null;default:true" json:"is_active"`
	Vehicles       []Vehicle  `gorm:"many2many:part_vehicle_compatibilities;" json:"vehicles,omitempty"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

type PriceHistory struct {
	ID                uint      `gorm:"primaryKey" json:"id"`
	PartID            uint      `gorm:"not null;index" json:"part_id"`
	Part              *Part     `json:"part,omitempty"`
	UserID            uint      `gorm:"not null" json:"user_id"`
	User              *User     `json:"user,omitempty"`
	OldCostPrice      float64   `gorm:"type:numeric(14,2);not null" json:"old_cost_price"`
	NewCostPrice      float64   `gorm:"type:numeric(14,2);not null" json:"new_cost_price"`
	OldRetailPrice    float64   `gorm:"type:numeric(14,2);not null" json:"old_retail_price"`
	NewRetailPrice    float64   `gorm:"type:numeric(14,2);not null" json:"new_retail_price"`
	OldWholesalePrice float64   `gorm:"type:numeric(14,2);not null" json:"old_wholesale_price"`
	NewWholesalePrice float64   `gorm:"type:numeric(14,2);not null" json:"new_wholesale_price"`
	Reason            string    `gorm:"size:120;not null" json:"reason"`
	CreatedAt         time.Time `json:"created_at"`
}

type Supplier struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:160;not null" json:"name"`
	ContactName string    `gorm:"size:120" json:"contact_name"`
	Phone       string    `gorm:"size:50" json:"phone"`
	Address     string    `gorm:"size:255" json:"address"`
	CreatedAt   time.Time `json:"created_at"`
}

type PurchaseOrder struct {
	ID                uint                `gorm:"primaryKey" json:"id"`
	PONumber          string              `gorm:"size:50;uniqueIndex;not null" json:"po_number"`
	SupplierInvoiceNo string              `gorm:"size:80" json:"supplier_invoice_no"`
	SupplierID        uint                `gorm:"not null;index" json:"supplier_id"`
	Supplier          *Supplier           `json:"supplier,omitempty"`
	UserID            uint                `gorm:"not null" json:"user_id"`
	User              *User               `json:"user,omitempty"`
	Subtotal          float64             `gorm:"type:numeric(14,2);not null;default:0" json:"subtotal"`
	ShippingCost      float64             `gorm:"type:numeric(14,2);not null;default:0" json:"shipping_cost"`
	Discount          float64             `gorm:"type:numeric(14,2);not null;default:0" json:"discount"`
	TotalAmount       float64             `gorm:"type:numeric(14,2);not null;default:0" json:"total_amount"`
	PaymentMethod     string              `gorm:"size:20;not null;default:cash" json:"payment_method"` // cash | transfer | credit
	Currency          string              `gorm:"size:10;not null;default:LAK" json:"currency"`        // LAK | THB
	ExchangeRate      float64             `gorm:"type:numeric(14,2);not null;default:1" json:"exchange_rate"`
	PaymentStatus     string              `gorm:"size:20;not null;default:paid" json:"payment_status"` // unpaid | partial | paid
	Status            string              `gorm:"size:20;not null;default:draft" json:"status"`       // draft | ordered | received | cancelled
	Note              string              `gorm:"size:500" json:"note"`
	Items             []PurchaseOrderItem `gorm:"foreignKey:PurchaseOrderID" json:"items,omitempty"`
	OrderedAt         time.Time           `json:"ordered_at"`
	ReceivedAt        *time.Time          `json:"received_at"`
	CreatedAt         time.Time           `json:"created_at"`
}

type PurchaseOrderItem struct {
	ID              uint    `gorm:"primaryKey" json:"id"`
	PurchaseOrderID uint    `gorm:"not null;index" json:"purchase_order_id"`
	PartID          uint    `gorm:"not null;index" json:"part_id"`
	Part            *Part   `json:"part,omitempty"`
	Qty             int     `gorm:"not null" json:"qty"`
	UnitCost        float64 `gorm:"type:numeric(14,2);not null" json:"unit_cost"`
	RetailPrice     float64 `gorm:"type:numeric(14,2);not null;default:0" json:"retail_price"`
	WholesalePrice  float64 `gorm:"type:numeric(14,2);not null;default:0" json:"wholesale_price"`
	Subtotal        float64 `gorm:"type:numeric(14,2);not null" json:"subtotal"`
}

type Customer struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	Code          string    `gorm:"size:10;uniqueIndex" json:"code"`
	Name          string    `gorm:"size:160;not null" json:"name"`
	Phone         string    `gorm:"size:50" json:"phone"`
	Address       string    `gorm:"size:255" json:"address"`
	Type          string    `gorm:"size:20;not null;default:retail" json:"type"` // retail | garage
	CreditLimit   float64   `gorm:"type:numeric(14,2);not null;default:0" json:"credit_limit"`
	CreditBalance float64   `gorm:"type:numeric(14,2);not null;default:0" json:"credit_balance"`
	LoyaltyPoints float64   `gorm:"type:numeric(14,2);not null;default:0" json:"loyalty_points"`
	CreatedAt     time.Time `json:"created_at"`
}

type Sale struct {
	ID            uint       `gorm:"primaryKey" json:"id"`
	InvoiceNo     string     `gorm:"size:50;uniqueIndex;not null" json:"invoice_no"`
	CustomerID    *uint      `gorm:"index" json:"customer_id"`
	Customer      *Customer  `json:"customer,omitempty"`
	UserID        uint       `gorm:"not null" json:"user_id"`
	User          *User      `json:"user,omitempty"`
	Subtotal      float64    `gorm:"type:numeric(14,2);not null;default:0" json:"subtotal"`
	Discount      float64    `gorm:"type:numeric(14,2);not null;default:0" json:"discount"`
	TotalAmount   float64    `gorm:"type:numeric(14,2);not null;default:0" json:"total_amount"`
	TotalLAK      float64    `gorm:"type:numeric(14,2);not null;default:0" json:"total_lak"`
	TotalTHB      float64    `gorm:"type:numeric(14,2);not null;default:0" json:"total_thb"`
	PaidAmount    float64    `gorm:"type:numeric(14,2);not null;default:0" json:"paid_amount"`
	PaymentMethod string     `gorm:"size:20;not null;default:cash" json:"payment_method"` // cash | transfer | credit
	Currency      string     `gorm:"size:10;not null;default:LAK" json:"currency"`        // LAK | THB | MIXED
	ExchangeRate  float64    `gorm:"type:numeric(14,2);not null;default:1" json:"exchange_rate"`
	Status        string     `gorm:"size:20;not null;default:paid" json:"status"`         // paid | partial | unpaid | cancelled
	Note          string     `gorm:"size:500" json:"note"`
	Items         []SaleItem `gorm:"foreignKey:SaleID" json:"items,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
}

type SaleItem struct {
	ID        uint    `gorm:"primaryKey" json:"id"`
	SaleID    uint    `gorm:"not null;index" json:"sale_id"`
	PartID    uint    `gorm:"not null;index" json:"part_id"`
	Part      *Part   `json:"part,omitempty"`
	Qty       int     `gorm:"not null" json:"qty"`
	Currency  string  `gorm:"size:10;not null;default:LAK" json:"currency"` // LAK | THB
	UnitPrice float64 `gorm:"type:numeric(14,2);not null" json:"unit_price"`
	CostPrice float64 `gorm:"type:numeric(14,2);not null" json:"cost_price"`
	Discount  float64 `gorm:"type:numeric(14,2);not null;default:0" json:"discount"`
	Subtotal  float64 `gorm:"type:numeric(14,2);not null" json:"subtotal"`
}

type StockMovement struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	PartID        uint      `gorm:"not null;index" json:"part_id"`
	Part          *Part     `json:"part,omitempty"`
	UserID        uint      `gorm:"not null" json:"user_id"`
	User          *User     `json:"user,omitempty"`
	Type          string    `gorm:"size:20;not null" json:"type"` // in | out | adjust | return
	QtyChange     int       `gorm:"not null" json:"qty_change"`
	QtyBefore     int       `gorm:"not null" json:"qty_before"`
	QtyAfter      int       `gorm:"not null" json:"qty_after"`
	ReferenceType string    `gorm:"size:30" json:"reference_type"` // sale | po | manual
	ReferenceID   *uint     `json:"reference_id"`
	Note          string    `gorm:"size:255" json:"note"`
	CreatedAt     time.Time `json:"created_at"`
}
