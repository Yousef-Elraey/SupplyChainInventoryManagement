# Supply Chain & Inventory Management System - Prototype

Spring Boot (Java 17) + MySQL + a simple web UI.
The UI is a single page (`src/main/resources/static/index.html`) served by the same Spring Boot application,
so there is only one thing to run.

## What you need installed
1. **JDK 17 or 21** (Lombok needs a JDK it supports; avoid very new JDK versions)
2. **MySQL Server 8** (running on port 3306)
3. **Maven** (or just open the folder in IntelliJ IDEA, which includes Maven)
4. **Lombok** (already in `pom.xml`). In IntelliJ IDEA make sure *Settings > Build, Execution, Deployment >
   Compiler > Annotation Processors > Enable annotation processing* is ticked (the Lombok plugin is built in
   to recent versions). Without it IntelliJ shows red errors on `getX()` / `setX()` even though Maven builds fine.

## How to run
1. Open `src/main/resources/application.properties` and set your MySQL **username** and **password**
   (default is `root` / `root`). You do NOT need MySQL Workbench or any manual SQL: the empty database `scim_db`
   is created automatically and **Flyway creates all tables** from the migration files (see below).
   > If you ran the previous version of this project, its tables were created by Hibernate. Delete that
   > database once (`DROP DATABASE scim_db;`) so Flyway can start from a clean database.
2. Run the project:
   - **IntelliJ IDEA:** File > Open > select this folder (the one with `pom.xml`), wait for Maven to import,
     then run `ScimApplication`.
   - **Terminal:** `mvn spring-boot:run`
3. Open **http://localhost:8080** in the browser.

On the first start Flyway creates the tables (`V1`) and adds demo accounts, 2 warehouses, 2 suppliers, 6 products and some stock (`V2`).

## Demo accounts
| Username  | Password   | Role                  |
|-----------|------------|-----------------------|
| admin     | admin123   | System administrator  |
| owner     | owner123   | Business owner        |
| wmanager  | wm123      | Warehouse manager     |
| wemployee | we123      | Warehouse employee    |
| pmanager  | pm123      | Procurement manager   |
| pemployee | pe123      | Procurement employee  |

## Try this scenario (matches the activity diagram)
1. Log in as **wemployee** > Stock: issue some Sugar so it falls further below its minimum.
2. Log in as **pemployee** > Dashboard shows the low-stock alert with a suggested quantity >
   Purchase orders: create an order for that product (status PENDING).
3. Log in as **pmanager** > Purchase orders: **Approve** (or Reject) the order.
4. Log in as **pemployee** > **Send to supplier**.
5. Log in as **wemployee** > Purchase orders: **Receive goods** into a warehouse. Stock increases automatically.
6. Log in as **owner** or **admin** > **Audit log** shows who did each step and when.

## Database changes with Flyway (no MySQL Workbench needed)
All tables and data are defined by SQL files in `src/main/resources/db/migration`:

| File                      | What it does                                         |
|---------------------------|------------------------------------------------------|
| `V1__create_tables.sql`   | Creates all 9 tables, keys and foreign keys          |
| `V2__seed_demo_data.sql`  | Inserts the demo users, warehouses, products, stock  |

When the application starts, Flyway looks at its history table (`flyway_schema_history`), runs every migration
that has not been run yet, **in version order**, and records it. Hibernate is set to `ddl-auto=validate`:
it only checks that the Java entities match the tables, and stops with an error if they do not.

**To change the database later, never edit V1 or V2** (Flyway detects the change and refuses to start).
Add a new file with the next version number instead. Example: add a "barcode" column to products.

1. Create `src/main/resources/db/migration/V3__add_product_barcode.sql`:
   ```sql
   ALTER TABLE product ADD COLUMN barcode VARCHAR(255) NULL;
   ```
2. Add the matching field to the entity: `public String barcode;` in `Product.java`.
3. Restart the application. Flyway runs V3 once and the new column exists.

Rules: file names are `V<number>__<description>.sql` (two underscores); versions only go up (V3, V4, ...);
column names in SQL use `snake_case` (Java `minStock` is the column `min_stock`).
To start again from zero during development: `DROP DATABASE scim_db;` and run the application.

## What is implemented
| Use-case area                | Implemented                                                              |
|------------------------------|--------------------------------------------------------------------------|
| Product management           | Add products, set minimum stock level                                    |
| Warehouse & stock management | Add warehouses, view stock per warehouse, receive, issue, adjust, transfer |
| Purchasing                   | Suppliers, create / approve / reject / send / receive purchase orders    |
| Alerts & reporting           | Low-stock alerts with suggested reorder, stock list, movement history, audit log |
| Security                     | Login, roles (each role sees and does only its allowed operations), hashed passwords |
| Administration               | Add users and assign roles                                               |

**Not in this prototype:** AI features (the "suggested reorder" is a simple rule, not AI), backups, supplier
performance analysis, partial deliveries, and PDF export of purchase orders.

## Project structure
```
src/main/java/com/scim/
  model/      JPA entities = database tables. All fields are private; Lombok (@Getter / @Setter)
              generates the accessors. Role.java is the enum of the six roles.
  repo/       Spring Data repositories (database access only)
  dto/        Request objects sent by the UI (ProductRequest, StockRequest, OrderRequest, ...)
  service/    ALL business logic and validation (ProductService, StockService, PurchaseOrderService,
              SupplierService, WarehouseService, UserService, AuthService, AuditService)
  web/        Thin REST controllers: check the user's role (Auth) and call one service method
  exception/  BadRequest / NotFound / Conflict / Unauthorized / Forbidden exceptions and
              GlobalExceptionHandler, which turns them into the error message shown in the UI
src/main/resources/
  application.properties   database + Flyway settings
  db/migration/            Flyway SQL files (V1 tables, V2 demo data, ...)
  static/index.html        the user interface
```

### Design notes
- **Role enum:** `Role` is a Java `enum` (OWNER, WAREHOUSE_MANAGER, ...). `AppUser.role` is of type `Role`
  and is stored as text in the existing `role` VARCHAR column, so the database did not change.
  Controllers check permissions with `auth.require(session, Role.ADMIN)`, never with strings.
  The UI gets the role names and labels from `GET /api/roles`, so the list exists in one place only.
- **Encapsulation:** no public fields. Lombok `@Getter` / `@Setter` provide `getName()`, `setName(...)`, etc.
  `@RequiredArgsConstructor` creates the constructors used for dependency injection.
- **Layers:** controller -> service -> repository. Controllers contain no business rules and never touch
  repositories; validation, stock rules, order status rules and audit logging are in the services.
  Services throw exceptions (e.g. `BadRequestException`) and know nothing about HTTP.

## Main REST endpoints
`POST /api/login` `GET /api/me` `GET|POST /api/products` `GET|POST /api/suppliers` `GET|POST /api/warehouses`
`GET /api/stock` `GET /api/stock/low` `GET /api/stock/movements` `POST /api/stock/{in|out|adjust|transfer}`
`GET|POST /api/purchase-orders` `POST /api/purchase-orders/{id}/{approve|reject|send|receive}`
`GET|POST /api/users` `GET /api/audit`
