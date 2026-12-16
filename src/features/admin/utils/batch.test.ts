import { AppError } from '@/core/errors/app-error';

import { describeBatchResult, runBatch } from './batch';

describe('batch operations', () => {
  it('runs every item in order and keeps going after a failure', async () => {
    const calls: string[] = [];
    const result = await runBatch(
      ['a', 'b', 'c'],
      (id) => id,
      async (id) => {
        calls.push(id);
        if (id === 'b') throw new AppError('VALIDATION_FAILED', 'Nome obrigatório.');
      },
    );
    expect(calls).toEqual(['a', 'b', 'c']);
    expect(result).toEqual({
      succeededIds: ['a', 'c'],
      failures: [{ id: 'b', message: 'Nome obrigatório.' }],
    });
  });

  it('does not start the next item before the previous one finishes', async () => {
    let running = 0;
    let maxRunning = 0;
    await runBatch([1, 2, 3], String, async () => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 1));
      running -= 1;
    });
    expect(maxRunning).toBe(1);
  });

  it('describes the outcome in Portuguese', () => {
    expect(describeBatchResult({ succeededIds: ['a'], failures: [] }, 'ativado')).toBe(
      '1 registro ativado.',
    );
    expect(describeBatchResult({ succeededIds: ['a', 'b'], failures: [] }, 'excluído')).toBe(
      '2 registros excluídos.',
    );
    expect(
      describeBatchResult(
        {
          succeededIds: ['a'],
          failures: [
            { id: 'b', message: 'Falhou.' },
            { id: 'c', message: 'Outro.' },
          ],
        },
        'desativado',
      ),
    ).toBe('1 registro desativado; 2 não puderam ser concluídos: Falhou.');
  });
});
