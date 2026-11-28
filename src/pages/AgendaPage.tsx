import { addDays, format, isToday, isTomorrow, startOfDay } from 'date-fns';
import { CalendarRange } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EventRow } from '../components/calendar/EventRow';
import { useCalendar } from '../context/CalendarContext';
import { useEventEditor } from '../context/EventEditorContext';
import { eventOccursOn, locale, sortEvents } from '../lib/dates';
import { repository } from '../services/repository';
import type { CalendarEvent } from '../types';

const DAYS_AHEAD = 30;

export function AgendaPage() {
  const { members, hidden, events: monthEvents } = useCalendar();
  const editor = useEventEditor();
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Re-read whenever the month's events change so edits show up here too.
  useEffect(() => {
    const from = startOfDay(new Date());
    repository.listEvents({ from, to: addDays(from, DAYS_AHEAD) }).then(setEvents);
  }, [monthEvents]);

  const visible = events.filter((e) => e.memberIds.length === 0 || e.memberIds.some((id) => !hidden.has(id)));
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(startOfDay(new Date()), i))
    .map((day) => ({ day, list: visible.filter((e) => eventOccursOn(e, day)).sort(sortEvents) }))
    .filter((d) => d.list.length);

  const label = (d: Date) =>
    isToday(d) ? 'Today' : isTomorrow(d) ? 'Tomorrow' : format(d, 'EEEE', { locale });

  return (
    <div className="page">
      <header className="page__header">
        <p className="eyebrow">Next 30 days</p>
        <h1>Agenda</h1>
      </header>
      {days.length ? (
        <div className="agenda">
          {days.map(({ day, list }) => (
            <section key={day.toISOString()} className="agenda__day">
              <div className="agenda__date">
                <span className="agenda__num">{format(day, 'd')}</span>
                <span>
                  <strong>{label(day)}</strong>
                  <small>{format(day, 'MMMM', { locale })}</small>
                </span>
              </div>
              <div className="agenda__list">
                {list.map((e) => (
                  <EventRow key={`${e.id}-${day.toISOString()}`} event={e} members={members} onOpen={editor.openEdit} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty empty--page">
          <CalendarRange size={32} aria-hidden />
          <p>No plans in the next 30 days.</p>
        </div>
      )}
    </div>
  );
}
