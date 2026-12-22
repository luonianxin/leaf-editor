import { expect, test } from "@playwright/test";

test("markdown fenced code shows a frame, language pill, copy button and hover tooltip", async ({ page }) => {
  await page.goto("/");
  const source = "```sql\nSELECT 1;\n```\n\n```bash\necho hi\n```\n\n```yaml\ntitle: Leaf\noptions:\n  draft: false\n```\n\n```\nplain\n```";
  await page.locator('input[type="file"]').setInputFiles({ name: "code.md", mimeType: "text/plain", buffer: Buffer.from(source) });
  const editor = page.getByRole("textbox", { name: "文件内容", exact: true });
  await editor.click();
  await page.keyboard.press("Control+End");
  await page.getByRole("tab", { name: "预览模式", exact: true }).click();

  const lastLines = page.locator(".cm-md-code-last");
  await expect(lastLines).toHaveCount(4);
  const firstLines = page.locator(".cm-md-code-first");
  await expect(firstLines).toHaveCount(4);
  const frame = await firstLines.nth(0).evaluate((element) => {
    const style = getComputedStyle(element);
    return { top: style.borderTopWidth, left: style.borderLeftWidth, right: style.borderRightWidth, radius: style.borderTopLeftRadius };
  });
  expect(frame.top).toBe("1px");
  expect(frame.left).toBe("1px");
  expect(frame.right).toBe("1px");
  expect(frame.radius).not.toBe("0px");
  expect(await lastLines.nth(0).evaluate((element) => getComputedStyle(element).borderBottomWidth)).toBe("1px");

  // A language pill only appears for fences that declare a language.
  const languages = page.locator(".cm-md-code-lang");
  await expect(languages).toHaveCount(3);
  await expect(languages.nth(0)).toHaveText("sql");
  await expect(languages.nth(1)).toHaveText("bash");
  await expect(languages.nth(2)).toHaveText("yaml");
  await expect(page.locator(".cm-md-code-copy")).toHaveCount(4);

  // The opening fence line keeps its info string hidden.
  await expect(page.locator(".cm-line").first()).toHaveText("");

  // Copying writes the inner code, not the fence markers.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const firstCopy = page.locator(".cm-md-code-copy").first();
  const tooltip = firstCopy.locator(".cm-md-code-tooltip");
  await expect(tooltip).toHaveText("复制代码");
  await firstCopy.hover();
  await expect.poll(() => tooltip.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  await firstCopy.click();
  await expect(tooltip).toHaveText("已复制");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("SELECT 1;");
});
