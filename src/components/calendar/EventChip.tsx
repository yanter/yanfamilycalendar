import { categoryIcon } from '../../constants/categories';
import { memberColorVars } from '../../constants/members';
import { shortTime } from '../../lib/dates';
import type { CalendarEvent, FamilyMember } from '../../types';

interface Props {
  event: CalendarEvent;
  members: FamilyMember[];
  onOpen(e: CalendarEvent): void;
}

export function EventChip({ event, members, onOpen }: Props) {
  const owner = members.find((m) => event.memberIds.includes(m.id));
  const Icon = categoryIcon(event.category);
  return (
    <button
      type="button"
      className={`chip ${event.allDay ? 'chip--allday' : ''}`}
      style={owner ? memberColorVars(owner.color) : undefined}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(event);
      }}
      title={event.title}
    >
      <Icon size={12} aria-hidden className="chip__icon" />
      {!event.allDay && <span className="chip__time">{shortTime(event)}</span>}
      <span className="chip__title">{event.title}</span>
    </button>
  );
}
