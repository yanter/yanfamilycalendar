import { addHours, parseISO, setHours, startOfHour } from 'date-fns';
import { AlignLeft, Check, Clock, MapPin, Trash2, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CATEGORIES } from '../../constants/categories';
import { memberColorVars } from '../../constants/members';
import { useCalendar } from '../../context/CalendarContext';
import { useToast } from '../../context/ToastContext';
import { fromInputs, toDateInput, toTimeInput } from '../../lib/dates';
import { providers, type Provider } from '../../services/sync';
import type { CalendarEvent, EventCategory } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface Props {
  event?: CalendarEvent;
  day?: Date;
  onClose(): void;
}

function defaults(day: Date) {
  // New events start at the next whole hour today, or 9am on another day.
  const now = new Date();
  const base = toDateInput(day) === toDateInput(now) ? startOfHour(addHours(now, 1)) : setHours(startOfHour(day), 9);
  return { start: base, end: addHours(base, 1) };
}

export function EventModal({ event, day, onClose }: Props) {
  const { members, saveEvent, deleteEvent } = useCalendar();
  const toast = useToast();
  const initial = event
    ? { start: parseISO(event.start), end: parseISO(event.end) }
    : defaults(day ?? new Date());

  const [title, setTitle] = useState(event?.title ?? '');
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [startDate, setStartDate] = useState(toDateInput(initial.start));
  const [startTime, setStartTime] = useState(toTimeInput(initial.start));
  const [endDate, setEndDate] = useState(toDateInput(initial.end));
  const [endTime, setEndTime] = useState(toTimeInput(initial.end));
  const [memberIds, setMemberIds] = useState<string[]>(event?.memberIds ?? (members[0] ? [members[0].id] : []));
  const [category, setCategory] = useState<EventCategory>(event?.category ?? 'general');
  const [location, setLocation] = useState(event?.location ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [pushTo, setPushTo] = useState<Provider | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const connected = Object.values(providers).filter((p) => p.isConnected());

  const toggleMember = (id: string) =>
    setMemberIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const start = fromInputs(startDate, allDay ? '00:00' : startTime);
    const end = fromInputs(endDate, allDay ? '00:00' : endTime);
    if (!title.trim()) return setError('Give the event a name.');
    if (end < start) return setError('The end needs to be after the start.');
    setSaving(true);
    try {
      await saveEvent(
        {
          title: title.trim(),
          start: start.toISOString(),
          end: end.toISOString(),
          allDay,
          memberIds,
          category,
          location: location.trim() || undefined,
          notes: notes.trim() || undefined,
          pushTo,
        },
        event?.id,
      );
      toast(event ? 'Event updated' : 'Event added');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!event) return;
    await deleteEvent(event.id);
    toast('Event deleted');
    onClose();
  }

  const footer = (
    <>
      {event &&
        (confirmDelete ? (
          <span className="confirm-delete">
            Delete this event?
            <Button size="sm" variant="danger" onClick={remove}>
              Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Keep
            </Button>
          </span>
        ) : (
          <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)} className="btn--muted-danger">
            Delete
          </Button>
        ))}
      <span className="spacer" />
      <Button variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button variant="primary" icon={Check} onClick={() => submit()} disabled={saving}>
        {saving ? 'Saving…' : event ? 'Save changes' : 'Add event'}
      </Button>
    </>
  );

  return (
    <Modal open title={event ? 'Edit event' : 'New event'} onClose={onClose} footer={footer}>
      <form className="event-form" onSubmit={submit}>
        <input
          id="event-title"
          className="event-form__title"
          placeholder="What's happening?"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError('');
          }}
          autoComplete="off"
        />

        <div className="field">
          <span className="field__label">
            <Clock size={15} aria-hidden /> When
            <label className="switch">
              <input id="event-allday" type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              <span className="switch__track" aria-hidden />
              All day
            </label>
          </span>
          <div className="when-grid">
            <label className="sr-only" htmlFor="event-start-date">Start date</label>
            <input
              id="event-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
            />
            {!allDay && (
              <>
                <label className="sr-only" htmlFor="event-start-time">Start time</label>
                <input id="event-start-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </>
            )}
            <span className="when-grid__to">to</span>
            <label className="sr-only" htmlFor="event-end-date">End date</label>
            <input id="event-end-date" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            {!allDay && (
              <>
                <label className="sr-only" htmlFor="event-end-time">End time</label>
                <input id="event-end-time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </>
            )}
          </div>
        </div>

        <div className="field">
          <span className="field__label">
            <Users size={15} aria-hidden /> Who
          </span>
          <div className="pill-row">
            {members.map((m) => {
              const on = memberIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`person-pill ${on ? 'is-on' : ''}`}
                  style={memberColorVars(m.color)}
                  aria-pressed={on}
                  onClick={() => toggleMember(m.id)}
                >
                  <Avatar member={m} size={24} muted={!on} />
                  {m.name}
                </button>
              );
            })}
            <button
              type="button"
              className="person-pill person-pill--all"
              onClick={() => setMemberIds(memberIds.length === members.length ? [] : members.map((m) => m.id))}
            >
              {memberIds.length === members.length ? 'Clear' : 'Everyone'}
            </button>
          </div>
        </div>

        <div className="field">
          <span className="field__label">Type</span>
          <div className="category-grid" role="radiogroup" aria-label="Event type">
            {CATEGORIES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={category === id}
                className={`category ${category === id ? 'is-on' : ''}`}
                onClick={() => setCategory(id)}
              >
                <Icon size={18} aria-hidden />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="field field--inline" htmlFor="event-location">
          <MapPin size={16} aria-hidden />
          <input id="event-location" placeholder="Add a place" value={location} onChange={(e) => setLocation(e.target.value)} />
        </label>
        <label className="field field--inline field--top" htmlFor="event-notes">
          <AlignLeft size={16} aria-hidden />
          <textarea id="event-notes" rows={2} placeholder="Notes for the family" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {!event && connected.length > 0 && (
          <div className="field">
            <span className="field__label">Also add to</span>
            <div className="segmented">
              <button type="button" className={pushTo === null ? 'is-on' : ''} onClick={() => setPushTo(null)}>
                Just this calendar
              </button>
              {connected.map((p) => (
                <button key={p.id} type="button" className={pushTo === p.id ? 'is-on' : ''} onClick={() => setPushTo(p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
