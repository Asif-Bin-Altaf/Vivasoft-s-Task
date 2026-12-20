import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { createOrder, deleteOrder, fetchOrders, fetchProducts } from './services/api';
import {
  getOrCreateIdempotencyKey,
  rotateIdempotencyKey,
} from './utils/idempotency';
import Navbar from './components/Navbar';
import ProductGridCard from './components/ProductGridCard';
import MyOrdersDrawer from './components/MyOrdersDrawer';

export default function App() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Shoes');
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);

  // Subtle toast feedback after 1-click Buy Now
  const [toast, setToast] = useState(null);

  // Silent idempotency key & dual submission lock (prevent duplicate orders)
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    getOrCreateIdempotencyKey()
  );
  const submitLockRef = useRef(false);
  const [buyingProductId, setBuyingProductId] = useState(null);
  const [removingOrderId, setRemovingOrderId] = useState(null);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const list = await fetchProducts();
      setProducts(list);
    } catch (err) {
      setProductsError(
        err instanceof Error ? err.message : 'Unable to load products'
      );
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const list = await fetchOrders();
      setOrders(list);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load orders'
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const list = await fetchProducts();
        if (active) setProducts(list);
      } catch (err) {
        if (active) {
          setProductsError(
            err instanceof Error ? err.message : 'Unable to load products'
          );
        }
      } finally {
        if (active) setProductsLoading(false);
      }

      try {
        const orderList = await fetchOrders();
        if (active) setOrders(orderList);
      } catch (err) {
        if (active) {
          setOrdersError(
            err instanceof Error ? err.message : 'Unable to load orders'
          );
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const orderedProductIds = useMemo(() => {
    return new Set(orders.map((o) => Number(o.product_id)));
  }, [orders]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name
        ?.toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      const matchesCategory =
        activeCategory === 'All Shoes' ||
        p.name?.toLowerCase().includes(activeCategory.toLowerCase()) ||
        p.category?.toLowerCase() === activeCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, activeCategory]);

  const handleDirectBuyNow = async (product) => {
    if (
      submitLockRef.current ||
      buyingProductId !== null ||
      !product ||
      orderedProductIds.has(Number(product.id))
    ) {
      return;
    }

    submitLockRef.current = true;
    setBuyingProductId(product.id);

    try {
      const res = await createOrder({
        productId: product.id,
        customerName: 'Guest Customer',
        quantity: 1,
        idempotencyKey,
      });

      if (res.ok) {
        setIdempotencyKey(rotateIdempotencyKey());
        await Promise.all([loadProducts(), loadOrders()]);
        setToast({
          type: 'success',
          message: res.data?.is_duplicate
            ? `${product.name} order already recorded (duplicate prevented).`
            : `${product.name} added to My Orders!`,
        });
      } else {
        setToast({
          type: 'error',
          message:
            res.data?.message || 'Could not place order. Please try again.',
        });
      }
    } finally {
      submitLockRef.current = false;
      setBuyingProductId(null);
    }
  };

  const handleRemoveOrder = async (orderId) => {
    if (removingOrderId !== null) return;
    setRemovingOrderId(orderId);
    try {
      await deleteOrder(orderId);
      await Promise.all([loadOrders(), loadProducts()]);
      setToast({
        type: 'success',
        message: `Order #${orderId} removed.`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to remove order.',
      });
    } finally {
      setRemovingOrderId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        orderCount={orders.length}
        onOpenOrders={() => {
          setIsOrdersOpen(true);
          loadOrders();
        }}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6">
        {productsError && products.length === 0 ? (
          <div className="rounded-xl border border-red-200 bg-white p-6 text-center shadow-2xs">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-900">
              Unable to load shoes right now
            </p>
            <p className="text-xs text-slate-500 mt-1">{productsError}</p>
            <button
              type="button"
              onClick={loadProducts}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        ) : productsLoading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-96 rounded-xl border border-slate-200 bg-white p-4 animate-pulse"
              >
                <div className="h-44 rounded-lg bg-slate-200 mb-4" />
                <div className="h-4 w-3/4 rounded bg-slate-200 mb-2" />
                <div className="h-3 w-1/2 rounded bg-slate-200 mb-6" />
                <div className="h-9 rounded-lg bg-slate-200 mt-auto" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No shoes found matching your selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('All Shoes');
              }}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Show all shoes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ProductGridCard
                key={product.id}
                product={product}
                onBuyNow={handleDirectBuyNow}
                isBuying={buyingProductId === product.id}
                alreadyOrdered={orderedProductIds.has(Number(product.id))}
                disableBuy={buyingProductId !== null}
              />
            ))}
          </div>
        )}
      </main>

      {/* Non-blocking Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium text-slate-800">
            {toast.message}
          </span>
          {toast.type === 'success' && (
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setIsOrdersOpen(true);
              }}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              View
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <MyOrdersDrawer
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        orders={orders}
        loading={ordersLoading}
        error={ordersError}
        onRefresh={loadOrders}
        onRemoveOrder={handleRemoveOrder}
        removingOrderId={removingOrderId}
      />
    </div>
  );
}
