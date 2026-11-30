# E-Commerce Management System — Build Report

**Status: ✅ Build passed, all routes smoke-tested (HTTP 200). Not pushed to GitHub (per instructions).**

A standalone store-management app for a solo e-commerce founder: products, orders,
inventory and customers in one clean admin dashboard. No backend, no database, no API
keys — everything runs in the browser.

## Tech

- Next.js 15 (App Router) + TypeScript + React 19
- Clean custom CSS in `app/globals.css` (no Tailwind)
- Data persistence: browser `localStorage` only

## File structure

```
app/
  layout.tsx               Root layout — StoreProvider + Shell
  globals.css              All styles (admin theme, responsive, print/invoice)
  page.tsx                 Dashboard route  → components/DashboardView
  products/page.tsx        → components/ProductsView
  orders/page.tsx          → components/OrdersView
  orders/[id]/page.tsx     → components/OrderDetailView (invoice)
  inventory/page.tsx       → components/InventoryView
  customers/page.tsx       → components/CustomersView
  customers/[phone]/page.tsx → components/CustomerDetailView
  settings/page.tsx        → components/SettingsView
components/
  Shell.tsx                Sidebar (desktop) / top bar (mobile), store name, low-stock badge
  ui.tsx                   StatCard, StatusBadge, Modal, EmptyState
  DashboardView.tsx        Stats, 30-day SVG sales chart, top products, recent orders
  ProductsView.tsx         CRUD + search/filter + CSV import/export
  OrdersView.tsx           Order list, filters, create-order form with live totals
  OrderDetailView.tsx      Order detail, status change, printable invoice
  InventoryView.tsx        Stock table, manual adjustments, adjustment log
  CustomersView.tsx        Customer list derived from orders
  CustomerDetailView.tsx   One customer's stats + full order history
  SettingsView.tsx         Store name, currency, threshold, backup/restore, clear/demo
lib/
  types.ts                 Product, Order, OrderItem, StockAdjustment, Settings, StoreData
  store.tsx                React context store: loads/saves localStorage, all actions
  seed.ts                  Demo data (8 products, 10 orders) + empty-data factory
  utils.ts                 Money/date formatting, CSV parse/write, file download, uid
```

## Where the data lives

Everything is one JSON object under the `localStorage` key **`ems-store-v1`**:
`{ products, orders, adjustments, settings, initialized }`. The store loads it once on
startup and re-saves on every change. On the very first run (no saved data) it seeds
realistic demo data: 8 ordinary shop products and 10 orders spread over the last 30
days with mixed statuses. Settings → "Load Demo Data" re-seeds at any time; "Clear All
Data" wipes to an empty store and does **not** reseed (the `initialized` flag prevents it).

## How each module works

1. **Dashboard** — Revenue, order count, average order value and estimated profit are
   computed live from orders (cancelled orders excluded; profit = revenue − product
   costs, with delivery charges treated as pass-through). Low-stock alert count uses the
   Settings threshold. The sales chart is an inline SVG bar chart of revenue per day for
   the last 30 days. Top-5 products by revenue and the 6 most recent orders are listed.
2. **Products** — Full CRUD via modal form (name, SKU, category, selling price, cost
   price, stock, optional image URL). Live search (name/SKU) + category filter. CSV
   export downloads the catalogue; CSV import expects headers
   `name,sku,category,price,cost,stock` and **updates existing products when the SKU
   already exists**, otherwise adds new ones.
3. **Orders** — Create form: customer name/phone/address, product picker with quantity
   editing, live subtotal/total, delivery charge and discount. Saving an order
   **deducts stock automatically** and validates quantities against available stock.
   Statuses: Pending → Confirmed → Shipped → Delivered, plus Cancelled — **cancelling
   restores stock** (and un-cancelling deducts it again). Deleting a non-cancelled order
   also restores stock. List supports status filter + search (order no / name / phone).
   The detail page has a **printable invoice** (print stylesheet hides the app chrome
   and prints store name, customer, items and totals).
4. **Inventory** — Every product's stock in one table with In stock / Low stock /
   Out of stock badges against the configurable threshold (low rows are highlighted).
   Manual adjustments (+/− quantity with a reason) are applied immediately and recorded
   in the **adjustment log** (date, product, delta, reason). Automatic stock movements
   from orders are not mixed into this log.
5. **Customers** — Built automatically from orders, grouped by **phone number**:
   order count, total spent (excluding cancelled), last order date. Clicking a customer
   opens their full order history with per-order status and totals.
6. **Settings** — Store name (header + invoice), currency **BDT ৳ (default) or USD $**
   applied to every money display, low-stock threshold, **full JSON backup export**,
   **restore from backup file** (validated before applying), Load Demo Data, and
   Clear All Data (with confirmation).

## Verification

- `npm install` — clean.
- `npm run build` — ✅ passed (type-check + lint clean; 9 routes generated).
- `npm run start` smoke test — ✅ HTTP 200 on `/`, `/products`, `/orders`,
  `/orders/<seeded-id>`, `/inventory`, `/customers`, `/customers/<phone>`, `/settings`.
- Client bundle confirmed to contain the seed data and storage logic (data loads
  client-side from localStorage after hydration, as designed).

## Known limits (by design)

- **Single browser, single user.** Data lives in one browser's localStorage — it does
  not sync between devices or browsers, and clearing browser storage deletes it unless
  a JSON backup was exported. This is intentional for a standalone, zero-backend tool.
- localStorage size (~5 MB) caps total data at roughly a few thousand orders.
- Order items keep the price/cost snapshot from order time, so later product price
  edits never rewrite past orders (correct accounting behaviour).
- The demo seed marks one order Cancelled; its items were never deducted from the
  demo stock numbers (stock figures are illustrative starting values).
- No authentication — anyone with access to the browser can open the app.
