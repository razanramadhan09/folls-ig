import { describe, expect, it } from 'vitest';
import { getSafeProfileHref, isInstagramHostname } from './url';

describe('url.ts — safe Instagram profile URLs', () => {
  it('accepts exact instagram.com and subdomains only', () => {
    expect(isInstagramHostname('instagram.com')).toBe(true);
    expect(isInstagramHostname('www.instagram.com')).toBe(true);
    expect(isInstagramHostname('m.instagram.com')).toBe(true);
    expect(isInstagramHostname('instagram.com.evil.test')).toBe(false);
    expect(isInstagramHostname('evilinstagram.com')).toBe(false);
    expect(isInstagramHostname('example.com')).toBe(false);
  });

  it('keeps valid https Instagram URLs and falls back on unsafe or spoofed URLs', () => {
    expect(getSafeProfileHref('https://www.instagram.com/alice/', 'alice')).toBe(
      'https://www.instagram.com/alice/'
    );
    expect(getSafeProfileHref('https://instagram.com/alice/', 'alice')).toBe(
      'https://instagram.com/alice/'
    );

    // Reject dangerous protocols & domain spoofing
    expect(getSafeProfileHref('javascript:alert(1)', 'alice')).toBe(
      'https://www.instagram.com/alice/'
    );
    expect(getSafeProfileHref('data:text/html,<script>alert(1)</script>', 'alice')).toBe(
      'https://www.instagram.com/alice/'
    );
    expect(getSafeProfileHref('http://www.instagram.com/alice/', 'alice')).toBe(
      'https://www.instagram.com/alice/'
    );
    expect(getSafeProfileHref('https://instagram.com.evil.test/alice/', 'alice')).toBe(
      'https://www.instagram.com/alice/'
    );
    expect(getSafeProfileHref(undefined, 'alice.dev')).toBe(
      'https://www.instagram.com/alice.dev/'
    );
  });
});
