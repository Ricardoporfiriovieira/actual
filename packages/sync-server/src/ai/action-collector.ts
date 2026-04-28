import type { PendingAction } from '@actual-app/core/types/ai-actions.js';

export class ActionCollector {
  private actions: PendingAction[] = [];

  add(action: PendingAction): void {
    this.actions.push(action);
  }

  getAll(): PendingAction[] {
    return [...this.actions];
  }
}
