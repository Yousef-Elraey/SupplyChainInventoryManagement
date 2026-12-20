-- V1: create all tables of the Supply Chain & Inventory Management System.
-- Flyway runs this file once, when the database is empty. Never edit it after it has been applied:
-- add a new file (V3__..., V4__...) for every later change instead.

CREATE TABLE app_user (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  username      VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255),
  full_name     VARCHAR(255),
  role          VARCHAR(255),
  PRIMARY KEY (id),
  UNIQUE KEY uk_app_user_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE product (
  id        BIGINT       NOT NULL AUTO_INCREMENT,
  code      VARCHAR(255) NOT NULL,
  name      VARCHAR(255) NOT NULL,
  category  VARCHAR(255),
  unit      VARCHAR(255),
  min_stock INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE supplier (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  name           VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  phone          VARCHAR(255),
  email          VARCHAR(255),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE warehouse (
  id       BIGINT       NOT NULL AUTO_INCREMENT,
  name     VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE stock_level (
  id           BIGINT NOT NULL AUTO_INCREMENT,
  product_id   BIGINT NOT NULL,
  warehouse_id BIGINT NOT NULL,
  quantity     INT    NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_stock_level_product_warehouse (product_id, warehouse_id),
  CONSTRAINT fk_stock_level_product   FOREIGN KEY (product_id)   REFERENCES product (id),
  CONSTRAINT fk_stock_level_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouse (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE stock_movement (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  product_id   BIGINT       NOT NULL,
  warehouse_id BIGINT       NOT NULL,
  type         VARCHAR(255),
  quantity     INT          NOT NULL,
  reason       VARCHAR(255),
  performed_by VARCHAR(255),
  created_at   DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_stock_movement_product   FOREIGN KEY (product_id)   REFERENCES product (id),
  CONSTRAINT fk_stock_movement_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouse (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE purchase_order (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  supplier_id BIGINT       NOT NULL,
  status      VARCHAR(255),
  created_by  VARCHAR(255),
  approved_by VARCHAR(255),
  created_at  DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_purchase_order_supplier FOREIGN KEY (supplier_id) REFERENCES supplier (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- order_id must allow NULL: the application inserts the item first and then links it to its order.
CREATE TABLE purchase_order_item (
  id         BIGINT NOT NULL AUTO_INCREMENT,
  order_id   BIGINT NULL,
  product_id BIGINT NOT NULL,
  quantity   INT    NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_po_item_order   FOREIGN KEY (order_id)   REFERENCES purchase_order (id),
  CONSTRAINT fk_po_item_product FOREIGN KEY (product_id) REFERENCES product (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_log (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  username    VARCHAR(255),
  action_name VARCHAR(255),
  details     VARCHAR(500),
  created_at  DATETIME(6),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
