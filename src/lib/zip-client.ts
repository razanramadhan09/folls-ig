import type { ParsedArchive } from '../types/instagram';
import { ArchiveValidationError } from './parser';
import type { ZipWorkerRequest, ZipWorkerResponse } from '../workers/zip.worker';

export interface ProcessProgress {
  percent: number;
  stage: string;
}

export const MAX_ARCHIVE_BYTES = 500 * 1024 * 1024; // 500 MB
export const MAX_JSON_TOTAL_BYTES = 100 * 1024 * 1024; // 100 MB

export function createAbortError(): DOMException {
  return new DOMException('Proses dibatalkan.', 'AbortError');
}

export function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name: unknown }).name === 'AbortError'
  );
}

function runWorkerRequest(
  request: ZipWorkerRequest,
  transferables: Transferable[],
  onProgress?: (progress: ProcessProgress) => void,
  signal?: AbortSignal
): Promise<ParsedArchive> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  return new Promise((resolve, reject) => {
    let settled = false;

    const worker = new Worker(new URL('../workers/zip.worker.ts', import.meta.url), {
      type: 'module',
    });

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createAbortError());
    };

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
      worker.terminate();
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    worker.onmessage = (event: MessageEvent<ZipWorkerResponse>) => {
      if (settled) return;
      const msg = event.data;
      if (msg.id !== request.id) return;

      if (msg.type === 'PROGRESS') {
        onProgress?.({ percent: msg.percent, stage: msg.stage });
        return;
      }

      if (msg.type === 'SUCCESS') {
        settled = true;
        cleanup();
        resolve(msg.archive);
        return;
      }

      if (msg.type === 'ERROR') {
        settled = true;
        cleanup();
        reject(new ArchiveValidationError(msg.code, msg.message, msg.fileName));
      }
    };

    worker.onerror = (event) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new ArchiveValidationError(
          'INVALID_ARCHIVE',
          event.message || 'Web Worker gagal memproses file.'
        )
      );
    };

    worker.postMessage(request, transferables);
  });
}

export async function processUploadedFiles(
  files: File[],
  onProgress?: (progress: ProcessProgress) => void,
  signal?: AbortSignal
): Promise<ParsedArchive> {
  if (signal?.aborted) {
    throw createAbortError();
  }

  if (files.length === 0) {
    throw new ArchiveValidationError('MISSING_REQUIRED_FILES', 'Tidak ada file yang dipilih.');
  }

  const requestId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const zipFile = files.find((f) => f.name.toLowerCase().endsWith('.zip'));

  if (zipFile) {
    if (zipFile.size > MAX_ARCHIVE_BYTES) {
      const sizeMb = Math.round(zipFile.size / (1024 * 1024));
      throw new ArchiveValidationError(
        'INVALID_ARCHIVE',
        `Ukuran arsip ZIP (${sizeMb} MB) melebihi batas aman 500 MB di browser. Di Pusat Akun Meta, centang hanya bagian "Pengikut dan mengikuti" agar file tetap ringan.`,
        zipFile.name
      );
    }

    onProgress?.({ percent: 5, stage: `Membaca ${zipFile.name} ke memori...` });
    const buffer = await zipFile.arrayBuffer();
    if (signal?.aborted) {
      throw createAbortError();
    }

    return runWorkerRequest(
      {
        type: 'PROCESS_ZIP',
        id: requestId,
        buffer,
        fileName: zipFile.name,
      },
      [buffer],
      onProgress,
      signal
    );
  }

  const supportedFiles = files.filter((f) => /\.(json|html?)$/i.test(f.name));
  if (supportedFiles.length === 0) {
    throw new ArchiveValidationError(
      'INVALID_ARCHIVE',
      'Format file tidak didukung. Unggah arsip .zip resmi dari Meta atau file .json (followers_1.json & following.json).',
      files[0]?.name
    );
  }

  const totalJsonBytes = supportedFiles.reduce((acc, f) => acc + f.size, 0);
  if (totalJsonBytes > MAX_JSON_TOTAL_BYTES) {
    const sizeMb = Math.round(totalJsonBytes / (1024 * 1024));
    throw new ArchiveValidationError(
      'INVALID_ARCHIVE',
      `Total ukuran file JSON (${sizeMb} MB) melebihi batas aman 100 MB. Pilih hanya file followers_*.json, following.json, dan pending_follow_requests.json.`
    );
  }

  onProgress?.({ percent: 15, stage: `Membaca ${supportedFiles.length} file...` });
  const filePayloads: Array<{ path: string; content: string }> = [];

  for (const file of supportedFiles) {
    if (signal?.aborted) {
      throw createAbortError();
    }
    const relativePath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const isHtml = /\.html?$/i.test(file.name);
    const content = isHtml ? '' : await file.text();
    filePayloads.push({ path: relativePath, content });
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  return runWorkerRequest(
    {
      type: 'PROCESS_JSON_FILES',
      id: requestId,
      files: filePayloads,
    },
    [],
    onProgress,
    signal
  );
}
