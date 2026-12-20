# Viva Shoes — Idempotent Order System

**Live Demo:** https://glistening-sprite-4a755f.netlify.app/

A clean, responsive React.js (Vite + Tailwind CSS) e-commerce storefront backed by PHP + MySQL (XAMPP) that strictly prevents duplicate orders across double-clicks, slow networks, page reloads, and concurrent race conditions.

## 3-Layer Duplicate Order Protection

1. **Frontend (React + `sessionStorage` + Dual Lock)**
   - Generates a UUID v4 (`crypto.randomUUID()`) and persists it in `sessionStorage` under `pending_order_idempotency_key` until the order succeeds. If the user reloads during a slow network request, the exact same `Idempotency-Key` is reused.
   - Uses both a synchronous `useRef(false)` lock (`submitLockRef`) and React state (`buyingProductId`) to block rapid double-clicks from firing parallel requests.

2. **Backend (PHP PDO Transaction + Row Locking)**
   - Reads `Idempotency-Key` from the request header (`Idempotency-Key`) or JSON body (`idempotency_key`).
   - Checks if an order with that `idempotency_key` already exists and returns it (`HTTP 200`, `is_duplicate: true`) without creating a new order.
   - Wraps order insertion and stock decrement in a `PDO` transaction using `SELECT ... FOR UPDATE` to prevent stock race conditions.

3. **Database (MySQL `UNIQUE` Constraint)**
   - Enforces a `UNIQUE` index on `orders.idempotency_key`.
   - Catches concurrent millisecond race conditions (`SQLSTATE 23000` / Duplicate Entry `1062`) and safely rolls back and returns the single existing order.

## Setup Instructions

### 1. Database Setup (XAMPP MySQL)
Import [`schema.sql`](./schema.sql) in phpMyAdmin (or run it via MySQL CLI) to create `vivasoft_order_db`, the `products` and `orders` tables, and sample products.

### 2. Backend API (XAMPP `htdocs/order-api`)
Place the PHP API files (`db.php`, `get_products.php`, `get_order.php`, `create_order.php`, `delete_order.php`) inside `C:\xampp\htdocs\order-api\` and ensure Apache & MySQL are running in XAMPP.

### 3. Frontend (React + Vite)
```bash
npm install
npm run dev
```
