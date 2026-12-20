# Supply Chain & Inventory Management System (full-stack)

Two separate projects in two folders:

```
SupplyChainInventoryManagementFS/
  backend/    Spring Boot (Java 17) + MySQL + Flyway   -> REST API on http://localhost:8080
  frontend/   React 18 + Vite                          -> web application on http://localhost:5173
```

The frontend only talks to the backend through the REST API (`/api/...`), so each part can be started,
changed and deployed on its own.

## What you need installed
1. **JDK 17 or 21** and **MySQL Server 8** (port 3306)
2. **Maven** (or open `backend` in IntelliJ IDEA, which includes Maven)
3. **Node.js 18 or newer** (for the frontend)
4. IntelliJ IDEA: enable *Settings > Build, Execution, Deployment > Compiler > Annotation Processors >
   Enable annotation processing* (Lombok). Without it IntelliJ shows red errors on `getX()` / `setX()`.

## How to run (two terminals)

**1) Backend** - set your MySQL username/password in `backend/src/main/resources/application.properties`
(default `root` / `root`), then:
```
cd backend
mvn spring-boot:run
```
(or open the `backend` folder in IntelliJ IDEA and run `ScimApplication`). The database `scim_db` is created
automatically and **Flyway creates all tables** from the SQL files in `backend/src/main/resources/db/migration`.
> If you ran an earlier version of this project, delete its old database once: `DROP DATABASE scim_db;`

**2) Frontend**
```
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The dev server forwards every `/api` call to the backend on port 8080,
so the backend must be running first.

### Demo accounts (created by Flyway migration V2)
| Username  | Password   | Role                  |
|-----------|------------|-----------------------|
| admin     | admin123   | System administrator  |
| owner     | owner123   | Business owner        |
| wmanager  | wm123      | Warehouse manager     |
| wemployee | we123      | Warehouse employee    |
| pmanager  | pm123      | Procurement manager   |
| pemployee | pe123      | Procurement employee  |

The login page has one-click buttons that fill these in.

### Try this scenario (matches the activity diagram)
1. Log in as **wemployee** > Stock: issue some Sugar so it falls further below its minimum.
2. Log in as **pemployee** > the Dashboard shows the low-stock alert > **Create order** (quantity is pre-filled).
3. Log in as **pmanager** > Purchase orders > Open the order > **Approve** (or Reject).
4. Log in as **pemployee** > open the order > **Send to supplier**.
5. Log in as **wemployee** > open the order > choose a warehouse > **Receive goods**. Stock increases automatically.
6. Log in as **owner** or **admin** > **Audit log** shows who did each step and when.

## Other ways to run the frontend
| Goal | Command (in `frontend/`) |
|------|--------------------------|
| Live development | `npm run dev` (port 5173, proxies `/api` to the backend) |
| Build for hosting anywhere | `npm run build` (output in `frontend/dist`) |
| Let Spring Boot serve the UI too (single address `http://localhost:8080`) | `npm run build:backend` (copies the build into `backend/src/main/resources/static`) |
| Frontend on a different address than the backend, no proxy | copy `.env.example` to `.env`, set `VITE_API_BASE=http://localhost:8080`; the backend allows the origins listed in `app.cors.allowed-origins` (default `http://localhost:5173`) |

If the backend uses another port, copy `frontend/.env.example` to `frontend/.env` and set `API_TARGET`.

## Frontend structure (`frontend/`)
```
vite.config.js       dev server (port 5173) and the /api proxy
src/
  main.jsx, App.jsx  entry point and routes (HashRouter)
  api.js             the only place that calls the backend (fetch wrapper, error handling)
  auth.jsx           login state, ROLE names (same as the Java enum) and PERM rules that hide buttons by role
  useApi.js          small hook: load data, loading / error states, reload
  components/        ui.jsx (Button, Modal, DataTable with sorting + paging, Toasts, ...) and Layout.jsx (sidebar)
  pages/             Login, Dashboard, Products, Stock, Orders, Suppliers, Warehouses, Audit, Users
  styles.css         design tokens (colors, fonts, spacing) and all component styles
```
Libraries: React 18, React Router 7, Recharts 3, lucide-react (icons), IBM Plex fonts. `npm audit` reports 0 vulnerabilities.

**What the UI offers**
| Page            | What you can do                                                                                   |
|-----------------|---------------------------------------------------------------------------------------------------|
| Dashboard       | KPIs, chart of stock vs minimum level, units per warehouse, order pipeline, low-stock list with a one-click "Create order" (quantity pre-filled with the suggested reorder), recent movements |
| Products        | Search, category filter, "low stock only", sortable columns, add product, change minimum stock     |
| Stock           | Stock per warehouse (search + warehouse filter), movement history, Receive / Issue / Count (adjust) / Transfer dialogs that show the quantity available |
| Purchase orders | Status filters with counts, create order with several products, order detail with progress steps, Approve / Reject / Send / Receive goods by role, Print or Save as PDF |
| Suppliers, Warehouses | Lists with search, add new                                                                  |
| Audit log       | Search by user or details, filter by action, paging                                               |
| Users           | Add accounts and choose a role (the role list comes from the Java `Role` enum via `/api/roles`)   |

Every role sees only its own menu items and buttons; the backend still enforces the same rules, so hiding a button is
only for convenience. The layout works on phones (menu becomes a slide-in drawer).

## Backend structure (`backend/`)
```
src/main/java/com/scim/
  model/      JPA entities = database tables. All fields private; Lombok generates the accessors. Role.java = enum of the six roles.
  repo/       Spring Data repositories (database access only)
  dto/        Request objects sent by the UI (ProductRequest, StockRequest, OrderRequest, ...)
  service/    ALL business logic and validation (ProductService, StockService, PurchaseOrderService, ...)
  web/        Thin REST controllers: check the user's role (Auth) and call one service method
  exception/  BadRequest / NotFound / Conflict / Unauthorized / Forbidden + GlobalExceptionHandler
  config/     CorsConfig (which frontend addresses may call the API directly)
src/main/resources/
  application.properties   database, Flyway and CORS settings
  db/migration/            Flyway SQL files (V1 tables, V2 demo data, ...)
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

## Main REST endpoints
`POST /api/login` `GET /api/me` `GET|POST /api/products` `GET|POST /api/suppliers` `GET|POST /api/warehouses`
`GET /api/stock` `GET /api/stock/low` `GET /api/stock/movements` `POST /api/stock/{in|out|adjust|transfer}`
`GET|POST /api/purchase-orders` `POST /api/purchase-orders/{id}/{approve|reject|send|receive}`
`GET|POST /api/users` `GET /api/audit`
