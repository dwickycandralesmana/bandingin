import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Coba contoh", exact: true }).click();
  await page.getByRole("button", { name: "Lanjutan", exact: true }).click();
});

test("shows the correct live result and keeps checkout cost separate", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Mana lebih hemat?",
  );
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp4.500");
  await expect(page.getByTestId("unit-price-1")).toContainText("Rp4.000");
  await expect(page.getByTestId("comparison-summary")).toContainText("11,1");
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "Bayar paling sedikit di kasir: Kopi bubuk · kecil · Rp18.000",
  );
  await page
    .getByRole("textbox", { name: "Harga produk A", exact: true })
    .fill("12000");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.000");
  await expect(page.getByTestId("product-0")).toContainText("Paling hemat");
  await page.getByRole("button", { name: "kg", exact: true }).click();
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp30.000");
});

test("normalizes mixed compatible units and blocks incompatible units", async ({
  page,
}) => {
  await page.getByLabel("Satuan produk B", { exact: true }).selectOption("kg");
  await page.getByLabel("Jumlah produk B", { exact: true }).fill("0,85");
  await expect(page.getByTestId("unit-price-1")).toContainText("Rp4.000");
  await page.getByLabel("Satuan produk B", { exact: true }).selectOption("ml");
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "Satuannya belum sejenis",
  );
  await expect(page.getByText("Paling hemat", { exact: true })).toHaveCount(0);
});

test("handles promotions and explicitly opts in to cashback", async ({
  page,
}) => {
  const card = page.getByTestId("product-0");
  await card
    .getByRole("button", { name: "Tambah promo atau cashback" })
    .click();
  await page
    .getByLabel("Promo produk A", { exact: true })
    .selectOption("percentage");
  await page.getByLabel("Diskon produk A", { exact: true }).fill("20");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.600");
  await expect(page.getByTestId("checkout-0")).toHaveText("Rp14.400");
  await card.getByLabel("Ada cashback bersyarat").check();
  await page
    .getByLabel("Batas cashback produk A", { exact: true })
    .fill("1000");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.600");
  await card.getByLabel("Hitung cashback dalam harga efektif").check();
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.350");
  await expect(page.getByTestId("checkout-0")).toHaveText("Rp14.400");
  await page
    .getByLabel("Promo produk A", { exact: true })
    .selectOption("buy-get");
  await card.getByLabel("Ada cashback bersyarat").uncheck();
  await expect(page.getByTestId("checkout-0")).toHaveText("Rp36.000");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.000");
});

test("supports multipacks, adding, duplicating, swapping, removing, and reset", async ({
  page,
}) => {
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("80");
  await page.getByLabel("Isi kemasan produk A", { exact: true }).fill("3");
  await page.getByLabel("Harga produk A", { exact: true }).fill("12000");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp5.000");
  await page.getByRole("button", { name: /Tukar/ }).click();
  await expect(page.getByLabel("Harga produk B", { exact: true })).toHaveValue(
    "12.000",
  );
  await page
    .getByRole("button", { name: "Duplikat produk B", exact: true })
    .click();
  await expect(page.getByTestId("product-2")).toBeVisible();
  await expect(page.getByLabel("Harga produk C", { exact: true })).toHaveValue(
    "12.000",
  );
  await page
    .getByRole("button", { name: "Hapus produk C", exact: true })
    .click();
  await expect(page.getByTestId("product-2")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Tambah produk", exact: true })
    .click();
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "Isi harga dan jumlah setiap produk",
  );
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page
    .getByRole("button", { name: "Kosongkan kalkulator", exact: true })
    .click();
  await expect(page.getByLabel("Harga produk A", { exact: true })).toHaveValue(
    "",
  );
  await expect(page.getByTestId("product-2")).toHaveCount(0);
  await page.getByRole("button", { name: "Urungkan", exact: true }).click();
  await expect(page.getByTestId("product-2")).toBeVisible();
});

test("saves history locally, restores it, and persists the draft after reload", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Simpan perbandingan", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tersimpan", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page
    .getByRole("button", { name: "Kosongkan kalkulator", exact: true })
    .click();
  await page.getByRole("button", { name: "Riwayat", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(
    "Kopi bubuk · kecil vs Kopi bubuk · besar",
  );
  await dialog.getByRole("button", { name: /Kopi bubuk · kecil vs/ }).click();
  await expect(page.getByTestId("unit-price-1")).toContainText("Rp4.000");
  await page.getByLabel("Harga produk A", { exact: true }).fill("21000");
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        return new Promise<string>((resolve) => {
          const request = indexedDB.open("bandingin-local", 1);
          request.onsuccess = () => {
            const value = request.result
              .transaction("settings")
              .objectStore("settings")
              .get("draft");
            value.onsuccess = () => {
              request.result.close();
              resolve(value.result?.[0]?.price ?? "");
            };
          };
        });
      }),
    )
    .toBe("21000");
  await page.reload();
  await expect(page.getByLabel("Harga produk A", { exact: true })).toHaveValue(
    "21.000",
  );
  await page.getByRole("button", { name: "Riwayat", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Hapus semua", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Ya, hapus riwayat", exact: true })
    .click();
  await expect(dialog).toContainText("Belum ada perbandingan tersimpan");
});

test("validates zero quantity and invalid discounts without Infinity or NaN", async ({
  page,
}) => {
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("0");
  await page.getByLabel("Harga produk A", { exact: true }).click();
  await expect(
    page.getByLabel("Jumlah produk A", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "Isi harga dan jumlah setiap produk",
  );
  await expect(page.locator("main")).not.toContainText("NaN");
  await expect(page.locator("main")).not.toContainText("Infinity");
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("400");
  await page
    .getByTestId("product-0")
    .getByRole("button", { name: "Tambah promo atau cashback" })
    .click();
  await page
    .getByLabel("Promo produk A", { exact: true })
    .selectOption("percentage");
  await page.getByLabel("Diskon produk A", { exact: true }).fill("150");
  await page.getByLabel("Harga produk A", { exact: true }).click();
  await expect(
    page.getByLabel("Diskon produk A", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
});

test("installs the offline shell and calculates after a full offline reload", async ({
  page,
  context,
}) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => resolve(),
          { once: true },
        ),
      );
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByText("Kamu sedang offline. Semua hitungan tetap berjalan."),
  ).toBeVisible();
  await page.getByLabel("Harga produk A", { exact: true }).fill("12000");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.000");
  await page
    .getByRole("button", { name: "Simpan perbandingan", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tersimpan", exact: true }),
  ).toBeVisible();
  await context.setOffline(false);
});

test("fits the viewport, exposes help, and has local PWA assets", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const data = await manifest.json();
  expect(data.display).toBe("standalone");
  expect(data.lang).toBe("id-ID");
  for (const icon of data.icons)
    expect((await request.get(icon.src)).ok()).toBe(true);
  await page
    .getByRole("button", { name: "Pelajari caranya", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Cashback bersyarat");
  await page
    .getByRole("button", { name: "Mengerti, mulai bandingkan" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("keeps the entire calculator inside a 320 px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page
    .getByTestId("product-0")
    .getByRole("button", { name: "Tambah promo atau cashback" })
    .click();
  await page
    .getByLabel("Promo produk A", { exact: true })
    .selectOption("buy-get");
  await page
    .getByTestId("product-0")
    .getByLabel("Ada cashback bersyarat")
    .check();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page
    .getByLabel("Nama produk A", { exact: true })
    .fill("Produk".repeat(16));
  await page
    .getByLabel("Harga produk A", { exact: true })
    .fill("1000000000000");
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("0.000001");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("allows saving a comparison again after its history entry is deleted", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Simpan perbandingan", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tersimpan", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Riwayat", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Hapus riwayat/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Belum ada perbandingan tersimpan",
  );
  await page.getByRole("button", { name: "Tutup", exact: true }).click();
  await page
    .getByRole("button", { name: "Simpan perbandingan", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tersimpan", exact: true }),
  ).toBeVisible();
});

test("highlights both cheapest products when a third costs more", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Duplikat produk B", exact: true })
    .click();
  await expect(page.getByTestId("product-0")).not.toContainText("Paling hemat");
  await expect(page.getByTestId("product-1")).toContainText("Paling hemat");
  await expect(page.getByTestId("product-2")).toContainText("Paling hemat");
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "2 produk sama-sama paling hemat",
  );
});
