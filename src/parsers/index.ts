import type { InstagramAccount, ParsedInstagramData } from '../types/instagram';
import { deduplicateAccounts, parseInstagramJson } from './jsonParser';
import { parseInstagramHtml } from './htmlParser';
import { classifyInstagramFile } from './classify';

export async function parseInstagramZip(
  file: File | Blob | ArrayBuffer,
  onProgress?: (stage: string) => void
): Promise<ParsedInstagramData> {
  onProgress?.('Memuat modul pembaca ZIP...');
  const { parseInstagramZip: parseZip } = await import('./zipExtractor');
  return parseZip(file, onProgress);
}

export async function parseUploadedFiles(
  files: File[],
  onProgress?: (stage: string) => void
): Promise<ParsedInstagramData> {
  if (files.length === 0) {
    throw new Error('Tidak ada file yang dipilih.');
  }

  const zipFiles = files.filter((f) => f.name.toLowerCase().endsWith('.zip'));
  if (zipFiles.length === 1) {
    return parseInstagramZip(zipFiles[0], onProgress);
  }

  if (zipFiles.length > 1) {
    onProgress?.('Memuat modul pembaca ZIP...');
    const { extractInstagramZipEntries } = await import('./zipExtractor');

    const followers: InstagramAccount[] = [];
    const following: InstagramAccount[] = [];
    const pendingRequests: InstagramAccount[] = [];
    const recentlyUnfollowedByYou: InstagramAccount[] = [];
    const detectedFiles: string[] = [];
    let hasFollowersFile = false;
    let hasFollowingFile = false;
    let hasJson = false;

    for (let i = 0; i < zipFiles.length; i++) {
      const zipFile = zipFiles[i];
      onProgress?.(`Membaca arsip ${i + 1}/${zipFiles.length}: ${zipFile.name}...`);
      const part = await extractInstagramZipEntries(zipFile, onProgress);
      followers.push(...part.followers);
      following.push(...part.following);
      pendingRequests.push(...part.pendingRequests);
      recentlyUnfollowedByYou.push(...part.recentlyUnfollowedByYou);
      detectedFiles.push(...part.detectedFiles);
      if (part.hasFollowersFile) hasFollowersFile = true;
      if (part.hasFollowingFile) hasFollowingFile = true;
      if (part.hasJson) hasJson = true;
    }

    if (detectedFiles.length === 0) {
      throw new Error(
        'File followers/following tidak ditemukan di dalam arsip ZIP yang dipilih.'
      );
    }

    if (!hasFollowersFile || !hasFollowingFile) {
      const missing = !hasFollowersFile
        ? 'followers (misal followers_1.json)'
        : 'following (following.json)';
      throw new Error(
        `File ${missing} tidak ditemukan di gabungan arsip ZIP tersebut.`
      );
    }

    return {
      followers: deduplicateAccounts(followers),
      following: deduplicateAccounts(following),
      pendingRequests: deduplicateAccounts(pendingRequests),
      recentlyUnfollowedByYou: deduplicateAccounts(recentlyUnfollowedByYou),
      sourceFormat: hasJson ? 'zip-json' : 'zip-html',
      detectedFiles,
      parsedAt: Date.now(),
    };
  }

  // Folder upload or direct JSON/HTML file selection
  onProgress?.('Memindai file followers & following...');
  const matchedFiles: Array<{
    file: File;
    path: string;
    role: Exclude<ReturnType<typeof classifyInstagramFile>, null>;
    isJson: boolean;
  }> = [];

  for (const file of files) {
    const relativePath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const role = classifyInstagramFile(relativePath);
    if (!role) continue;
    matchedFiles.push({
      file,
      path: relativePath,
      role,
      isJson: file.name.toLowerCase().endsWith('.json'),
    });
  }

  if (matchedFiles.length === 0) {
    throw new Error(
      'File followers/following tidak ditemukan. Unggah file .zip resmi Instagram, pilih folder hasil ekstrak, atau pilih file followers_1.json & following.json (atau versi .html).'
    );
  }

  const hasJson = matchedFiles.some((m) => m.isJson);
  const selected = hasJson ? matchedFiles.filter((m) => m.isJson) : matchedFiles;

  const followers: InstagramAccount[] = [];
  const following: InstagramAccount[] = [];
  const pendingRequests: InstagramAccount[] = [];
  const recentlyUnfollowedByYou: InstagramAccount[] = [];
  const detectedFiles: string[] = [];

  for (let i = 0; i < selected.length; i++) {
    const item = selected[i];
    onProgress?.(`Membaca ${item.file.name} (${i + 1}/${selected.length})...`);
    const text = await item.file.text();
    const parsed = item.isJson ? parseInstagramJson(text) : parseInstagramHtml(text);
    detectedFiles.push(item.file.name);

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

  const hasFollowersFile = selected.some((m) => m.role === 'followers');
  const hasFollowingFile = selected.some((m) => m.role === 'following');

  if (!hasFollowersFile || !hasFollowingFile) {
    const missing = !hasFollowersFile
      ? 'followers (misal followers_1.json)'
      : 'following (following.json)';
    throw new Error(
      `Data ${missing} belum ditemukan. Pastikan Anda memilih folder hasil ekstrak yang lengkap, atau memilih file followers dan following bersamaan.`
    );
  }

  return {
    followers: deduplicateAccounts(followers),
    following: deduplicateAccounts(following),
    pendingRequests: deduplicateAccounts(pendingRequests),
    recentlyUnfollowedByYou: deduplicateAccounts(recentlyUnfollowedByYou),
    sourceFormat: hasJson ? 'files-json' : 'files-html',
    detectedFiles,
    parsedAt: Date.now(),
  };
}

export { parseInstagramJson, parseInstagramHtml, classifyInstagramFile };
