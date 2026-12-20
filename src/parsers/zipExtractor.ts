import {
  BlobReader,
  TextWriter,
  Uint8ArrayReader,
  ZipReader,
  configure,
  type FileEntry,
} from '@zip.js/zip.js';
import type { InstagramAccount, ParsedInstagramData } from '../types/instagram';
import { deduplicateAccounts, parseInstagramJson } from './jsonParser';
import { parseInstagramHtml } from './htmlParser';
import { classifyInstagramFile, type FileRole } from './classify';

// Avoid external web-worker bundling issues; BlobReader still slices lazily without loading full ZIPs into RAM.
configure({ useWebWorkers: false });

export type { FileRole };
export { classifyInstagramFile };

function parseContentByExtension(fileName: string, content: string): InstagramAccount[] {
  if (/\.html?$/i.test(fileName)) {
    return parseInstagramHtml(content);
  }
  return parseInstagramJson(content);
}

interface ExtractedRoleFiles {
  followers: InstagramAccount[];
  following: InstagramAccount[];
  pendingRequests: InstagramAccount[];
  recentlyUnfollowedByYou: InstagramAccount[];
  hasFollowersFile: boolean;
  hasFollowingFile: boolean;
  hasJson: boolean;
  detectedFiles: string[];
}

function readBlobSliceAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file'));
    reader.readAsArrayBuffer(blob);
  });
}

async function inspectZipHeader(blob: Blob): Promise<void> {
  if (blob.size === 0) {
    throw new Error(
      'File ZIP kosong (0 byte). Unduhan kemungkinan terputus — silakan unduh ulang dari Pusat Akun Instagram.'
    );
  }

  const headSize = Math.min(blob.size, 512);
  const bytes = new Uint8Array(await readBlobSliceAsArrayBuffer(blob.slice(0, headSize)));

  const isPkSignature =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08));

  if (isPkSignature) {
    return;
  }

  if (bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x61 && bytes[2] === 0x72 && bytes[3] === 0x21) {
    throw new Error(
      'File ini berformat RAR, bukan ZIP. Ekstrak arsipnya terlebih dahulu lalu gunakan "Pilih Folder Hasil Ekstrak" atau unggah file followers_1.json & following.json.'
    );
  }

  if (
    bytes.length >= 6 &&
    bytes[0] === 0x37 &&
    bytes[1] === 0x7a &&
    bytes[2] === 0xbc &&
    bytes[3] === 0xaf &&
    bytes[4] === 0x27 &&
    bytes[5] === 0x1c
  ) {
    throw new Error(
      'File ini berformat 7z, bukan ZIP. Ekstrak arsipnya terlebih dahulu lalu gunakan "Pilih Folder Hasil Ekstrak" atau unggah file followers_1.json & following.json.'
    );
  }

  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    throw new Error(
      'File ini berformat GZIP/TAR, bukan ZIP. Ekstrak arsipnya terlebih dahulu lalu unggah folder atau file followers_1.json & following.json.'
    );
  }

  const previewText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes)
    .replace(/^\uFEFF/, '')
    .trimStart()
    .toLowerCase();

  if (previewText.startsWith('<!doctype') || previewText.startsWith('<html') || previewText.startsWith('<?xml')) {
    throw new Error(
      'File .zip ini ternyata berisi halaman HTML, bukan arsip ZIP (biasanya terjadi karena tautan unduhan Instagram sudah kedaluwarsa atau belum login saat mengunduh). Minta unduhan ulang di Pusat Akun Instagram.'
    );
  }

  if (previewText.startsWith('{') || previewText.startsWith('[')) {
    throw new Error(
      'File ini berisi data JSON langsung, bukan arsip ZIP. Ubah ekstensinya menjadi .json atau unggah file followers_1.json dan following.json bersamaan.'
    );
  }
}

async function readWithZipJs(
  blob: Blob,
  onProgress?: (stage: string) => void
): Promise<ExtractedRoleFiles> {
  onProgress?.('Membaca daftar isi arsip ZIP...');
  const zipSource =
    typeof blob.arrayBuffer === 'function'
      ? new BlobReader(blob)
      : new Uint8ArrayReader(new Uint8Array(await readBlobSliceAsArrayBuffer(blob)));
  const reader = new ZipReader(zipSource);

  try {
    const entries = await reader.getEntries();

    const matched: Array<{
      path: string;
      role: Exclude<FileRole, null>;
      isJson: boolean;
      entry: FileEntry;
    }> = [];

    for (const entry of entries) {
      if (entry.directory) continue;
      const role = classifyInstagramFile(entry.filename);
      if (!role) continue;
      matched.push({
        path: entry.filename,
        role,
        isJson: entry.filename.toLowerCase().endsWith('.json'),
        entry,
      });
    }

    const hasJson = matched.some((m) => m.isJson);
    const selected = hasJson ? matched.filter((m) => m.isJson) : matched;

    const followers: InstagramAccount[] = [];
    const following: InstagramAccount[] = [];
    const pendingRequests: InstagramAccount[] = [];
    const recentlyUnfollowedByYou: InstagramAccount[] = [];
    const detectedFiles: string[] = [];

    for (let i = 0; i < selected.length; i++) {
      const item = selected[i];
      if (item.entry.encrypted) {
        throw new Error(
          'Arsip ZIP ini diproteksi password. Ekstrak file di perangkat Anda terlebih dahulu lalu unggah folder atau file followers_1.json & following.json.'
        );
      }
      if (!item.entry.getData) continue;

      const shortName = item.path.split('/').pop() ?? item.path;
      onProgress?.(`Mengekstrak ${shortName} (${i + 1}/${selected.length})...`);

      const content = await item.entry.getData(new TextWriter());
      const parsed = parseContentByExtension(item.path, content);
      detectedFiles.push(shortName);

      switch (item.role) {
        case 'followers':
          followers.push(...parsed);
          break;
        case 'following':
          following.push(...parsed);
          break;
        case 'pending':
          pendingRequests.push(...parsed);
          break;
        case 'recentlyUnfollowed':
          recentlyUnfollowedByYou.push(...parsed);
          break;
      }
    }

    return {
      followers,
      following,
      pendingRequests,
      recentlyUnfollowedByYou,
      hasFollowersFile: selected.some((m) => m.role === 'followers'),
      hasFollowingFile: selected.some((m) => m.role === 'following'),
      hasJson,
      detectedFiles,
    };
  } finally {
    await reader.close();
  }
}

async function readWithJsZipFallback(
  blob: Blob,
  onProgress?: (stage: string) => void
): Promise<ExtractedRoleFiles> {
  onProgress?.('Mencoba pembacaan alternatif arsip ZIP...');
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(blob);

  const matched: Array<{
    path: string;
    role: Exclude<FileRole, null>;
    isJson: boolean;
    entry: import('jszip').JSZipObject;
  }> = [];

  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    const role = classifyInstagramFile(relativePath);
    if (!role) return;
    matched.push({
      path: relativePath,
      role,
      isJson: relativePath.toLowerCase().endsWith('.json'),
      entry,
    });
  });

  const hasJson = matched.some((m) => m.isJson);
  const selected = hasJson ? matched.filter((m) => m.isJson) : matched;

  const followers: InstagramAccount[] = [];
  const following: InstagramAccount[] = [];
  const pendingRequests: InstagramAccount[] = [];
  const recentlyUnfollowedByYou: InstagramAccount[] = [];
  const detectedFiles: string[] = [];

  for (const item of selected) {
    const content = await item.entry.async('string');
    const parsed = parseContentByExtension(item.path, content);
    detectedFiles.push(item.path.split('/').pop() ?? item.path);

    switch (item.role) {
      case 'followers':
        followers.push(...parsed);
        break;
      case 'following':
        following.push(...parsed);
        break;
      case 'pending':
        pendingRequests.push(...parsed);
        break;
      case 'recentlyUnfollowed':
        recentlyUnfollowedByYou.push(...parsed);
        break;
    }
  }

  return {
    followers,
    following,
    pendingRequests,
    recentlyUnfollowedByYou,
    hasFollowersFile: selected.some((m) => m.role === 'followers'),
    hasFollowingFile: selected.some((m) => m.role === 'following'),
    hasJson,
    detectedFiles,
  };
}

export async function extractInstagramZipEntries(
  file: File | Blob | ArrayBuffer,
  onProgress?: (stage: string) => void
): Promise<ExtractedRoleFiles> {
  const blob = file instanceof Blob ? file : new Blob([file]);

  onProgress?.('Memeriksa header file ZIP...');
  await inspectZipHeader(blob);

  try {
    return await readWithZipJs(blob, onProgress);
  } catch (zipJsError) {
    if (
      zipJsError instanceof Error &&
      (zipJsError.message.includes('diproteksi password') ||
        zipJsError.message.includes('File JSON tidak valid'))
    ) {
      throw zipJsError;
    }

    if (blob.size < 250 * 1024 * 1024) {
      try {
        return await readWithJsZipFallback(blob, onProgress);
      } catch {
        // Fall through to diagnostic error below
      }
    }

    const detail = zipJsError instanceof Error ? zipJsError.message : '';
    const isTruncated = /end of central directory|eocd|signature|corrupt|invalid/i.test(detail);

    if (isTruncated) {
      throw new Error(
        'Struktur file ZIP rusak atau unduhan belum selesai (End of Central Directory tidak ditemukan). Coba ekstrak ZIP di perangkat Anda terlebih dahulu lalu gunakan "Pilih Folder Hasil Ekstrak", atau unduh ulang dari Instagram.'
      );
    }

    throw new Error(
      `Arsip ZIP tidak dapat dibaca (${detail || 'format tidak didukung'}). Coba ekstrak ZIP di perangkat Anda terlebih dahulu lalu klik "Pilih Folder Hasil Ekstrak" atau unggah file followers_1.json & following.json langsung.`
    );
  }
}

export async function parseInstagramZip(
  file: File | Blob | ArrayBuffer,
  onProgress?: (stage: string) => void
): Promise<ParsedInstagramData> {
  const extracted = await extractInstagramZipEntries(file, onProgress);

  if (extracted.detectedFiles.length === 0) {
    throw new Error(
      'File followers/following tidak ditemukan di dalam ZIP. Pastikan Anda mencentang "Pengikut dan mengikuti" (Followers and following) saat mengunduh data dari Instagram.'
    );
  }

  if (!extracted.hasFollowersFile || !extracted.hasFollowingFile) {
    const missing = !extracted.hasFollowersFile
      ? 'followers (misal followers_1.json)'
      : 'following (following.json)';
    throw new Error(
      `File ${missing} tidak ditemukan di dalam ZIP. Pastikan Anda mengekspor bagian "Followers and following" secara lengkap dari Instagram.`
    );
  }

  const uniqueFollowers = deduplicateAccounts(extracted.followers);
  const uniqueFollowing = deduplicateAccounts(extracted.following);

  if (uniqueFollowers.length === 0 && uniqueFollowing.length === 0) {
    throw new Error(
      'File ditemukan di dalam ZIP, tetapi tidak ada data username yang berhasil dibaca. Pastikan format export Instagram sesuai.'
    );
  }

  return {
    followers: uniqueFollowers,
    following: uniqueFollowing,
    pendingRequests: deduplicateAccounts(extracted.pendingRequests),
    recentlyUnfollowedByYou: deduplicateAccounts(extracted.recentlyUnfollowedByYou),
    sourceFormat: extracted.hasJson ? 'zip-json' : 'zip-html',
    detectedFiles: extracted.detectedFiles,
    parsedAt: Date.now(),
  };
}
