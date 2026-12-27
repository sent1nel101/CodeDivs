import { test, expect } from "@playwright/test"

test("preserves unsaved edits when opening split view", async ({ page }) => {
  await page.goto("http://localhost:8080")
  const draft = "<h1>My unsaved changes</h1>"
  const editor = page.locator("#unified-editor")
  await expect(editor).toHaveValue("<p>Hello World!</p>")

  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .evaluate((file, draft) => {
      const input =
        document.querySelector<HTMLTextAreaElement>("#unified-editor")!
      input.value = draft
      input.dispatchEvent(new Event("input", { bubbles: true }))
      ;(file as HTMLElement).click()
    }, draft)

  // TODO: Verify the second editor is visible.
  await expect(page.locator("#unified-editor-2")).toBeVisible()
  // TODO: Verify the first editor still contains draft.
  await expect(page.locator("#unified-editor")).toHaveValue(draft)
})

test("preserves unsaved edits when closing split view", async ({ page }) => {
  await page.goto("http://localhost:8080")
  const draftCss = "h1 { color: red; }"
  const editor = page.locator("#unified-editor-2")

  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .click()
  await expect(editor).toBeVisible()

  await page
    .locator(".tab.panel-1 .tab-close")
    .evaluate((button, draftCss) => {
      const input =
        document.querySelector<HTMLTextAreaElement>("#unified-editor-2")!
      input.value = draftCss
      input.dispatchEvent(new Event("input", { bubbles: true }))
      ;(button as HTMLElement).click()
    }, draftCss)

  await expect(editor).toBeHidden()
  await expect(page.locator("#unified-editor")).toHaveValue(draftCss)
})

test("preserves edits after restoring split view", async ({ page }) => {
  await page.goto("http://localhost:8080")
  const draft = "<h1>Restored session edit</h1>"
  const editor1 = page.locator("#unified-editor")
  const editor2 = page.locator("#unified-editor-2")

  // Open a second file and restore the saved split-view state.
  await page
    .locator("#file-tree")
    .getByText("style.css", { exact: true })
    .click()
  await expect(editor2).toBeVisible()
  await page.reload()
  await expect(editor1).toBeVisible()
  await expect(editor2).toBeVisible()

  // Edit panel 1 and close panel 2 before autosave executes.
  await page.locator(".tab.panel-2 .tab-close").evaluate((button, draft) => {
    const input =
      document.querySelector<HTMLTextAreaElement>("#unified-editor")!
    input.value = draft
    input.dispatchEvent(new Event("input", { bubbles: true }))
    ;(button as HTMLElement).click()
  }, draft)

  // Verify both the transition and durable persistence.
  await expect(editor2).toBeHidden()
  await expect(editor1).toHaveValue(draft)
  await page.reload()
  await expect(editor1).toHaveValue(draft)
})
