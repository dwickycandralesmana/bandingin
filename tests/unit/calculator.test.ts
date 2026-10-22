import { describe, expect, it } from "vitest";
import {
  calculateProduct,
  compareProducts,
  createProduct,
  exampleProducts,
  formatMoney,
  isProduct,
  parseDecimal,
  type Product,
} from "../../src/lib/calculator";

const product = (changes: Partial<Product> = {}): Product => ({
  ...createProduct("test"),
  price: "18000",
  quantity: "400",
  ...changes,
});
const result = (changes: Partial<Product> = {}) => {
  const calculation = calculateProduct(product(changes));
  if (!calculation.valid) throw new Error(JSON.stringify(calculation.errors));
  return calculation.value;
};

describe("unit price calculation", () => {
  it("matches the requested 400 g vs 850 g example", () => {
    const comparison = compareProducts(exampleProducts());
    expect(comparison.complete).toBe(true);
    expect(comparison.results.map((item) => item.baseUnitPrice * 100)).toEqual([
      4500, 4000,
    ]);
    expect(comparison.winner?.product.id).toBe("example-b");
    expect(comparison.savingsPercent).toBeCloseTo(11.111111);
    expect(comparison.savings * 100).toBe(500);
    expect(comparison.cheapestCheckout?.product.id).toBe("example-a");
  });
  it.each([
    ["mg", "1000000", 1000],
    ["g", "500", 500],
    ["kg", "1.5", 1500],
    ["ml", "750", 750],
    ["L", "1,5", 1500],
    ["pcs", "12", 12],
  ] as const)("normalizes %s", (unit, quantity, expected) => {
    expect(result({ unit, quantity }).totalQuantity).toBe(expected);
  });
  it.each([
    ["g", "500", "kg", "1", true],
    ["mg", "1000", "kg", "1", true],
    ["ml", "750", "L", "1.5", true],
    ["pcs", "12", "pcs", "24", true],
    ["g", "500", "ml", "500", false],
    ["pcs", "12", "g", "12", false],
  ] as const)(
    "compares %s and %s only when compatible",
    (a, aq, b, bq, compatible) => {
      const comparison = compareProducts([
        product({ id: "a", unit: a, quantity: aq }),
        product({ id: "b", unit: b, quantity: bq }),
      ]);
      expect(comparison.complete).toBe(compatible);
      expect(comparison.incompatible).toBe(!compatible);
    },
  );
  it("handles 3 sachets of 80 g at the total multipack price", () => {
    const value = result({ price: "12000", quantity: "80", packs: "3" });
    expect(value.totalQuantity).toBe(240);
    expect(value.baseUnitPrice * 100).toBe(5000);
    expect(value.checkoutCost).toBe(12000);
  });
  it("keeps full precision rather than comparing rounded display prices", () => {
    const comparison = compareProducts([
      product({ id: "a", price: "10000", quantity: "333" }),
      product({ id: "b", price: "10000", quantity: "334" }),
    ]);
    expect(comparison.winner?.product.id).toBe("b");
    expect(comparison.tied).toBe(false);
  });
  it("supports several products and compares savings to the next cheapest", () => {
    const comparison = compareProducts([
      product({ id: "a", price: "4000" }),
      product({ id: "b", price: "6000" }),
      product({ id: "c", price: "8000" }),
    ]);
    expect(comparison.winner?.product.id).toBe("a");
    expect(comparison.runnerUp?.product.id).toBe("b");
    expect(comparison.savingsPercent).toBeCloseTo(33.333333);
  });
  it("recognizes equal prices with different sizes", () => {
    expect(
      compareProducts([
        product({ id: "a", price: "10000", quantity: "500" }),
        product({ id: "b", price: "20000", quantity: "1", unit: "kg" }),
      ]).tied,
    ).toBe(true);
  });
  it("identifies every tied cheapest product without claiming all products are equal", () => {
    const comparison = compareProducts([
      product({ id: "a", price: "4000" }),
      product({ id: "b", price: "4000" }),
      product({ id: "c", price: "8000" }),
    ]);
    expect(comparison.tied).toBe(true);
    expect(comparison.allTied).toBe(false);
    expect(comparison.winners.map((result) => result.product.id)).toEqual([
      "a",
      "b",
    ]);
  });
  it("handles two free products without dividing by zero", () => {
    const comparison = compareProducts([
      product({ id: "a", price: "0" }),
      product({ id: "b", price: "0" }),
    ]);
    expect(comparison.tied).toBe(true);
    expect(comparison.savingsPercent).toBe(0);
  });
  it("waits until all products are valid", () => {
    expect(
      compareProducts([...exampleProducts(), createProduct("blank")]).complete,
    ).toBe(false);
  });
});

describe("promotions", () => {
  it("applies percentage discounts", () => {
    const value = result({ promotion: "percentage", discount: "20" });
    expect(value.checkoutCost).toBe(14400);
    expect(value.baseUnitPrice * 100).toBe(3600);
  });
  it("applies fixed discounts", () => {
    expect(result({ promotion: "fixed", discount: "5000" }).effectiveCost).toBe(
      13000,
    );
  });
  it("clamps fixed discounts to zero", () => {
    expect(
      result({ promotion: "fixed", discount: "50000" }).effectiveCost,
    ).toBe(0);
  });
  it("supports a 100% discount", () => {
    expect(
      result({ promotion: "percentage", discount: "100" }).effectiveCost,
    ).toBe(0);
  });
  it("calculates buy 2 get 1 with price per purchased package", () => {
    const value = result({
      price: "10000",
      quantity: "80",
      promotion: "buy-get",
      buy: "2",
      free: "1",
    });
    expect(value.checkoutCost).toBe(20000);
    expect(value.totalQuantity).toBe(240);
    expect(value.baseUnitPrice).toBeCloseTo(83.3333333);
  });
  it("combines buy-get with multipacks", () => {
    const value = result({ quantity: "80", packs: "3", promotion: "buy-get" });
    expect(value.totalQuantity).toBe(720);
    expect(value.checkoutCost).toBe(36000);
  });
  it("does not deduct cashback unless explicitly included", () => {
    const value = result({ cashback: "10", cashbackCap: "1000" });
    expect(value.cashbackAmount).toBe(1000);
    expect(value.effectiveCost).toBe(18000);
  });
  it("includes capped cashback without changing checkout cost", () => {
    const value = result({
      cashback: "10",
      cashbackCap: "1000",
      includeCashback: true,
    });
    expect(value.checkoutCost).toBe(18000);
    expect(value.effectiveCost).toBe(17000);
  });
  it("calculates cashback after immediate discount", () => {
    const value = result({
      promotion: "percentage",
      discount: "20",
      cashback: "10",
      includeCashback: true,
    });
    expect(value.cashbackAmount).toBe(1440);
    expect(value.effectiveCost).toBe(12960);
  });
  it("supports uncapped cashback and a zero cap", () => {
    expect(
      result({ cashback: "100", includeCashback: true }).effectiveCost,
    ).toBe(0);
    expect(
      result({ cashback: "10", cashbackCap: "0", includeCashback: true })
        .effectiveCost,
    ).toBe(18000);
  });
});

describe("validation", () => {
  it.each([
    { quantity: "0" },
    { quantity: "-1" },
    { quantity: "" },
    { quantity: "Infinity" },
    { quantity: "1e309" },
    { price: "-1" },
    { price: "NaN" },
    { price: "" },
    { price: "1000000000001" },
    { packs: "0" },
    { packs: "1.5" },
    { packs: "10001" },
    { unit: "constructor" },
    { promotion: "percentage", discount: "101" },
    { promotion: "percentage", discount: "-1" },
    { promotion: "fixed", discount: "" },
    { promotion: "buy-get", buy: "0" },
    { promotion: "buy-get", free: "0" },
    { promotion: "buy-get", buy: "2.5" },
    { cashback: "101" },
    { cashbackCap: "-1" },
  ])("rejects invalid values %j", (changes) => {
    expect(calculateProduct(product(changes as Partial<Product>)).valid).toBe(
      false,
    );
  });
  it("parses comma and period decimals", () => {
    expect(parseDecimal("1,5")).toBe(1.5);
    expect(parseDecimal("1.5")).toBe(1.5);
    expect(Number.isNaN(parseDecimal("1,2,3"))).toBe(true);
  });
  it("validates stored products", () => {
    expect(isProduct(product())).toBe(true);
    expect(isProduct({ ...product(), unit: "constructor" })).toBe(false);
    expect(isProduct({ ...product(), price: 42 })).toBe(false);
    expect(isProduct(null)).toBe(false);
  });
  it("formats IDR without confusing thousands and decimals", () => {
    expect(formatMoney(18000)).toBe("Rp18.000");
    expect(formatMoney(1234.56, true)).toBe("Rp1.234,56");
  });
});
