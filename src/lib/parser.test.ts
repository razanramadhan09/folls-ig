import { describe, expect, it } from 'vitest';
import {
  ArchiveValidationError,
  classifyArchivePath,
  extractUsernameFromHref,
  normalizeUsername,
  parseArchiveFiles,
  parseMetaJsonContent,
} from './parser';

describe('parser.ts — path classification & username normalization', () => {
  it('matches nested followers, multi-part followers, following, pending, and HTML files', () => {
    expect(classifyArchivePath('connections/followers_and_following/followers.json')).toBe('followers');
    expect(classifyArchivePath('connections/followers_and_following/followers_1.json')).toBe('followers');
    expect(classifyArchivePath('connections/followers_and_following/followers_12.json')).toBe('followers');
    expect(classifyArchivePath('connections/followers_and_following/following.json')).toBe('following');
    expect(classifyArchivePath('connections/followers_and_following/pending_follow_requests.json')).toBe('pending');
    expect(classifyArchivePath('connections/followers_and_following/followers_1.html')).toBe('html');
    expect(classifyArchivePath('connections/followers_and_following/following.html')).toBe('html');

    // Unrelated & macOS metadata files must be ignored
    expect(classifyArchivePath('connections/followers_and_following/following_hashtags.json')).toBeNull();
    expect(classifyArchivePath('__MACOSX/connections/followers_and_following/._followers_1.json')).toBeNull();
    expect(classifyArchivePath('media/posts_1.json')).toBeNull();
  });

  it('normalizes usernames cleanly and rejects invalid, illegal, or reserved values', () => {
    expect(normalizeUsername('  @Razan_Dev  ')).toBe('razan_dev');
    expect(normalizeUsername('Alice.ID')).toBe('alice.id');
    expect(normalizeUsername('USER_123.NAME')).toBe('user_123.name');
    expect(normalizeUsername('has space')).toBeNull();
    expect(normalizeUsername('explore')).toBeNull();
    expect(normalizeUsername('')).toBeNull();
    expect(normalizeUsername('=SUM(1+1)')).toBeNull();
    expect(normalizeUsername('user?query=1')).toBeNull();
    expect(normalizeUsername('user#hash')).toBeNull();
    expect(normalizeUsername('user<script>')).toBeNull();
    expect(normalizeUsername('user"quote')).toBeNull();
    expect(normalizeUsername('a'.repeat(31))).toBeNull();
  });

  it('extracts username from valid Instagram URLs and blocks spoofing or unsafe protocols', () => {
    expect(extractUsernameFromHref('https://www.instagram.com/Nadia.Art/')).toBe('nadia.art');
    expect(extractUsernameFromHref('https://instagram.com/Alice_Dev/')).toBe('alice_dev');
    expect(extractUsernameFromHref('http://m.instagram.com/_u/creator_xyz?igsh=abc')).toBe('creator_xyz');
    expect(extractUsernameFromHref('https://www.instagram.com/p/C123456/')).toBeNull();
    expect(extractUsernameFromHref('https://example.com/not_ig')).toBeNull();
    expect(extractUsernameFromHref('https://instagram.com.evil.test/victim')).toBeNull();
    expect(extractUsernameFromHref('https://evilinstagram.com/victim')).toBeNull();
    expect(extractUsernameFromHref('javascript:alert(1)')).toBeNull();
    expect(extractUsernameFromHref('data:text/html,instagram.com/victim')).toBeNull();
    expect(extractUsernameFromHref('ftp://instagram.com/victim')).toBeNull();
  });
});

describe('parser.ts — Meta JSON structure variations', () => {
  it('parses direct array format with string_list_data[0].value', () => {
    const raw = JSON.stringify([
      {
        title: '',
        media_list_data: [],
        string_list_data: [
          {
            href: 'https://www.instagram.com/Alice_Dev',
            value: ' @Alice_Dev ',
            timestamp: 1700000001,
          },
        ],
      },
    ]);

    const result = parseMetaJsonContent(raw, 'followers_1.json');
    expect(result).toEqual([
      {
        username: 'alice_dev',
        href: 'https://www.instagram.com/alice_dev/',
        timestamp: 1700000001,
      },
    ]);
  });

  it('parses wrapped object format with fallback order value -> entry.title -> href URL', () => {
    const raw = JSON.stringify({
      relationships_following: [
        {
          title: 'should_not_win',
          string_list_data: [
            {
              href: 'https://www.instagram.com/_u/href_backup',
              value: 'Primary_Value',
              timestamp: 1710000001,
            },
          ],
        },
        {
          title: 'Title_Fallback',
          string_list_data: [
            {
              href: 'https://www.instagram.com/_u/title_fallback',
              timestamp: 1710000002,
            },
          ],
        },
        {
          title: '',
          string_list_data: [
            {
              href: 'https://www.instagram.com/_u/Href_Only_User/',
              timestamp: 1710000003,
            },
          ],
        },
      ],
    });

    const result = parseMetaJsonContent(raw, 'following.json');
    expect(result.map((a) => a.username)).toEqual([
      'primary_value',
      'title_fallback',
      'href_only_user',
    ]);
    expect(result[2].href).toBe('https://www.instagram.com/href_only_user/');
    expect(result[2].timestamp).toBe(1710000003);
  });

  it('parses multi-part followers_1.json + followers_2.json and deduplicates keeping newest timestamp', () => {
    const archive = parseArchiveFiles({
      'connections/followers_and_following/followers_1.json': JSON.stringify([
        { string_list_data: [{ value: 'alice', timestamp: 1700000001 }] },
        { string_list_data: [{ value: 'dup_user', timestamp: 1700000010 }] },
      ]),
      'connections/followers_and_following/followers_2.json': JSON.stringify({
        relationships_followers: [
          { string_list_data: [{ value: 'bob', timestamp: 1700000002 }] },
          { string_list_data: [{ value: 'DUP_USER', timestamp: 1700000500 }] },
        ],
      }),
      'connections/followers_and_following/following.json': JSON.stringify({
        relationships_following: [
          { title: 'alice', string_list_data: [{ href: 'https://www.instagram.com/_u/alice', timestamp: 1700000005 }] },
          { title: 'celeb_one', string_list_data: [{ href: 'https://www.instagram.com/_u/celeb_one', timestamp: 1700000009 }] },
        ],
      }),
      'connections/followers_and_following/pending_follow_requests.json': JSON.stringify({
        relationships_follow_requests_sent: [
          { string_list_data: [{ value: 'private_user', timestamp: 1700000099 }] },
        ],
      }),
    });

    expect(archive.followers).toHaveLength(3);
    const dup = archive.followers.find((f) => f.username === 'dup_user');
    expect(dup?.timestamp).toBe(1700000500);
    expect(archive.following.map((f) => f.username)).toEqual(['alice', 'celeb_one']);
    expect(archive.pendingRequests.map((p) => p.username)).toEqual(['private_user']);
    expect(archive.detectedFiles).toEqual([
      'followers_1.json',
      'followers_2.json',
      'following.json',
      'pending_follow_requests.json',
    ]);
    expect(archive.warnings).toHaveLength(0);
  });
});

describe('parser.ts — validation errors & edge cases', () => {
  it('throws HTML_EXPORT_DETECTED when archive only contains HTML exports', () => {
    try {
      parseArchiveFiles({
        'connections/followers_and_following/followers_1.html': '<html></html>',
        'connections/followers_and_following/following.html': '<html></html>',
      });
      expect.unreachable('Expected HTML_EXPORT_DETECTED');
    } catch (err) {
      expect(err).toBeInstanceOf(ArchiveValidationError);
      expect((err as ArchiveValidationError).code).toBe('HTML_EXPORT_DETECTED');
    }
  });

  it('throws MISSING_REQUIRED_FILES when following.json is absent', () => {
    try {
      parseArchiveFiles({
        'connections/followers_and_following/followers_1.json': '[]',
      });
      expect.unreachable('Expected MISSING_REQUIRED_FILES');
    } catch (err) {
      expect(err).toBeInstanceOf(ArchiveValidationError);
      expect((err as ArchiveValidationError).code).toBe('MISSING_REQUIRED_FILES');
    }
  });

  it('throws INVALID_JSON with offending filename on corrupt JSON', () => {
    try {
      parseArchiveFiles({
        'connections/followers_and_following/followers_1.json': '[]',
        'connections/followers_and_following/following.json': '{ broken json',
      });
      expect.unreachable('Expected INVALID_JSON');
    } catch (err) {
      expect(err).toBeInstanceOf(ArchiveValidationError);
      const validationErr = err as ArchiveValidationError;
      expect(validationErr.code).toBe('INVALID_JSON');
      expect(validationErr.fileName).toBe('following.json');
    }
  });

  it('allows valid 0-follower account that only has following.json with a warning', () => {
    const archive = parseArchiveFiles({
      'connections/followers_and_following/following.json': JSON.stringify({
        relationships_following: [
          { string_list_data: [{ value: 'brand_a', timestamp: 1700000001 }] },
        ],
      }),
    });

    expect(archive.followers).toHaveLength(0);
    expect(archive.following.map((a) => a.username)).toEqual(['brand_a']);
    expect(archive.warnings.length).toBeGreaterThan(0);
  });
});
