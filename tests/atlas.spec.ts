import { test, expect } from "@playwright/test";
import { channels, points } from "../app/data";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", {
    timeout: 15000,
  });
});
test("isolate each channel and inspect every directory", async ({ page }) => {
  for (const [id, name] of channels) {
    await page
      .getByRole("button", { name: name + " " + id, exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: name + " " + id, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".directory h2")).toHaveText(name);
    await expect(page.locator(".row")).toHaveCount(
      points.filter((p) => p.meridian === id).length / 2,
    );
  }
  await page.getByLabel("Filter points").fill("LR-14");
  await page.locator(".row").click();
  await expect(page.locator(".detail")).toContainText("rib 6");
  await page
    .getByRole("button", { name: "Show opposite side", exact: true })
    .click();
  await expect(page.locator(".detail")).toContainText("Right side");
  await page.getByText("Close and reset").click();
  await expect(page.locator(".all")).toHaveAttribute("aria-pressed", "true");
});
test("drag, zoom, reset and select LU1 on the body", async ({ page }) => {
  const canvas = page.locator("canvas");
  const before = await canvas.screenshot();
  const { x, y, width: w, height: h } = (await canvas.boundingBox())!;
  await page.mouse.move(x + w / 2, y + h / 2);
  await page.mouse.down();
  await page.mouse.move(x + w / 2 + 130, y + h / 2, { steps: 6 });
  await page.mouse.up();
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  await page.getByLabel("Reset view").click();
  await page.getByLabel("Zoom in").click();
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  await page.getByLabel("Zoom out").click();
  await page.getByLabel("Reset view").click();
  await page.mouse.click(
    x + w / 2 + (116.68 * h) / 1850,
    y + h / 2 - ((1390.99 - 855) * h) / 1850,
  );
  await expect(page.locator(".detail")).toContainText("LU1");
});
test("typed symptoms, results, safety and empty matches", async ({ page }) => {
  const disclaimer = page.getByText("Prototype disclaimer");
  await expect(disclaimer).toBeVisible();
  const box = page.getByLabel("Describe symptoms");
  await expect(page.getByText("Find points")).toBeDisabled();
  await box.fill("I feel anxious and nauseous");
  await page.getByText("Find points").click();
  await expect(page.locator(".recipe .disclaimer")).toContainText(
    "has not been fully validated",
  );
  await expect(page.locator(".row")).toHaveCount(2);
  await page.getByRole("button", { name: "PC6 Neiguan" }).click();
  await expect(page.locator(".detail")).toContainText("three fingers");
  await page.getByText("Results").click();
  for (const [q, msg] of [
    ["severe headache", "emergency"],
    ["pregnant and anxious", "maternity"],
    ["unknown", "No matching"],
  ]) {
    await page.getByText("New search").click();
    await box.fill(q);
    await box.press("Enter");
    await expect(page.getByRole("status")).toContainText(msg);
  }
});
test("help and spotlight", async ({ page }) => {
  await page.getByText("How to use").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("Explore point").click();
  await expect(page.locator(".detail")).toContainText("LI4");
  await page.screenshot({ path: test.info().outputPath("detail.png") });
});
test("mobile browsing and search", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: test.info().outputPath("mobile.png"),
    fullPage: true,
  });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.getByText("Sleep", { exact: true }).click();
  await expect(page.locator(".recipe .disclaimer")).toContainText(
    "traditional Chinese medicine (TCM) practitioner",
  );
  await page.getByText("KI1").click();
  await expect(page.locator(".detail")).toContainText("sole");
  await page.getByText("Close and reset").click();
  await page.getByRole("button", { name: "Bladder BL", exact: true }).click();
  await page.locator(".row").last().click();
  await expect(page.locator(".detail")).toContainText("BL67");
});
for (const mobile of [false, true]) {
  test(
    "model switching and point selection on " + (mobile ? "mobile" : "desktop"),
    async ({ page }) => {
      if (mobile) await page.setViewportSize({ width: 390, height: 844 });
      const canvas = page.locator("canvas");
      for (const model of ["Female", "Male", "Reference"]) {
        await page.getByRole("button", { name: model, exact: true }).click();
        await expect(canvas).toHaveAttribute("data-model", model);
        await expect(canvas).toHaveAttribute("data-ready", "true");
        await expect(page.locator(".estimate")).toHaveCount(
          model === "Reference" ? 0 : 1,
        );
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(
          page.viewportSize()!.width,
        );
        if (model === "Female") {
          await page.screenshot({ path: test.info().outputPath("female.png") });
          const { width, height } = (await canvas.boundingBox())!;
          await canvas.click({
            position: {
              x: width / 2 + (100.169 * height) / 1850,
              y: height / 2 - ((1390.99 - 855) * height) / 1850,
            },
          });
        }
        await expect(page.locator(".detail")).toContainText("LU1");
        await page
          .getByRole("button", { name: "Show opposite side", exact: true })
          .click();
        await expect(page.locator(".detail")).toContainText(
          model === "Male" ? "Left side" : "Right side",
        );
        if (model === "Male") {
          await page.getByLabel("Reset view").click();
          await page.screenshot({ path: test.info().outputPath("male.png") });
        }
      }
    },
  );
}
test("glass rendering and motion preferences", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.screenshot({ path: test.info().outputPath("glass.png") });
  await page.getByText("Explore point").click();
  const pulse = page.locator(".pulse");
  await expect(pulse).toBeVisible();
  await expect(pulse).toHaveCSS("animation-name", "point-pulse");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(pulse).toHaveCSS("animation-name", "none");
  await page.screenshot({ path: test.info().outputPath("close.png") });
  await page.getByText("Close and reset").click();
  await expect(pulse).toBeHidden();
  expect(errors).toEqual([]);
});
test("AI requires consent and only selects guides, with local fallback", async ({
  page,
}) => {
  let count = 0;
  await page.route("**/api/match", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { enabled: true } });
    count++;
    if (count === 1)
      return route.fulfill({
        json: { ids: ["stress", "sleep"], instructions: "untrusted" },
      });
    return route.fulfill({ status: 429 });
  });
  await page.reload();
  const box = page.getByLabel("Describe symptoms");
  const opt = page.getByRole("checkbox", { name: /Use AI/ });
  await expect(opt).not.toBeChecked();
  await box.fill("I feel stressed");
  await box.press("Enter");
  await expect(page.locator(".row")).toHaveCount(2);
  await page.getByText("New search").click();
  await opt.check();
  await box.fill("sudden headache");
  await box.press("Enter");
  await expect(page.getByRole("status")).toContainText("emergency");
  expect(count).toBe(0);
  await page.getByText("New search").click();
  await box.fill("Racing thoughts keep me up all night");
  await box.press("Enter");
  await expect(page.locator(".row")).toHaveCount(3);
  await expect(page.locator(".right")).not.toContainText("untrusted");
  await page.getByText("New search").click();
  await box.fill("I feel queasy");
  await box.press("Enter");
  await expect(page.locator(".right")).toContainText("AI unavailable");
  await expect(page.locator(".row")).toContainText("PC6");
  expect(count).toBe(2);
});
test("browse and inspect sexual health guides locally", async ({ page }) => {
  let posts = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/match") && r.method() === "POST") posts++;
  });
  await page.getByRole("button", { name: /Browse all/ }).click();
  const dialog = page.getByRole("dialog", { name: "Guide library" });
  await expect(dialog.locator(".guide-list button")).toHaveCount(35);
  await dialog.getByLabel("Filter guides").fill("sexual health");
  await expect(dialog.locator(".guide-list button")).toHaveCount(2);
  await dialog.getByRole("button", { name: /Erectile dysfunction/ }).click();
  await expect(page.locator(".recipe .row")).toHaveCount(5);
  await expect(page.locator(".evidence")).toContainText("traditional");
  await page.screenshot({ path: test.info().outputPath("recipe.png") });
  await page.locator(".recipe .row").last().click();
  await expect(page.locator(".detail")).toContainText("ST36");
  await page.getByText("Results").click();
  await page.getByRole("button", { name: /Browse all/ }).click();
  await dialog.getByRole("button", { name: /Low libido/ }).click();
  await expect(page.locator(".recipe .row")).toHaveCount(2);
  await expect(page.locator(".evidence")).toContainText("SSRI");
  await expect(
    page.getByRole("link", { name: "NHS guidance" }),
  ).toHaveAttribute("href", /loss-of-libido/);
  expect(posts).toBe(0);
});
test("mobile library and urgent sexual health fallback", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Browse all/ }).click();
  await page.getByLabel("Filter guides").fill("low libido");
  await page.getByRole("button", { name: /Low libido/ }).click();
  await expect(page.locator(".recipe")).toContainText("PC6");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.getByText("New search").click();
  const box = page.getByLabel("Describe symptoms");
  await box.fill("ED with an erection that won't go down");
  await box.press("Enter");
  await expect(page.getByRole("status")).toContainText("emergency");
  await expect(page.locator(".recipe")).toHaveCount(0);
});
test("guides visit the left then right side and allow stepping back across sides", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Headache").click();
  const start = page.getByRole("button", { name: /Start guide/ });
  await start.click();
  await expect(page.locator(".detail")).toContainText("Left side");
  await button("Start right side").click();
  await expect(page.locator(".detail")).toContainText("Right side");
  await expect(page.locator(".detail h2")).toContainText("LI4");
  await button("Finish").click();
  await expect(page.locator(".results")).toContainText(
    "Completed Headache · both sides",
  );
  await button("New search").click();
  await button("Stress").click();
  await start.click();
  await expect(page.locator(".progress")).toContainText("Step 1 of 4");
  await expect(button("Previous")).toBeDisabled();
  await expect(page.locator(".detail h2")).toContainText("HT7");
  await expect(page.locator("canvas")).toHaveAttribute("data-zoomed", "true");
  await button("Next").click();
  await expect(page.locator(".detail h2")).toContainText("PC6");
  await expect(page.locator(".detail")).toContainText("Left side");
  await button("Start right side").click();
  await expect(page.locator(".progress")).toContainText("Step 3 of 4");
  await expect(page.locator(".detail h2")).toContainText("HT7");
  await expect(page.locator(".detail")).toContainText("Right side");
  await button("Previous").click();
  await expect(page.locator(".detail")).toContainText("Left side");
  await button("Start right side").click();
  await button("Next").click();
  await expect(page.locator(".detail h2")).toContainText("PC6");
  await expect(page.locator(".detail")).toContainText("Right side");
  await expect(button("Pericardium PC")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.screenshot({ path: test.info().outputPath("steps.png") });
  await button("Previous").click();
  await expect(page.locator(".detail h2")).toContainText("HT7");
  await button("Back to recipe").click();
  await expect(page.locator(".results")).not.toContainText("Completed");
  await start.click();
  await button("Next").click();
  await button("Start right side").click();
  await button("Next").click();
  await button("Finish").click();
  await expect(page.locator(".results")).toContainText("Completed Stress");
  await expect(page.locator("canvas")).toHaveAttribute("data-zoomed", "false");
});
test("mobile walkthrough follows the selected recipe in combined results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const box = page.getByLabel("Describe symptoms");
  await box.fill("stress and insomnia");
  await box.press("Enter");
  await page
    .locator("article")
    .filter({ hasText: "Sleep" })
    .getByRole("button", { name: /Start guide/ })
    .click();
  await expect(page.locator(".progress")).toContainText("Sleep");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".detail h2")).toContainText("KI1");
  await expect(page.locator(".progress")).toContainText("Step 2 of 4");
  await page.screenshot({ path: test.info().outputPath("steps-mobile.png") });
  await page.getByRole("button", { name: "Start right side" }).click();
  await expect(page.locator(".detail")).toContainText("Right side");
  await expect(page.locator(".detail h2")).toContainText("HT7");
  await page.getByText("Close and reset").click();
  await expect(box).toBeVisible();
});
