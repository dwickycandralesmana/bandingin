"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Calculator as CalculatorIcon,
  Check,
  ChevronRight,
  Clock3,
  Download,
  History,
  Lightbulb,
  LockKeyhole,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import {
  ComparisonSummary,
  ShoppingNote,
} from "@/components/comparison-summary";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BASES,
  UNITS,
  compareProducts,
  createProduct,
  exampleProducts,
  formatNumber,
  productLabel,
  type Product,
} from "@/lib/calculator";
import {
  clearHistory,
  loadDraft,
  loadHistory,
  removeHistory,
  saveDraft,
  saveHistory,
  backupDraft,
  type HistoryEntry,
} from "@/lib/storage";
import { usePwa } from "@/hooks/use-pwa";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/hooks/use-preferences";
import { getPreferences } from "@/lib/preferences";
import { useMobileKeyboard } from "@/hooks/use-mobile-keyboard";
import { ThemeSwitcher } from "@/components/theme-switcher";

type Modal = "history" | "help" | "install" | "clear-history" | "reset" | null;
interface Toast {
  message: string;
  undo?: () => void;
}

export function Calculator() {
  const { preferences, updatePreferences } = usePreferences();
  const keyboardOpen = useMobileKeyboard();
  const [products, setProducts] = useState<Product[]>(() => [
    createProduct("initial-a"),
    createProduct("initial-b"),
  ]);
  const [basis, setBasis] = useState(100);
  const [modal, setModal] = useState<Modal>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [savedEntryId, setSavedEntryId] = useState("");
  const [saving, setSaving] = useState(false);
  const [resultVisible, setResultVisible] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const pwa = usePwa();
  const comparison = compareProducts(products);
  const dimension =
    comparison.results[0]?.dimension ?? UNITS[products[0].unit].dimension;
  const bases = BASES[dimension];
  const actualBasis =
    bases.find((item) => item.amount === basis)?.amount ?? bases[0].amount;
  const snapshot = JSON.stringify(products);

  useEffect(() => {
    const result = resultRef.current;
    if (!result) return;
    const observer = new IntersectionObserver(
      ([entry]) => setResultVisible(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(result);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    loadDraft()
      .then((draft) => {
        if (active && !dirty.current) {
          const unit = getPreferences().unit;
          setProducts(
            draft ?? [
              { ...createProduct("initial-a"), unit },
              { ...createProduct("initial-b"), unit },
            ],
          );
        }
      })
      .catch(() => {
        if (active) setStorageError(true);
      })
      .finally(() => {
        if (active) setStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady || storageError) return;
    const timeout = setTimeout(() => {
      saveDraft(products).catch(() => setStorageError(true));
    }, 250);
    return () => clearTimeout(timeout);
  }, [products, storageReady, storageError]);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), toast.undo ? 8000 : 4000);
    return () => clearTimeout(timeout);
  }, [toast]);

  const updateProducts = (next: Product[]) => {
    dirty.current = true;
    backupDraft(next);
    setProducts(next);
  };
  const updateProduct = (product: Product) => {
    if (products.find((item) => item.id === product.id)?.unit !== product.unit)
      updatePreferences({ unit: product.unit });
    updateProducts(
      products.map((item) => (item.id === product.id ? product : item)),
    );
  };
  const openHistory = async () => {
    setModal("history");
    setHistoryLoading(true);
    try {
      setHistory(await loadHistory());
    } catch {
      setStorageError(true);
    } finally {
      setHistoryLoading(false);
    }
  };
  const save = async () => {
    if (!comparison.complete || saving) return;
    if (savedSnapshot === snapshot) {
      setToast({ message: "Perbandingan ini sudah tersimpan." });
      return;
    }
    setSaving(true);
    try {
      const id = crypto.randomUUID();
      await saveHistory({
        id,
        savedAt: Date.now(),
        products,
      });
      setSavedSnapshot(snapshot);
      setSavedEntryId(id);
    } catch {
      setStorageError(true);
      setToast({
        message:
          "Riwayat belum tersimpan. Penyimpanan perangkat tidak tersedia.",
      });
    } finally {
      setSaving(false);
    }
  };
  const reset = () => {
    const previous = products;
    updateProducts([
      { ...createProduct(crypto.randomUUID()), unit: preferences.unit },
      { ...createProduct(crypto.randomUUID()), unit: preferences.unit },
    ]);
    setModal(null);
    setToast({
      message: "Kalkulator dikosongkan.",
      undo: () => updateProducts(previous),
    });
  };
  const deleteEntry = async (id: string) => {
    const entry = history.find((item) => item.id === id);
    try {
      await removeHistory(id);
      setHistory((entries) => entries.filter((entry) => entry.id !== id));
      if (savedEntryId === id) {
        setSavedSnapshot("");
        setSavedEntryId("");
      }
      if (entry)
        setToast({
          message: "Riwayat dihapus.",
          undo: () => {
            void saveHistory(entry)
              .then(() => {
                setHistory((entries) =>
                  [...entries.filter((item) => item.id !== id), entry].sort(
                    (a, b) => b.savedAt - a.savedAt,
                  ),
                );
              })
              .catch(() =>
                setToast({ message: "Riwayat belum berhasil dipulihkan." }),
              );
          },
        });
    } catch {
      setToast({ message: "Riwayat belum berhasil dihapus. Coba lagi." });
    }
  };

  return (
    <>
      <a className="skip-link" href="#calculator">
        Langsung ke kalkulator
      </a>
      <header className="border-b border-border bg-surface/80">
        <div className="safe-inline mx-auto flex min-h-[76px] max-w-[1104px] flex-wrap items-center justify-between gap-2 py-2 sm:gap-4">
          <a
            href="/"
            aria-label="Bandingin — beranda"
            className="flex items-center gap-2.5"
          >
            <span className="flex size-9 items-center justify-center rounded-[11px] bg-brand text-white">
              <ArrowLeftRight className="size-[21px]" strokeWidth={2.5} />
            </span>
            <span className="text-[21px] font-extrabold tracking-[-1.1px] sm:text-[23px]">
              bandingin<span className="text-primary">.</span>
            </span>
          </a>
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 sm:gap-4"
          >
            <Button
              variant="ghost"
              className="hidden text-xs sm:inline-flex"
              onClick={() => setModal("help")}
            >
              <span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px]">
                ?
              </span>
              Cara pakai
            </Button>
            <Button
              variant="ghost"
              className="gap-2 px-3 text-xs sm:px-4"
              aria-label="Riwayat"
              onClick={() => void openHistory()}
            >
              <History className="!size-[17px]" />
              <span className="hidden min-[360px]:inline">Riwayat</span>
            </Button>
            {!pwa.installed && (
              <Button
                variant="outline"
                className="hidden gap-2 px-3 text-xs sm:inline-flex sm:px-4"
                aria-label="Pasang aplikasi"
                onClick={async () => {
                  if (!(await pwa.install())) setModal("install");
                }}
              >
                <Download />
                <span className="hidden sm:inline">Pasang aplikasi</span>
                <span className="hidden min-[360px]:inline sm:hidden">
                  Pasang
                </span>
              </Button>
            )}
            <ThemeSwitcher
              theme={preferences.theme}
              onChange={(theme) => updatePreferences({ theme })}
            />
          </nav>
        </div>
      </header>

      <main className="safe-inline mx-auto max-w-[1040px] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-10 md:pb-10">
        <section className="mb-6 flex flex-wrap items-end justify-between gap-6 sm:mb-8">
          <div>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent px-2.5 py-1 text-[9px] font-bold tracking-[1.3px] text-accent-muted">
              <Sparkles className="size-3" />
              BELANJA CERDAS, DOMPET LEGA
            </div>
            <h1 className="text-[34px] font-extrabold leading-[1.2] tracking-[-1.8px] sm:text-[43px]">
              Beda kemasan.
              <br className="sm:hidden" />{" "}
              <span className="text-primary">Mana lebih hemat?</span>
            </h1>
            <p className="mt-3 max-w-[420px] text-[13px] leading-relaxed text-muted-foreground sm:max-w-none">
              Bandingkan harga aslinya, bukan cuma angka di label.
            </p>
          </div>
          <div className="mb-1 hidden shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-[10px] font-medium text-muted-foreground sm:flex">
            <span
              className={cn(
                "size-1.5 rounded-full",
                !pwa.online ? "bg-warning-foreground" : "bg-[#79a789]",
              )}
            />
            {!pwa.online
              ? "Mode offline"
              : pwa.offlineReady
                ? "Siap dipakai offline"
                : "Tanpa akun. Tetap privat."}
          </div>
        </section>

        {storageError && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-warning-border bg-warning px-4 py-3 text-xs leading-relaxed text-warning-foreground"
          >
            Penyimpanan lokal tidak tersedia. Kalkulator tetap bisa dipakai,
            tetapi riwayat dan isian tidak akan tersimpan. Izinkan penyimpanan
            situs di browser, lalu muat ulang.
          </div>
        )}
        {!pwa.online && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-xs text-primary"
          >
            <WifiOff className="size-4" />
            Kamu sedang offline. Semua hitungan tetap berjalan.
          </div>
        )}

        <section
          id="calculator"
          aria-labelledby="calculator-heading"
          className="scroll-mt-4"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 id="calculator-heading" className="text-sm font-bold">
                Bandingkan produk
              </h2>
              <span className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {products.length}
              </span>
            </div>
            <div className="-mr-2 flex gap-0.5">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-[11px]"
                onClick={() => {
                  const next = [...products];
                  [next[0], next[1]] = [next[1], next[0]];
                  updateProducts(next);
                }}
              >
                <ArrowLeftRight className="!size-3.5" />
                Tukar<span className="hidden sm:inline"> A & B</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-[11px]"
                onClick={() => {
                  if (
                    products.some(
                      (product) =>
                        product.price ||
                        product.quantity ||
                        product.name ||
                        product.promotion !== "none" ||
                        product.packs !== "1" ||
                        product.cashback,
                    )
                  )
                    setModal("reset");
                  else reset();
                }}
              >
                <RotateCcw className="!size-3.5" />
                Reset
              </Button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <fieldset
              aria-label="Mode perbandingan"
              className="inline-flex rounded-xl border border-border bg-surface p-0.5"
            >
              {(
                [
                  { value: "quick", label: "Cepat" },
                  { value: "advanced", label: "Lanjutan" },
                ] as const
              ).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  className={cn(
                    "min-h-11 min-w-24 cursor-pointer rounded-lg px-4 text-xs font-bold transition-colors",
                    preferences.mode === value
                      ? "bg-accent text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                  aria-pressed={preferences.mode === value}
                  onClick={() => updatePreferences({ mode: value })}
                >
                  {label}
                </button>
              ))}
            </fieldset>
            <p className="text-xs text-muted-foreground">
              {preferences.mode === "quick"
                ? "Cukup harga, jumlah, dan satuan."
                : "Atur kemasan, promo, dan cashback."}
            </p>
          </div>

          <nav
            aria-label="Pindah produk"
            className="sticky top-0 z-20 -mx-1 mb-4 flex gap-2 overflow-x-auto overscroll-x-contain bg-background/95 px-1 py-2 backdrop-blur-sm md:hidden"
          >
            {products.map((product, index) => (
              <a
                key={product.id}
                href={`#product-${product.id}`}
                aria-label={`Ke produk ${String.fromCharCode(65 + index)}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:border-primary/60"
              >
                <span>Produk {String.fromCharCode(65 + index)}</span>
                {comparison.complete &&
                  !comparison.allTied &&
                  comparison.winners.some(
                    (winner) => winner.product.id === product.id,
                  ) && (
                    <Check
                      className="size-3.5 text-success-foreground"
                      aria-label="Paling hemat"
                    />
                  )}
              </a>
            ))}
          </nav>

          <div className="relative grid items-stretch gap-5 md:grid-cols-2">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                winner={
                  comparison.complete &&
                  !comparison.allTied &&
                  comparison.winners.some(
                    (result) => result.product.id === product.id,
                  )
                }
                basis={actualBasis}
                canRemove={products.length > 2}
                canDuplicate={products.length < 8}
                mode={preferences.mode}
                onAdvanced={() => updatePreferences({ mode: "advanced" })}
                onChange={updateProduct}
                onDuplicate={() => {
                  const next = [...products];
                  next.splice(index + 1, 0, {
                    ...product,
                    id: crypto.randomUUID(),
                  });
                  updateProducts(next);
                }}
                onRemove={() => {
                  const previous = products;
                  updateProducts(
                    products.filter((item) => item.id !== product.id),
                  );
                  setToast({
                    message: `Produk ${String.fromCharCode(65 + index)} dihapus.`,
                    undo: () => updateProducts(previous),
                  });
                }}
              />
            ))}
            {products.length === 2 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[44%] z-10 hidden size-8 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-[9px] font-extrabold text-muted-foreground md:flex"
              >
                VS
              </div>
            )}
          </div>

          <Button
            variant="outline"
            className="mt-4 min-h-12 w-full border-dashed border-border bg-transparent text-xs font-semibold text-muted-foreground hover:border-primary/40 hover:bg-primary/4 hover:text-primary"
            disabled={products.length >= 8}
            onClick={() =>
              updateProducts([
                ...products,
                {
                  ...createProduct(crypto.randomUUID()),
                  unit: preferences.unit,
                },
              ])
            }
          >
            <Plus />
            {products.length >= 8
              ? "Maksimal 8 produk per perbandingan"
              : "Tambah produk"}
          </Button>

          <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">Hasil perbandingan</span>
              <span className="flex items-center gap-1 rounded-full bg-success px-2 py-1 text-[9px] font-semibold text-success-foreground">
                <span className="size-1 rounded-full bg-[#7b9969]" />
                Otomatis
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">
                Harga per
              </span>
              <fieldset
                className="flex rounded-lg border border-border bg-surface p-0.5"
                aria-label="Satuan hasil perbandingan"
              >
                {bases.map((item) => (
                  <button
                    key={item.amount}
                    type="button"
                    aria-pressed={actualBasis === item.amount}
                    onClick={() => setBasis(item.amount)}
                    className={cn(
                      "min-h-11 min-w-14 cursor-pointer rounded-md px-3 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                      actualBasis === item.amount
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </fieldset>
            </div>
          </div>
          <div id="comparison-results" ref={resultRef} className="scroll-mt-5">
            <ComparisonSummary
              products={products}
              basis={actualBasis}
              onSave={() => void save()}
              saved={savedSnapshot === snapshot}
              saving={saving}
            />
          </div>
          <div className="mt-4">
            <ShoppingNote onHelp={() => setModal("help")} />
          </div>
        </section>

        <div className="mt-9 flex flex-col justify-between gap-3 rounded-xl border border-warning-border bg-warning px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Lightbulb className="size-4 shrink-0 text-warning-foreground" />
            <p className="text-[11px] leading-relaxed text-warning-foreground">
              <strong className="font-semibold text-warning-foreground">
                Baru mencoba?
              </strong>{" "}
              Lihat cara 400 g bisa lebih mahal dari 850 g.
            </p>
          </div>
          <button
            type="button"
            className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 self-start text-[11px] font-semibold text-warning-foreground hover:text-primary sm:self-auto"
            onClick={() => {
              const previous = products;
              updateProducts(exampleProducts());
              setToast({
                message: "Contoh perbandingan dimuat.",
                undo: () => updateProducts(previous),
              });
            }}
          >
            Coba contoh
            <ArrowRight className="size-3.5" />
          </button>
        </div>

        <footer className="mt-9 border-t border-border pt-5">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              Data belanjamu tetap di perangkatmu.
            </p>
            <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              Dibuat untuk belanja sehari-hari
              <span className="text-primary/50">✳</span>
            </span>
          </div>
          {!pwa.installed && (
            <Button
              variant="ghost"
              className="mx-auto mt-2 text-xs sm:hidden"
              onClick={async () => {
                if (!(await pwa.install())) setModal("install");
              }}
            >
              <Download />
              Pasang aplikasi
            </Button>
          )}
        </footer>
      </main>

      {comparison.complete &&
        comparison.winner &&
        !resultVisible &&
        !keyboardOpen &&
        !modal &&
        !toast && (
          <a
            href="#comparison-results"
            className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] left-[max(20px,env(safe-area-inset-left))] right-[max(20px,env(safe-area-inset-right))] z-30 flex min-h-[68px] items-center gap-3 rounded-2xl border border-accent-border bg-accent/95 px-4 py-3 shadow-[0_5px_28px_#0a1d3d22] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-primary md:hidden"
            aria-label="Lihat hasil perbandingan"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Check className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-accent-foreground">
                {comparison.tied
                  ? comparison.allTied
                    ? "Harga per satuannya sama"
                    : `${comparison.winners.length} produk sama-sama hemat`
                  : `${productLabel(
                      comparison.winner.product,
                      products.findIndex(
                        (product) =>
                          product.id === comparison.winner?.product.id,
                      ),
                    )} lebih hemat`}
              </span>
              <span className="mt-1 block text-[10px] text-accent-muted">
                {comparison.tied
                  ? "Pilih sesuai kebutuhanmu"
                  : `Hemat ${comparison.savingsPercent > 0 && comparison.savingsPercent < 0.1 ? "<0,1" : formatNumber(comparison.savingsPercent)}% per satuan · Lihat hasil`}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-primary" />
          </a>
        )}

      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent className={modal === "history" ? "max-w-xl" : undefined}>
          {modal === "reset" && (
            <>
              <span className="modal-icon">
                <RotateCcw />
              </span>
              <DialogTitle className="modal-title">
                Kosongkan perbandingan?
              </DialogTitle>
              <DialogDescription className="modal-description">
                Harga, jumlah, dan promo yang sedang diisi akan dikosongkan.
                Riwayat tersimpan tetap tersedia.
              </DialogDescription>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={() => setModal(null)}>
                  Lanjut mengisi
                </Button>
                <Button variant="destructive" onClick={reset}>
                  Kosongkan kalkulator
                </Button>
              </div>
            </>
          )}
          {modal === "help" && (
            <>
              <span className="modal-icon">
                <CalculatorIcon />
              </span>
              <DialogTitle className="modal-title">
                Belanja lebih yakin.
              </DialogTitle>
              <DialogDescription className="modal-description">
                Tiga langkah kecil untuk menemukan harga terbaik.
              </DialogDescription>
              <ol className="my-6 space-y-5">
                {[
                  [
                    "Masukkan harga & isi",
                    "Isi harga kemasan dan berat, volume, atau jumlah per item. Nama produk boleh dikosongkan.",
                  ],
                  [
                    "Tambahkan promo, jika ada",
                    "Untuk 3 sachet × 80 g, isi 80 g dan ubah isi kemasan menjadi 3. Pilih diskon atau beli-gratis bila tersedia.",
                  ],
                  [
                    "Lihat harga per satuan",
                    "Kami menyamakan satuan dan menandai pilihan paling hemat. Cek juga total bayar sesuai anggaranmu.",
                  ],
                ].map(([title, text], index) => (
                  <li key={title} className="flex gap-3.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-xs font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="space-y-3 rounded-2xl bg-surface-subtle p-4 text-xs leading-relaxed text-muted-foreground">
                <p>
                  <strong className="text-foreground">
                    Satuan harus sejenis.
                  </strong>{" "}
                  mg, g, kg dapat dibandingkan; ml dengan L; pcs dengan pcs.
                  Berat dan volume tidak dikonversi tanpa informasi produk.
                </p>
                <p>
                  <strong className="text-foreground">
                    Cashback bersyarat.
                  </strong>{" "}
                  Baru mengurangi harga efektif jika kamu memilih untuk
                  menghitungnya. Total di kasir tetap ditampilkan terpisah.
                </p>
                <p>
                  <strong className="text-foreground">
                    Lebih dari dua produk?
                  </strong>{" "}
                  Penghematan pemenang dibandingkan dengan pilihan termurah
                  berikutnya. Perhitungan menggunakan nilai penuh; rupiah
                  ditampilkan hingga dua desimal.
                </p>
              </div>
              <Button className="mt-6 w-full" onClick={() => setModal(null)}>
                Mengerti, mulai bandingkan
                <ArrowRight />
              </Button>
            </>
          )}

          {modal === "install" && (
            <>
              <span className="modal-icon">
                <Download />
              </span>
              <DialogTitle className="modal-title">
                Selalu siap di lorong belanja.
              </DialogTitle>
              <DialogDescription className="modal-description">
                Pasang Bandingin di layar utama untuk akses cepat, termasuk saat
                sinyal sulit.
              </DialogDescription>
              <div className="my-6 space-y-5 text-sm">
                <div>
                  <h3 className="font-bold">Android / Chrome</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Buka menu browser (⋮), pilih “Instal aplikasi” atau
                    “Tambahkan ke layar utama”.
                  </p>
                </div>
                <div>
                  <h3 className="font-bold">iPhone / Safari</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Buka situs ini di Safari, ketuk Bagikan, lalu “Tambahkan ke
                    Layar Utama”.
                  </p>
                </div>
              </div>
              <p className="rounded-xl bg-muted p-4 text-xs leading-relaxed text-muted-foreground">
                Buka aplikasi sekali dengan internet agar file tersimpan untuk
                penggunaan offline. Riwayat disimpan di browser ini; menghapus
                data situs akan menghapus riwayat.
              </p>
              <Button className="mt-6 w-full" onClick={() => setModal(null)}>
                Mengerti
              </Button>
            </>
          )}

          {modal === "history" && (
            <>
              <span className="modal-icon">
                <History />
              </span>
              <DialogTitle className="modal-title">
                Riwayat perbandingan
              </DialogTitle>
              <DialogDescription className="modal-description">
                Tersimpan hanya di perangkat ini. Ketuk untuk membandingkan
                lagi.
              </DialogDescription>
              <div className="mt-6 space-y-3">
                {historyLoading ? (
                  <p
                    role="status"
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    Memuat riwayat…
                  </p>
                ) : history.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border px-5 py-9 text-center">
                    <Clock3 className="mx-auto mb-3 size-7 text-primary/40" />
                    <p className="text-sm font-bold">
                      Belum ada perbandingan tersimpan
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      Gunakan “Simpan perbandingan” pada hasil pilihan paling
                      hemat.
                    </p>
                  </div>
                ) : (
                  history.map((entry) => {
                    const result = compareProducts(entry.products);
                    const best = result.winner;
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-1 rounded-2xl border border-border bg-surface-subtle"
                      >
                        <button
                          type="button"
                          className="min-w-0 flex-1 cursor-pointer rounded-2xl p-4 text-left hover:bg-primary/4 focus-visible:outline-2 focus-visible:outline-primary"
                          onClick={() => {
                            updateProducts(entry.products);
                            setSavedSnapshot(JSON.stringify(entry.products));
                            setSavedEntryId(entry.id);
                            setModal(null);
                            setToast({
                              message: "Perbandingan dimuat dari riwayat.",
                            });
                          }}
                        >
                          <p className="text-[10px] text-muted-foreground">
                            {new Intl.DateTimeFormat("id-ID", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            }).format(entry.savedAt)}{" "}
                            · {entry.products.length} produk
                          </p>
                          <p className="mt-2 truncate text-sm font-bold">
                            {entry.products.map(productLabel).join(" vs ")}
                          </p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-primary">
                            <Check className="size-3.5" />
                            {result.tied
                              ? result.allTied
                                ? "Harga per satuan sama"
                                : `${result.winners.length} produk sama-sama paling hemat`
                              : best
                                ? `${productLabel(
                                    best.product,
                                    entry.products.findIndex(
                                      (product) =>
                                        product.id === best.product.id,
                                    ),
                                  )} paling hemat`
                                : "Buka perbandingan"}
                          </p>
                        </button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="mr-2"
                          aria-label={`Hapus riwayat ${new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short" }).format(entry.savedAt)}`}
                          onClick={() => void deleteEntry(entry.id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
              {history.length > 0 && (
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-[10px] text-muted-foreground">
                    Maksimal 50 perbandingan terbaru
                  </span>
                  <Button
                    variant="ghost"
                    className="text-xs text-danger-foreground hover:text-danger-foreground"
                    onClick={() => setModal("clear-history")}
                  >
                    <Trash2 />
                    Hapus semua
                  </Button>
                </div>
              )}
              <div className="mt-5 flex items-center gap-2 text-[10px] text-muted-foreground">
                <LockKeyhole className="size-3.5" />
                Tanpa akun, tanpa kirim data ke server.
              </div>
            </>
          )}

          {modal === "clear-history" && (
            <>
              <span className="modal-icon">
                <Trash2 />
              </span>
              <DialogTitle className="modal-title">
                Hapus semua riwayat?
              </DialogTitle>
              <DialogDescription className="modal-description">
                Perbandingan tersimpan akan dihapus dari perangkat ini. Isian
                kalkulator saat ini tetap tersedia.
              </DialogDescription>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setModal("history")}>
                  Batal
                </Button>
                <Button
                  variant="destructive"
                  onClick={async () => {
                    try {
                      await clearHistory();
                      setHistory([]);
                      setSavedSnapshot("");
                      setSavedEntryId("");
                      setModal("history");
                    } catch {
                      setToast({ message: "Riwayat belum berhasil dihapus." });
                    }
                  }}
                >
                  Ya, hapus riwayat
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(20px+env(safe-area-inset-bottom))] left-1/2 z-[60] flex w-[calc(100%-40px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/20 bg-[#0a1d3d] py-3 pl-4 pr-2 text-xs text-white shadow-xl animate-fade-in"
        >
          <Check className="size-4 shrink-0 text-[#b4cae8]" />
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="min-h-11 cursor-pointer px-2 text-xs font-semibold text-[#d4e5ff]"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              Urungkan
            </button>
          )}
          <button
            type="button"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
          >
            <X className="size-4" />
          </button>
        </div>
      )}
    </>
  );
}
