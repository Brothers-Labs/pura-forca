import type { KeyValueStorage } from '@/core/storage/key-value-storage.types';
import {
  loadSeed,
  parseCollection,
  type MockCollectionName,
  type MockCollections,
} from '@/mocks/seeds';

const STORAGE_PREFIX = 'pura-forca:mock-db:v1:';

/**
 * In-memory mock backend backed by the bundled JSON seeds. Mutations are persisted to
 * local storage so admin edits, orders and accounts survive reloads, while the bundled
 * seed files stay untouched.
 */
export class MockDatabase {
  private readonly cache = new Map<MockCollectionName, unknown>();

  constructor(private readonly storage: KeyValueStorage) {}

  async read<Name extends MockCollectionName>(name: Name): Promise<MockCollections[Name]> {
    if (this.cache.has(name)) return this.cache.get(name) as MockCollections[Name];

    const persisted = await this.readPersisted(name);
    const value = persisted ?? loadSeed(name);
    this.cache.set(name, value);
    return value;
  }

  async write<Name extends MockCollectionName>(
    name: Name,
    value: MockCollections[Name],
  ): Promise<void> {
    this.cache.set(name, value);
    await this.storage.setItem(`${STORAGE_PREFIX}${name}`, JSON.stringify(value));
  }

  async update<Name extends MockCollectionName>(
    name: Name,
    updater: (current: MockCollections[Name]) => MockCollections[Name],
  ): Promise<MockCollections[Name]> {
    const next = updater(await this.read(name));
    await this.write(name, next);
    return next;
  }

  /** Restores every collection to the bundled seed (used by the admin "reset demo" action). */
  async reset(names: readonly MockCollectionName[]): Promise<void> {
    await Promise.all(
      names.map(async (name) => {
        this.cache.delete(name);
        await this.storage.removeItem(`${STORAGE_PREFIX}${name}`);
      }),
    );
  }

  private async readPersisted<Name extends MockCollectionName>(
    name: Name,
  ): Promise<MockCollections[Name] | null> {
    const raw = await this.storage.getItem(`${STORAGE_PREFIX}${name}`);
    if (!raw) return null;
    try {
      const parsed = parseCollection(name, JSON.parse(raw));
      if (parsed) return parsed;
    } catch {
      // Falls through: corrupted JSON is discarded below.
    }
    console.warn(`Discarding incompatible persisted mock collection "${name}".`);
    await this.storage.removeItem(`${STORAGE_PREFIX}${name}`);
    return null;
  }
}
