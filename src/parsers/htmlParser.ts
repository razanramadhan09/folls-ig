import type { InstagramAccount } from '../types/instagram';
import {
  deduplicateAccounts,
  extractUsernameFromHref,
  normalizeAccount,
} from './jsonParser';

function parseDateTextToSeconds(text: string): number | null {
  const cleaned = text.trim();
  if (!cleaned) return null;
  const ms = Date.parse(cleaned);
  if (Number.isNaN(ms) || ms <= 0) return null;
  return Math.floor(ms / 1000);
}

/**
 * Parses Instagram Data Export HTML files (followers_1.html, following.html, etc.).
 */
export function parseInstagramHtml(content: string): InstagramAccount[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'text/html');
  const links = Array.from(doc.querySelectorAll('a[href*="instagram.com"]'));
  const accounts: InstagramAccount[] = [];

  for (const link of links) {
    const href = link.getAttribute('href') ?? '';
    const text = link.textContent?.trim() ?? '';
    const fromHref = extractUsernameFromHref(href);
    const usernameCandidate = fromHref || text;

    if (!usernameCandidate) continue;

    // Instagram HTML usually puts the timestamp in a sibling div right after the link's wrapper div
    let timestamp: number | null = null;
    const parent = link.parentElement;
    if (parent) {
      const nextSiblingText = parent.nextElementSibling?.textContent ?? '';
      timestamp = parseDateTextToSeconds(nextSiblingText);

      if (!timestamp && parent.parentElement) {
        const siblings = Array.from(parent.parentElement.children);
        for (const el of siblings) {
          if (el === parent) continue;
          const parsed = parseDateTextToSeconds(el.textContent ?? '');
          if (parsed) {
            timestamp = parsed;
            break;
          }
        }
      }
    }

    const account = normalizeAccount(usernameCandidate, href, timestamp);
    if (account) accounts.push(account);
  }

  return deduplicateAccounts(accounts);
}
