const STORAGE_KEY = 'surprisy-progress';
const CURRENT_VERSION = 1;

interface GameState {
  version: number;
  checkpoints: Record<string, boolean>;
}

function createDefaultState(): GameState {
  return { version: CURRENT_VERSION, checkpoints: {} };
}

function isValidState(data: unknown): data is GameState {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (obj.version !== CURRENT_VERSION) return false;
  if (typeof obj.checkpoints !== 'object' || obj.checkpoints === null) return false;
  return true;
}

export class ProgressStore {
  private state: GameState;

  constructor() {
    this.state = this.load();
  }

  private load(): GameState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return createDefaultState();

      const parsed: unknown = JSON.parse(raw);
      if (!isValidState(parsed)) return createDefaultState();

      return parsed;
    } catch {
      return createDefaultState();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // localStorage unavailable (full, private mode) -- operate in-memory only
    }
  }

  completeCheckpoint(id: string): void {
    this.state.checkpoints[id] = true;
    this.save();
  }

  isCheckpointComplete(id: string): boolean {
    return this.state.checkpoints[id] === true;
  }

  get completedCount(): number {
    return Object.values(this.state.checkpoints).filter(Boolean).length;
  }

  allComplete(total: number): boolean {
    return this.completedCount >= total;
  }

  reset(): void {
    this.state = createDefaultState();
    this.save();
  }
}
