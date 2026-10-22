export const UNITS = {
  mg: { dimension: "weight", factor: 0.001, label: "mg" },
  g: { dimension: "weight", factor: 1, label: "g" },
  kg: { dimension: "weight", factor: 1000, label: "kg" },
  ml: { dimension: "volume", factor: 1, label: "ml" },
  L: { dimension: "volume", factor: 1000, label: "L" },
  pcs: { dimension: "count", factor: 1, label: "pcs" },
} as const;

export type Unit = keyof typeof UNITS;
export type Dimension = (typeof UNITS)[Unit]["dimension"];
export type Promotion = "none" | "percentage" | "fixed" | "buy-get";

export interface Product {
  id: string;
  name: string;
  price: string;
  quantity: string;
  unit: Unit;
  packs: string;
  promotion: Promotion;
  discount: string;
  buy: string;
  free: string;
  cashback: string;
  cashbackCap: string;
  includeCashback: boolean;
}

export interface ProductResult {
  product: Product;
  dimension: Dimension;
  totalQuantity: number;
  originalCost: number;
  checkoutCost: number;
  cashbackAmount: number;
  effectiveCost: number;
  baseUnitPrice: number;
}

export type Calculation =
  | { valid: true; value: ProductResult }
  | { valid: false; errors: Partial<Record<keyof Product, string>> };

export function createProduct(id: string): Product {
  return {
    id,
    name: "",
    price: "",
    quantity: "",
    unit: "g",
    packs: "1",
    promotion: "none",
    discount: "",
    buy: "2",
    free: "1",
    cashback: "",
    cashbackCap: "",
    includeCashback: false,
  };
}

export function exampleProducts(): Product[] {
  return [
    {
      ...createProduct("example-a"),
      name: "Kopi bubuk · kecil",
      price: "18000",
      quantity: "400",
    },
    {
      ...createProduct("example-b"),
      name: "Kopi bubuk · besar",
      price: "34000",
      quantity: "850",
    },
  ];
}

export function parseDecimal(value: string): number {
  if (!/^\d+(?:[.,]\d*)?$/.test(value.trim())) return NaN;
  return Number(value.trim().replace(",", "."));
}

export function calculateProduct(product: Product): Calculation {
  const errors: Partial<Record<keyof Product, string>> = {};
  const price = parseDecimal(product.price);
  const quantity = parseDecimal(product.quantity);
  const packs = parseDecimal(product.packs);
  if (!Number.isFinite(price) || price < 0 || price > 1e12)
    errors.price = "Isi harga 0–1 triliun rupiah.";
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e9)
    errors.quantity = "Isi jumlah lebih dari 0 (maks. 1 miliar).";
  if (!Number.isInteger(packs) || packs <= 0 || packs > 10000)
    errors.packs = "Isi 1–10.000 isi per kemasan.";
  if (!Object.hasOwn(UNITS, product.unit))
    errors.unit = "Pilih satuan yang tersedia.";
  if (!["none", "percentage", "fixed", "buy-get"].includes(product.promotion))
    errors.promotion = "Pilih jenis promo yang tersedia.";

  let checkoutCost = price;
  let multiplier = 1;
  if (product.promotion === "percentage" || product.promotion === "fixed") {
    const discount = parseDecimal(product.discount);
    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > (product.promotion === "percentage" ? 100 : 1e12)
    ) {
      errors.discount =
        product.promotion === "percentage"
          ? "Diskon harus antara 0–100%."
          : "Isi nominal diskon yang valid.";
    } else {
      checkoutCost = Math.max(
        0,
        product.promotion === "percentage"
          ? price * (1 - discount / 100)
          : price - discount,
      );
    }
  }
  if (product.promotion === "buy-get") {
    const buy = parseDecimal(product.buy);
    const free = parseDecimal(product.free);
    if (!Number.isInteger(buy) || buy < 1 || buy > 1000)
      errors.buy = "Isi 1–1.000 kemasan dibeli.";
    if (!Number.isInteger(free) || free < 1 || free > 1000)
      errors.free = "Isi 1–1.000 kemasan gratis.";
    checkoutCost = price * buy;
    multiplier = buy + free;
  }

  const cashback = product.cashback.trim() ? parseDecimal(product.cashback) : 0;
  const cap = product.cashbackCap.trim()
    ? parseDecimal(product.cashbackCap)
    : Infinity;
  if (!Number.isFinite(cashback) || cashback < 0 || cashback > 100)
    errors.cashback = "Cashback harus antara 0–100%.";
  if (Number.isNaN(cap) || cap < 0 || (cap !== Infinity && cap > 1e12))
    errors.cashbackCap = "Isi batas cashback yang valid.";
  if (Object.keys(errors).length > 0) return { valid: false, errors };

  const cashbackAmount = Math.min(
    checkoutCost,
    (checkoutCost * cashback) / 100,
    cap,
  );
  const effectiveCost = Math.max(
    0,
    checkoutCost - (product.includeCashback ? cashbackAmount : 0),
  );
  const totalQuantity =
    quantity * packs * multiplier * UNITS[product.unit].factor;
  return {
    valid: true,
    value: {
      product,
      dimension: UNITS[product.unit].dimension,
      totalQuantity,
      originalCost:
        price *
        (product.promotion === "buy-get" ? parseDecimal(product.buy) : 1),
      checkoutCost,
      cashbackAmount,
      effectiveCost,
      baseUnitPrice: effectiveCost / totalQuantity,
    },
  };
}

export const BASES = {
  weight: [
    { amount: 100, label: "100 g" },
    { amount: 1000, label: "kg" },
  ],
  volume: [
    { amount: 100, label: "100 ml" },
    { amount: 1000, label: "liter" },
  ],
  count: [{ amount: 1, label: "pcs" }],
} as const;

export function compareProducts(products: Product[]) {
  const calculations = products.map(calculateProduct);
  const results = calculations.flatMap((result) =>
    result.valid ? [result.value] : [],
  );
  const dimensions = new Set(results.map((result) => result.dimension));
  const incompatible = dimensions.size > 1;
  const complete =
    products.length >= 2 && results.length === products.length && !incompatible;
  const ranked = complete
    ? [...results].sort((a, b) => a.baseUnitPrice - b.baseUnitPrice)
    : [];
  const winner = ranked[0];
  const runnerUp = ranked[1];
  const winners = winner
    ? ranked.filter(
        (result) =>
          Math.abs(winner.baseUnitPrice - result.baseUnitPrice) <=
          Math.max(Number.EPSILON, result.baseUnitPrice * 1e-10),
      )
    : [];
  const tied = winners.length > 1;
  const allTied = complete && winners.length === products.length;
  const savings =
    winner && runnerUp ? runnerUp.baseUnitPrice - winner.baseUnitPrice : 0;
  const savingsPercent =
    runnerUp && runnerUp.baseUnitPrice > 0
      ? (savings / runnerUp.baseUnitPrice) * 100
      : 0;
  const cheapestCheckout = complete
    ? [...results].sort((a, b) => a.checkoutCost - b.checkoutCost)[0]
    : undefined;
  return {
    calculations,
    results,
    incompatible,
    complete,
    winner,
    runnerUp,
    winners,
    tied,
    allTied,
    savings,
    savingsPercent,
    cheapestCheckout,
  };
}

const moneyFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});
const preciseMoneyFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});
export function formatMoney(value: number, precise = false): string {
  if (!Number.isFinite(value)) return "Rp—";
  return `Rp${(precise ? preciseMoneyFormatter : moneyFormatter).format(value)}`;
}
export function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits }).format(
    value,
  );
}
export function productLabel(product: Product, index: number): string {
  return product.name.trim() || `Produk ${String.fromCharCode(65 + index)}`;
}

export function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") return false;
  const product = value as Record<string, unknown>;
  const fields = [
    "id",
    "name",
    "price",
    "quantity",
    "unit",
    "packs",
    "promotion",
    "discount",
    "buy",
    "free",
    "cashback",
    "cashbackCap",
  ];
  return (
    fields.every(
      (key) =>
        typeof product[key] === "string" &&
        (product[key] as string).length <= 200,
    ) &&
    typeof product.includeCashback === "boolean" &&
    Object.hasOwn(UNITS, product.unit as string) &&
    ["none", "percentage", "fixed", "buy-get"].includes(
      product.promotion as string,
    )
  );
}
