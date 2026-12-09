import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function login(page: any) {
  await page.goto("/");
  await page.getByLabel("Email Address").fill("demo@budgetgremlin.local");
  await page
    .getByLabel("Password", { exact: true })
    .fill("gremlin-test-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little clearer, Demo." }),
  ).toBeVisible();
}
test("household journey: overview, transactions, create/edit, budget, report drilldown", async ({
  page,
}) => {
  await login(page);
  await page.screenshot({
    path: "test-results/overview-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Transactions", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add Transaction", exact: true })
    .click();
  await page
    .getByLabel("Merchant", { exact: true })
    .fill("Browser fixture coffee");
  await page.getByLabel("Amount", { exact: true }).fill("-12.34");
  await page.getByLabel("Category 1", { exact: true }).selectOption("dining");
  await page.getByRole("button", { name: "Save Transaction" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Search Transactions").fill("Browser fixture");
  await expect(
    page.getByRole("button", { name: /Browser fixture coffee/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Browser fixture coffee/ }).click();
  await page.getByLabel("Notes").fill("Verified in a real browser");
  await page.getByRole("button", { name: "Save Transaction" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your Category Plan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit Plan" }).click();
  await page.getByLabel("Groceries Allocation", { exact: true }).fill("700");
  await page.getByRole("button", { name: "Save Monthly Plan" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A clearer perspective." }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Spending \$/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "Exact Total" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close Dialog" }).click();
  await page.screenshot({
    path: "test-results/reports-desktop.png",
    fullPage: true,
  });
});
test("CSV import is previewed and reimport does not duplicate", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await page.getByRole("button", { name: "Import CSV" }).click();
  const csv =
    "Date,Name,Amount\n2026-09-01,Playwright CSV shop,-25.12\n2026-09-02,Playwright CSV refund,5.00";
  await page.getByLabel("CSV Statement").setInputFiles({
    name: "fixture.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await page.getByRole("button", { name: "Preview Mapping" }).click();
  await expect(page.getByText("2 valid rows")).toBeVisible();
  await page.getByRole("button", { name: "Import Valid Rows" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Search Transactions").fill("Playwright CSV");
  await expect(
    page.getByRole("button", { name: /Playwright CSV shop/ }),
  ).toBeVisible();
});
test("mobile shell and accessibility", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await page.screenshot({
    path: "test-results/overview-mobile.png",
    fullPage: true,
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.getByRole("button", { name: "Open Navigation" }).click();
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Transactions", exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
});
test("phone transaction and report controls stay usable at narrow widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await login(page);
  await page.getByRole("button", { name: "Open Navigation" }).click();
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await expect(page.getByLabel("Search Transactions")).toBeVisible();
  await expect(page.getByLabel("Filter Account")).toBeVisible();
  await expect(
    page.locator(".transaction-table th:nth-child(6)"),
  ).toBeVisible();
  await expect(page.locator(".transaction-table th:nth-child(4)")).toBeHidden();
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 360);
  await page.getByRole("button", { name: "Open Navigation" }).click();
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  expect(
    await page
      .locator(".report-table-scroll")
      .first()
      .evaluate((element) => getComputedStyle(element, "::before").content),
  ).toContain("Swipe to see more columns");
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 360);
  await page.getByRole("button", { name: "Open Navigation" }).click();
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await expect(
    page.getByLabel("Calendar Month", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Calendar Status")).toBeVisible();
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 360);
});
test("logout protects the ledger and service worker never caches financial API", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(
    page.getByRole("button", { name: "Sign In", exact: true }),
  ).toBeVisible();
  const r = await page.request.get("/api/v1/transactions");
  expect(r.status()).toBe(401);
  const cacheUrls = await page.evaluate(async () => {
    const names = await caches.keys();
    const urls: string[] = [];
    for (const n of names) {
      const c = await caches.open(n);
      urls.push(...(await c.keys()).map((r) => r.url));
    }
    return urls;
  });
  expect(cacheUrls.some((u) => u.includes("/api/"))).toBe(false);
});

test("all main screens meet automated contrast/accessibility checks in both themes", async ({
  page,
}) => {
  await login(page);
  const violations: any[] = [];
  for (const theme of ["light", "dark"]) {
    if (theme === "dark")
      await page.getByRole("button", { name: "Toggle Color Theme" }).click();
    for (const name of [
      "Overview",
      "Transactions",
      "Budget",
      "Bills & Income",
      "Calendar",
      "Reports",
      "Accounts",
      "AI Assistant",
      "Settings",
    ]) {
      await page
        .getByRole("navigation", { name: "Main Navigation" })
        .getByRole("button", { name, exact: true })
        .click();
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.getByText("Gathering the details…")).toHaveCount(0);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      violations.push(
        ...result.violations.map((v) => ({
          theme,
          page: name,
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            message: n.failureSummary,
          })),
        })),
      );
    }
  }
  expect(violations).toEqual([]);
});
test("rule editor, settings and keyboard dialog behavior", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await page.getByRole("button", { name: "Rules", exact: true }).click();
  await page
    .getByLabel("Rule Name", { exact: true })
    .fill("Browser grocery rule");
  await page.getByLabel("Condition 1 Value").fill("Market");
  await page.getByLabel("Assign Category").selectOption("groceries");
  await page.getByRole("button", { name: "Save Rule", exact: true }).click();
  await expect(
    page.getByText("Browser grocery rule", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Preview Existing Matches" }).click();
  await expect(
    page.getByRole("button", { name: "Apply Preview" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Household Name").fill("Browser household");
  await page.getByRole("button", { name: "Save Preferences" }).click();
  await expect(page.getByRole("status")).toContainText("Changes saved");
  await expect(page.locator(".sidebar .workspace")).toHaveCount(0);
  await expect(page.locator(".sidebar .workspace-avatar")).toHaveCount(0);
});
test("360px layouts and vector app icons", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await login(page);
  for (const name of [
    "Transactions",
    "Budget",
    "Bills & Income",
    "Calendar",
    "Reports",
    "Accounts",
    "Settings",
  ]) {
    await page.getByRole("button", { name: "Open Navigation" }).click();
    await page
      .getByRole("navigation", { name: "Main Navigation" })
      .getByRole("button", { name, exact: true })
      .click();
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 360);
  }
  for (const size of [192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.goto("/gremlin.svg");
    await page
      .locator("svg")
      .screenshot({ path: `apps/web/public/icon-${size}.png` });
  }
});

test("first-time bank linking offers creation instead of submitting a null account", async ({
  page,
}) => {
  await login(page);
  const metadata = await (await page.request.get("/api/v1/meta")).json();
  await page.route("**/api/v1/meta", (route) =>
    route.fulfill({ json: { ...metadata, accounts: [] } }),
  );
  await page.route("**/api/v1/connections", (route) =>
    route.fulfill({
      json: [{ id: "fixture", start: "2025-01-01", error: null }],
    }),
  );
  await page.route("**/api/v1/connections/fixture/accounts", (route) =>
    route.fulfill({ json: [{ id: "remote", name: "Bank savings" }] }),
  );
  let linked = false;
  await page.route("**/api/v1/connections/fixture/link", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.provider_id).toBe("remote");
    expect(body.new_account.type).toBe("savings");
    expect(body.account_id).toBeUndefined();
    linked = true;
    await route.fulfill({ json: { ok: true } });
  });
  await page.reload();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page
    .getByRole("button", { name: "Bank Connections", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Link Accounts", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Link Account", exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Local Account", { exact: true }).selectOption("new");
  await page
    .getByLabel("Account Type", { exact: true })
    .selectOption("savings");
  await page
    .getByRole("button", { name: "Create And Link", exact: true })
    .click();
  await expect.poll(() => linked).toBe(true);
});

test("AI workspace supports local memory and confirmed recurring budget proposals", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "AI Assistant", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Meet your money gremlin." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Memory", exact: true }).click();
  await page
    .getByLabel("Household Budgeting Preferences")
    .fill("Prefer a separate grocery budget.");
  await page.getByRole("button", { name: "Save Memory", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Memory", exact: true }).click();
  await expect(page.getByLabel("Household Budgeting Preferences")).toHaveValue(
    "Prefer a separate grocery budget.",
  );
  await page.getByRole("button", { name: "Recurring", exact: true }).click();
  await page.getByLabel("Item Name").fill("Test monthly rent");
  await page.getByLabel("Monthly Amount (USD)").fill("1200");
  await page
    .getByLabel("Planning Category", { exact: true })
    .selectOption("housing");
  await page
    .getByRole("button", { name: "Save Recurring Item", exact: true })
    .click();
  await expect(
    page.getByText("Test monthly rent", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Propose Budget From Recurring Items",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review Proposed Changes" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Confirm Change", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review Proposed Changes" }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});

test("bills and income populate budgets and calendar supports matching, unlinking and mobile access", async ({
  page,
}) => {
  await login(page);
  const meta = await (await page.request.get("/api/v1/meta")).json();
  const current = meta.today.slice(0, 7);
  await page
    .getByRole("button", { name: "Bills & Income", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Recurring Item", exact: true })
    .click();
  await page
    .getByLabel("Recurring Item Name", { exact: true })
    .fill("Calendar fixture utility");
  await page
    .getByLabel("Amount Per Occurrence (USD)", { exact: true })
    .fill("500");
  await page
    .getByLabel("Recurring Category", { exact: true })
    .selectOption("utilities");
  await page.getByLabel("Start Date", { exact: false }).fill(current + "-01");
  await page.getByLabel("Day Of Month", { exact: true }).fill("1");
  await page
    .getByRole("button", { name: "Save Recurring Plan", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const budget = await (
    await page.request.get("/api/v1/budgets/" + current)
  ).json();
  expect(
    budget.lines.find((l: any) => l.category_id === "utilities").amount,
  ).toBe(50000);
  const auth = await (await page.request.get("/api/v1/auth/me")).json();
  const created = await page.request.post("/api/v1/transactions", {
    headers: { "X-CSRF-Token": auth.csrf },
    data: {
      account_id: "checking",
      date: current + "-01",
      merchant: "Calendar fixture utility",
      amount: -50000,
      status: "posted",
      allocations: [{ category_id: "utilities", amount: -50000, tags: [] }],
    },
  });
  expect(created.ok()).toBeTruthy();
  await page
    .getByRole("button", { name: "Recent Activity Calendar fixture utility" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Recent Activity · Calendar fixture utility",
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Automatically Matched");
  await page.getByRole("button", { name: "Close Dialog" }).click();
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page
    .getByRole("button", { name: /Calendar fixture utility.*Paid/ })
    .click();
  await expect(
    page.getByText("Automatically Matched", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Unlink Transaction", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /Calendar fixture utility/ }).click();
  await expect(
    page.getByLabel("Transaction Matching", { exact: true }),
  ).toHaveValue("none");
  await page.getByLabel("Skip This Occurrence").check();
  await page
    .getByRole("button", { name: "Save Occurrence", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Calendar fixture utility.*Skipped/ }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/calendar-desktop.png",
    fullPage: true,
  });
  for (const mobile of [false, true]) {
    if (mobile) await page.setViewportSize({ width: 390, height: 844 });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
    if (mobile)
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  }
  await page.screenshot({
    path: "test-results/calendar-mobile.png",
    fullPage: true,
  });
});

test("income filters and creating a recurring plan from transaction details", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await page
    .getByRole("button", { name: "Add Transaction", exact: true })
    .click();
  await page
    .getByLabel("Merchant", { exact: true })
    .fill("Recurring salary fixture");
  await page.getByLabel("Amount", { exact: true }).fill("1250.00");
  await page.getByLabel("Category 1", { exact: true }).selectOption("income");
  await page.getByRole("button", { name: "Save Transaction" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Search Transactions").fill("Recurring salary fixture");
  await page.getByLabel("Filter Money Flow").selectOption("out");
  await expect(page.getByText("Nothing Here Just Yet")).toBeVisible();
  await page.getByLabel("Filter Money Flow").selectOption("income");
  await page.getByRole("button", { name: /Recurring salary fixture/ }).click();
  await page
    .getByRole("button", { name: "Add To Bills And Income", exact: true })
    .click();
  await expect(page.getByLabel("Recurring Item Name")).toHaveValue(
    "Recurring salary fixture",
  );
  await expect(page.getByLabel("Recurring Item Type")).toHaveValue("income");
  await expect(
    page.getByLabel("Amount Per Occurrence (USD)", { exact: true }),
  ).toHaveValue("1250");
  await expect(
    page.getByLabel("Recurring Category", { exact: true }),
  ).toHaveValue("income");
  await page.getByLabel("Frequency", { exact: true }).selectOption("biweekly");
  await page
    .getByRole("button", { name: "Save Recurring Plan", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Bills & Income", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Recurring salary fixture",
      exact: true,
    }),
  ).toBeVisible();
  const row = page.locator(".recurring-row").filter({
    has: page.getByRole("heading", {
      name: "Recurring salary fixture",
      exact: true,
    }),
  });
  await expect(row).not.toContainText(" · from ");
  await row
    .getByRole("button", { name: "Edit Recurring salary fixture", exact: true })
    .click();
  await expect(page.getByLabel(/^Start Date/)).toBeVisible();
  await page.getByRole("button", { name: "Close Dialog" }).click();
  await row
    .getByRole("button", {
      name: "Delete Recurring salary fixture",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(row).toBeVisible();
  await row
    .getByRole("button", {
      name: "Delete Recurring salary fixture",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Delete Recurring Plan", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row).toHaveCount(0);
});

test("archived accounts are hidden by default and can be shown", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await page.getByRole("button", { name: "Edit Rainy Day Fund" }).click();
  await page.getByLabel("Archive account (keep history)").check();
  await page.getByRole("button", { name: "Save Account" }).click();
  await expect(
    page.getByRole("button", { name: "Edit Rainy Day Fund" }),
  ).toHaveCount(0);
  await page.getByLabel("Show archived accounts").check();
  await expect(
    page.getByRole("button", { name: "Edit Rainy Day Fund" }),
  ).toBeVisible();
});

test("PWA remains installable through the browser without in-app prompt", async ({
  page,
}) => {
  await login(page);
  await expect(page.locator(".topbar")).toHaveCount(0);
  await expect(page.locator(".main-wrap > footer")).toHaveCount(0);
  await expect(page.getByText("Small habits. Big difference.")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Install App" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "Toggle Color Theme" }),
  ).toBeVisible();
  const logout = page.getByRole("button", { name: "Logout" });
  await expect(logout).toHaveAttribute("data-tooltip", "Logout");
  await logout.hover();
  await expect
    .poll(() =>
      logout.evaluate((el) => getComputedStyle(el, "::after").opacity),
    )
    .toBe("1");
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest).toMatchObject({
    name: "Budget Gremlin",
    display: "standalone",
    scope: "/",
    id: "/",
  });
});

test("bills and income list filters and sorts without the top-right privacy badge", async ({
  page,
}) => {
  await login(page);
  await expect(
    page.getByText("Private & self-hosted", { exact: true }),
  ).toHaveCount(0);
  const auth = await (await page.request.get("/api/v1/auth/me")).json();
  const meta = await (await page.request.get("/api/v1/meta")).json();
  const after = (days: number) => {
    const d = new Date(meta.today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const base = {
    revision: 0,
    estimated: false,
    account_id: null,
    merchant: "",
    frequency: "once",
    end_date: null,
    days: [],
    active: true,
    auto_match: false,
  };
  for (const row of [
    {
      id: "filter-income",
      name: "A paycheck fixture",
      kind: "income",
      category_id: "income",
      amount: 90000,
      start_date: after(2),
    },
    {
      id: "filter-bill",
      name: "Z rent fixture",
      kind: "bill",
      category_id: "housing",
      amount: 100000,
      start_date: after(1),
    },
  ]) {
    const response = await page.request.post("/api/v1/recurring", {
      headers: { "X-CSRF-Token": auth.csrf },
      data: { ...base, ...row },
    });
    expect(response.ok()).toBeTruthy();
  }
  await page
    .getByRole("button", { name: "Bills & Income", exact: true })
    .click();
  const names = page
    .locator(".recurring-row h3")
    .filter({ hasText: /^(A paycheck fixture|Z rent fixture)/ });
  await expect(names).toHaveText([/^A paycheck fixture/, /^Z rent fixture/]);
  await page.getByLabel("Show Items").selectOption("bill");
  await expect(names).toHaveText([/^Z rent fixture/]);
  await page.getByLabel("Show Items").selectOption("");
  await page.getByLabel("Sort Items").selectOption("due");
  await expect(names).toHaveText([/^Z rent fixture/, /^A paycheck fixture/]);
  await page.getByLabel("Sort Items").selectOption("amount_asc");
  await expect(names).toHaveText([/^A paycheck fixture/, /^Z rent fixture/]);
  await page.getByLabel("Show Items").selectOption("income");
  await expect(names).toHaveText([/^A paycheck fixture/]);
});

test("profile and household member management are visible in settings", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  await expect(page.getByLabel("Invite A Household Member")).toBeVisible();
  await page.getByRole("button", { name: "Security & Activity" }).click();
  await expect(
    page.getByRole("heading", { name: "Your Profile" }),
  ).toBeVisible();
  await expect(page.getByLabel("Sign-In Email")).toHaveValue(
    "demo@budgetgremlin.local",
  );
  await expect(
    page.getByText("Sessions expire 60 minutes after sign-in."),
  ).toBeVisible();
});

test("recurring owner is optional and displayed once beside the name", async ({
  page,
}) => {
  await login(page);
  await page
    .getByRole("button", { name: "Bills & Income", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Recurring Item", exact: true })
    .click();
  await expect(
    page.getByLabel("Recurring Item Type").locator("option").allTextContents(),
  ).resolves.toEqual([
    "Bill",
    "Subscription",
    "Income",
    "Transfer",
    "Allowance",
  ]);
  await page.getByLabel("Recurring Item Name").fill("Browser test plan (Alex)");
  await page.getByLabel("Owner (Optional)").selectOption("Alex");
  await page.getByLabel("Amount Per Occurrence (USD)").fill("10");
  await page.getByLabel("Recurring Category").selectOption("utilities");
  await page.getByRole("button", { name: "Save Recurring Plan" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const row = page.locator(".recurring-row").filter({
    has: page.getByRole("heading", {
      name: "Browser test plan (Alex)",
      exact: true,
    }),
  });
  await expect(row).toBeVisible();
  await expect(row).toContainText("Utilities · Bill · Any Account");
  await row
    .getByRole("button", { name: "Edit Browser test plan (Alex)" })
    .click();
  await expect(page.getByLabel("Owner (Optional)")).toHaveValue("Alex");
  await page.getByLabel("Owner (Optional)").selectOption("Laura");
  await page.getByRole("button", { name: "Save Recurring Plan" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Browser test plan (Laura)",
      exact: true,
    }),
  ).toBeVisible();
});
