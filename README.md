# E-Commerce Management System

A complete management dashboard for a small e-commerce store — products, orders, inventory, customers and sales analytics in one place. No backend and no database setup: all data is stored in the browser (localStorage), so it works the moment it is deployed.

## Modules

- **Dashboard** — revenue, order count, average order value, estimated profit, low-stock alerts, last-30-days sales chart, top products, recent orders.
- **Products** — full CRUD (name, SKU, category, price, cost, stock, image), search and category filter, CSV import/export.
- **Orders** — create orders with a product picker and live totals; stock is deducted automatically on order and restored on cancellation; statuses Pending → Confirmed → Shipped → Delivered / Cancelled; printable invoice per order.
- **Inventory** — stock levels with low/out-of-stock highlighting, manual adjustments with reasons, full adjustment log.
- **Customers** — built automatically from orders (grouped by phone): order count, total spent, order history.
- **Settings** — store name, currency (BDT ৳ / USD $), low-stock threshold, full JSON backup export/restore, demo data load, clear all data.

The app seeds demo data on first run (8 products, 10 orders) so every screen works instantly; demo data can be cleared in Settings.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Tech

Next.js (App Router) + TypeScript, custom CSS, data layer in `lib/` (types, store, seed, utilities), one component per module in `components/`.

## Note

Data lives in a single browser's localStorage by design — use Settings → Export Backup to move data between browsers or keep a copy.
