import { format, isToday } from 'date-fns';
import { CalendarPlus, Sunrise } from 'lucide-react';
import { useCalendar } from '../../context/CalendarContext';
import { useEventEditor } from '../../context/EventEditorContext';
import { eventOccursOn, locale, sortEvents } from '../../lib/dates';
import { Button } from '../ui/Button';
import { EventRow } from './EventRow';

export function DayPanel({ day }: { day: Date }) {
  const { visibleEvents, members } = useCalendar();
  const editor = useEventEditor();
  const list = visibleEvents.filter((e) => eventOccursOn(e, day)).sort(sortEvents);

  return (
    <aside className="day-panel" aria-label={`Events on ${format(day, 'd MMMM', { locale })}`}>
      <header className="day-panel__header">
        <p className="eyebrow">{isToday(day) ? 'Today' : format(day, 'EEEE', { locale })}</p>
        <h2>{format(day, 'd MMMM', { locale })}</h2>
      </header>
      {list.length ? (
        <div className="day-panel__list">
          {list.map((e) => (
            <EventRow key={e.id} event={e} members={members} onOpen={editor.openEdit} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Sunrise size={28} aria-hidden />
          <p>Nothing planned yet.</p>
        </div>
      )}
      <Button variant="secondary" icon={CalendarPlus} onClick={() => editor.openNew(day)} className="day-panel__add">
        Add to this day
      </Button>
    </aside>
  );
}
