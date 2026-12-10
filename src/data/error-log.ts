import { db } from './db';

const MAX_STORED_ERRORS = 100;

/**
 * There is no server, so errors are kept on the device (table `errorLogs`) and
 * written to the console. This is the single place to plug in a reporting service.
 */
export async function logError(error: unknown): Promise<void> {
  const { message, stack } = error instanceof Error ? error : new Error(String(error));
  console.error('[leite-contado]', error);

  try {
    const id = await db.errorLogs.add({ message, stack: stack ?? null, occurredAt: Date.now() });
    await db.errorLogs
      .where('id')
      .belowOrEqual(id - MAX_STORED_ERRORS)
      .delete();
  } catch (storageError) {
    console.error('[leite-contado] could not store the error', storageError);
  }
}

export function logUnhandledErrors(): void {
  window.addEventListener('error', (event) => void logError(event.error));
  window.addEventListener('unhandledrejection', (event) => void logError(event.reason));
}
