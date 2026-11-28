import { format, isSameDay, isSameMonth, isToday } from 'date-fns';
import { memberColorVars } from '../../constants/members';
import { useCalendar } from '../../context/CalendarContext';
import { useEventEditor } from '../../context/EventEditorContext';
import { eventOccursOn, locale, monthGrid, sortEvents, weekdayLabels } from '../../lib/dates';
import { EventChip } from './EventChip';

const MAX_CHIPS = 3;

interface Props {
  selected: Date;
  onSelect(d: Date): void;
}

export function MonthView({ selected, onSelect }: Props) {
  const { month, visibleEvents, members } = useCalendar();
  const editor = useEventEditor();
  const days = monthGrid(month);

  return (
    <div className="month" role="grid" aria-label={format(month, 'MMMM yyyy', { locale })}>
      <div className="month__weekdays" role="row">
        {weekdayLabels().map((d) => (
          <div key={d} role="columnheader" className="month__weekday">
            {d}
          </div>
        ))}
      </div>
      <div className="month__grid">
        {days.map((day) => {
          const dayEvents = visibleEvents.filter((e) => eventOccursOn(e, day)).sort(sortEvents);
          const outside = !isSameMonth(day, month);
          const isSel = isSameDay(day, selected);
          return (
            <div
              key={day.toISOString()}
              role="gridcell"
              tabIndex={0}
              aria-selected={isSel}
              aria-label={`${format(day, 'EEEE d MMMM', { locale })}, ${dayEvents.length} events`}
              className={`day ${outside ? 'day--outside' : ''} ${isToday(day) ? 'day--today' : ''} ${isSel ? 'day--selected' : ''}`}
              onClick={() => onSelect(day)}
              onDoubleClick={() => editor.openNew(day)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') editor.openNew(day);
                if (e.key === ' ') {
                  e.preventDefault();
                  onSelect(day);
                }
              }}
            >
              <span className="day__num">{format(day, 'd')}</span>
              <div className="day__events">
                {dayEvents.slice(0, MAX_CHIPS).map((ev) => (
                  <EventChip key={ev.id} event={ev} members={members} onOpen={editor.openEdit} />
                ))}
                {dayEvents.length > MAX_CHIPS && (
                  <span className="day__more">+{dayEvents.length - MAX_CHIPS} more</span>
                )}
              </div>
              {/* Phones show coloured dots instead of chips */}
              <div className="day__dots" aria-hidden>
                {dayEvents.slice(0, 4).map((ev) => {
                  const m = members.find((x) => ev.memberIds.includes(x.id));
                  return <i key={ev.id} style={m ? memberColorVars(m.color) : undefined} />;
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
