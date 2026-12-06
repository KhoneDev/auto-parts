-- ============================================================================
-- V8: Seed All Initial Data Directly Into PostgreSQL Tables (Supabase)
-- ຂໍ້ມູນທັງໝົດຢູ່ໃນ Database ແທ້ໆ (ບໍ່ຝັງໄວ້ໃນ Code)
-- ============================================================================

-- 1. Users (admin/admin123, cashier/cashier123, stock/stock123)
INSERT INTO public.users (id, name, username, password_hash, role, is_active) VALUES
  (1, 'ເຈົ້າຂອງຮ້ານ (Admin)', 'admin', 'sha256$seed_admin$886f20ac4d254840ed2f79af327b21bdf664e1be90253f4fae9db9b11472a93e', 'admin', TRUE),
  (2, 'ພະນັກງານຂາຍ (Cashier)', 'cashier', 'sha256$seed_cashier$3e1126c89aac62fcc8006883134c7c20405c5b8b37894ee5cfe42e3c2893cf7d', 'cashier', TRUE),
  (3, 'ພະນັກງານຄັງ (Stock)', 'stock', 'sha256$seed_stock$d21c2a9281d7c69b3f536ae1af7f978e699f3f292d6f2e11c9c90f38cf563e71', 'stock', TRUE)
ON CONFLICT (username) DO NOTHING;

-- 2. Categories (12)
INSERT INTO public.categories (id, name, description) VALUES
  (1, 'ລະບົບເບຣກ', 'ຜ້າເບຣກ, ຈານເບຣກ, ນ້ຳມັນເບຣກ'),
  (2, 'ໄສ້ກອງ & ນ້ຳມັນເຄື່ອງ', 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ, ໄສ້ກອງອາກາດ, ນ້ຳມັນເຄື່ອງ'),
  (3, 'ຊ່ວງລ່າງ & ໂຊ໊ກ', 'ໂຊ໊ກອັບ, ລູກໝາກ, ປີກນົກ'),
  (4, 'ລະບົບໄຟຟ້າ & ແບັດເຕີຣີ', 'ແບັດເຕີຣີ, ຫົວທຽນ, ດອກໄຟໜ້າ'),
  (5, 'ເຄື່ອງຈັກ & ສາຍພານ', 'ສາຍພານໄທມິ້ງ, ປ້ຳນ້ຳ, ປະເກັນ'),
  (6, 'ລະບົບເກຍ & ຄລັດ', 'ຊຸດຄລັດ, ລູກປືນຄລັດ, ນ້ຳມັນເກຍ'),
  (7, 'ລະບົບລະບາຍຄວາມຮ້ອນ', 'ໝໍ້ນ້ຳ, ພັດລົມ, ນ້ຳຢາຫຼໍ່ເຢັນ'),
  (8, 'ຕົວຖັງ & ໄຟສ່ອງສະຫວ່າງ', 'ໄຟໜ້າ, ໄຟທ້າຍ, ກະຈົກຂ້າງ'),
  (9, 'ລະບົບແອລົດ', 'ຄອມແອ, ໄສ້ກອງແອ, ນ້ຳຢາແອ'),
  (10, 'ລູກປືນ & ຊີລ', 'ລູກປືນລໍ້, ຊີລກັນນ້ຳມັນ'),
  (11, 'ຢາງ & ອຸປະກອນລໍ້', 'ນັອດລໍ້, ວາວລົມ, ຢາງປັດນ້ຳຝົນ'),
  (12, 'ອຸປະກອນເສີມ & ເຄມີພັນ', 'ສະເປລ້າງເບຣກ, ຈາຣະບີ, ນ້ຳຢາລ້າງຫົວສີດ')
ON CONFLICT (name) DO NOTHING;

-- 3. Units (7)
INSERT INTO public.units (id, name) VALUES
  (1, 'ອັນ'),
  (2, 'ຊຸດ'),
  (3, 'ກ່ອງ'),
  (4, 'ຄູ່'),
  (5, 'ແກລອນ'),
  (6, 'ກະປ໋ອງ'),
  (7, 'ເສັ້ນ')
ON CONFLICT (name) DO NOTHING;

-- 4. Brands (15)
INSERT INTO public.brands (id, name, country) VALUES
  (1, 'Toyota Genuine', 'Japan'),
  (2, 'Denso', 'Japan'),
  (3, 'Bendix', 'Australia'),
  (4, 'KYB', 'Japan'),
  (5, 'NGK', 'Japan'),
  (6, 'GS Battery', 'Japan'),
  (7, 'PTT Lubricants', 'Thailand'),
  (8, 'TRW', 'Germany'),
  (9, '555 Sankei', 'Japan'),
  (10, 'Aisin', 'Japan'),
  (11, 'Gates', 'USA'),
  (12, 'Bosch', 'Germany'),
  (13, 'Philips', 'Netherlands'),
  (14, 'NSK', 'Japan'),
  (15, 'Exedy', 'Japan')
ON CONFLICT (name) DO NOTHING;

-- 5. Vehicles (23)
INSERT INTO public.vehicles (id, make, model, year_from, year_to, engine) VALUES
  (1, 'Toyota', 'Hilux Revo', 2015, 2025, '2.4L / 2.8L Diesel'),
  (2, 'Toyota', 'Hilux Vigo', 2005, 2015, '2.5L / 3.0L Diesel'),
  (3, 'Toyota', 'Fortuner', 2015, 2025, '2.4L / 2.8L Diesel'),
  (4, 'Toyota', 'Vios', 2013, 2024, '1.5L Petrol'),
  (5, 'Toyota', 'Corolla Altis', 2014, 2024, '1.6L / 1.8L Petrol'),
  (6, 'Toyota', 'Camry', 2012, 2024, '2.0L / 2.5L Petrol'),
  (7, 'Toyota', 'Land Cruiser Prado', 2010, 2024, '2.8L / 3.0L Diesel'),
  (8, 'Toyota', 'Hiace', 2005, 2024, '2.5L / 2.8L Diesel'),
  (9, 'Isuzu', 'D-Max', 2012, 2025, '1.9L / 3.0L Diesel'),
  (10, 'Isuzu', 'MU-X', 2014, 2025, '1.9L / 3.0L Diesel'),
  (11, 'Ford', 'Ranger', 2012, 2025, '2.0L / 2.2L / 3.2L Diesel'),
  (12, 'Ford', 'Everest', 2015, 2025, '2.0L / 2.2L Diesel'),
  (13, 'Mitsubishi', 'Triton', 2015, 2025, '2.4L Diesel'),
  (14, 'Mitsubishi', 'Pajero Sport', 2015, 2025, '2.4L Diesel'),
  (15, 'Honda', 'Civic', 2012, 2024, '1.5T / 1.8L Petrol'),
  (16, 'Honda', 'CR-V', 2013, 2024, '1.5T / 2.0L Petrol'),
  (17, 'Honda', 'City', 2014, 2024, '1.0T / 1.5L Petrol'),
  (18, 'Hyundai', 'H-1 / Staria', 2010, 2025, '2.2L / 2.5L Diesel'),
  (19, 'Hyundai', 'Tucson', 2015, 2024, '2.0L Petrol/Diesel'),
  (20, 'Kia', 'K2500 / Bongo', 2012, 2024, '2.5L Diesel'),
  (21, 'Mazda', 'BT-50', 2012, 2024, '1.9L / 2.2L / 3.0L Diesel'),
  (22, 'Nissan', 'Navara', 2014, 2024, '2.3L / 2.5L Diesel'),
  (23, 'Suzuki', 'Swift', 2012, 2024, '1.2L Petrol')
ON CONFLICT (id) DO NOTHING;

-- 6. Auto Parts (35 items with real photo URLs)
INSERT INTO public.parts (id, sku, oem_number, barcode, name, category_id, brand_id, unit, rack_location, currency, cost_price, retail_price, wholesale_price, stock_qty, min_stock, image_url, is_active) VALUES
  (1, 'BRK-REVO-001', '04465-0K360', '8851001000011', 'ຜ້າເບຣກໜ້າ Bendix General CT (Hilux Revo / Fortuner)', 1, 3, 'ຊຸດ', 'A1-01', 'LAK', 260000, 380000, 330000, 24, 5, '/images/parts/brake-pads.jpg', TRUE),
  (2, 'BRK-DMAX-002', '8-98160-061-0', '8851001000028', 'ຜ້າເບຣກໜ້າ TRW (Isuzu D-Max / MU-X)', 1, 8, 'ຊຸດ', 'A1-02', 'LAK', 240000, 350000, 300000, 18, 5, '/images/parts/brake-pads.jpg', TRUE),
  (3, 'FLT-OIL-003', '90915-YZZD2', '8851001000035', 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ Denso (Vigo / Revo / Fortuner)', 2, 2, 'ອັນ', 'B1-01', 'LAK', 55000, 95000, 78000, 45, 10, '/images/parts/oil-filter.jpg', TRUE),
  (4, 'FLT-OIL-004', '8-98165-071-0', '8851001000042', 'ໄສ້ກອງນ້ຳມັນເຄື່ອງ (Isuzu D-Max 1.9 Blue Power)', 2, 2, 'ອັນ', 'B1-02', 'LAK', 60000, 105000, 85000, 32, 8, '/images/parts/oil-filter.jpg', TRUE),
  (5, 'SHK-KYB-005', '341360', '8851001000059', 'ໂຊ໊ກອັບໜ້າ KYB Excel-G (Toyota Hilux Revo)', 3, 4, 'ຄູ່', 'C1-01', 'LAK', 890000, 1250000, 1080000, 10, 3, '/images/parts/shock-absorber.jpg', TRUE),
  (6, 'OIL-PTT-006', 'PTT-10W30-6L', '8851001000066', 'ນ້ຳມັນເຄື່ອງດີເຊວ PTT Dynamic Commonrail 10W-30 (6+1L)', 2, 7, 'ແກລອນ', 'B2-01', 'LAK', 420000, 560000, 495000, 30, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Motor_oil_bottles_variousbrands.jpg/960px-Motor_oil_bottles_variousbrands.jpg', TRUE),
  (7, 'OIL-PTT-007', 'PTT-5W30-4L', '8851001000073', 'ນ້ຳມັນເຄື່ອງແບນຊິນ PTT Performa Synthetic 5W-30 (4L)', 2, 7, 'ແກລອນ', 'B2-02', 'LAK', 360000, 490000, 430000, 20, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Motor_oil_bottles_variousbrands.jpg/960px-Motor_oil_bottles_variousbrands.jpg', TRUE),
  (8, 'BAT-GS-008', 'GS-Q85-LN3', '8851001000080', 'ແບັດເຕີຣີແຫ້ງ GS MFX-80L (75Ah ລົດກະບະ)', 4, 6, 'ອັນ', 'D1-01', 'LAK', 1250000, 1650000, 1450000, 8, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Remy_charg-o-matic_car_battery.jpg/960px-Remy_charg-o-matic_car_battery.jpg', TRUE),
  (9, 'SPK-NGK-009', 'ILZKR7B-11S', '8851001000097', 'ຫົວທຽນ NGK Iridium IX (Vios / Civic / City - 4 ຫົວ)', 4, 5, 'ຊຸດ', 'D2-01', 'LAK', 220000, 340000, 280000, 22, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Spark_plug_2.jpg/960px-Spark_plug_2.jpg', TRUE),
  (10, 'AIR-DNS-010', '17801-0L040', '8851001000103', 'ໄສ້ກອງອາກາດ Denso (Hilux Revo / Fortuner)', 2, 2, 'ອັນ', 'B1-05', 'LAK', 95000, 155000, 125000, 28, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Cool-Air-intake.jpg/960px-Cool-Air-intake.jpg', TRUE),
  (11, 'LGT-PHL-011', 'H4-ULTINON-LED', '8851001000110', 'ດອກໄຟໜ້າ LED Philips Ultinon Pro H4 (ຄູ່)', 8, 13, 'ຄູ່', 'E1-01', 'LAK', 480000, 680000, 590000, 14, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Spark_plug_2.jpg/960px-Spark_plug_2.jpg', TRUE),
  (12, 'BLT-GAT-012', '7PK2300', '8851001000127', 'ສາຍພານໜ້າເຄື່ອງ Gates 7PK2300 (Hilux Revo / Vigo)', 5, 11, 'ເສັ້ນ', 'F1-01', 'LAK', 185000, 290000, 240000, 16, 4, 'https://upload.wikimedia.org/wikipedia/commons/4/42/Timing_belt.jpg', TRUE),
  (13, 'CLT-EXD-013', 'TYK2245', '8851001000134', 'ຊຸດຄລັດ Exedy 10.5 ນິ້ວ (Vigo / Revo 2.4)', 6, 15, 'ຊຸດ', 'G1-01', 'THB', 3800, 4950, 4400, 6, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg/960px-Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg', TRUE),
  (14, 'SUS-555-014', 'SB-T222', '8851001000141', 'ລູກໝາກປີກນົກລຸ່ມ 555 Japan (Revo / Fortuner)', 3, 9, 'ຄູ່', 'C2-01', 'LAK', 340000, 480000, 410000, 12, 3, '/images/parts/shock-absorber.jpg', TRUE),
  (15, 'BRK-VOS-015', '04465-0D150', '8851001000158', 'ຜ້າເບຣກໜ້າ Bendix (Toyota Vios / Altis)', 1, 3, 'ຊຸດ', 'A1-05', 'LAK', 195000, 295000, 250000, 15, 4, '/images/parts/brake-pads.jpg', TRUE),
  (16, 'BRG-NSK-016', '54KWH01', '8851001000165', 'ລູກປືນລໍ້ໜ້າ NSK Japan (Hilux Vigo / Revo 4WD)', 10, 14, 'ອັນ', 'H1-01', 'THB', 950, 1350, 1150, 9, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg/960px-Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg', TRUE),
  (17, 'WMP-ASN-017', 'WPT-190', '8851001000172', 'ປ້ຳນ້ຳເຄື່ອງ Aisin Japan (Toyota Vios / Altis)', 7, 10, 'ອັນ', 'F2-02', 'THB', 1100, 1550, 1350, 4, 5, '/images/parts/oil-filter.jpg', TRUE),
  (18, 'AC-DNS-018', '87139-0K060', '8851001000189', 'ໄສ້ກອງແອ Denso Carbon (Revo / Fortuner / Camry)', 9, 2, 'ອັນ', 'B1-08', 'LAK', 75000, 135000, 105000, 3, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Cool-Air-intake.jpg/960px-Cool-Air-intake.jpg', TRUE),
  (19, 'WIP-BSH-019', '3397007297', '8851001000196', 'ໃບປັດນ້ຳຝົນ Bosch AeroTwin 22"/16" (ຄູ່)', 11, 12, 'ຄູ່', 'E2-01', 'LAK', 110000, 180000, 145000, 25, 5, 'https://upload.wikimedia.org/wikipedia/commons/4/42/Timing_belt.jpg', TRUE),
  (20, 'SHK-RNG-020', '3410012', '8851001000202', 'ໂຊ໊ກອັບຫຼັງ KYB Heavy Duty (Ford Ranger / Everest)', 3, 4, 'ຄູ່', 'C1-04', 'LAK', 820000, 1180000, 990000, 2, 4, '/images/parts/shock-absorber.jpg', TRUE),
  (21, 'DSC-TRW-021', '43512-0K240', '8851001000219', 'ຈານເບຣກໜ້າ TRW ລະບາຍຄວາມຮ້ອນ (Hilux Revo / Fortuner)', 1, 8, 'ຄູ່', 'A2-01', 'LAK', 920000, 1290000, 1120000, 10, 3, 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Ventilated_2-Piece_Floating_Disc_Curved_Drilled_%26_Slotted_Brake_Rotor.jpg', TRUE),
  (22, 'DSC-BND-022', '8-98160-062-0', '8851001000226', 'ຈານເບຣກໜ້າ Bendix Ultra Premium (Isuzu D-Max / MU-X)', 1, 3, 'ຄູ່', 'A2-02', 'LAK', 880000, 1220000, 1050000, 8, 3, 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Ventilated_2-Piece_Floating_Disc_Curved_Drilled_%26_Slotted_Brake_Rotor.jpg', TRUE),
  (23, 'FLT-FUL-023', '23390-0L070', '8851001000233', 'ໄສ້ກອງນ້ຳມັນກາຊວນ Denso (Hilux Revo 2.4 / 2.8)', 2, 2, 'ອັນ', 'B1-09', 'LAK', 125000, 195000, 165000, 36, 8, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Car_fuel_pre-filter.jpg/960px-Car_fuel_pre-filter.jpg', TRUE),
  (24, 'RAD-DNS-024', '16400-0L370', '8851001000240', 'ໝໍ້ນ້ຳອາລູມີນຽມ Denso Cool Gear (Hilux Revo / Fortuner)', 7, 2, 'ອັນ', 'F3-01', 'THB', 3200, 4350, 3850, 5, 2, 'https://upload.wikimedia.org/wikipedia/commons/3/37/Honeycomb_radiator_tubes.jpg', TRUE),
  (25, 'ALT-DNS-025', '27060-0L180', '8851001000257', 'ໄດຊາດໄຟຟ້າ Denso 12V 100A (Toyota Vigo / Revo)', 4, 2, 'ອັນ', 'D3-01', 'THB', 4200, 5600, 4950, 4, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Toyota_Wish_Alternator_failure.jpg/960px-Toyota_Wish_Alternator_failure.jpg', TRUE),
  (26, 'BAT-GS-026', 'GS-46B24L', '8851001000264', 'ແບັດເຕີຣີແຫ້ງ GS MFX-60L (45Ah Vios / Civic / City)', 4, 6, 'ອັນ', 'D1-02', 'LAK', 890000, 1220000, 1080000, 12, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Remy_charg-o-matic_car_battery.jpg/960px-Remy_charg-o-matic_car_battery.jpg', TRUE),
  (27, 'OIL-ATF-027', 'PTT-ATF-1L', '8851001000271', 'ນ້ຳມັນເກຍອໍໂຕ້ PTT Automax Multi-Vehicle ATF (4L)', 6, 7, 'ແກລອນ', 'B2-05', 'LAK', 310000, 430000, 375000, 22, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Motor_oil_bottles_variousbrands.jpg/960px-Motor_oil_bottles_variousbrands.jpg', TRUE),
  (28, 'SPK-COIL-028', '90919-02258', '8851001000288', 'ຄອຍຈຸດລະເບີດ Denso (Toyota Vios / Altis / Camry)', 4, 2, 'ອັນ', 'D2-04', 'LAK', 290000, 420000, 360000, 16, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Spark_plug_2.jpg/960px-Spark_plug_2.jpg', TRUE),
  (29, 'BLT-TIM-029', 'TCK-1KD-SET', '8851001000295', 'ຊຸດສາຍພານໄທມິ້ງ + ລູກຮອກ Gates (Toyota Vigo / Hiace 2.5/3.0)', 5, 11, 'ຊຸດ', 'F1-03', 'THB', 1850, 2550, 2200, 7, 2, 'https://upload.wikimedia.org/wikipedia/commons/4/42/Timing_belt.jpg', TRUE),
  (30, 'CLT-ASN-030', 'CTX-138', '8851001000301', 'ແຜ່ນຄລັດ + ຫວີຄລັດ Aisin Japan (Isuzu D-Max 1.9 / 3.0)', 6, 10, 'ຊຸດ', 'G1-02', 'THB', 3650, 4800, 4250, 6, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg/960px-Close-up_view_of_a_worn_clutch_disc_among_automotive_tools_in_a_workshop.jpg', TRUE),
  (31, 'AIR-DNS-031', '17220-5BA-A00', '8851001000318', 'ໄສ້ກອງອາກາດເຄື່ອງຈັກ Denso (Honda Civic / CR-V / City)', 2, 2, 'ອັນ', 'B1-06', 'LAK', 85000, 140000, 115000, 26, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Cool-Air-intake.jpg/960px-Cool-Air-intake.jpg', TRUE),
  (32, 'SHK-KYB-032', '3440065', '8851001000325', 'ໂຊ໊ກອັບໜ້າ KYB New SR Special (Mitsubishi Triton / Pajero)', 3, 4, 'ຄູ່', 'C1-05', 'LAK', 940000, 1320000, 1140000, 8, 3, '/images/parts/shock-absorber.jpg', TRUE),
  (33, 'BRK-FLD-033', 'TRW-DOT4-1L', '8851001000332', 'ນ້ຳມັນເບຣກ TRW DOT4 ແທ້ເຢຍລະມັນ (1 ລິດ)', 1, 8, 'ກະປ໋ອງ', 'A3-01', 'LAK', 85000, 135000, 110000, 40, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Motor_oil_bottles_variousbrands.jpg/960px-Motor_oil_bottles_variousbrands.jpg', TRUE),
  (34, 'CLN-LLC-034', '08889-80072', '8851001000349', 'ນ້ຳຢາຫຼໍ່ເຢັນໝໍ້ນ້ຳ Toyota Super Long Life Coolant (ສີຊົມພູ 3.78L)', 7, 1, 'ແກລອນ', 'F2-05', 'LAK', 210000, 310000, 265000, 19, 5, 'https://upload.wikimedia.org/wikipedia/commons/3/37/Honeycomb_radiator_tubes.jpg', TRUE),
  (35, 'BRK-RNG-035', 'DB2216-GCT', '8851001000356', 'ຜ້າເບຣກໜ້າ Bendix 4WD/SUV (Ford Ranger / Everest / BT-50)', 1, 3, 'ຊຸດ', 'A1-06', 'LAK', 295000, 425000, 365000, 14, 4, '/images/parts/brake-pads.jpg', TRUE)
ON CONFLICT (sku) DO NOTHING;

-- 7. Part-Vehicle Compatibility
INSERT INTO public.part_vehicles (part_id, vehicle_id) VALUES
  (1, 1), (1, 3), (2, 9), (2, 10), (3, 1), (3, 2), (3, 3), (3, 8),
  (4, 9), (4, 10), (5, 1), (5, 3), (6, 1), (6, 2), (6, 9), (6, 11), (6, 13),
  (7, 4), (7, 5), (7, 15), (7, 17), (8, 1), (8, 2), (8, 9), (8, 11), (8, 13),
  (9, 4), (9, 5), (9, 15), (9, 17), (10, 1), (10, 3), (11, 1), (11, 2), (11, 4), (11, 9),
  (12, 1), (12, 2), (12, 3), (13, 1), (13, 2), (14, 1), (14, 3), (15, 4), (15, 5),
  (16, 1), (16, 2), (16, 3), (17, 4), (17, 5), (18, 1), (18, 3), (18, 6),
  (19, 1), (19, 4), (19, 9), (19, 15), (20, 11), (20, 12),
  (21, 1), (21, 3), (22, 9), (22, 10), (23, 1), (23, 3), (23, 8),
  (24, 1), (24, 3), (25, 1), (25, 2), (25, 3), (26, 4), (26, 5), (26, 15), (26, 17),
  (27, 1), (27, 3), (27, 4), (27, 6), (27, 9), (27, 15), (28, 4), (28, 5), (28, 6),
  (29, 2), (29, 8), (30, 9), (30, 10), (31, 15), (31, 16), (31, 17),
  (32, 13), (32, 14), (33, 1), (33, 2), (33, 4), (33, 9), (33, 11), (33, 13), (33, 15),
  (34, 1), (34, 2), (34, 3), (34, 4), (34, 5), (34, 6), (34, 7), (34, 8),
  (35, 11), (35, 12), (35, 21)
ON CONFLICT DO NOTHING;

-- 8. Suppliers (2)
INSERT INTO public.suppliers (id, name, contact_name, phone, address) VALUES
  (1, 'ບໍລິສັດ ວຽງຈັນ ອາໄຫຼ່ຍົນ ຈຳກັດ', 'ທ້າວ ສົມຊາຍ', '020 5511 2233', 'ບ້ານໂພນຕ້ອງ, ເມືອງຈັນທະບູລີ, ນະຄອນຫຼວງວຽງຈັນ'),
  (2, 'Thai Auto Parts Import (ໜອງຄາຍ)', 'ຄຸນ ສົມສັກ', '+66 81 234 5678', 'ອຳເພີເມືອງ, ຈັງຫວັດໜອງຄາຍ, ປະເທດໄທ')
ON CONFLICT (id) DO NOTHING;

-- 9. Customers (3)
INSERT INTO public.customers (id, code, name, phone, address, type, credit_limit, credit_balance, loyalty_points) VALUES
  (1, '1001', 'ລູກຄ້າທົ່ວໄປໜ້າຮ້ານ', '-', 'ນະຄອນຫຼວງວຽງຈັນ', 'retail', 0, 0, 0),
  (2, '1002', 'ທ້າວ ຄຳພັນ (ອູ່ສ້ອມແປງລົດ)', '020 5599 8877', 'ບ້ານດົງໂດກ, ເມືອງໄຊທານີ', 'garage', 10000000, 0, 12500),
  (3, '1003', 'ນາງ ສຸດາພອນ', '020 9988 7766', 'ບ້ານສີຫອມ, ເມືອງຈັນທະບູລີ', 'retail', 0, 0, 4500)
ON CONFLICT (code) DO NOTHING;

-- 10. Promotions (2)
INSERT INTO public.promotions (id, code, name, type, value, min_order_amount, start_date, end_date, is_active) VALUES
  (1, 'WELCOME5', 'ສ່ວນຫຼຸດລູກຄ້າທົ່ວໄປ 5%', 'percent', 5, 300000, CURRENT_DATE, '2027-12-31', TRUE),
  (2, 'GARAGE50K', 'ຊື້ຄົບ 1,000,000 ₭ ຫຼຸດທັນທີ 50,000 ₭', 'fixed', 50000, 1000000, CURRENT_DATE, '2027-12-31', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 11. Sync Postgres BIGSERIAL Sequences
SELECT setval(pg_get_serial_sequence('public.users', 'id'), COALESCE((SELECT MAX(id) FROM public.users), 1));
SELECT setval(pg_get_serial_sequence('public.categories', 'id'), COALESCE((SELECT MAX(id) FROM public.categories), 1));
SELECT setval(pg_get_serial_sequence('public.units', 'id'), COALESCE((SELECT MAX(id) FROM public.units), 1));
SELECT setval(pg_get_serial_sequence('public.brands', 'id'), COALESCE((SELECT MAX(id) FROM public.brands), 1));
SELECT setval(pg_get_serial_sequence('public.vehicles', 'id'), COALESCE((SELECT MAX(id) FROM public.vehicles), 1));
SELECT setval(pg_get_serial_sequence('public.parts', 'id'), COALESCE((SELECT MAX(id) FROM public.parts), 1));
SELECT setval(pg_get_serial_sequence('public.suppliers', 'id'), COALESCE((SELECT MAX(id) FROM public.suppliers), 1));
SELECT setval(pg_get_serial_sequence('public.customers', 'id'), COALESCE((SELECT MAX(id) FROM public.customers), 1));
SELECT setval(pg_get_serial_sequence('public.promotions', 'id'), COALESCE((SELECT MAX(id) FROM public.promotions), 1));
