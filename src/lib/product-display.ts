import {
  formatMoney,
  formatNumber,
  type Product,
  type ProductResult,
} from "./calculator";

export function advancedAdjustments(product: Product): string[] {
  const adjustments: string[] = [];
  if (product.packs !== "1")
    adjustments.push(`${product.packs || "?"} item/kemasan`);
  if (product.promotion === "percentage")
    adjustments.push(`Diskon ${product.discount || "?"}%`);
  if (product.promotion === "fixed")
    adjustments.push(`Potongan ${formatMoney(Number(product.discount))}`);
  if (product.promotion === "buy-get")
    adjustments.push(
      `Beli ${product.buy || "?"} gratis ${product.free || "?"}`,
    );
  if (product.cashback)
    adjustments.push(
      product.includeCashback ? "Cashback dihitung" : "Cashback belum dihitung",
    );
  return adjustments;
}

export function totalQuantityLabel(result: ProductResult): string {
  const { dimension, totalQuantity } = result;
  if (dimension === "count") return `${formatNumber(totalQuantity, 4)} pcs`;
  const large = totalQuantity >= 1000;
  const smallWeight = dimension === "weight" && totalQuantity < 1;
  const amount = smallWeight
    ? totalQuantity * 1000
    : large
      ? totalQuantity / 1000
      : totalQuantity;
  const unit =
    dimension === "volume"
      ? large
        ? "L"
        : "ml"
      : smallWeight
        ? "mg"
        : large
          ? "kg"
          : "g";
  return `${new Intl.NumberFormat("id-ID", { maximumSignificantDigits: 6 }).format(amount)} ${unit}`;
}
