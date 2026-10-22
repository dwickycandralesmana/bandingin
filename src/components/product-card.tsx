"use client";

import { useState } from "react";
import {
  ChevronDown,
  Copy,
  Gift,
  Minus,
  Plus,
  Tag,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  BASES,
  UNITS,
  calculateProduct,
  formatMoney,
  type Product,
  type Unit,
} from "@/lib/calculator";
import { NumericField } from "@/components/numeric-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ComparisonMode } from "@/lib/preferences";
import { advancedAdjustments, totalQuantityLabel } from "@/lib/product-display";

interface ProductCardProps {
  product: Product;
  index: number;
  winner: boolean;
  basis: number;
  canRemove: boolean;
  canDuplicate: boolean;
  mode: ComparisonMode;
  onAdvanced: () => void;
  onChange: (product: Product) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

export function ProductCard({
  product,
  index,
  winner,
  basis,
  canRemove,
  canDuplicate,
  mode,
  onAdvanced,
  onChange,
  onDuplicate,
  onRemove,
}: ProductCardProps) {
  const [promoOpen, setPromoOpen] = useState(
    product.promotion !== "none" || !!product.cashback,
  );
  const [cashbackOpen, setCashbackOpen] = useState(product.cashback !== "");
  const [touched, setTouched] = useState<
    Partial<Record<keyof Product, boolean>>
  >({});
  const letter = String.fromCharCode(65 + index);
  const result = calculateProduct(product);
  const ownBasis =
    BASES[UNITS[product.unit].dimension].find(
      (item) => item.amount === basis,
    ) ?? BASES[UNITS[product.unit].dimension][0];
  const set = <K extends keyof Product>(key: K, value: Product[K]) => {
    setTouched((previous) => ({ ...previous, [key]: true }));
    onChange({ ...product, [key]: value });
  };
  const error = (key: keyof Product) =>
    !result.valid && (touched[key] || product[key] !== "")
      ? result.errors[key]
      : undefined;
  const blur = (key: keyof Product) => () =>
    setTouched((previous) => ({ ...previous, [key]: true }));
  const activePromo = product.promotion !== "none" || !!product.cashback;
  const adjustments = advancedAdjustments(product);
  return (
    <article
      className={cn("product-card", winner && "product-card-winner")}
      aria-label={`Produk ${letter}`}
      data-testid={`product-${index}`}
      id={`product-${product.id}`}
      data-winner={winner}
    >
      <div className="px-4 pt-5 min-[360px]:px-5 sm:px-6 sm:pt-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-[360px]:gap-2.5">
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-xl text-sm font-bold",
                winner
                  ? "bg-brand text-white"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {letter}
            </span>
            <h3 className="whitespace-nowrap text-sm font-bold">
              Produk {letter}
            </h3>
            {winner && (
              <span
                title="Paling hemat"
                className="ml-1 flex shrink-0 items-center gap-1 rounded-full bg-success px-2 py-1 text-[10px] font-bold text-success-foreground animate-fade-in sm:text-[11px]"
              >
                <Trophy className="size-3" />
                <span className="sr-only min-[380px]:not-sr-only">
                  Paling hemat
                </span>
              </span>
            )}
          </div>
          <div className="-mr-2 flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Duplikat produk ${letter}`}
              title="Duplikat produk"
              disabled={!canDuplicate}
              onClick={onDuplicate}
            >
              <Copy className="!size-[15px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Hapus produk ${letter}`}
              title={canRemove ? "Hapus produk" : "Minimal dua produk"}
              disabled={!canRemove}
              onClick={onRemove}
            >
              <Trash2 className="!size-[15px]" />
            </Button>
          </div>
        </div>
        {mode === "quick" && product.name && (
          <p className="mb-4 truncate text-xs text-muted-foreground">
            {product.name}
          </p>
        )}
        {mode === "advanced" && (
          <div className="mb-5">
            <label htmlFor={`${product.id}-name`} className="field-label">
              Nama produk{" "}
              <span className="ml-1 font-normal text-muted-foreground">
                opsional
              </span>
            </label>
            <input
              id={`${product.id}-name`}
              aria-label={`Nama produk ${letter}`}
              className="input-shell w-full text-base sm:text-sm"
              placeholder="Contoh: Kopi bubuk"
              maxLength={80}
              value={product.name}
              onChange={(event) => set("name", event.target.value)}
              autoComplete="off"
            />
          </div>
        )}
        <NumericField
          id={`${product.id}-price`}
          label={
            product.promotion === "buy-get"
              ? "Harga per kemasan (sebelum promo)"
              : "Harga kemasan"
          }
          accessibleLabel={`Harga produk ${letter}`}
          money
          value={product.price}
          onChange={(value) => set("price", value)}
          onBlur={blur("price")}
          error={error("price")}
          placeholder="18.000"
        />
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_88px] gap-3">
          <NumericField
            id={`${product.id}-quantity`}
            label="Berat / isi per item"
            accessibleLabel={`Jumlah produk ${letter}`}
            value={product.quantity}
            onChange={(value) => set("quantity", value)}
            error={error("quantity")}
            onBlur={blur("quantity")}
            placeholder="400"
          />
          <div>
            <label htmlFor={`${product.id}-unit`} className="field-label">
              Satuan
            </label>
            <div className="relative">
              <select
                id={`${product.id}-unit`}
                aria-label={`Satuan produk ${letter}`}
                className="input-shell w-full appearance-none pr-8 text-base font-medium"
                value={product.unit}
                onChange={(event) => set("unit", event.target.value as Unit)}
              >
                {Object.entries(UNITS).map(([unit, details]) => (
                  <option key={unit} value={unit}>
                    {details.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
        </div>
        {mode === "quick" && adjustments.length > 0 && (
          <button
            type="button"
            aria-label={`Pengaturan lanjutan produk ${letter}`}
            className="my-4 flex min-h-11 w-full cursor-pointer items-start gap-2 rounded-xl border border-accent-border bg-accent px-3 py-3 text-left text-xs leading-relaxed text-accent-foreground"
            onClick={onAdvanced}
          >
            <Tag className="mt-0.5 size-3.5 shrink-0" />
            <span>
              <span className="block font-semibold">
                {!result.valid &&
                Object.keys(result.errors).some(
                  (key) => !["price", "quantity"].includes(key),
                )
                  ? "Periksa pengaturan lanjutan"
                  : "Pengaturan lanjutan tetap dihitung"}
              </span>
              <span className="mt-0.5 block text-accent-muted">
                {adjustments.join(" · ")}
              </span>
              <span className="mt-1 block font-semibold underline underline-offset-2">
                Lihat pengaturan
              </span>
            </span>
          </button>
        )}
        {mode === "advanced" && (
          <>
            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <label
                  className="text-xs font-medium"
                  htmlFor={`${product.id}-packs`}
                >
                  Isi dalam kemasan
                </label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Untuk multipack / bundel
                </p>
              </div>
              <div className="flex h-11 items-center rounded-lg border border-border bg-surface">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-r-none"
                  aria-label={`Kurangi isi produk ${letter}`}
                  disabled={Number(product.packs) <= 1}
                  onClick={() =>
                    set(
                      "packs",
                      String(Math.max(1, (Number(product.packs) || 1) - 1)),
                    )
                  }
                >
                  <Minus className="!size-3.5" />
                </Button>
                <input
                  id={`${product.id}-packs`}
                  aria-label={`Isi kemasan produk ${letter}`}
                  aria-invalid={!!error("packs")}
                  aria-describedby={
                    error("packs") ? `${product.id}-packs-error` : undefined
                  }
                  inputMode="numeric"
                  className="w-10 bg-transparent text-center text-base font-semibold outline-none"
                  value={product.packs}
                  onBlur={blur("packs")}
                  maxLength={5}
                  onChange={(event) => {
                    if (/^\d*$/.test(event.target.value))
                      set("packs", event.target.value);
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-l-none"
                  aria-label={`Tambah isi produk ${letter}`}
                  disabled={Number(product.packs) >= 10000}
                  onClick={() =>
                    set(
                      "packs",
                      String(Math.min(10000, (Number(product.packs) || 0) + 1)),
                    )
                  }
                >
                  <Plus className="!size-3.5" />
                </Button>
              </div>
            </div>
            {error("packs") && (
              <p
                id={`${product.id}-packs-error`}
                className="mt-2 text-xs text-danger-foreground"
              >
                {error("packs")}
              </p>
            )}
            <div className="mt-5 border-t border-dashed border-border py-2">
              <button
                type="button"
                className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
                aria-expanded={promoOpen}
                aria-controls={`${product.id}-promo`}
                onClick={() => setPromoOpen(!promoOpen)}
              >
                <span className="flex items-center gap-2">
                  <Tag className="size-4" />
                  {activePromo
                    ? "Promo & cashback"
                    : "Tambah promo atau cashback"}
                  {activePromo && (
                    <span className="size-1.5 rounded-full bg-primary" />
                  )}
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform",
                    promoOpen && "rotate-180",
                  )}
                />
              </button>
              <div
                id={`${product.id}-promo`}
                className="accordion"
                data-open={promoOpen}
                inert={!promoOpen}
                aria-hidden={!promoOpen}
              >
                <div>
                  <div className="space-y-4 pb-4 pt-2">
                    <div>
                      <label
                        htmlFor={`${product.id}-promo-type`}
                        className="field-label"
                      >
                        Jenis promo
                      </label>
                      <select
                        id={`${product.id}-promo-type`}
                        aria-label={`Promo produk ${letter}`}
                        className="input-shell w-full text-base sm:text-sm"
                        value={product.promotion}
                        onChange={(event) =>
                          set(
                            "promotion",
                            event.target.value as Product["promotion"],
                          )
                        }
                      >
                        <option value="none">Tanpa diskon langsung</option>
                        <option value="percentage">Diskon persen (%)</option>
                        <option value="fixed">Potongan rupiah (Rp)</option>
                        <option value="buy-get">Beli X gratis Y</option>
                      </select>
                    </div>
                    {(product.promotion === "percentage" ||
                      product.promotion === "fixed") && (
                      <NumericField
                        id={`${product.id}-discount`}
                        label={
                          product.promotion === "percentage"
                            ? "Besar diskon"
                            : "Potongan harga"
                        }
                        accessibleLabel={`Diskon produk ${letter}`}
                        value={product.discount}
                        money={product.promotion === "fixed"}
                        suffix={
                          product.promotion === "percentage" ? "%" : undefined
                        }
                        onChange={(value) => set("discount", value)}
                        onBlur={blur("discount")}
                        error={error("discount")}
                      />
                    )}
                    {product.promotion === "buy-get" && (
                      <>
                        <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-2">
                          <NumericField
                            id={`${product.id}-buy`}
                            label="Beli"
                            accessibleLabel={`Beli produk ${letter}`}
                            value={product.buy}
                            suffix="kemasan"
                            onChange={(value) => set("buy", value)}
                            onBlur={blur("buy")}
                            error={error("buy")}
                          />
                          <NumericField
                            id={`${product.id}-free`}
                            label="Gratis"
                            accessibleLabel={`Gratis produk ${letter}`}
                            value={product.free}
                            suffix="kemasan"
                            onChange={(value) => set("free", value)}
                            onBlur={blur("free")}
                            error={error("free")}
                          />
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Harga di atas adalah harga 1 kemasan. Bayar{" "}
                          {product.buy || "X"}, dapat{" "}
                          {(Number(product.buy) || 0) +
                            (Number(product.free) || 0)}{" "}
                          kemasan.
                        </p>
                      </>
                    )}
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={cashbackOpen || product.cashback !== ""}
                        onChange={(event) => {
                          setCashbackOpen(event.target.checked);
                          onChange({
                            ...product,
                            cashback: event.target.checked ? "10" : "",
                            includeCashback: false,
                          });
                        }}
                      />
                      <Gift className="size-4 text-muted-foreground" />
                      Ada cashback bersyarat
                    </label>
                    {(cashbackOpen || product.cashback !== "") && (
                      <div className="space-y-3 rounded-xl bg-warning p-3.5">
                        <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                          <NumericField
                            id={`${product.id}-cashback`}
                            label="Cashback"
                            accessibleLabel={`Cashback produk ${letter}`}
                            value={product.cashback}
                            suffix="%"
                            onChange={(value) => set("cashback", value)}
                            onBlur={blur("cashback")}
                            error={error("cashback")}
                          />
                          <NumericField
                            id={`${product.id}-cap`}
                            label="Maksimal (opsional)"
                            accessibleLabel={`Batas cashback produk ${letter}`}
                            money
                            value={product.cashbackCap}
                            onChange={(value) => set("cashbackCap", value)}
                            onBlur={blur("cashbackCap")}
                            error={error("cashbackCap")}
                            placeholder="Tanpa batas"
                          />
                        </div>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-semibold">
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-primary"
                            checked={product.includeCashback}
                            onChange={(event) =>
                              set("includeCashback", event.target.checked)
                            }
                          />
                          Hitung cashback dalam harga efektif
                        </label>
                        <p className="text-[11px] leading-relaxed text-warning-foreground">
                          Cashback diterima kemudian dan bergantung syarat
                          promo. Uang di kasir tetap sama.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
        <p
          className="mb-4 mt-3 min-h-4 text-[11px] leading-relaxed text-muted-foreground"
          data-testid={`total-quantity-${index}`}
        >
          {result.valid ? (
            <>
              Total isi:{" "}
              <strong className="font-semibold text-foreground">
                {totalQuantityLabel(result.value)}
              </strong>
              {Number(product.packs) > 1 && (
                <span>
                  {" "}
                  · {product.packs} × {product.quantity} {product.unit} per
                  kemasan
                </span>
              )}
              {product.promotion === "buy-get" && (
                <span>
                  {" "}
                  · {Number(product.buy) + Number(product.free)} kemasan (
                  {product.buy} dibeli + {product.free} gratis)
                </span>
              )}
            </>
          ) : mode === "quick" ? (
            "Isi harga dan jumlah untuk mulai membandingkan."
          ) : (
            "Jumlah per item × isi kemasan, termasuk bonus promo."
          )}
        </p>
      </div>
      <div
        className={cn(
          "mt-auto flex min-h-[102px] items-center justify-between gap-3 rounded-b-[19px] border-t px-5 py-5 sm:px-6",
          winner
            ? "border-primary/12 bg-accent"
            : "border-border/70 bg-surface-subtle",
        )}
      >
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-medium text-muted-foreground">
            Harga per {ownBasis.label}
          </p>
          <p
            className={cn(
              "break-all text-[25px] font-extrabold tracking-[-1px]",
              winner && "text-primary",
            )}
            data-testid={`unit-price-${index}`}
          >
            {result.valid ? (
              formatMoney(result.value.baseUnitPrice * ownBasis.amount, true)
            ) : (
              <span className="text-muted-foreground">Rp—</span>
            )}
            <span className="ml-1.5 text-xs font-medium tracking-normal text-muted-foreground">
              / {ownBasis.label}
            </span>
          </p>
        </div>
        <div className="min-w-0 max-w-[45%] text-right">
          <p className="mb-1 text-[11px] text-muted-foreground">
            Bayar di kasir
          </p>
          <p
            className="break-words text-sm font-semibold"
            data-testid={`checkout-${index}`}
          >
            {result.valid
              ? formatMoney(result.value.checkoutCost, true)
              : "Rp—"}
          </p>
          {result.valid && result.value.cashbackAmount > 0 && (
            <p className="mt-1 max-w-32 break-words text-[10px] text-warning-foreground">
              Cashback {formatMoney(result.value.cashbackAmount, true)}
              {product.includeCashback ? " dihitung" : " belum dihitung"}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
