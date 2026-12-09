import type { Page } from "playwright";

export async function selectCreatorComponent(page: Page, name: string) {
  const explorer = page.locator('[data-creator-tour="explorer"]');
  await explorer.waitFor();
  const existing = explorer.getByRole("button", { name, exact: true });
  if (await existing.count()) {
    await existing.click();
    return;
  }
  await explorer
    .getByRole("button", { name: "Add component", exact: true })
    .click();
  const catalogue = page.getByRole("dialog", {
    name: "Add a component",
    exact: true,
  });
  await catalogue
    .getByRole("combobox", { name: "Search components" })
    .fill(name);
  await catalogue
    .getByRole("option", { name: `Add ${name}`, exact: true })
    .click();
  await catalogue.waitFor({ state: "hidden" });
  await page
    .getByRole("complementary", { name: "Properties", exact: true })
    .getByRole("heading", { name, exact: true })
    .waitFor();
}
