import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { EventModal } from '../components/calendar/EventModal';
import type { CalendarEvent } from '../types';

interface EditorApi {
  openNew(day?: Date): void;
  openEdit(event: CalendarEvent): void;
}
type EditorState = { mode: 'new'; day: Date } | { mode: 'edit'; event: CalendarEvent } | null;

const EventEditorContext = createContext<EditorApi>({ openNew: () => {}, openEdit: () => {} });

/** Lets any page open the add/edit event pop-up. */
export function EventEditorProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EditorState>(null);
  const openNew = useCallback((day?: Date) => setState({ mode: 'new', day: day ?? new Date() }), []);
  const openEdit = useCallback((event: CalendarEvent) => setState({ mode: 'edit', event }), []);
  const close = useCallback(() => setState(null), []);
  const api = useMemo(() => ({ openNew, openEdit }), [openNew, openEdit]);

  return (
    <EventEditorContext.Provider value={api}>
      {children}
      {state && (
        <EventModal
          key={state.mode === 'edit' ? state.event.id : state.day.toISOString()}
          event={state.mode === 'edit' ? state.event : undefined}
          day={state.mode === 'new' ? state.day : undefined}
          onClose={close}
        />
      )}
    </EventEditorContext.Provider>
  );
}

export const useEventEditor = () => useContext(EventEditorContext);
