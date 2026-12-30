import type { ParsedArchive } from '../types/instagram';
import { ArchiveValidationError } from './parser';
import type { ZipWorkerRequest, ZipWorkerResponse } from '../workers/zip.worker';

export interface ProcessProgress {
  percent: number;
  stage: string;
}

function runWorkerRequest(
  request: ZipWorkerRequest,
  transferables: Transferable[],
  onProgress?: (progress: ProcessProgress) => void
): Promise<ParsedArchive> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/zip.worker.ts', import.meta.url), {
      type: 'module',
    });

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<ZipWorkerResponse>) => {
      const msg = event.data;
      if (msg.id !== request.id) return;

      if (msg.type === 'PROGRESS') {
        onProgress?.({ percent: msg.percent, stage: msg.stage });
        return;
      }

      if (msg.type === 'SUCCESS') {
        cleanup();
        resolve(msg.archive);
        return;
      }

      if (msg.type === 'ERROR') {
        cleanup();
        reject(new ArchiveValidationError(msg.code, msg.message, msg.fileName));
      }
    };

    worker.onerror = (event) => {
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
  onProgress?: (progress: ProcessProgress) => void
): Promise<ParsedArchive> {
  if (files.length === 0) {
    throw new ArchiveValidationError('MISSING_REQUIRED_FILES', 'Tidak ada file yang dipilih.');
  }

  const requestId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const zipFile = files.find((f) => f.name.toLowerCase().endsWith('.zip'));

  if (zipFile) {
    onProgress?.({ percent: 5, stage: `Membaca ${zipFile.name} ke memori...` });
    const buffer = await zipFile.arrayBuffer();
    return runWorkerRequest(
      {
        type: 'PROCESS_ZIP',
        id: requestId,
        buffer,
        fileName: zipFile.name,
      },
      [buffer],
      onProgress
    );
  }

  onProgress?.({ percent: 15, stage: `Membaca ${files.length} file...` });
  const filePayloads: Array<{ path: string; content: string }> = [];

  for (const file of files) {
    const relativePath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const isHtml = /\.html?$/i.test(file.name);
    const content = isHtml ? '' : await file.text();
    filePayloads.push({ path: relativePath, content });
  }

  return runWorkerRequest(
    {
      type: 'PROCESS_JSON_FILES',
      id: requestId,
      files: filePayloads,
    },
    [],
    onProgress
  );
}
