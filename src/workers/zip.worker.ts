/// <reference lib="webworker" />

import { strFromU8, unzip } from 'fflate';
import {
  ArchiveValidationError,
  classifyArchivePath,
  parseArchiveFiles,
} from '../lib/parser';
import type { ArchiveErrorCode, ParsedArchive } from '../types/instagram';

export type ZipWorkerRequest =
  | {
      type: 'PROCESS_ZIP';
      id: string;
      buffer: ArrayBuffer;
      fileName: string;
    }
  | {
      type: 'PROCESS_JSON_FILES';
      id: string;
      files: Array<{ path: string; content: string }>;
    };

export type ZipWorkerResponse =
  | {
      type: 'PROGRESS';
      id: string;
      percent: number;
      stage: string;
    }
  | {
      type: 'SUCCESS';
      id: string;
      archive: ParsedArchive;
    }
  | {
      type: 'ERROR';
      id: string;
      code: ArchiveErrorCode;
      message: string;
      fileName?: string;
    };

function postMessageTyped(msg: ZipWorkerResponse): void {
  self.postMessage(msg);
}

function validateZipMagicBytes(bytes: Uint8Array, fileName: string): void {
  if (bytes.byteLength === 0) {
    throw new ArchiveValidationError(
      'INVALID_ARCHIVE',
      `File "${fileName}" kosong (0 byte). Pastikan unduhan dari Pusat Akun Meta selesai sepenuhnya.`,
      fileName
    );
  }

  const isZipHeader =
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08));

  if (isZipHeader) return;

  const sample = strFromU8(bytes.subarray(0, Math.min(bytes.byteLength, 256)))
    .trimStart()
    .toLowerCase();

  if (sample.startsWith('<!doctype') || sample.startsWith('<html')) {
    throw new ArchiveValidationError(
      'HTML_EXPORT_DETECTED',
      `File "${fileName}" berisi halaman HTML, bukan arsip ZIP yang valid. Minta unduhan ulang dengan format JSON di Pusat Akun Meta.`,
      fileName
    );
  }

  throw new ArchiveValidationError(
    'INVALID_ARCHIVE',
    `File "${fileName}" bukan arsip ZIP yang valid atau rusak. Pastikan mengunggah file .zip asli dari Instagram.`,
    fileName
  );
}

function unzipRelevantFiles(
  bytes: Uint8Array,
  id: string
): Promise<Map<string, string>> {
  return new Promise((resolve, reject) => {
    postMessageTyped({
      type: 'PROGRESS',
      id,
      percent: 25,
      stage: 'Memindai struktur arsip ZIP...',
    });

    unzip(
      bytes,
      {
        filter: (file) => {
          if (file.size === 0 && file.name.endsWith('/')) return false;
          return classifyArchivePath(file.name) !== null;
        },
      },
      (err, unzipped) => {
        if (err) {
          reject(
            new ArchiveValidationError(
              'INVALID_ARCHIVE',
              `Gagal mengekstrak arsip ZIP (${err.message}). File kemungkinan rusak atau belum selesai diunduh.`
            )
          );
          return;
        }

        postMessageTyped({
          type: 'PROGRESS',
          id,
          percent: 65,
          stage: 'Membaca file followers & following...',
        });

        const fileMap = new Map<string, string>();
        for (const [path, data] of Object.entries(unzipped)) {
          const role = classifyArchivePath(path);
          if (role === 'html') {
            fileMap.set(path, '');
          } else if (role !== null) {
            fileMap.set(path, strFromU8(data));
          }
        }

        resolve(fileMap);
      }
    );
  });
}

self.onmessage = async (event: MessageEvent<ZipWorkerRequest>) => {
  const req = event.data;

  try {
    if (req.type === 'PROCESS_ZIP') {
      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 10,
        stage: `Memeriksa ${req.fileName}...`,
      });

      const bytes = new Uint8Array(req.buffer);
      validateZipMagicBytes(bytes, req.fileName);

      const fileMap = await unzipRelevantFiles(bytes, req.id);

      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 85,
        stage: 'Menormalisasi dan memvalidasi data akun...',
      });

      const archive = parseArchiveFiles(fileMap);

      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 100,
        stage: 'Selesai.',
      });

      postMessageTyped({
        type: 'SUCCESS',
        id: req.id,
        archive,
      });
      return;
    }

    if (req.type === 'PROCESS_JSON_FILES') {
      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 35,
        stage: `Memproses ${req.files.length} file JSON...`,
      });

      const fileMap = new Map<string, string>();
      for (const f of req.files) {
        fileMap.set(f.path, f.content);
      }

      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 80,
        stage: 'Menormalisasi dan memvalidasi data akun...',
      });

      const archive = parseArchiveFiles(fileMap);

      postMessageTyped({
        type: 'PROGRESS',
        id: req.id,
        percent: 100,
        stage: 'Selesai.',
      });

      postMessageTyped({
        type: 'SUCCESS',
        id: req.id,
        archive,
      });
    }
  } catch (err) {
    if (err instanceof ArchiveValidationError) {
      postMessageTyped({
        type: 'ERROR',
        id: req.id,
        code: err.code,
        message: err.message,
        fileName: err.fileName,
      });
      return;
    }

    postMessageTyped({
      type: 'ERROR',
      id: req.id,
      code: 'INVALID_ARCHIVE',
      message:
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan tidak terduga saat memproses arsip.',
    });
  }
};
