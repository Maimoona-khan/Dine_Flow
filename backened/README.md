# Backend setup

1. Copy `.env.example` to `.env` and set `MONGO_URI` and a long random `JWT_SECRET`.
2. Use MongoDB Atlas or another replica-set deployment. Restaurant registration and bill payment/refund accounting use MongoDB transactions.
3. Install dependencies with `npm install`.
4. Run `npm run dev`, then create a restaurant and its first admin account from the registration page. Registration accepts `{ "restaurantName": "...", "email": "...", "password": "..." }`. Passwords must be at least 12 characters and are stored as bcrypt hashes.

Each registration creates an independent restaurant and admin. Admins can add admins, managers, staff, and kitchen heads within their own restaurant. Managers sign in at `/manager/login`; staff and Kitchen Heads use their respective login pages.

Admins can create restaurant-scoped page access roles in **Role Management**, then assign one while creating a user or change it in **User Management**. Custom roles control access to dashboard, menu, categories, floors/tables, staff, orders, kitchen, billing, cash, and expenses. A user must sign in again after an administrator changes their assigned role. Existing accounts without a custom role keep their standard account-type access.

- `GET /api/access-roles` — list roles and supported page keys.
- `POST /api/access-roles` — create `{ "name": "...", "pages": ["menu", "orders"] }`.
- `PUT /api/access-roles/:id` — update a role's name and page keys.
- `DELETE /api/access-roles/:id` — delete an unassigned role.

Assign a role to a team account with `accessRoleId` in `POST /api/users/register` or `PUT /api/users/:id`. The role list and user assignments are scoped to the signed-in restaurant.

`GET /api/admin/setup-status` reports that restaurant registration is available. `POST /api/admin/register` creates a restaurant and its first admin. `POST /api/admin/login` accepts `{ "email": "...", "password": "..." }`; team accounts use `POST /api/auth/login`.

On startup, records from an older single-restaurant database that lack `restaurantId` are assigned to a single `DineFlow Restaurant` tenant. New records get their tenant from the authenticated account. API clients must not send a tenant ID to select or change their data scope.

## Public customer website API

Set `PUBLIC_RESTAURANT_SLUG` in `.env` and set matching `VITE_RESTAURANT_SLUG` in the frontend. Public requests send `X-Restaurant-Slug` and are resolved to an active restaurant on the backend. The Public endpoints expose non-deleted menu items unless explicitly marked out of
stock. Public categories include all active, non-deleted categories, including
categories that currently have no in-stock items:

- `GET /api/public/restaurant`
- `GET /api/public/categories`
- `GET /api/public/menu`
- `POST /api/public/orders`
- `POST /api/public/orders/track`

Public orders accept takeaway or delivery, use the existing backend menu-price validation, and are marked `orderSource: "website"`. Cash is the supported public payment method unless a verified payment gateway is integrated. Public order creation requires an `idempotencyKey`; tracking requires the order number plus a verified phone number or tracking token. Tracking tokens are stored only as SHA-256 hashes.

## Cash management

Cash records are restaurant-scoped. The opening balance is a one-time permanent setup; cash sales, cash refunds, and cash expenses are append-only ledger events. Dashboard totals are calculated by the backend:

`currentCash = openingBalance + cashIn - cashOut`

Only actual cash payments/refunds and recorded cash expenses affect this balance. Order creation, payment method defaults, cancellations, and card/online payments do not create cash movements. Cancellations do not automatically refund money.

All cash endpoints require an authenticated admin or manager. Creating the opening setup is admin-only:

- `GET /api/cash/setup` — read setup status and locked opening balance.
- `POST /api/cash/setup` — create the one-time setup with `{ "openingBalance": 50000 }`.
- `GET /api/cash/dashboard` — opening balance, cash in/out, current cash, and recent transactions.
- `GET /api/cash/transactions?page=1&limit=20&type=in&from=...&to=...` — paginated ledger history; filters are optional.
- `POST /api/cash/expenses` — record `{ "amount": 250, "category": "Supplies", "description": "...", "idempotencyKey": "..." }`. This endpoint records a cash expense only.

Bill payments are recorded using `POST /api/bills/:billId/payment` with `{ "amount": 100, "method": "cash|card|online", "idempotencyKey": "..." }`. The bill payment and cash-ledger entry are committed atomically. Use a stable idempotency key when retrying a request.

Record a refund explicitly through `POST /api/bills/:billId/refund` with the refund amount, original payment method, and an idempotency key. A cash refund creates a cash-out transaction; card/online refunds are retained in bill refund history without changing cash in hand. Direct order payment-status updates cannot mark orders paid or refunded.

## Kitchen display and Kitchen Head access

Admins can create Kitchen Head accounts from Staff & Kitchen Head Management in the admin panel. Kitchen Heads sign in at `/kitchen-head/login` and use the Kitchen Orders dashboard. Their account is limited to the kitchen order endpoints.

The authenticated kitchen endpoints are available to admins, managers, staff, and Kitchen Heads:

- `GET /api/kitchen/orders` returns active kitchen orders for the signed-in restaurant.
- `PATCH /api/kitchen/orders/:id/status` advances an order through `preparing`, `ready`, and `completed`. New or confirmed orders can start preparing; invalid or stale transitions are rejected.

Kitchen clients join a restaurant-specific Socket.IO room. The server emits `kitchen:order-updated` after an order is created, cancelled, deleted, or advanced by the kitchen endpoint. The payload includes the order ID, order number, status, and creation time; clients should refresh their active order list when they receive it.
