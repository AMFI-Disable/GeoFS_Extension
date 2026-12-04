interface CesiumSceneLike {
  postProcessStages?: {
    add?: (stage: unknown) => unknown;
    remove?: (stage: unknown) => boolean;
  };
  primitives?: {
    add?: (primitive: unknown) => unknown;
    remove?: (primitive: unknown) => boolean;
  };
}

interface StageRecord {
  factory: () => unknown;
  instance: unknown | null;
}

/**
 * Centralized lifecycle manager for Cesium PostProcessStages and Primitives.
 * Supports deterministic disposal and automatic recreation across WebGL context loss.
 */
export class CesiumStageManager {
  private stages = new Map<string, StageRecord>();
  private primitives = new Map<string, StageRecord>();
  private contextLost = false;

  private getScene(): CesiumSceneLike | null {
    if (typeof window === 'undefined') return null;
    return (window.geofs?.api?.viewer?.scene as CesiumSceneLike | undefined) ?? null;
  }

  public getActiveCount(): number {
    let count = 0;
    for (const r of this.stages.values()) if (r.instance) count++;
    for (const r of this.primitives.values()) if (r.instance) count++;
    return count;
  }

  public registerStage(id: string, factory: () => unknown): unknown | null {
    this.removeStage(id);
    const record: StageRecord = { factory, instance: null };
    this.stages.set(id, record);
    if (!this.contextLost) {
      this.mountStage(record);
    }
    return record.instance;
  }

  public removeStage(id: string): void {
    const record = this.stages.get(id);
    if (!record) return;
    this.stages.delete(id);
    this.unmountStage(record);
  }

  public registerPrimitive(id: string, factory: () => unknown): unknown | null {
    this.removePrimitive(id);
    const record: StageRecord = { factory, instance: null };
    this.primitives.set(id, record);
    if (!this.contextLost) {
      this.mountPrimitive(record);
    }
    return record.instance;
  }

  public removePrimitive(id: string): void {
    const record = this.primitives.get(id);
    if (!record) return;
    this.primitives.delete(id);
    this.unmountPrimitive(record);
  }

  public handleContextLost(): void {
    this.contextLost = true;
    for (const record of this.stages.values()) {
      record.instance = null;
    }
    for (const record of this.primitives.values()) {
      record.instance = null;
    }
  }

  public handleContextRestored(): void {
    this.contextLost = false;
    for (const record of this.stages.values()) {
      if (!record.instance) this.mountStage(record);
    }
    for (const record of this.primitives.values()) {
      if (!record.instance) this.mountPrimitive(record);
    }
  }

  public disposeAll(): void {
    for (const record of this.stages.values()) this.unmountStage(record);
    for (const record of this.primitives.values()) this.unmountPrimitive(record);
    this.stages.clear();
    this.primitives.clear();
    this.contextLost = false;
  }

  private mountStage(record: StageRecord): void {
    const scene = this.getScene();
    if (!scene?.postProcessStages?.add) return;
    try {
      const created = record.factory();
      if (created) {
        record.instance = scene.postProcessStages.add(created) ?? created;
      }
    } catch {
      record.instance = null;
    }
  }

  private unmountStage(record: StageRecord): void {
    if (!record.instance) return;
    const scene = this.getScene();
    try {
      scene?.postProcessStages?.remove?.(record.instance);
    } catch {
      // Ignore removal errors on destroyed Cesium scenes
    }
    record.instance = null;
  }

  private mountPrimitive(record: StageRecord): void {
    const scene = this.getScene();
    if (!scene?.primitives?.add) return;
    try {
      const created = record.factory();
      if (created) {
        record.instance = scene.primitives.add(created) ?? created;
      }
    } catch {
      record.instance = null;
    }
  }

  private unmountPrimitive(record: StageRecord): void {
    if (!record.instance) return;
    const scene = this.getScene();
    try {
      scene?.primitives?.remove?.(record.instance);
    } catch {
      // Ignore removal errors on destroyed Cesium scenes
    }
    record.instance = null;
  }
}
