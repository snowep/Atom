import type { Page } from "@playwright/test";

export function sameOriginApiHeaders(page: Page): Record<string, string> {
  return {
    Origin: new URL(page.url()).origin,
    "Sec-Fetch-Site": "same-origin",
  };
}
