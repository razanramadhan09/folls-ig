export function isInstagramHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === 'instagram.com' || host.endsWith('.instagram.com');
}

export function getSafeProfileHref(
  href: string | undefined | null,
  username: string
): string {
  const fallback = `https://www.instagram.com/${encodeURIComponent(username)}/`;

  if (typeof href !== 'string' || !href.trim()) {
    return fallback;
  }

  try {
    const url = new URL(href.trim());
    if (url.protocol !== 'https:' || !isInstagramHostname(url.hostname)) {
      return fallback;
    }
    return url.toString();
  } catch {
    return fallback;
  }
}
