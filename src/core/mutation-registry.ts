interface MutationEntry {
  rollback: () => void;
  guard?: () => boolean;
}

/**
 * Scoped rollback ledger for aircraft, part, and sound mutations.
 * Guarantees LIFO cleanup on aircraft teardown while skipping destroyed objects.
 */
export class AircraftMutationRegistry {
  private entries: MutationEntry[] = [];

  public get size(): number {
    return this.entries.length;
  }

  public setProperty<T extends object, K extends keyof T>(
    target: T,
    key: K,
    value: T[K],
    guard?: () => boolean
  ): void {
    const hadOwn = Object.hasOwn(target, key);
    const original = target[key];
    target[key] = value;
    this.entries.push({
      guard,
      rollback: () => {
        if (hadOwn) {
          target[key] = original;
        } else {
          delete target[key];
        }
      }
    });
  }

  public register(rollback: () => void, guard?: () => boolean): void {
    this.entries.push({ rollback, guard });
  }

  public rollbackAll(): void {
    const snapshot = this.entries.splice(0, this.entries.length);
    for (let i = snapshot.length - 1; i >= 0; i--) {
      const entry = snapshot[i];
      try {
        if (entry.guard && !entry.guard()) continue;
        entry.rollback();
      } catch {
        // Isolate individual teardown failures so remaining rollbacks still execute
      }
    }
  }

  public clear(): void {
    this.entries.length = 0;
  }
}
