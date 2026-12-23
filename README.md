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
  api.js             the only place that calls the backend: fetch wrapper, JWT (sent as the Authorization header),
                     error handling, and the paging helpers getPage() / getAll()
  auth.jsx           login state, ROLE names (same as the Java enum) and PERM rules that hide buttons by role
  useApi.js          small hook: load data, loading / error states, reload
  useServerTable.js  hook for lists that the backend searches, sorts and pages (filters, page, sort, loading, error)
  i18n/              translations: index.js (setup, <html lang dir>, saved choice), locales/en.json + ar.json (every UI
                     text), useFormat.js (dates and numbers in the active language), errors.js (translates backend messages)
  components/        ui.jsx (Button, Modal, DataTable with sorting + paging, Toasts, ...) and Layout.jsx (sidebar)
  pages/             Login, Dashboard, Products, Stock, Orders, Suppliers, Warehouses, Audit, Users
  styles.css         design tokens (colors, fonts, spacing) and all component styles
```
Libraries: React 18, React Router 7, Recharts 3, lucide-react (icons), IBM Plex fonts. `npm audit` reports 0 vulnerabilities.

**What the UI offers**
| Page            | What you can do                                                                                   |
|-----------------|---------------------------------------------------------------------------------------------------|
| Dashboard       | KPIs, chart of stock vs minimum level, units per warehouse, order pipeline, low-stock list with a one-click "Create order" (quantity pre-filled with the suggested reorder), recent movements |
| Products        | Search, category filter, "Low stock only" filter, sortable columns and paging (all by the backend), add product, change minimum stock |
| Stock           | Stock per warehouse and movement history, both searched / sorted / paged by the backend (movements also filter by type and date range), Receive / Issue / Count (adjust) / Transfer dialogs that show the quantity available |
| Purchase orders | Status chips with counts, supplier and date-range filters (all by the backend), create order with several products, order detail with progress steps, Approve / Reject / Send / Receive goods by role, Print or Save as PDF |
| Suppliers       | Search, sort and paging by the backend, add new                                                   |
| Warehouses      | Search by name or location, location filter, sort, paging (by the backend), add new               |
| Audit log       | Whole history, newest first; search by user or details, filter by action and date range, sort, page (all by the backend) |
| Users           | Search by username or name, role filter, sort, paging (by the backend), add accounts and choose a role, delete accounts (with a confirmation dialog; your own account has no delete button) (the role list comes from the Java `Role` enum via `/api/roles`) |

Every role sees only its own menu items and buttons; the backend still enforces the same rules, so hiding a button is
only for convenience. The layout works on phones (menu becomes a slide-in drawer).

**How the frontend uses the backend's pagination.** The login token is kept in the browser's `localStorage`; when the
backend answers 401 (token expired or invalid) the UI returns to the login page and says why.
- **Server-searched lists** (products, warehouses, users, suppliers, purchase orders, stock levels, stock movements,
  audit log) use the
  `POST .../search` endpoints through the `useServerTable` hook: it keeps the filters, page and sort, waits a moment
  after typing before asking the backend, and returns `rows` plus a `server` object for `DataTable`. In this *server
  mode* the table shows one page, and a column is sortable when it has a `sortKey` (the backend field name, e.g.
  `product.name`). `api.search(url, filters, { page, size, sortBy, direction })` is the call underneath.
- **Small lookups** are loaded with `api.getAll(url)`, which reads every page (100 rows each) and returns one array:
  the product / supplier / warehouse dropdowns in dialogs, the stock totals shown next to products and warehouses
  ("In stock", "Products stored", "Total units"; so those columns cannot be sorted by the backend), and the Dashboard.
- Any 2xx status is a success (200 OK, 201 Created); errors come back as `{"message": "..."}`.

## Backend structure (`backend/`)
```
src/main/java/com/scim/
  model/      JPA entities = database tables. All fields private; Lombok generates the accessors. Role.java = enum of the six roles.
  repo/       Spring Data repositories (database access only)
  dto/        Request objects sent by the UI (ProductRequest, StockRequest, OrderRequest, ...)
  service/    ALL business logic and validation (ProductService, StockService, PurchaseOrderService, ...)
  controller/ Thin REST controllers: check the user's role (@PreAuthorize), call one service method, return a ResponseEntity
  exception/  BadRequest / NotFound / Conflict / Unauthorized / Forbidden + GlobalExceptionHandler
  security/   JWT: JwtService (create/check tokens), JwtAuthenticationFilter (reads the Bearer header), SecurityErrorHandler (401/403 as JSON)
  config/     SecurityConfig (which URLs need a login), CorsConfig (which frontend addresses may call the API), OpenApiConfig (Swagger UI)
src/main/resources/
  application.properties   database, Flyway, CORS, JWT, pagination and API-docs settings
  db/migration/            Flyway SQL files (V1 tables, V2 demo data, ...)
```

### Design notes
- **Role enum:** `Role` is a Java `enum` (OWNER, WAREHOUSE_MANAGER, ...). `AppUser.role` is of type `Role`
  and is stored as text in the existing `role` VARCHAR column, so the database did not change.
  Controllers check permissions with `@PreAuthorize("hasRole('ADMIN')")` on the method, never in the method body.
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
| Security                     | JWT login (stateless), roles (each role sees and does only its allowed operations), BCrypt-hashed passwords |
| Administration               | Add users and assign roles                                               |

**Not in this prototype:** AI features (the "suggested reorder" is a simple rule, not AI), backups, supplier
performance analysis, partial deliveries, and PDF export of purchase orders.

## Authentication, pagination and API documentation

**Authentication (JWT).** `POST /api/login` with `{"username": "...", "password": "..."}` returns
`{token, tokenType, expiresInSeconds, user}`. Send the token with every other request as
`Authorization: Bearer <token>`. Nothing about the login is kept on the server while a token is valid. Logging out (`POST /api/logout`) revokes the token: its id
(`jti`) is stored in the `revoked_token` table (Flyway `V3`) until the token would have expired anyway, and every request
with that token is refused afterwards, even if someone copied it. The UI also drops its copy and the other browser tabs
follow. Tokens issued before this feature have no id: they cannot be revoked and simply expire. Without a valid token the API answers **401**; with the wrong role **403**.
Both are JSON like every other error: `{"message": "..."}`.

Settings in `application.properties`:
- `app.jwt.secret` - the signing secret (at least 32 characters). Set it with the `JWT_SECRET` environment variable.
  If it is empty a random secret is generated at every start (works, but a restart logs everybody out).
- `app.jwt.expiration-minutes` - how long a token is valid (default 60).

Passwords are hashed with BCrypt. The demo accounts from V2 still have the old SHA-256 hashes; they are upgraded to
BCrypt automatically the first time each user logs in.

**Pagination.** Every list endpoint (`products`, `suppliers`, `warehouses`, `stock`, `stock/low`, `stock/movements`,
`purchase-orders`, `users`, `audit`) takes `?page=0&size=20&sort=name,asc` (page starts at 0, size is at most 100) and returns
`{content, page, size, totalElements, totalPages, first, last}`. Defaults: ordered by `id`; the audit log, purchase orders
and stock movements are newest first. `stock/low` takes only `page` and `size`.

**Filtering and search.** Next to every list endpoint there is a `POST .../search` endpoint (`/api/products/search`,
`/suppliers/search`, `/warehouses/search`, `/stock/search`, `/stock/movements/search`, `/purchase-orders/search`,
`/users/search`, `/audit/search`), built with `JpaSpecificationExecutor`. The filters are query parameters (listed in
Swagger); empty ones are ignored and the rest are combined with AND. Paging and sorting use
`?page=0&size=10&sortBy=name&direction=asc` (size is at most 100; `sortBy` may be a nested field such as `product.name`;
an unknown field is a 400). The response is the same page envelope as the list endpoints. Text filters ignore
upper/lower case and match any part of the text; `keyword` searches several columns at once; dates are `yyyy-MM-dd`
and include the whole day. Code: `dto/Search*Request`, `specification/*Specification` (+ shared `Specs`), and
`search(...)` in each service. `/products/search` also takes `lowStockOnly=true` (total stock in all warehouses below the
minimum level, a subquery in `ProductSpecification`), and `GET /api/products/categories` lists the categories in use
for filter dropdowns.

**HTTP status codes.** Every controller method returns a `ResponseEntity`. `POST` calls that create something
(`/products`, `/suppliers`, `/warehouses`, `/users`, `/purchase-orders`) answer **201 Created** with the new object;
all other successful calls (reads, searches, login, logout, approve / reject / send / receive, stock operations)
answer **200 OK**; deleting a user (`DELETE /api/users/{id}`, ADMIN only) answers **204 No Content**. Errors: 400 invalid input or unknown sort field, 401 not logged in or token expired, 403 role not
allowed, 404 not found, 409 conflict. Swagger shows the 201 on the create endpoints.

**API documentation.** With the backend running: Swagger UI at http://localhost:8080/swagger-ui.html (log in with
`POST /api/login`, press **Authorize** and paste the token to try the protected endpoints) and the OpenAPI JSON at
http://localhost:8080/v3/api-docs. Turn both off in production with `springdoc.api-docs.enabled=false` and
`springdoc.swagger-ui.enabled=false`.

**Deleting a user.** `DELETE /api/users/{id}` (ADMIN only, 204): you cannot delete your own account (400), an unknown id is a
404, and the action is written to the audit log (`USER_DELETED`). Orders, stock movements and the audit log keep the
username as text, so history stays intact. The deleted user's token is refused at once (the JWT filter checks that the
account still exists), the UI then returns to the login page.

## Languages (English / Arabic)
The UI is available in English (default) and Arabic. The toggle is in the header; the choice is kept in `localStorage`
(`scim.lang`) and the language changes instantly, without a reload. Built with `i18next` + `react-i18next`.
- **Texts:** every user-facing string is in `src/i18n/locales/en.json` and `ar.json` (same keys in both). Components
  use `t('area.key')`. To add a language: add a JSON file, import it in `i18n/index.js` and add it to `LANGUAGES`.
- **Direction:** `i18n/index.js` sets `<html lang="ar" dir="rtl">` (and back to `en` / `ltr`). The CSS uses logical
  properties (`inline-start`, `text-align: end`, ...), so the sidebar, tables, margins and icons mirror by themselves;
  directional icons use the `rtl-flip` class and the Recharts charts are mirrored by hand (Dashboard).
- **Backend data is not translated.** Names (products, suppliers, warehouses) are shown as stored. Enums and codes from
  the API are mapped to keys: order status (`status.*`), movement type (`movementType.*`), role (`roles.*`).
  Backend error messages are English, so `i18n/errors.js` recognises the known ones and shows `apiErrors.*`; an unknown
  message is shown as received.
- **Dates and numbers** use `Intl` with the active locale (`en-US`, `ar-EG`: Arabic-Indic digits). Use `useFormat()`.
  For Latin digits in Arabic change the locale to `ar-EG-u-nu-latn` in `i18n/index.js`.

## Main REST endpoints
`POST /api/login` `POST /api/logout` `GET /api/me` `GET /api/roles` `GET|POST /api/products` `GET /api/products/categories` `PUT /api/products/{id}/min-stock`
`GET|POST /api/suppliers` `GET|POST /api/warehouses`
`GET /api/stock` `GET /api/stock/low` `GET /api/stock/movements` `POST /api/stock/{in|out|adjust|transfer}`
`GET|POST /api/purchase-orders` `POST /api/purchase-orders/{id}/{approve|reject|send|receive}`
`GET|POST /api/users` `DELETE /api/users/{id}` `GET /api/audit`
`POST /api/{products|suppliers|warehouses|stock|stock/movements|purchase-orders|users|audit}/search`
