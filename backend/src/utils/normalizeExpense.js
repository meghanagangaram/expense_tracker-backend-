function toNumber(value) {
  const n = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? Math.max(n, 0) : 0;
}

export function normalizeExpense(input = {}) {
  const items = Array.isArray(input.items)
    ? input.items.map((item) => {
        const quantity = toNumber(item.quantity || 1) || 1;
        const unitPrice = toNumber(item.unitPrice ?? item.price);
        const totalPrice = toNumber(item.totalPrice ?? item.total ?? quantity * unitPrice);

        return {
          name: String(item.name || item.itemName || "Unknown item").trim(),
          quantity,
          unitPrice,
          totalPrice
        };
      })
    : [];

  const itemSum = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const subtotal = toNumber(input.subtotal) || itemSum;
  const tax = toNumber(input.tax);
  const total = toNumber(input.total) || Number((subtotal + tax).toFixed(2));

  return {
    storeName: String(input.storeName || input.merchant || "Unknown store").trim(),
    purchaseDate: input.purchaseDate || input.date || null,
    currency: String(input.currency || "USD").trim().toUpperCase(),
    items,
    subtotal: Number(subtotal.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number(total.toFixed(2))
  };
}
