import { Crown, Pencil, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '../components/ui/Avatar';
import { Button, IconButton } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { MAX_FAMILY_MEMBERS, MEMBER_COLORS, memberColorVars } from '../constants/members';
import { useCalendar } from '../context/CalendarContext';
import { useToast } from '../context/ToastContext';
import { uid } from '../lib/storage';
import type { FamilyMember, MemberRole } from '../types';

const ROLES: { id: MemberRole; label: string }[] = [
  { id: 'parent', label: 'Parent' },
  { id: 'child', label: 'Child' },
  { id: 'other', label: 'Other' },
];

export function FamilyPage() {
  const { members, events, saveMember, deleteMember } = useCalendar();
  const toast = useToast();
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const full = members.length >= MAX_FAMILY_MEMBERS;
  const used = new Set(members.map((m) => m.color));

  const startNew = () =>
    setEditing({
      id: uid(),
      name: '',
      role: 'child',
      color: MEMBER_COLORS.find((c) => !used.has(c.id))?.id ?? 'teal',
    });

  return (
    <div className="page">
      <header className="page__header page__header--row">
        <div>
          <p className="eyebrow">
            {members.length} of {MAX_FAMILY_MEMBERS} people
          </p>
          <h1>Family</h1>
        </div>
        <Button variant="primary" icon={UserPlus} onClick={startNew} disabled={full}>
          Add person
        </Button>
      </header>

      <div className="family-grid">
        {members.map((m) => {
          const count = events.filter((e) => e.memberIds.includes(m.id)).length;
          return (
            <article key={m.id} className="person-card" style={memberColorVars(m.color)}>
              <Avatar member={m} size={56} />
              <div className="person-card__text">
                <h2>
                  {m.name}
                  {m.role === 'parent' && <Crown size={14} aria-label="Parent" />}
                </h2>
                <p className="muted">
                  {ROLES.find((r) => r.id === m.role)?.label} · {count} {count === 1 ? 'plan' : 'plans'} this month
                </p>
                {m.email && <p className="muted small">{m.email}</p>}
              </div>
              <div className="person-card__actions">
                {confirmId === m.id ? (
                  <span className="confirm-delete">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        await deleteMember(m.id);
                        setConfirmId(null);
                        toast(`${m.name} removed`);
                      }}
                    >
                      Remove
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>
                      Keep
                    </Button>
                  </span>
                ) : (
                  <>
                    <IconButton icon={Pencil} label={`Edit ${m.name}`} onClick={() => setEditing(m)} />
                    <IconButton icon={Trash2} label={`Remove ${m.name}`} onClick={() => setConfirmId(m.id)} />
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {full && <p className="muted small">The calendar is set up for a family of five. Remove someone to add another person.</p>}

      {editing && (
        <MemberEditor
          member={editing}
          isNew={!members.some((m) => m.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={async (m) => {
            await saveMember(m);
            toast('Family updated');
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function MemberEditor({
  member,
  isNew,
  onClose,
  onSave,
}: {
  member: FamilyMember;
  isNew: boolean;
  onClose(): void;
  onSave(m: FamilyMember): Promise<void>;
}) {
  const [draft, setDraft] = useState(member);
  const [error, setError] = useState('');
  const save = () => {
    if (!draft.name.trim()) return setError('Add a name.');
    void onSave({ ...draft, name: draft.name.trim(), email: draft.email?.trim() || null });
  };
  return (
    <Modal
      open
      title={isNew ? 'Add a family member' : `Edit ${member.name}`}
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            {isNew ? 'Add person' : 'Save'}
          </Button>
        </>
      }
    >
      <form
        className="event-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="member-preview">
          <Avatar member={{ ...draft, name: draft.name || '?' }} size={64} />
        </div>
        <label className="field">
          <span className="field__label">Name</span>
          <input id="member-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <div className="field">
          <span className="field__label">Colour</span>
          <div className="swatches" role="radiogroup" aria-label="Colour">
            {MEMBER_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={draft.color === c.id}
                aria-label={c.label}
                className={`swatch ${draft.color === c.id ? 'is-on' : ''}`}
                style={memberColorVars(c.id)}
                onClick={() => setDraft({ ...draft, color: c.id })}
              />
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field__label">Role</span>
          <div className="segmented">
            {ROLES.map((r) => (
              <button key={r.id} type="button" className={draft.role === r.id ? 'is-on' : ''} onClick={() => setDraft({ ...draft, role: r.id })}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span className="field__label">Email for sign-in (optional)</span>
          <input
            id="member-email"
            type="email"
            placeholder="So they can log in on their own phone"
            value={draft.email ?? ''}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
