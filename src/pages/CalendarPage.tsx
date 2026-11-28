import { format, isSameMonth, startOfMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { DayPanel } from '../components/calendar/DayPanel';
import { MonthView } from '../components/calendar/MonthView';
import { Button, IconButton } from '../components/ui/Button';
import { useCalendar } from '../context/CalendarContext';
import { useEventEditor } from '../context/EventEditorContext';
import { locale } from '../lib/dates';

export function CalendarPage() {
  const { month, setMonth, nextMonth, prevMonth, visibleEvents } = useCalendar();
  const editor = useEventEditor();
  const [selected, setSelected] = useState(() => new Date());

  const thisMonthCount = visibleEvents.filter((e) => isSameMonth(new Date(e.start), month)).length;

  return (
    <div className="page page--calendar">
      <header className="cal-header">
        <div className="cal-header__title">
          <h1>
            {format(month, 'MMMM', { locale })} <span>{format(month, 'yyyy')}</span>
          </h1>
          <p className="muted">
            {thisMonthCount} {thisMonthCount === 1 ? 'plan' : 'plans'} this month
          </p>
        </div>
        <div className="cal-header__actions">
          <div className="stepper">
            <IconButton icon={ChevronLeft} label="Previous month" onClick={prevMonth} />
            <button
              type="button"
              className="stepper__today"
              onClick={() => {
                const now = new Date();
                setMonth(startOfMonth(now));
                setSelected(now);
              }}
            >
              Today
            </button>
            <IconButton icon={ChevronRight} label="Next month" onClick={nextMonth} />
          </div>
          <Button variant="primary" icon={Plus} onClick={() => editor.openNew(selected)} className="hide-phone">
            New event
          </Button>
        </div>
      </header>

      <div className="cal-layout">
        <MonthView
          selected={selected}
          onSelect={(d) => {
            setSelected(d);
            if (!isSameMonth(d, month)) setMonth(startOfMonth(d));
          }}
        />
        <DayPanel day={selected} />
      </div>

      <button type="button" className="fab" aria-label="New event" onClick={() => editor.openNew(selected)}>
        <Plus size={24} aria-hidden />
      </button>
    </div>
  );
}
