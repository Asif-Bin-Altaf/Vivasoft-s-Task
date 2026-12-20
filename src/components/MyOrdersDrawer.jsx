import { X, Package, RefreshCw, Trash2, Loader2 } from 'lucide-react';
import { formatBDT } from '../utils/format';

export default function MyOrdersDrawer({
  isOpen,
  onClose,
  orders,
  loading,
  error,
  onRefresh,
  onRemoveOrder,
  removingOrderId,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">My Orders</h2>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
              {orders.length}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh orders"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {orders.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-12 w-12 text-slate-300 mb-3" />
              <p className="text-sm font-semibold text-slate-700">
                No orders yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Click &ldquo;Buy Now&rdquo; on any shoe to place your first order.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isRemoving = removingOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-600">
                      Order #{order.id}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Confirmed
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveOrder(order.id)}
                        disabled={removingOrderId !== null}
                        title="Remove order"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isRemoving ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Remove
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-900">
                    {order.product_name}
                  </p>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {order.customer_name} &bull; Qty: {order.quantity}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatBDT(order.total_price)}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                    Ordered on {order.created_at}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
