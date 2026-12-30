import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAbortError, processUploadedFiles } from './zip-client';
import type { ZipWorkerRequest, ZipWorkerResponse } from '../workers/zip.worker';

function makeJsonFile(name: string, content: string): File {
  const file = new File([content], name, { type: 'application/json' });
  if (typeof file.text !== 'function') {
    Object.defineProperty(file, 'text', {
      value: () => Promise.resolve(content),
    });
  }
  return file;
}

describe('zip-client.ts — AbortSignal handling', () => {
  const originalWorker = globalThis.Worker;

  afterEach(() => {
    globalThis.Worker = originalWorker;
    vi.restoreAllMocks();
  });

  it('rejects immediately with AbortError without creating a Worker when signal is pre-aborted', async () => {
    const workerCtorSpy = vi.fn();
    globalThis.Worker = workerCtorSpy as unknown as typeof Worker;

    const controller = new AbortController();
    controller.abort();

    const file = makeJsonFile('following.json', '[]');

    await expect(
      processUploadedFiles([file], undefined, controller.signal)
    ).rejects.toSatisfy((err: unknown) => isAbortError(err));

    expect(workerCtorSpy).not.toHaveBeenCalled();
  });

  it('terminates active Worker, removes listener, and rejects with AbortError when aborted mid-flight', async () => {
    const terminateSpy = vi.fn();
    type MockWorkerHandle = {
      onmessage: ((e: MessageEvent<ZipWorkerResponse>) => void) | null;
      lastRequestId?: string;
    };
    const captured: { instance: MockWorkerHandle | null } = { instance: null };

    class MockWorker {
      onmessage: ((e: MessageEvent<ZipWorkerResponse>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      lastRequestId?: string;

      constructor() {
        captured.instance = this;
      }

      postMessage(req: ZipWorkerRequest) {
        this.lastRequestId = req.id;
      }

      terminate() {
        terminateSpy();
      }
    }

    globalThis.Worker = MockWorker as unknown as typeof Worker;

    const controller = new AbortController();
    const removeSpy = vi.spyOn(controller.signal, 'removeEventListener');
    const file = makeJsonFile('following.json', '[]');

    const promise = processUploadedFiles([file], undefined, controller.signal);

    // Wait a tick so file.text() resolves and MockWorker is instantiated
    await vi.waitFor(() => {
      expect(captured.instance).not.toBeNull();
    });

    controller.abort();

    await expect(promise).rejects.toSatisfy((err: unknown) => isAbortError(err));
    expect(terminateSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith('abort', expect.any(Function));

    // Late message after abort must not throw or re-terminate
    const lateEvent = {
      data: {
        type: 'SUCCESS' as const,
        id: captured.instance?.lastRequestId ?? '',
        archive: {
          followers: [],
          following: [],
          pendingRequests: [],
          detectedFiles: [],
          parsedAt: Date.now(),
          warnings: [],
        },
      },
    } as unknown as MessageEvent<ZipWorkerResponse>;

    captured.instance?.onmessage?.(lateEvent);

    expect(terminateSpy).toHaveBeenCalledTimes(1);
  });

  it('cleans up abort listener and terminates Worker on normal SUCCESS', async () => {
    const terminateSpy = vi.fn();

    class MockSuccessWorker {
      onmessage: ((e: MessageEvent<ZipWorkerResponse>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;

      postMessage(req: ZipWorkerRequest) {
        queueMicrotask(() => {
          this.onmessage?.({
            data: {
              type: 'SUCCESS' as const,
              id: req.id,
              archive: {
                followers: [],
                following: [],
                pendingRequests: [],
                detectedFiles: ['following.json'],
                parsedAt: 123,
                warnings: [],
              },
            },
          } as unknown as MessageEvent<ZipWorkerResponse>);
        });
      }

      terminate() {
        terminateSpy();
      }
    }

    globalThis.Worker = MockSuccessWorker as unknown as typeof Worker;

    const controller = new AbortController();
    const removeSpy = vi.spyOn(controller.signal, 'removeEventListener');
    const file = makeJsonFile('following.json', '[]');

    const result = await processUploadedFiles([file], undefined, controller.signal);

    expect(result.detectedFiles).toEqual(['following.json']);
    expect(terminateSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith('abort', expect.any(Function));
  });
});
