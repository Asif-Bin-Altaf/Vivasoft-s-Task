export function formatBDT(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '৳ 0.00';
  return `৳ ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
