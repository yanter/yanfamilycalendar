import { MapPin } from 'lucide-react';
import { categoryIcon } from '../../constants/categories';
import { memberColorVars } from '../../constants/members';
import { timeLabel } from '../../lib/dates';
import type { CalendarEvent, FamilyMember } from '../../types';
import { AvatarStack } from '../ui/Avatar';
import { SourceBadge } from './SourceBadge';

export function EventRow({ event, members, onOpen }: { event: CalendarEvent; members: FamilyMember[]; onOpen(e: CalendarEvent): void }) {
  const people = members.filter((m) => event.memberIds.includes(m.id));
  const Icon = categoryIcon(event.category);
  return (
    <button type="button" className="event-row" onClick={() => onOpen(event)} style={people[0] ? memberColorVars(people[0].color) : undefined}>
      <span className="event-row__icon">
        <Icon size={18} aria-hidden />
      </span>
      <span className="event-row__body">
        <span className="event-row__title">{event.title}</span>
        <span className="event-row__meta">
          {timeLabel(event)}
          {event.location && (
            <>
              <MapPin size={12} aria-hidden /> {event.location}
            </>
          )}
        </span>
      </span>
      <span className="event-row__side">
        <SourceBadge source={event.source} />
        <AvatarStack members={people} />
      </span>
    </button>
  );
}
