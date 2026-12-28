import { test, expect } from "@playwright/test"

test("page scrolls horizontally on 390 × 844 mobile viewport", async ({
  page,
}) => {
  page.setViewportSize({ width: 390, height: 844 })
  await page.goto("http://localhost:8080")

  const widths = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  await expect(widths.scrollWidth).toBeLessThanOrEqual(widths.clientWidth)
})

test("shows only the code workspace on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("http://localhost:8080")
  await expect(page.locator("#output-container")).toBeHidden()
  await expect(page.locator("#unified-editor")).toBeVisible()
})

test("switches between code and preview on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("http://localhost:8080")
  const draft = "<h1>Mobile preview draft</h1>"
  const editor = page.locator("#unified-editor")
  await editor.fill(draft)
  await page.locator("#toggle-output-btn").click()
  await expect(page.locator("#output-container")).toBeVisible()
  await expect(page.locator("#unified-editor")).toBeHidden()
  await expect(
    page
      .frameLocator("#output-text")
      .getByText("Mobile preview draft", { exact: true }),
  ).toBeVisible()
  await page.locator("#toggle-output-btn").click()
  await expect(editor).toHaveValue(draft)
  await expect(page.locator("#output-container")).toBeHidden()
  await expect(page.locator("#unified-editor")).toBeVisible()
})

test("returns to code when closing mobile preview", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("http://localhost:8080")
  const draft = "<h1>Mobile preview draft</h1>"
  const editor = page.locator("#unified-editor")
  await editor.fill(draft)
  await page.locator("#toggle-output-btn").click()
  await expect(page.locator("#output-container")).toBeVisible()
  await expect(page.locator("#unified-editor")).toBeHidden()
  await expect(
    page
      .frameLocator("#output-text")
      .getByText("Mobile preview draft", { exact: true }),
  ).toBeVisible()
  await page.locator("#close-output-btn").click()
  await expect(editor).toHaveValue(draft)
  await expect(page.locator("#output-container")).toBeHidden()
  await expect(page.locator("#unified-editor")).toBeVisible()
})

test("preserves preview switching when resizing to mobile", async ({
  page,
}) => {
  //Start at 1280 × 800 and load the page.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("http://localhost:8080")
  //Fill the editor with a distinctive HTML draft.
  const draft = "<h1>Mobile preview draft</h1>"
  const editor = page.locator("#unified-editor")
  await editor.fill(draft)
  await expect(
    page
      .frameLocator("#output-text")
      .getByText("Mobile preview draft", { exact: true }),
  ).toBeVisible()
  //Hide the output using Toggle Output.
  await page.locator("#toggle-output-btn").click()
  //Resize to 390 × 844 without navigating or reloading.
  await expect(page.locator("#output-container")).toBeHidden()
  await page.setViewportSize({ width: 390, height: 844 })
  //Click Toggle Output once and expect Preview to appear and Code to hide.
  await page.locator("#toggle-output-btn").click()
  await expect(page.locator("#output-container")).toBeVisible()
  await expect(page.locator("#unified-editor")).toBeHidden()
  await expect(
    page
      .frameLocator("#output-text")
      .getByText("Mobile preview draft", { exact: true }),
  ).toBeVisible()
})

test("restores output after closing the desktop pop-out", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("http://localhost:8080")
  const draft = "<h1>Pop-out test</h1>"
  const editor = page.locator("#unified-editor")
  await editor.fill(draft)
  const popupPromise = page.waitForEvent("popup")
  await page.locator("#popout-output-btn").click()
  const popup = await popupPromise
  await expect(page.locator("#output-container")).toBeHidden()
  await popup.close()
  await expect(page.locator("#output-container")).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator("#output-container")).toBeHidden()
  await expect(page.locator("#unified-editor")).toBeVisible()
  await expect(page.locator("#popout-output-btn")).toBeHidden()
  await expect(editor).toHaveValue(draft)
})
