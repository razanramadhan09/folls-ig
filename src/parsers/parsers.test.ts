import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import {
  classifyInstagramFile,
  parseInstagramHtml,
  parseInstagramJson,
  parseInstagramZip,
  parseUploadedFiles,
} from './index';

describe('Instagram JSON Parser', () => {
  it('parses classic followers array format', () => {
    const sample = JSON.stringify([
      {
        title: '',
        media_list_data: [],
        string_list_data: [
          {
            href: 'https://www.instagram.com/Alice_Dev',
            value: 'Alice_Dev',
            timestamp: 1700000000,
          },
        ],
      },
      {
        title: '',
        string_list_data: [
          {
            href: 'https://www.instagram.com/bob.id',
            value: 'bob.id',
            timestamp: 1700500000,
          },
        ],
      },
    ]);

    const result = parseInstagramJson(sample);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      username: 'alice_dev',
      href: 'https://www.instagram.com/alice_dev/',
      timestamp: 1700000000,
    });
    expect(result[1].username).toBe('bob.id');
  });

  it('parses newer 2025/2026 Meta following.json format where username is in title and href uses /_u/', () => {
    const sample = JSON.stringify({
      relationships_following: [
        {
          title: 'brand_official',
          string_list_data: [
            {
              href: 'https://www.instagram.com/_u/brand_official',
              timestamp: 1730000000,
            },
          ],
        },
        {
          title: '',
          string_list_data: [
            {
              href: 'https://www.instagram.com/_u/creator.xyz/',
              timestamp: 1735000000,
            },
          ],
        },
      ],
    });

    const result = parseInstagramJson(sample);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.username)).toEqual(['brand_official', 'creator.xyz']);
    expect(result[0].href).toBe('https://www.instagram.com/brand_official/');
  });

  it('deduplicates usernames and keeps latest timestamp', () => {
    const sample = JSON.stringify([
      { string_list_data: [{ value: 'user1', timestamp: 1000 }] },
      { string_list_data: [{ value: 'USER1', timestamp: 2000 }] },
    ]);

    const result = parseInstagramJson(sample);
    expect(result).toHaveLength(1);
    expect(result[0].timestamp).toBe(2000);
  });
});

describe('Instagram HTML Parser', () => {
  it('parses Instagram HTML export links and dates', () => {
    const html = `
      <!doctype html>
      <html>
        <body>
          <div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
            <div class="_3-95 _a6-p">
              <div>
                <div><a target="_blank" href="https://www.instagram.com/siti.rahma">siti.rahma</a></div>
                <div>Dec 01, 2025 10:30 am</div>
              </div>
            </div>
          </div>
          <div>
            <div><a target="_blank" href="https://www.instagram.com/_u/budi_santoso">budi_santoso</a></div>
            <div>Jan 15, 2026 8:00 pm</div>
          </div>
        </body>
      </html>
    `;

    const result = parseInstagramHtml(html);
    expect(result).toHaveLength(2);
    expect(result[0].username).toBe('siti.rahma');
    expect(result[0].timestamp).not.toBeNull();
    expect(result[1].username).toBe('budi_santoso');
  });
});

describe('Instagram ZIP Extractor', () => {
  it('classifies nested Instagram export files accurately', () => {
    expect(classifyInstagramFile('connections/followers_and_following/followers_1.json')).toBe('followers');
    expect(classifyInstagramFile('connections/followers_and_following/followers_2.json')).toBe('followers');
    expect(classifyInstagramFile('connections/followers_and_following/following.json')).toBe('following');
    expect(classifyInstagramFile('connections/followers_and_following/pending_follow_requests.html')).toBe('pending');
    expect(classifyInstagramFile('connections/followers_and_following/following_hashtags.json')).toBeNull();
    expect(classifyInstagramFile('__MACOSX/followers_and_following/._followers_1.json')).toBeNull();
  });

  it('extracts multi-part followers_1.json + followers_2.json and following.json from ZIP', async () => {
    const zip = new JSZip();
    zip.file(
      'connections/followers_and_following/followers_1.json',
      JSON.stringify([{ string_list_data: [{ value: 'user_a', timestamp: 1700000001 }] }])
    );
    zip.file(
      'connections/followers_and_following/followers_2.json',
      JSON.stringify([{ string_list_data: [{ value: 'user_b', timestamp: 1700000002 }] }])
    );
    zip.file(
      'connections/followers_and_following/following.json',
      JSON.stringify({
        relationships_following: [
          { title: 'user_a', string_list_data: [{ href: 'https://www.instagram.com/_u/user_a', timestamp: 1700000005 }] },
          { title: 'ghost_user', string_list_data: [{ href: 'https://www.instagram.com/_u/ghost_user', timestamp: 1700000010 }] },
        ],
      })
    );

    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    const parsed = await parseInstagramZip(buffer);

    expect(parsed.sourceFormat).toBe('zip-json');
    expect(parsed.followers.map((f) => f.username).sort()).toEqual(['user_a', 'user_b']);
    expect(parsed.following.map((f) => f.username).sort()).toEqual(['ghost_user', 'user_a']);
    expect(parsed.detectedFiles).toHaveLength(3);
  });

  it('rejects a partial ZIP that is missing following.json', async () => {
    const zip = new JSZip();
    zip.file(
      'connections/followers_and_following/followers_1.json',
      JSON.stringify([{ string_list_data: [{ value: 'only_follower', timestamp: 1700000001 }] }])
    );

    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    await expect(parseInstagramZip(buffer)).rejects.toThrow(/following/i);
  });

  it('detects HTML error page disguised as a .zip file', async () => {
    const htmlBlob = new Blob(['<!DOCTYPE html><html><body>Expired link</body></html>'], {
      type: 'application/zip',
    });
    await expect(parseInstagramZip(htmlBlob)).rejects.toThrow(/halaman HTML/i);
  });

  it('detects RAR archive renamed as .zip', async () => {
    const rarBytes = new Uint8Array([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00]);
    await expect(parseInstagramZip(rarBytes.buffer)).rejects.toThrow(/RAR/i);
  });

  it('reports truncated/corrupted ZIP clearly', async () => {
    // Valid PK\x03\x04 prefix but truncated body with no End of Central Directory
    const truncated = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00, 0x08, 0x00]);
    await expect(parseInstagramZip(truncated.buffer)).rejects.toThrow(/rusak|tidak dapat dibaca/i);
  });

  it('merges multi-part ZIP uploads (part1 with followers + part2 with following)', async () => {
    const zip1 = new JSZip();
    zip1.file(
      'connections/followers_and_following/followers_1.json',
      JSON.stringify([{ string_list_data: [{ value: 'alice', timestamp: 1700000001 }] }])
    );
    const zip2 = new JSZip();
    zip2.file(
      'connections/followers_and_following/following.json',
      JSON.stringify({
        relationships_following: [
          { title: 'alice', string_list_data: [{ href: 'https://www.instagram.com/_u/alice', timestamp: 1700000002 }] },
          { title: 'bob', string_list_data: [{ href: 'https://www.instagram.com/_u/bob', timestamp: 1700000003 }] },
        ],
      })
    );

    const file1 = new File([await zip1.generateAsync({ type: 'blob' })], 'instagram-part1.zip', {
      type: 'application/zip',
    });
    const file2 = new File([await zip2.generateAsync({ type: 'blob' })], 'instagram-part2.zip', {
      type: 'application/zip',
    });

    const parsed = await parseUploadedFiles([file1, file2]);
    expect(parsed.followers.map((f) => f.username)).toEqual(['alice']);
    expect(parsed.following.map((f) => f.username).sort()).toEqual(['alice', 'bob']);
  });
});
