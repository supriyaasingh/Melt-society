/** Money helpers — all amounts are integer paise. Safe for client & server. */
const whole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatINR(paise: number | null | undefined): string {
  if (paise == null) return "Price at launch";
  return (paise % 100 === 0 ? whole : exact).format(paise / 100);
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number | null | undefined): string {
  if (paise == null) return "";
  return (paise / 100).toFixed(2).replace(/\.00$/, "");
}

export function shippingFor(
  subtotalPaise: number,
  feePaise: number,
  freeThresholdPaise: number | null,
): number {
  if (subtotalPaise <= 0) return 0;
  if (freeThresholdPaise != null && freeThresholdPaise > 0 && subtotalPaise >= freeThresholdPaise) return 0;
  return Math.max(0, feePaise);
}
