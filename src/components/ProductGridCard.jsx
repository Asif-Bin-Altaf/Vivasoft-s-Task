import { useState } from 'react';
import { ShoppingCart, Footprints, Loader2, Check } from 'lucide-react';
import { formatBDT } from '../utils/format';

export default function ProductGridCard({
  product,
  onBuyNow,
  isBuying,
  alreadyOrdered,
  disableBuy,
}) {
  const [imgError, setImgError] = useState(false);
  const stock = Number(product.stock ?? 0);
  const isOutOfStock = stock <= 0;
  const price = Number(product.price ?? 0);
  const oldPrice = product.old_price
    ? Number(product.old_price)
    : Math.round(price * 1.15);
  const savings = oldPrice > price ? oldPrice - price : 0;

  const imageSrc =
    product.image_url ||
    (product.name ? `/img/${encodeURIComponent(product.name)}.jpg` : null);

  return (
    <div className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-md hover:border-indigo-200 transition-all">
      <div>
        {/* Top Badge + Image Area */}
        <div className="relative mb-4 flex h-48 w-full items-center justify-center rounded-lg bg-slate-50 overflow-hidden">
          {savings > 0 && !isOutOfStock && (
            <span className="absolute top-2 left-2 z-10 rounded-full bg-violet-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Save: {formatBDT(savings).replace('.00', '')}
            </span>
          )}
          {isOutOfStock && (
            <span className="absolute top-2 left-2 z-10 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          )}

          {imageSrc && !imgError ? (
            <img
              src={imageSrc}
              alt={product.name}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/10 to-violet-500/15 text-indigo-600 group-hover:scale-105 transition-transform duration-300">
              <Footprints className="h-12 w-12" />
            </div>
          )}
        </div>

        {/* Title */}
        <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>

        {/* Clean user-friendly highlights */}
        <ul className="mt-2.5 space-y-1 text-xs text-slate-500 list-disc list-inside">
          <li>Breathable lightweight mesh upper</li>
          <li>Cushioned shock-absorbing sole</li>
          <li>
            Availability:{' '}
            <span
              className={
                isOutOfStock
                  ? 'font-semibold text-red-600'
                  : 'font-semibold text-emerald-600'
              }
            >
              {isOutOfStock ? 'Out of Stock' : `${stock} in stock`}
            </span>
          </li>
        </ul>
      </div>

      {/* Price & Buy Now */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-baseline justify-center gap-2 mb-3">
          <span className="text-base font-extrabold text-rose-600">
            {formatBDT(price).replace('.00', '')}
          </span>
          {savings > 0 && (
            <span className="text-xs text-slate-400 line-through">
              {formatBDT(oldPrice).replace('.00', '')}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={isOutOfStock || disableBuy || alreadyOrdered}
          onClick={() => onBuyNow(product)}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
            alreadyOrdered
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white disabled:bg-slate-100 disabled:text-slate-400'
          }`}
        >
          {isBuying ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Ordering...
            </>
          ) : alreadyOrdered ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Ordered
            </>
          ) : (
            <>
              <ShoppingCart className="h-3.5 w-3.5" />
              {isOutOfStock ? 'Out of Stock' : 'Buy Now'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
