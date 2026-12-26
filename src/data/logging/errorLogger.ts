import { db, type AppErrorSource } from '../db/dexie';
import { notifyApp } from '../../store/useNotificationStore';

const MAX_STORED_LOGS = 50;

function serializeDetails(details: unknown): string | undefined {
  if (details === undefined || details === null) return undefined;
  if (typeof details === 'string') return details.slice(0, 1000);
  if (details instanceof Error) {
    return `${details.name}: ${details.message}`.slice(0, 1000);
  }
  try {
    return JSON.stringify(details).slice(0, 1000);
  } catch {
    return String(details).slice(0, 1000);
  }
}

export async function logAppError(
  source: AppErrorSource,
  message: string,
  options?: { status?: number; details?: unknown; toastMessage?: string },
): Promise<void> {
  const createdAt = new Date().toISOString();
  const serialized = serializeDetails(options?.details);

  // Always emit structured errors to DevTools console (kept in production builds)
  console.error(`[ZabanError:${source}]`, message, {
    status: options?.status,
    details: serialized,
    createdAt,
  });

  if (options?.toastMessage) {
    notifyApp({
      type: 'error',
      message: options.toastMessage,
    });
  }

  try {
    await db.errorLogs.add({
      source,
      message: message.slice(0, 400),
      status: options?.status,
      details: serialized,
      createdAt,
    });

    const total = await db.errorLogs.count();
    if (total > MAX_STORED_LOGS) {
      const oldest = await db.errorLogs.orderBy('id').limit(total - MAX_STORED_LOGS).primaryKeys();
      if (oldest.length > 0) {
        await db.errorLogs.bulkDelete(oldest);
      }
    }
  } catch (dbErr) {
    console.error('[ZabanError:logger]', 'Failed to persist error log', dbErr);
  }
}

export async function clearErrorLogs(): Promise<void> {
  await db.errorLogs.clear();
}

let handlersInstalled = false;

export function installGlobalErrorHandlers(): void {
  if (handlersInstalled || typeof window === 'undefined') return;
  handlersInstalled = true;

  window.addEventListener('error', (event) => {
    void logAppError('runtime', event.message || 'Uncaught window error', {
      details: {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      },
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : 'Unhandled promise rejection';
    void logAppError('runtime', message, { details: reason });
  });
}
