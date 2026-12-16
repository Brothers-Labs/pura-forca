import { getErrorMessage } from '@/core/errors/app-error';

export interface BatchFailure {
  readonly id: string;
  readonly message: string;
}

export interface BatchResult {
  readonly succeededIds: readonly string[];
  readonly failures: readonly BatchFailure[];
}

/**
 * Runs one operation per item, one after the other: the repositories write whole collections,
 * so parallel writes could overwrite each other. A failure is recorded and the rest still run,
 * so one invalid record does not block the others.
 */
export async function runBatch<TItem>(
  items: readonly TItem[],
  getId: (item: TItem) => string,
  run: (item: TItem) => Promise<unknown>,
): Promise<BatchResult> {
  const succeededIds: string[] = [];
  const failures: BatchFailure[] = [];
  for (const item of items) {
    try {
      await run(item);
      succeededIds.push(getId(item));
    } catch (error) {
      failures.push({ id: getId(item), message: getErrorMessage(error) });
    }
  }
  return { succeededIds, failures };
}

/** "3 registros ativados." or, with failures, how many failed and the first reason. */
export function describeBatchResult(result: BatchResult, pastParticiple: string): string {
  const succeeded = result.succeededIds.length;
  const done =
    succeeded === 1 ? `1 registro ${pastParticiple}` : `${succeeded} registros ${pastParticiple}s`;
  const [firstFailure] = result.failures;
  if (!firstFailure) return `${done}.`;
  const failed = result.failures.length;
  const notDone =
    failed === 1 ? '1 não pôde ser concluído' : `${failed} não puderam ser concluídos`;
  return `${done}; ${notDone}: ${firstFailure.message}`;
}
