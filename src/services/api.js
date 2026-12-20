export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost/order-api';

const MOCK_PRODUCTS_KEY = 'viva_shoes_mock_products';
const MOCK_ORDERS_KEY = 'viva_shoes_mock_orders';
const MOCK_NEXT_ID_KEY = 'viva_shoes_mock_next_id';

const DEFAULT_PRODUCTS = [
  { id: 1, name: 'Classic Running Shoes', price: 2500, stock: 10 },
  { id: 2, name: 'Urban Street Sneakers', price: 3200, stock: 8 },
  { id: 3, name: 'AirFlex Sports Runner', price: 3850, stock: 12 },
  { id: 4, name: 'Everyday Casual Loafers', price: 2150, stock: 6 },
];

function shouldUseMock() {
  if (import.meta.env.VITE_USE_MOCK === 'true') return true;
  if (import.meta.env.VITE_API_BASE_URL) return false;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    return host !== 'localhost' && host !== '127.0.0.1';
  }
  return false;
}

function readMockProducts() {
  try {
    const raw = localStorage.getItem(MOCK_PRODUCTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PRODUCTS.map((p) => ({ ...p }));
}

function writeMockProducts(products) {
  try {
    localStorage.setItem(MOCK_PRODUCTS_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage errors
  }
}

function readMockOrders() {
  try {
    const raw = localStorage.getItem(MOCK_ORDERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return [];
}

function writeMockOrders(orders) {
  try {
    localStorage.setItem(MOCK_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { status: 'error', message: text };
  }
}

/**
 * Fetches available products from GET /get_products.php (or mock store on static deploy)
 */
export async function fetchProducts() {
  if (shouldUseMock()) {
    return readMockProducts();
  }

  const response = await fetch(`${API_BASE_URL}/get_products.php`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || `Failed to load products (HTTP ${response.status})`);
  }
  return Array.isArray(data.products) ? data.products : [];
}

/**
 * Fetches recent orders from GET /get_order.php (or mock store on static deploy)
 */
export async function fetchOrders() {
  if (shouldUseMock()) {
    return readMockOrders();
  }

  const response = await fetch(`${API_BASE_URL}/get_order.php`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || `Failed to load orders (HTTP ${response.status})`);
  }
  return Array.isArray(data.orders) ? data.orders : [];
}

/**
 * Submits an order to POST /create_order.php with Idempotency-Key header & payload
 * (or mock store on static deploy).
 */
export async function createOrder({ productId, customerName, quantity, idempotencyKey }) {
  if (shouldUseMock()) {
    const orders = readMockOrders();
    const products = readMockProducts();
    const trimmedName = customerName.trim();
    const qty = Number(quantity) || 1;
    const pid = Number(productId);

    const existingByKey = orders.find((o) => o.idempotency_key === idempotencyKey);
    const existingByProduct = orders.find(
      (o) => Number(o.product_id) === pid && o.customer_name === trimmedName
    );
    const existing = existingByKey || existingByProduct;

    if (existing) {
      return {
        ok: true,
        status: 200,
        data: {
          status: 'success',
          message: 'Duplicate request prevented. Returning existing order.',
          is_duplicate: true,
          order: existing,
        },
      };
    }

    const product = products.find((p) => Number(p.id) === pid);
    if (!product) {
      return {
        ok: false,
        status: 404,
        data: { status: 'error', message: 'Product not found.' },
      };
    }
    if (product.stock < qty) {
      return {
        ok: false,
        status: 409,
        data: { status: 'error', message: 'Insufficient stock available.' },
      };
    }

    const nextId = Number(localStorage.getItem(MOCK_NEXT_ID_KEY) || '1');
    localStorage.setItem(MOCK_NEXT_ID_KEY, String(nextId + 1));

    const newOrder = {
      id: nextId,
      product_id: pid,
      product_name: product.name,
      customer_name: trimmedName,
      quantity: qty,
      total_price: Number(product.price) * qty,
      idempotency_key: idempotencyKey,
      status: 'confirmed',
      created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    product.stock -= qty;
    writeMockProducts(products);
    writeMockOrders([newOrder, ...orders]);

    return {
      ok: true,
      status: 201,
      data: {
        status: 'success',
        message: 'Order placed successfully!',
        is_duplicate: false,
        order: newOrder,
      },
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/create_order.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        product_id: Number(productId),
        customer_name: customerName.trim(),
        quantity: Number(quantity),
        idempotency_key: idempotencyKey,
      }),
    });

    const data = await parseJsonSafe(response);
    return {
      ok: response.ok && data.status !== 'error',
      status: response.status,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: {
        status: 'error',
        message: error instanceof Error ? error.message : 'Network error: Unable to reach API',
      },
    };
  }
}

/**
 * Deletes an order via POST /delete_order.php (or mock store on static deploy)
 */
export async function deleteOrder(orderId) {
  if (shouldUseMock()) {
    const orders = readMockOrders();
    const target = orders.find((o) => Number(o.id) === Number(orderId));
    if (!target) {
      throw new Error('Order not found.');
    }

    const remaining = orders.filter((o) => Number(o.id) !== Number(orderId));
    writeMockOrders(remaining);
    if (remaining.length === 0) {
      localStorage.setItem(MOCK_NEXT_ID_KEY, '1');
    }

    const products = readMockProducts();
    const product = products.find((p) => Number(p.id) === Number(target.product_id));
    if (product) {
      product.stock += Number(target.quantity);
      writeMockProducts(products);
    }

    return { status: 'success', message: 'Order removed successfully.' };
  }

  const response = await fetch(`${API_BASE_URL}/delete_order.php`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ order_id: Number(orderId) }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok || data.status === 'error') {
    throw new Error(data.message || `Failed to remove order (HTTP ${response.status})`);
  }
  return data;
}
