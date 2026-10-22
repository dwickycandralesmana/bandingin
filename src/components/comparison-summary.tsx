import {
  ArrowDownRight,
  ArrowRight,
  Check,
  CircleHelp,
  Equal,
  Info,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  BASES,
  compareProducts,
  formatMoney,
  formatNumber,
  productLabel,
  type Product,
} from "@/lib/calculator";
import { Button } from "@/components/ui/button";

export function ComparisonSummary({
  products,
  basis,
  onSave,
  saved,
  saving = false,
}: {
  products: Product[];
  basis: number;
  onSave: () => void;
  saved: boolean;
  saving?: boolean;
}) {
  const comparison = compareProducts(products);
  const {
    winner,
    runnerUp,
    complete,
    incompatible,
    savings,
    savingsPercent,
    tied,
    allTied,
    winners,
    cheapestCheckout,
  } = comparison;
  const winnerIndex = winner
    ? products.findIndex((product) => product.id === winner.product.id)
    : 0;
  const runnerIndex = runnerUp
    ? products.findIndex((product) => product.id === runnerUp.product.id)
    : 0;
  const displayBasis = winner
    ? (BASES[winner.dimension].find((item) => item.amount === basis) ??
      BASES[winner.dimension][0])
    : { amount: 100, label: "100 g" };

  if (!complete || !winner || !runnerUp)
    return (
      <section
        className={`rounded-[20px] border p-6 sm:p-8 ${incompatible ? "border-warning-border bg-warning" : "border-dashed border-border bg-surface/40"}`}
        aria-live="polite"
        aria-atomic="true"
        data-testid="comparison-summary"
      >
        <div className="flex items-start gap-4">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${incompatible ? "bg-warning text-warning-foreground" : "bg-primary/8 text-primary"}`}
          >
            {incompatible ? (
              <Info className="size-5" />
            ) : (
              <Sparkles className="size-5" />
            )}
          </span>
          <div>
            <h2 className="text-base font-bold">
              {incompatible
                ? "Satuannya belum sejenis"
                : "Mana yang lebih hemat?"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {incompatible
                ? "Berat, volume, dan jumlah tidak bisa dibandingkan langsung. Pilih satuan sejenis, misalnya g dengan kg atau ml dengan L."
                : "Isi harga dan jumlah setiap produk, lalu lengkapi promo jika dipilih. Pilihan paling hemat akan muncul otomatis di sini."}
            </p>
          </div>
        </div>
      </section>
    );

  const bestName = productLabel(winner.product, winnerIndex);
  const nextName = productLabel(runnerUp.product, runnerIndex);
  const checkoutIndex = cheapestCheckout
    ? products.findIndex(
        (product) => product.id === cheapestCheckout.product.id,
      )
    : 0;
  return (
    <section
      className="overflow-hidden rounded-[20px] border border-accent-border bg-accent"
      data-testid="comparison-summary"
    >
      <div
        className="grid grid-cols-1 gap-6 px-5 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8 sm:px-7 sm:py-7"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="flex min-w-0 gap-3.5 sm:gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-[0_2px_7px_#0a1d3d0c]">
            {tied ? (
              <Equal className="size-5" />
            ) : (
              <Check className="size-5" strokeWidth={2.5} />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[1.5px] text-accent-muted">
              {tied ? "SAMA-SAMA HEMAT" : "PILIHAN PALING HEMAT"}
            </p>
            <h2 className="mt-1.5 break-words text-xl font-extrabold tracking-tight text-accent-foreground sm:text-[23px]">
              {tied
                ? allTied
                  ? "Harga per satuannya sama"
                  : `${winners.length} produk sama-sama paling hemat`
                : bestName}
            </h2>
            <p className="mt-2 max-w-md break-words text-xs leading-relaxed text-accent-muted">
              {tied ? (
                allTied ? (
                  "Pilih ukuran yang sesuai kebutuhan dan anggaran belanjamu."
                ) : (
                  `${winners
                    .map((result) =>
                      productLabel(
                        result.product,
                        products.findIndex(
                          (product) => product.id === result.product.id,
                        ),
                      ),
                    )
                    .join(
                      " dan ",
                    )} memiliki harga satuan terendah yang sama: ${formatMoney(winner.baseUnitPrice * displayBasis.amount, true)} / ${displayBasis.label}.`
                )
              ) : (
                <>
                  Hemat{" "}
                  <strong className="font-bold text-accent-foreground">
                    {formatMoney(savings * displayBasis.amount, true)} /{" "}
                    {displayBasis.label}
                  </strong>{" "}
                  dibanding {nextName}
                  {products.length > 2 ? " (pilihan termurah berikutnya)" : ""}.
                </>
              )}
            </p>
            {!tied && (
              <p className="mt-1 break-words text-[11px] text-accent-muted">
                {formatMoney(winner.baseUnitPrice * displayBasis.amount, true)}{" "}
                vs{" "}
                {formatMoney(
                  runnerUp.baseUnitPrice * displayBasis.amount,
                  true,
                )}{" "}
                per {displayBasis.label}
              </p>
            )}
          </div>
        </div>
        {!tied && (
          <div className="flex items-center gap-3 border-t border-primary/10 pt-4 sm:block sm:border-0 sm:pt-0 sm:text-right">
            <div className="flex items-start gap-1 text-primary">
              <ArrowDownRight className="mt-2 size-6" />
              <span className="text-[42px] font-extrabold leading-none tracking-[-2px]">
                {savingsPercent > 0 && savingsPercent < 0.1
                  ? "<0,1"
                  : formatNumber(savingsPercent)}
              </span>
              <span className="mt-1 text-lg font-bold">%</span>
            </div>
            <p className="mt-1 text-xs text-accent-muted">
              lebih hemat per satuan
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-col items-start justify-between gap-3 border-t border-accent-border bg-surface/50 px-5 py-3 sm:flex-row sm:items-center sm:px-7">
        <p className="flex min-w-0 items-start gap-2 text-[11px] leading-relaxed text-accent-muted">
          <Wallet className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0 break-words">
            Bayar paling sedikit di kasir:{" "}
            <strong className="font-semibold text-accent-foreground">
              {cheapestCheckout &&
                productLabel(cheapestCheckout.product, checkoutIndex)}{" "}
              ·{" "}
              {cheapestCheckout &&
                formatMoney(cheapestCheckout.checkoutCost, true)}
            </strong>
          </span>
        </p>
        <Button
          onClick={onSave}
          disabled={saved || saving}
          aria-live="polite"
          variant="ghost"
          size="sm"
          className="-ml-3 shrink-0 text-xs !text-primary sm:-mr-3 sm:ml-0"
        >
          {saving ? (
            "Menyimpan…"
          ) : saved ? (
            <>
              <Check />
              Tersimpan
            </>
          ) : (
            <>
              Simpan perbandingan
              <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </section>
  );
}

export function ShoppingNote({ onHelp }: { onHelp: () => void }) {
  return (
    <div className="flex items-start gap-2.5 px-1 text-[11px] leading-relaxed text-muted-foreground">
      <CircleHelp className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <p>
        Harga per satuan membantu membandingkan nilai produk. Kemasan paling
        hemat belum tentu paling murah di kasir.{" "}
        <button
          type="button"
          className="cursor-pointer font-semibold text-muted-foreground underline decoration-[#9db1cc] underline-offset-4 hover:text-primary"
          onClick={onHelp}
        >
          Pelajari caranya
        </button>
      </p>
    </div>
  );
}
