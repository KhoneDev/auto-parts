# Flyway Database Migrations (`server/db/migrations`)

ໂຄງສ້າງການຈັດການ Database ແບບ **Flyway Versioned Migrations** (`V<version>__<description>.sql`) ເພື່ອໃຫ້ການແກ້ໄຂຕາຕະລາງໃນອະນາຄົດເປັນລະບຽບ, ກວດສອບຍ້ອນຫຼັງໄດ້ ແລະ ບໍ່ທັບຂໍ້ມູນເກົ່າ.

## ລາຍການ Migration ປັດຈຸບັນ

| Version | ໄຟລ໌ | ລາຍລະອຽດ |
| :--- | :--- | :--- |
| `V1` | `V1__init_auth_and_master_data.sql` | `app_state`, `users`, `categories`, `units`, `brands`, `vehicles` |
| `V2` | `V2__create_parts_and_pricing.sql` | `parts`, `part_vehicles`, `price_histories` |
| `V3` | `V3__create_purchasing_and_suppliers.sql` | `suppliers`, `purchase_orders`, `purchase_order_items` |
| `V4` | `V4__create_customers_and_sales.sql` | `customers`, `sales`, `sale_items` |
| `V5` | `V5__create_stock_movements_and_indexes.sql` | `stock_movements` + Indexes ທັງໝົດ |
| `V6` | `V6__configure_storage_and_rls.sql` | Supabase Storage Bucket (`part-images`) + Enable RLS |

## ກົດເກນເວລາເພີ່ມຟີເຈີໃໝ່ໃນອະນາຄົດ
1. **ຫ້າມແກ້ໄຂໄຟລ໌ `V1`–`V6` ທີ່ລັນໄປແລ້ວ** (Immutable)
2. ສ້າງໄຟລ໌ໃໝ່ຕໍ່ເລກລຳດັບ ເຊັ່ນ `V7__add_part_warranty.sql` (ໃຊ້ underscore 2 ໂຕ `__` ຂັ້ນລະຫວ່າງເລກ Version ກັບຊື່)
3. ລັນດ້ວຍ Flyway CLI:
   ```powershell
   $env:FLYWAY_URL="jdbc:postgresql://aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require"
   $env:FLYWAY_USER="postgres.nzwleuiffalqlheoxxlo"
   $env:FLYWAY_PASSWORD="ລະຫັດຜ່ານ_DB_Supabase"
   flyway -configFiles=flyway.conf migrate
   ```
   *(ຫຼື ກັອບໄຟລ໌ `V7__...sql` ໄປລັນໃນ Supabase SQL Editor ໂດຍກົງ)*
