// Shared by the invoice preview and its PDF so both print the same text.

// Money with two decimals: 2 -> "$2.00", "11.5" -> "$11.50".
export const money = (value) => `$${Number(value || 0).toFixed(2)}`;

// A stored code as words: "pay_at_shop" -> "Pay at shop", "partially_refunded" -> "Partially refunded".
export const label = (value) => {
  const text = String(value || "N/A").replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
