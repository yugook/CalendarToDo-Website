import { APP_STORE_URLS } from '../../src/config/site';
import { test, expect } from './fixtures';
import { pages } from './site-cases';

for (const colorScheme of ['light', 'dark'] as const) {
  test(`built pages load their styles and App Store links under CSP (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const paths = [...pages.flatMap(entry => Object.values(entry.paths)), '/404.html'];
    for (const path of paths) {
      await test.step(path, async () => {
        const response = await page.goto(path);
        expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
        await expect(page.locator('#main-content')).toBeVisible();
        await expect(page.locator('.site-header')).toHaveCSS('position', 'sticky');
        const locale = path.startsWith('/en/') ? 'en' : 'ja';
        await expect(page.locator('header a[href^="https://apps.apple.com/"]')).toHaveAttribute('href', APP_STORE_URLS[locale]);
      });
    }
  });
}
