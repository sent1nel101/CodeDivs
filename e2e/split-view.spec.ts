import { test, expect } from "@playwright/test"

test("toggles split view without closing open files", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("http://localhost:8080")

  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .click()
  // expect unified editor 2 to be visible
  await expect(page.locator("#unified-editor-2")).toBeVisible()
  // Click the Split View toggle button
  await page.locator("#split-toggle-btn").click()
  // Expect unified editor 2 to be hidden
  await expect(page.locator("#unified-editor-2")).toBeHidden()
  // Expect two tabs to be visible in the tabs container
  await expect(page.locator(".tabs-container .tab")).toHaveCount(2)

  await page
    .locator(".tabs-container")
    .getByText("style.css", { exact: true })
    .click()

  // make sure initial content is still there
  await expect(page.locator("#unified-editor")).toHaveValue(
    "html{padding: 1rem}",
  )
  // create a draft edit in unified editor 1, then toggle split view again
  const draft = "h1 { color: red; }"
  await page.locator("#split-toggle-btn").evaluate((button, draft) => {
    const input =
      document.querySelector<HTMLTextAreaElement>("#unified-editor")!
    input.value = draft
    input.dispatchEvent(new Event("input", { bubbles: true }))
    ;(button as HTMLElement).click()
  }, draft)

  //- Editor 2 is visible again.
  await expect(page.locator("#unified-editor-2")).toBeVisible()
  // Editor 1 contains the original HTML (<p>Hello World!</p>).
  await expect(page.locator("#unified-editor")).toHaveValue(
    "<p>Hello World!</p>",
  )
  await expect(page.locator("#unified-editor-2")).toHaveValue(draft)
})

test("preserves active edits when closing an inactive tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("http://localhost:8080")

  const draft = "h1 { color: red; }"
  const editor = page.locator("#unified-editor")
  const editor2 = page.locator("#unified-editor-2")
  const tabs = page.locator(".tabs-container .tab")

  // Open CSS and return to single view.
  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .click()
  await expect(editor2).toBeVisible()
  await page.locator("#split-toggle-btn").click()
  await expect(editor2).toBeHidden()
  await expect(tabs).toHaveCount(2)

  // Select the CSS tab.
  await page
    .locator(".tabs-container")
    .getByText("style.css", { exact: true })
    .click()
  await expect(editor).toHaveValue("html{padding: 1rem}")

  // Edit CSS and close the inactive HTML tab before autosave.
  await tabs
    .filter({ hasNotText: "style.css" })
    .locator(".tab-close")
    .evaluate((button, draft) => {
      const input =
        document.querySelector<HTMLTextAreaElement>("#unified-editor")!
      input.value = draft
      input.dispatchEvent(new Event("input", { bubbles: true }))
      ;(button as HTMLElement).click()
    }, draft)

  await expect(tabs).toHaveCount(1)
  await expect(tabs).toContainText("style.css")
  await expect(editor).toHaveValue(draft)
})

test("vertical split keeps both editors within the workspace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("http://localhost:8080")
  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .click()
  await page.locator("#toggle-view-box").click()

  await expect(page.locator("#unified-editor-2")).toBeVisible()

  const wrapper = await page.locator("#editor-panels-wrapper").boundingBox()
  const panel2 = await page.locator("#editor-panel-2").boundingBox()

  expect(wrapper).not.toBeNull()
  expect(panel2).not.toBeNull()
  expect(panel2!.y + panel2!.height).toBeLessThanOrEqual(
    wrapper!.y + wrapper!.height + 1,
  )
})
