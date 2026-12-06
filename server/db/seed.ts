import type {
  AppDatabase,
  StoredBrand,
  StoredCategory,
  StoredCustomer,
  StoredPart,
  StoredSupplier,
  StoredUnit,
  StoredUser,
  StoredVehicle
} from '../types/db'
import { hashPassword } from '../utils/auth'

export async function createSeedDatabase(): Promise<AppDatabase> {
  const now = new Date().toISOString()
  const [adminHash, cashierHash, stockHash] = await Promise.all([
    hashPassword('admin123', 'seed_admin'),
    hashPassword('cashier123', 'seed_cashier'),
    hashPassword('stock123', 'seed_stock')
  ])

  const users: StoredUser[] = [
    { id: 1, name: 'ເຈົ້າຂອງຮ້ານ (Admin)', username: 'admin', password_hash: adminHash, role: 'admin', is_active: true, created_at: now },
    { id: 2, name: 'ພະນັກງານຂາຍ (Cashier)', username: 'cashier', password_hash: cashierHash, role: 'cashier', is_active: true, created_at: now },
    { id: 3, name: 'ພະນັກງານຄັງ (Stock)', username: 'stock', password_hash: stockHash, role: 'stock', is_active: true, created_at: now }
  ]

  const categories: StoredCategory[] = [
    { id: 1, name: 'ລະບົບເບຣກ', description: 'ຜ້າເບຣກ, ຈານເບຣກ, ນ້ຳມັນເບຣກ' },
    { id: 2, name: 'ໄສ້ກອງ & ນ້ຳມັນເຄື່ອງ', description: 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ, ໄສ້ກອງອາກາດ, ນ້ຳມັນເຄື່ອງ' },
    { id: 3, name: 'ຊ່ວງລ່າງ & ໂຊ໊ກ', description: 'ໂຊ໊ກອັບ, ລູກໝາກ, ປີກນົກ' },
    { id: 4, name: 'ລະບົບໄຟຟ້າ & ແບັດເຕີຣີ', description: 'ແບັດເຕີຣີ, ຫົວທຽນ, ດອກໄຟໜ້າ' },
    { id: 5, name: 'ເຄື່ອງຈັກ & ສາຍພານ', description: 'ສາຍພານໄທມິ້ງ, ປ້ຳນ້ຳ, ປະເກັນ' },
    { id: 6, name: 'ລະບົບເກຍ & ຄລັດ', description: 'ຊຸດຄລັດ, ລູກປືນຄລັດ, ນ້ຳມັນເກຍ' },
    { id: 7, name: 'ລະບົບລະບາຍຄວາມຮ້ອນ', description: 'ໝໍ້ນ້ຳ, ພັດລົມ, ນ້ຳຢາຫຼໍ່ເຢັນ' },
    { id: 8, name: 'ຕົວຖັງ & ໄຟສ່ອງສະຫວ່າງ', description: 'ໄຟໜ້າ, ໄຟທ້າຍ, ກະຈົກຂ້າງ' },
    { id: 9, name: 'ລະບົບແອລົດ', description: 'ຄອມແອ, ໄສ້ກອງແອ, ນ້ຳຢາແອ' },
    { id: 10, name: 'ລູກປືນ & ຊີລ', description: 'ລູກປືນລໍ້, ຊີລກັນນ້ຳມັນ' },
    { id: 11, name: 'ຢາງ & ອຸປະກອນລໍ້', description: 'ນັອດລໍ້, ວາວລົມ, ຢາງປັດນ້ຳຝົນ' },
    { id: 12, name: 'ອຸປະກອນເສີມ & ເຄມີພັນ', description: 'ສະເປລ້າງເບຣກ, ຈາຣະບີ, ນ້ຳຢາລ້າງຫົວສີດ' }
  ]

  const units: StoredUnit[] = [
    { id: 1, name: 'ອັນ' },
    { id: 2, name: 'ຊຸດ' },
    { id: 3, name: 'ກ່ອງ' },
    { id: 4, name: 'ຄູ່' },
    { id: 5, name: 'ແກລອນ' },
    { id: 6, name: 'ກະປ໋ອງ' },
    { id: 7, name: 'ເສັ້ນ' }
  ]

  const brands: StoredBrand[] = [
    { id: 1, name: 'Toyota Genuine', country: 'Japan' },
    { id: 2, name: 'Denso', country: 'Japan' },
    { id: 3, name: 'Bendix', country: 'Australia' },
    { id: 4, name: 'KYB', country: 'Japan' },
    { id: 5, name: 'NGK', country: 'Japan' },
    { id: 6, name: 'GS Battery', country: 'Japan' },
    { id: 7, name: 'PTT Lubricants', country: 'Thailand' },
    { id: 8, name: 'TRW', country: 'Germany' },
    { id: 9, name: '555 Sankei', country: 'Japan' },
    { id: 10, name: 'Aisin', country: 'Japan' },
    { id: 11, name: 'Gates', country: 'USA' },
    { id: 12, name: 'Bosch', country: 'Germany' },
    { id: 13, name: 'Philips', country: 'Netherlands' },
    { id: 14, name: 'NSK', country: 'Japan' },
    { id: 15, name: 'Exedy', country: 'Japan' }
  ]

  const vehicles: StoredVehicle[] = [
    { id: 1, make: 'Toyota', model: 'Hilux Revo', year_from: 2015, year_to: 2025, engine: '2.4L / 2.8L Diesel' },
    { id: 2, make: 'Toyota', model: 'Hilux Vigo', year_from: 2005, year_to: 2015, engine: '2.5L / 3.0L Diesel' },
    { id: 3, make: 'Toyota', model: 'Fortuner', year_from: 2015, year_to: 2025, engine: '2.4L / 2.8L Diesel' },
    { id: 4, make: 'Toyota', model: 'Vios', year_from: 2013, year_to: 2024, engine: '1.5L Petrol' },
    { id: 5, make: 'Toyota', model: 'Corolla Altis', year_from: 2014, year_to: 2024, engine: '1.6L / 1.8L Petrol' },
    { id: 6, make: 'Toyota', model: 'Camry', year_from: 2012, year_to: 2024, engine: '2.0L / 2.5L Petrol' },
    { id: 7, make: 'Toyota', model: 'Land Cruiser Prado', year_from: 2010, year_to: 2024, engine: '2.8L / 3.0L Diesel' },
    { id: 8, make: 'Toyota', model: 'Hiace', year_from: 2005, year_to: 2024, engine: '2.5L / 2.8L Diesel' },
    { id: 9, make: 'Isuzu', model: 'D-Max', year_from: 2012, year_to: 2025, engine: '1.9L / 3.0L Diesel' },
    { id: 10, make: 'Isuzu', model: 'MU-X', year_from: 2014, year_to: 2025, engine: '1.9L / 3.0L Diesel' },
    { id: 11, make: 'Ford', model: 'Ranger', year_from: 2012, year_to: 2025, engine: '2.0L / 2.2L / 3.2L Diesel' },
    { id: 12, make: 'Ford', model: 'Everest', year_from: 2015, year_to: 2025, engine: '2.0L / 2.2L Diesel' },
    { id: 13, make: 'Mitsubishi', model: 'Triton', year_from: 2015, year_to: 2025, engine: '2.4L Diesel' },
    { id: 14, make: 'Mitsubishi', model: 'Pajero Sport', year_from: 2015, year_to: 2025, engine: '2.4L Diesel' },
    { id: 15, make: 'Honda', model: 'Civic', year_from: 2012, year_to: 2024, engine: '1.5T / 1.8L Petrol' },
    { id: 16, make: 'Honda', model: 'CR-V', year_from: 2013, year_to: 2024, engine: '1.5T / 2.0L Petrol' },
    { id: 17, make: 'Honda', model: 'City', year_from: 2014, year_to: 2024, engine: '1.0T / 1.5L Petrol' },
    { id: 18, make: 'Hyundai', model: 'H-1 / Staria', year_from: 2010, year_to: 2025, engine: '2.2L / 2.5L Diesel' },
    { id: 19, make: 'Hyundai', model: 'Tucson', year_from: 2015, year_to: 2024, engine: '2.0L Petrol/Diesel' },
    { id: 20, make: 'Kia', model: 'K2500 / Bongo', year_from: 2012, year_to: 2024, engine: '2.5L Diesel' },
    { id: 21, make: 'Mazda', model: 'BT-50', year_from: 2012, year_to: 2024, engine: '1.9L / 2.2L / 3.0L Diesel' },
    { id: 22, make: 'Nissan', model: 'Navara', year_from: 2014, year_to: 2024, engine: '2.3L / 2.5L Diesel' },
    { id: 23, make: 'Suzuki', model: 'Swift', year_from: 2012, year_to: 2024, engine: '1.2L Petrol' }
  ]

  const parts: StoredPart[] = [
    { id: 1, sku: 'BRK-REVO-001', oem_number: '04465-0K360', barcode: '8851001000011', name: 'ຜ້າເບຣກໜ້າ Bendix General CT (Hilux Revo / Fortuner)', category_id: 1, brand_id: 3, unit: 'ຊຸດ', rack_location: 'A1-01', currency: 'LAK', cost_price: 260000, retail_price: 380000, wholesale_price: 330000, stock_qty: 24, min_stock: 5, image_url: '/images/parts/brake-pads.jpg', is_active: true, vehicle_ids: [1, 3], updated_at: now },
    { id: 2, sku: 'BRK-DMAX-002', oem_number: '8-98160-061-0', barcode: '8851001000028', name: 'ຜ້າເບຣກໜ້າ TRW (Isuzu D-Max / MU-X)', category_id: 1, brand_id: 8, unit: 'ຊຸດ', rack_location: 'A1-02', currency: 'LAK', cost_price: 240000, retail_price: 350000, wholesale_price: 300000, stock_qty: 18, min_stock: 5, image_url: '/images/parts/brake-pads.jpg', is_active: true, vehicle_ids: [9, 10], updated_at: now },
    { id: 3, sku: 'FLT-OIL-003', oem_number: '90915-YZZD2', barcode: '8851001000035', name: 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ Denso (Vigo / Revo / Fortuner)', category_id: 2, brand_id: 2, unit: 'ອັນ', rack_location: 'B1-01', currency: 'LAK', cost_price: 55000, retail_price: 95000, wholesale_price: 78000, stock_qty: 45, min_stock: 10, image_url: '/images/parts/oil-filter.jpg', is_active: true, vehicle_ids: [1, 2, 3, 8], updated_at: now },
    { id: 4, sku: 'FLT-OIL-004', oem_number: '8-98165-071-0', barcode: '8851001000042', name: 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ (Isuzu D-Max 1.9 Blue Power)', category_id: 2, brand_id: 2, unit: 'ອັນ', rack_location: 'B1-02', currency: 'LAK', cost_price: 60000, retail_price: 105000, wholesale_price: 85000, stock_qty: 32, min_stock: 8, image_url: '/images/parts/oil-filter.jpg', is_active: true, vehicle_ids: [9, 10], updated_at: now },
    { id: 5, sku: 'SHK-KYB-005', oem_number: '341360', barcode: '8851001000059', name: 'ໂຊ໊ກອັບໜ້າ KYB Excel-G (Toyota Hilux Revo)', category_id: 3, brand_id: 4, unit: 'ຄູ່', rack_location: 'C1-01', currency: 'LAK', cost_price: 890000, retail_price: 1250000, wholesale_price: 1080000, stock_qty: 10, min_stock: 3, image_url: '/images/parts/shock-absorber.jpg', is_active: true, vehicle_ids: [1, 3], updated_at: now },
    { id: 6, sku: 'OIL-PTT-006', oem_number: 'PTT-10W30-6L', barcode: '8851001000066', name: 'ນ້ຳມັນເຄື່ອງດີເຊວ PTT Dynamic Commonrail 10W-30 (6+1L)', category_id: 2, brand_id: 7, unit: 'ແກລອນ', rack_location: 'B2-01', currency: 'LAK', cost_price: 420000, retail_price: 560000, wholesale_price: 495000, stock_qty: 30, min_stock: 6, image_url: '/images/parts/engine-oil.svg', is_active: true, vehicle_ids: [1, 2, 9, 11, 13], updated_at: now },
    { id: 7, sku: 'OIL-PTT-007', oem_number: 'PTT-5W30-4L', barcode: '8851001000073', name: 'ນ້ຳມັນເຄື່ອງແບນຊິນ PTT Performa Synthetic 5W-30 (4L)', category_id: 2, brand_id: 7, unit: 'ແກລອນ', rack_location: 'B2-02', currency: 'LAK', cost_price: 360000, retail_price: 490000, wholesale_price: 430000, stock_qty: 20, min_stock: 5, image_url: '/images/parts/engine-oil.svg', is_active: true, vehicle_ids: [4, 5, 15, 17], updated_at: now },
    { id: 8, sku: 'BAT-GS-008', oem_number: 'GS-Q85-LN3', barcode: '8851001000080', name: 'ແບັດເຕີຣີແຫ້ງ GS MFX-80L (75Ah ລົດກະບະ)', category_id: 4, brand_id: 6, unit: 'ອັນ', rack_location: 'D1-01', currency: 'LAK', cost_price: 1250000, retail_price: 1650000, wholesale_price: 1450000, stock_qty: 8, min_stock: 3, image_url: '/images/parts/car-battery.svg', is_active: true, vehicle_ids: [1, 2, 9, 11, 13], updated_at: now },
    { id: 9, sku: 'SPK-NGK-009', oem_number: 'ILZKR7B-11S', barcode: '8851001000097', name: 'ຫົວທຽນ NGK Iridium IX (Vios / Civic / City - 4 ຫົວ)', category_id: 4, brand_id: 5, unit: 'ຊຸດ', rack_location: 'D2-01', currency: 'LAK', cost_price: 220000, retail_price: 340000, wholesale_price: 280000, stock_qty: 22, min_stock: 5, image_url: '/images/parts/spark-plug.svg', is_active: true, vehicle_ids: [4, 5, 15, 17], updated_at: now },
    { id: 10, sku: 'AIR-DNS-010', oem_number: '17801-0L040', barcode: '8851001000103', name: 'ໄສ້ກອງອາກາດ Denso (Hilux Revo / Fortuner)', category_id: 2, brand_id: 2, unit: 'ອັນ', rack_location: 'B1-05', currency: 'LAK', cost_price: 95000, retail_price: 155000, wholesale_price: 125000, stock_qty: 28, min_stock: 6, image_url: '/images/parts/air-filter.svg', is_active: true, vehicle_ids: [1, 3], updated_at: now },
    { id: 11, sku: 'LGT-PHL-011', oem_number: 'H4-ULTINON-LED', barcode: '8851001000110', name: 'ດອກໄຟໜ້າ LED Philips Ultinon Pro H4 (ຄູ່)', category_id: 8, brand_id: 13, unit: 'ຄູ່', rack_location: 'E1-01', currency: 'LAK', cost_price: 480000, retail_price: 680000, wholesale_price: 590000, stock_qty: 14, min_stock: 4, image_url: '/images/parts/headlight.svg', is_active: true, vehicle_ids: [1, 2, 4, 9], updated_at: now },
    { id: 12, sku: 'BLT-GAT-012', oem_number: '7PK2300', barcode: '8851001000127', name: 'ສາຍພານໜ້າເຄື່ອງ Gates 7PK2300 (Hilux Revo / Vigo)', category_id: 5, brand_id: 11, unit: 'ເສັ້ນ', rack_location: 'F1-01', currency: 'LAK', cost_price: 185000, retail_price: 290000, wholesale_price: 240000, stock_qty: 16, min_stock: 4, image_url: '/images/parts/timing-belt.svg', is_active: true, vehicle_ids: [1, 2, 3], updated_at: now },
    { id: 13, sku: 'CLT-EXD-013', oem_number: 'TYK2245', barcode: '8851001000134', name: 'ຊຸດຄລັດ Exedy 10.5 ນິ້ວ (Vigo / Revo 2.4)', category_id: 6, brand_id: 15, unit: 'ຊຸດ', rack_location: 'G1-01', currency: 'THB', cost_price: 3800, retail_price: 4950, wholesale_price: 4400, stock_qty: 6, min_stock: 2, image_url: '/images/parts/clutch-kit.svg', is_active: true, vehicle_ids: [1, 2], updated_at: now },
    { id: 14, sku: 'SUS-555-014', oem_number: 'SB-T222', barcode: '8851001000141', name: 'ລູກໝາກປີກນົກລຸ່ມ 555 Japan (Revo / Fortuner)', category_id: 3, brand_id: 9, unit: 'ຄູ່', rack_location: 'C2-01', currency: 'LAK', cost_price: 340000, retail_price: 480000, wholesale_price: 410000, stock_qty: 12, min_stock: 3, image_url: '/images/parts/shock-absorber.jpg', is_active: true, vehicle_ids: [1, 3], updated_at: now },
    { id: 15, sku: 'BRK-VOS-015', oem_number: '04465-0D150', barcode: '8851001000158', name: 'ຜ້າເບຣກໜ້າ Bendix (Toyota Vios / Altis)', category_id: 1, brand_id: 3, unit: 'ຊຸດ', rack_location: 'A1-05', currency: 'LAK', cost_price: 195000, retail_price: 295000, wholesale_price: 250000, stock_qty: 15, min_stock: 4, image_url: '/images/parts/brake-pads.jpg', is_active: true, vehicle_ids: [4, 5], updated_at: now },
    { id: 16, sku: 'BRG-NSK-016', oem_number: '54KWH01', barcode: '8851001000165', name: 'ລູກປືນລໍ້ໜ້າ NSK Japan (Hilux Vigo / Revo 4WD)', category_id: 10, brand_id: 14, unit: 'ອັນ', rack_location: 'H1-01', currency: 'THB', cost_price: 950, retail_price: 1350, wholesale_price: 1150, stock_qty: 9, min_stock: 3, image_url: '/images/parts/clutch-kit.svg', is_active: true, vehicle_ids: [1, 2, 3], updated_at: now },
    { id: 17, sku: 'WMP-ASN-017', oem_number: 'WPT-190', barcode: '8851001000172', name: 'ປ້ຳນ້ຳເຄື່ອງ Aisin Japan (Toyota Vios / Altis)', category_id: 7, brand_id: 10, unit: 'ອັນ', rack_location: 'F2-02', currency: 'THB', cost_price: 1100, retail_price: 1550, wholesale_price: 1350, stock_qty: 4, min_stock: 5, image_url: '/images/parts/oil-filter.jpg', is_active: true, vehicle_ids: [4, 5], updated_at: now },
    { id: 18, sku: 'AC-DNS-018', oem_number: '87139-0K060', barcode: '8851001000189', name: 'ໄສ້ກອງແອ Denso Carbon (Revo / Fortuner / Camry)', category_id: 9, brand_id: 2, unit: 'ອັນ', rack_location: 'B1-08', currency: 'LAK', cost_price: 75000, retail_price: 135000, wholesale_price: 105000, stock_qty: 3, min_stock: 5, image_url: '/images/parts/air-filter.svg', is_active: true, vehicle_ids: [1, 3, 6], updated_at: now },
    { id: 19, sku: 'WIP-BSH-019', oem_number: '3397007297', barcode: '8851001000196', name: 'ໃບປັດນ້ຳຝົນ Bosch AeroTwin 22"/16" (ຄູ່)', category_id: 11, brand_id: 12, unit: 'ຄູ່', rack_location: 'E2-01', currency: 'LAK', cost_price: 110000, retail_price: 180000, wholesale_price: 145000, stock_qty: 25, min_stock: 5, image_url: '/images/parts/timing-belt.svg', is_active: true, vehicle_ids: [1, 4, 9, 15], updated_at: now },
    { id: 20, sku: 'SHK-RNG-020', oem_number: '3410012', barcode: '8851001000202', name: 'ໂຊ໊ກອັບຫຼັງ KYB Heavy Duty (Ford Ranger / Everest)', category_id: 3, brand_id: 4, unit: 'ຄູ່', rack_location: 'C1-04', currency: 'LAK', cost_price: 820000, retail_price: 1180000, wholesale_price: 990000, stock_qty: 2, min_stock: 4, image_url: '/images/parts/shock-absorber.jpg', is_active: true, vehicle_ids: [11, 12], updated_at: now }
  ]

  const suppliers: StoredSupplier[] = [
    { id: 1, name: 'ບໍລິສັດ ວຽງຈັນ ອາໄຫຼ່ຍົນ ຈຳກັດ', contact_name: 'ທ້າວ ສົມຊາຍ', phone: '020 5511 2233', address: 'ບ້ານໂພນຕ້ອງ, ເມືອງຈັນທະບູລີ, ນະຄອນຫຼວງວຽງຈັນ' },
    { id: 2, name: 'Thai Auto Parts Import (ໜອງຄາຍ)', contact_name: 'ຄຸນ ສົມສັກ', phone: '+66 81 234 5678', address: 'ອຳເພີເມືອງ, ຈັງຫວັດໜອງຄາຍ, ປະເທດໄທ' }
  ]

  const customers: StoredCustomer[] = [
    { id: 1, code: '1001', name: 'ລູກຄ້າທົ່ວໄປໜ້າຮ້ານ', phone: '-', address: 'ນະຄອນຫຼວງວຽງຈັນ', type: 'retail', credit_limit: 0, credit_balance: 0, loyalty_points: 0 },
    { id: 2, code: '1002', name: 'ທ້າວ ຄຳພັນ (ອູ່ສ້ອມແປງລົດ)', phone: '020 5599 8877', address: 'ບ້ານດົງໂດກ, ເມືອງໄຊທານີ', type: 'garage', credit_limit: 10000000, credit_balance: 0, loyalty_points: 12500 },
    { id: 3, code: '1003', name: 'ນາງ ສຸດາພອນ', phone: '020 9988 7766', address: 'ບ້ານສີຫອມ, ເມືອງຈັນທະບູລີ', type: 'retail', credit_limit: 0, credit_balance: 0, loyalty_points: 4500 }
  ]

  return {
    seq: {
      users: 3,
      categories: 12,
      units: 7,
      brands: 15,
      vehicles: 23,
      parts: 20,
      price_histories: 0,
      suppliers: 2,
      purchases: 0,
      purchase_items: 0,
      customers: 3,
      sales: 0,
      sale_items: 0,
      stock_movements: 0
    },
    users,
    categories,
    units,
    brands,
    vehicles,
    parts,
    price_histories: [],
    suppliers,
    purchases: [],
    customers,
    sales: [],
    stock_movements: []
  }
}
