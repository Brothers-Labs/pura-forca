import { create } from 'zustand';

type LeaveAction = () => void;

interface UnsavedChangesState {
  /** Forms on the visible screen holding edits that were not saved. */
  readonly dirtySourceIds: readonly string[];
  /** Navigation held back until the user decides whether to discard those edits. */
  readonly pendingLeave: LeaveAction | null;
  setSourceDirty(sourceId: string, isDirty: boolean): void;
  /** Runs `leave` right away when nothing is unsaved; otherwise asks for confirmation first. */
  requestLeave(leave: LeaveAction): void;
  confirmLeave(): void;
  cancelLeave(): void;
}

/** Session-only UI state shared by the forms and the in-app navigation that can leave them. */
export const useUnsavedChangesStore = create<UnsavedChangesState>()((set, get) => ({
  dirtySourceIds: [],
  pendingLeave: null,
  setSourceDirty: (sourceId, isDirty) =>
    set((state) => {
      const isListed = state.dirtySourceIds.includes(sourceId);
      if (isDirty === isListed) return state;
      return {
        dirtySourceIds: isDirty
          ? [...state.dirtySourceIds, sourceId]
          : state.dirtySourceIds.filter((id) => id !== sourceId),
      };
    }),
  requestLeave: (leave) => {
    if (get().dirtySourceIds.length === 0) {
      leave();
      return;
    }
    set({ pendingLeave: leave });
  },
  confirmLeave: () => {
    const leave = get().pendingLeave;
    // The edits were discarded on purpose; a screen kept mounted must not ask again.
    set({ pendingLeave: null, dirtySourceIds: [] });
    leave?.();
  },
  cancelLeave: () => set({ pendingLeave: null }),
}));
