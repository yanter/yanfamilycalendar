import { memberColorVars } from '../../constants/members';
import type { FamilyMember } from '../../types';

export function Avatar({ member, size = 32, muted = false }: { member: FamilyMember; size?: number; muted?: boolean }) {
  return (
    <span
      className={`avatar ${muted ? 'avatar--muted' : ''}`}
      style={{ ...memberColorVars(member.color), width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden
    >
      {member.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function AvatarStack({ members, max = 3 }: { members: FamilyMember[]; max?: number }) {
  const shown = members.slice(0, max);
  return (
    <span className="avatar-stack" title={members.map((m) => m.name).join(', ')}>
      {shown.map((m) => (
        <Avatar key={m.id} member={m} size={22} />
      ))}
      {members.length > max && <span className="avatar-stack__more">+{members.length - max}</span>}
    </span>
  );
}
