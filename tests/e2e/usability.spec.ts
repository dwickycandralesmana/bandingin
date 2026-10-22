import { expect, test, type Page } from "@playwright/test";

async function setTheme(page: Page, theme: "Terang" | "Gelap" | "Sistem") {
  const toggle = page.getByTestId("theme-toggle");
  for (let attempt = 0; attempt < 3; attempt++) {
    if (
      (await toggle.getAttribute("aria-label"))?.startsWith(`Tema: ${theme}.`)
    )
      return;
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute(
    "aria-label",
    new RegExp(`^Tema: ${theme}\\.`),
  );
}

async function paste(page: Page, name: string, value: string) {
  const field = page.getByLabel(name, { exact: true });
  await field.focus();
  await field.evaluate((element: HTMLInputElement, text) => {
    element.setSelectionRange(0, element.value.length);
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, value);
}

test("starts with an honest empty quick comparison and only three fields per product", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Cepat", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const card = page.getByTestId("product-0");
  await expect(card.locator("input")).toHaveCount(2);
  await expect(card.locator("select")).toHaveCount(1);
  await expect(page.getByLabel("Harga produk A", { exact: true })).toHaveValue(
    "",
  );
  await expect(page.getByTestId("comparison-summary")).toContainText(
    "Isi harga dan jumlah",
  );
  await expect(page.getByText("Paling hemat", { exact: true })).toHaveCount(0);
});

test("preserves multipack, promotions, cashback and names when switching modes", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Coba contoh", exact: true }).click();
  await page.getByRole("button", { name: "Lanjutan", exact: true }).click();
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("80");
  await page.getByLabel("Isi kemasan produk A", { exact: true }).fill("3");
  await page
    .getByTestId("product-0")
    .getByRole("button", { name: "Tambah promo atau cashback" })
    .click();
  await page
    .getByLabel("Promo produk A", { exact: true })
    .selectOption("percentage");
  await page.getByLabel("Diskon produk A", { exact: true }).fill("20");
  await page
    .getByTestId("product-0")
    .getByLabel("Ada cashback bersyarat")
    .check();
  await page
    .getByLabel("Batas cashback produk A", { exact: true })
    .fill("1000");
  await page
    .getByTestId("product-0")
    .getByLabel("Hitung cashback dalam harga efektif")
    .check();
  const calculated = await page.getByTestId("unit-price-0").textContent();
  await page.getByRole("button", { name: "Cepat", exact: true }).click();
  await expect(page.getByLabel("Nama produk A", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByTestId("unit-price-0")).toHaveText(calculated ?? "");
  await expect(
    page.getByRole("button", { name: "Pengaturan lanjutan produk A" }),
  ).toContainText("3 item/kemasan · Diskon 20% · Cashback dihitung");
  await expect(page.getByTestId("total-quantity-0")).toContainText("240 g");
  await page
    .getByRole("button", { name: "Pengaturan lanjutan produk A" })
    .click();
  await expect(
    page.getByLabel("Isi kemasan produk A", { exact: true }),
  ).toHaveValue("3");
  await expect(page.getByLabel("Diskon produk A", { exact: true })).toHaveValue(
    "20",
  );
  await expect(
    page
      .getByTestId("product-0")
      .getByLabel("Hitung cashback dalam harga efektif"),
  ).toBeChecked();
});

test("cycles themes in one tap without a dialog and remembers the preference", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByTestId("theme-toggle");
  await expect(toggle).toHaveAttribute(
    "aria-label",
    "Tema: Sistem. Ubah ke Terang",
  );
  await toggle.click();
  await expect(toggle).toHaveAttribute(
    "aria-label",
    "Tema: Terang. Ubah ke Gelap",
  );
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute(
    "aria-label",
    "Tema: Gelap. Ubah ke Sistem",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute(
    "aria-label",
    "Tema: Gelap. Ubah ke Sistem",
  );
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await setTheme(page, "Terang");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

for (const stored of ["dark", "system"] as const) {
  test(`applies ${stored} before hydration, with application JS blocked`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(
      (theme) =>
        localStorage.setItem(
          "bandingin-preferences",
          JSON.stringify({ theme, mode: "quick", unit: "g" }),
        ),
      stored,
    );
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(21, 26, 35)",
    );
  });
}

test("formats pasted Rupiah and decimals, keeps the caret steady, and clears quickly", async ({
  page,
}) => {
  await page.goto("/");
  const price = page.getByLabel("Harga produk A", { exact: true });
  await price.fill("18000");
  await price.evaluate((element: HTMLInputElement) =>
    element.setSelectionRange(2, 2),
  );
  await price.pressSequentially("5");
  await expect(price).toHaveValue("185.000");
  expect(
    await price.evaluate((element: HTMLInputElement) => element.selectionStart),
  ).toBe(3);
  await price.evaluate((element: HTMLInputElement) =>
    element.setSelectionRange(4, 4),
  );
  await price.press("Backspace");
  await expect(price).toHaveValue("18.000");
  expect(
    await price.evaluate((element: HTMLInputElement) => element.selectionStart),
  ).toBe(2);
  await paste(page, "Harga produk A", "Rp18.000,50");
  await expect(price).toHaveValue("18.000,50");
  await paste(page, "Jumlah produk A", "1.500,5");
  await expect(page.getByLabel("Jumlah produk A", { exact: true })).toHaveValue(
    "1500.5",
  );
  await price.focus();
  await page
    .getByRole("button", { name: "Kosongkan harga produk a", exact: true })
    .click();
  await expect(price).toHaveValue("");
  await expect(price).toBeFocused();
  await price.fill("-100");
  await expect(price).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("unit-price-0")).toContainText("Rp—");
});

test("remembers units, mode and unfinished decimals across an immediate refresh", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Satuan produk A", { exact: true }).selectOption("L");
  await page.getByRole("button", { name: "Lanjutan", exact: true }).click();
  await page.getByLabel("Harga produk A", { exact: true }).fill("123");
  await page.getByLabel("Jumlah produk A", { exact: true }).fill("1,");
  await page.reload();
  await expect(page.getByLabel("Jumlah produk A", { exact: true })).toHaveValue(
    "1,",
  );
  await expect(page.getByLabel("Harga produk A", { exact: true })).toHaveValue(
    "123",
  );
  await expect(
    page.getByRole("button", { name: "Lanjutan", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Tambah produk", exact: true })
    .click();
  await expect(page.getByLabel("Satuan produk C", { exact: true })).toHaveValue(
    "L",
  );
});

test("lets users clear and retype cashback without collapsing the input", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Coba contoh", exact: true }).click();
  await page.getByRole("button", { name: "Lanjutan", exact: true }).click();
  const card = page.getByTestId("product-0");
  await card
    .getByRole("button", { name: "Tambah promo atau cashback" })
    .click();
  await card.getByLabel("Ada cashback bersyarat").check();
  const cashback = page.getByLabel("Cashback produk A", { exact: true });
  await cashback.fill("");
  await expect(cashback).toBeVisible();
  await expect(card.getByLabel("Ada cashback bersyarat")).toBeChecked();
  await cashback.pressSequentially("15");
  await expect(cashback).toHaveValue("15");
});

test("keeps numeric controls clear of the floating summary while editing on a phone", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Phone keyboard behavior");
  await page.goto("/");
  await page.getByRole("button", { name: "Coba contoh", exact: true }).click();
  await page
    .getByRole("button", { name: "Tutup notifikasi", exact: true })
    .click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const summary = page.getByRole("link", {
    name: "Lihat hasil perbandingan",
    exact: true,
  });
  await expect(summary).toBeVisible();
  await page.getByLabel("Harga produk A", { exact: true }).focus();
  await expect(summary).toHaveCount(0);
});

for (const width of [320, 375, 390, 430, 768, 1280, 1440]) {
  test(`fits ${width}px in both modes and themes with advanced controls open`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Coba contoh", exact: true })
      .click();
    await page.getByRole("button", { name: "Lanjutan", exact: true }).click();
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
      await page
        .getByLabel("Beli produk A", { exact: true })
        .evaluate((element) => element.clientWidth),
    ).toBeGreaterThanOrEqual(40);
    for (const theme of ["Terang", "Gelap"] as const) {
      await setTheme(page, theme);
      for (const mode of ["Cepat", "Lanjutan"]) {
        await page.getByRole("button", { name: mode, exact: true }).click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await expect(page.getByTestId("unit-price-0")).toContainText("Rp3.000");
      }
    }
  });
}

test("respects reduced motion and keeps mobile product navigation usable", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Coba contoh", exact: true }).click();
  if (isMobile) {
    await page.getByRole("link", { name: "Ke produk B", exact: true }).click();
    const top = await page
      .getByTestId("product-1")
      .evaluate((element) => element.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThan(200);
  }
  expect(
    await page
      .getByTestId("product-1")
      .evaluate((element) =>
        parseFloat(getComputedStyle(element).transitionDuration),
      ),
  ).toBeLessThanOrEqual(0.001);
  await page.getByTestId("theme-toggle").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("uses a navy favicon, install icons, and the unchanged light background", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await setTheme(page, "Terang");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(250, 249, 246)",
  );
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--primary")
        .trim(),
    ),
  ).toBe("#0a1d3d");
  const icon = page.locator('link[rel="icon"][type="image/x-icon"]');
  await expect(icon).toHaveAttribute("href", "/favicon-navy.ico");
  expect((await request.get("/favicon-navy.ico")).ok()).toBe(true);
  expect(
    await page.evaluate(async () => {
      const img = new Image();
      img.src = "/icons/icon-navy-192.png";
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 192;
      canvas.height = 192;
      const context = canvas.getContext("2d");
      if (!context) return [];
      context.drawImage(img, 0, 0);
      return Array.from(context.getImageData(60, 60, 1, 1).data);
    }),
  ).toEqual([10, 29, 61, 255]);
});
