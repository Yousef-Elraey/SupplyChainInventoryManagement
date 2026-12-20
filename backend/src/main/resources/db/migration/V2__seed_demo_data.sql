-- V2: demo data (accounts, warehouses, suppliers, products and stock) so the prototype can be tried at once.
-- Passwords are stored as SHA-256 hashes, never as plain text.

INSERT INTO app_user (username, password_hash, full_name, role) VALUES
  ('admin', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'System Administrator', 'ADMIN'),
  ('owner', '43a0d17178a9d26c9e0fe9a74b0b45e38d32f27aed887a008a54bf6e033bf7b9', 'Business Owner', 'OWNER'),
  ('wmanager', 'c66434cc3b0d8e55a75c3b1fdd61a58bbee23b9fe5bde332edf5bb9fcbbec6cb', 'Warehouse Manager', 'WAREHOUSE_MANAGER'),
  ('wemployee', '4ab2d833c7b32417da3cb01dde88b385aee55e98ac75236ceeac05658ed5de41', 'Warehouse Employee', 'WAREHOUSE_EMPLOYEE'),
  ('pmanager', 'ae087349bb953601482c9c52169257c0cb0371cbac3d921b5896a9aba8cc8a43', 'Procurement Manager', 'PROCUREMENT_MANAGER'),
  ('pemployee', '8af59f3c019a8a3784c4744a600ed62292deb09e5ed057760356febf32ffbd27', 'Procurement Employee', 'PROCUREMENT_EMPLOYEE');

INSERT INTO warehouse (name, location) VALUES
  ('Main Warehouse', 'Zifta'),
  ('Branch Warehouse', 'Mansoura');

INSERT INTO supplier (name, contact_person, phone, email) VALUES
  ('Delta Foods Co.', 'Ahmed Samir', '0100 000 0001', 'orders@deltafoods.example'),
  ('Nile Household Supplies', 'Mona Adel', '0100 000 0002', 'sales@nilehousehold.example');

INSERT INTO product (code, name, category, unit, min_stock) VALUES
  ('P-001', 'Rice 1 kg', 'Food', 'bag', 100),
  ('P-002', 'Sugar 1 kg', 'Food', 'bag', 80),
  ('P-003', 'Cooking oil 1 L', 'Food', 'bottle', 60),
  ('P-004', 'Pasta 500 g', 'Food', 'pack', 50),
  ('P-005', 'Tea box', 'Beverages', 'box', 40),
  ('P-006', 'Laundry detergent 2 kg', 'Household', 'pack', 30);

-- P-002 (Sugar) and P-005 (Tea) are below their minimum on purpose, to show the low-stock alerts.
INSERT INTO stock_level (product_id, warehouse_id, quantity)
SELECT p.id, w.id, s.qty
FROM (
  SELECT 'P-001' AS code, 'Main Warehouse' AS wh, 220 AS qty UNION ALL
  SELECT 'P-001', 'Branch Warehouse', 60 UNION ALL
  SELECT 'P-002', 'Main Warehouse', 45 UNION ALL
  SELECT 'P-002', 'Branch Warehouse', 20 UNION ALL
  SELECT 'P-003', 'Main Warehouse', 150 UNION ALL
  SELECT 'P-003', 'Branch Warehouse', 40 UNION ALL
  SELECT 'P-004', 'Main Warehouse', 90 UNION ALL
  SELECT 'P-005', 'Main Warehouse', 25 UNION ALL
  SELECT 'P-006', 'Main Warehouse', 70 UNION ALL
  SELECT 'P-006', 'Branch Warehouse', 15
) AS s
JOIN product p   ON p.code = s.code
JOIN warehouse w ON w.name = s.wh;
