import { readFile } from 'node:fs/promises';
import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ pageErrors: void }>({
  pageErrors: [async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => {
      errors.push(`${error.name}: ${error.message}`);
    });

    // Astro preview does not apply the Cloudflare Pages /* rule.
    const headers = await readFile('dist/_headers', 'utf8');
    const policies = [...headers.matchAll(/^[ \t]+Content-Security-Policy:[ \t]+(.+)$/gim)];
    expect(headers.trim().split('\n').filter(line => line.startsWith('/'))).toEqual(['/*']);
    expect(policies).toHaveLength(1);
    const policy = policies[0][1].trim();
    await page.route('**/*', async (route) => {
      const request = route.request();
      if (!request.isNavigationRequest() || new URL(request.url()).origin !== baseURL) {
        return route.continue();
      }
      const response = await route.fetch({ maxRedirects: 0 });
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': policy } });
    });

    // Keep violations across document changes, including language switches.
    page.on('console', message => {
      if (message.text().startsWith('[CSP]')) errors.push(message.text());
    });
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', event => {
        console.error('[CSP]', location.pathname, event.effectiveDirective, event.blockedURI);
      });
    });
    await use();
    expect(errors, 'Unhandled browser JavaScript errors or CSP violations').toEqual([]);
  }, { auto: true }],
});

export { expect };
