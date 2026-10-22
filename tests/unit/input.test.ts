import { describe, expect, it } from "vitest";
import {
  caretFromLogicalPosition,
  formatRupiahInput,
  parseQuantityPaste,
  parseRupiahEdit,
  parseRupiahPaste,
} from "../../src/lib/input";
import {
  DEFAULT_PREFERENCES,
  parsePreferences,
} from "../../src/lib/preferences";
import {
  advancedAdjustments,
  totalQuantityLabel,
} from "../../src/lib/product-display";
import { calculateProduct, createProduct } from "../../src/lib/calculator";

describe("Indonesian numeric editing", () => {
  it.each([
    ["18000", "18.000"],
    ["18000.5", "18.000,5"],
    ["18000.", "18.000,"],
    ["", ""],
    ["-18000", "-18.000"],
    ["0", "0"],
  ])("formats %s as %s without losing incomplete decimals", (raw, display) =>
    expect(formatRupiahInput(raw)).toBe(display),
  );
  it("strips grouping during edits, including incomplete groups", () => {
    expect(parseRupiahEdit("1.8000")).toBe("18000");
    expect(parseRupiahEdit("18.000,50")).toBe("18000.50");
    expect(parseRupiahEdit("-18.000")).toBe("-18000");
    expect(parseRupiahEdit("abc")).toBe("abc");
  });
  it.each([
    ["Rp18.000", "18000"],
    ["18.000,50", "18000.50"],
    ["18,000.50", "18000.50"],
    ["18000.50", "18000.50"],
    ["1,000", "1000"],
    ["-18.000", "-18000"],
    ["abc", "abc"],
  ])("pastes %s safely", (input, expected) =>
    expect(parseRupiahPaste(input)).toBe(expected),
  );
  it.each([
    ["1,5", "1.5"],
    ["1.5", "1.5"],
    ["1.500", "1500"],
    ["1.500,5", "1500.5"],
    ["-1", "-1"],
    ["n/a", "n/a"],
  ])("parses pasted quantity %s", (input, expected) =>
    expect(parseQuantityPaste(input)).toBe(expected),
  );
  it("restores the caret by digit position instead of string length", () => {
    expect(caretFromLogicalPosition("12.345", 2)).toBe(2);
    expect(caretFromLogicalPosition("12.345", 3)).toBe(4);
    expect(caretFromLogicalPosition("18.000,5", 6)).toBe(7);
  });
});

describe("local preferences", () => {
  it("defaults to System theme and Quick mode", () =>
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES));
  it("preserves supported choices", () =>
    expect(
      parsePreferences('{"theme":"dark","mode":"advanced","unit":"L"}'),
    ).toEqual({ theme: "dark", mode: "advanced", unit: "L" }));
  it("recovers corrupted or unsupported preferences", () => {
    expect(parsePreferences("broken")).toEqual(DEFAULT_PREFERENCES);
    expect(
      parsePreferences(
        '{"theme":"unknown","mode":"unknown","unit":"constructor"}',
      ),
    ).toEqual(DEFAULT_PREFERENCES);
  });
});

describe("visible advanced adjustments", () => {
  it("does not invent adjustments for a fresh quick comparison", () =>
    expect(advancedAdjustments(createProduct("a"))).toEqual([]));
  it("shows multipack, promo, and conditional cashback separately", () => {
    expect(
      advancedAdjustments({
        ...createProduct("a"),
        packs: "3",
        promotion: "percentage",
        discount: "20",
        cashback: "10",
      }),
    ).toEqual(["3 item/kemasan", "Diskon 20%", "Cashback belum dihitung"]);
  });
  it("explains total quantity with free multipacks", () => {
    const result = calculateProduct({
      ...createProduct("a"),
      price: "12000",
      quantity: "80",
      packs: "3",
      promotion: "buy-get",
    });
    if (!result.valid) throw new Error("Invalid fixture");
    expect(totalQuantityLabel(result.value)).toBe("720 g");
  });
});
