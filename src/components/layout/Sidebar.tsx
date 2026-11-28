import { Cloud } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { config } from '../../config';
import { useCalendar } from '../../context/CalendarContext';
import { providers } from '../../services/sync';
import { Avatar } from '../ui/Avatar';
import { Logo } from './Logo';
import { NAV_ITEMS } from './navItems';

export function Sidebar() {
  const { members, hidden, toggleMember } = useCalendar();
  const connected = Object.values(providers).filter((p) => p.isConnected());

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <Logo />
        <span className="sidebar__name">
          {config.familyName}
          <small>Calendar</small>
        </span>
      </div>

      <nav className="sidebar__nav" aria-label="Main">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav-link">
            <Icon size={18} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>

      <section className="sidebar__section">
        <h3 className="eyebrow">Showing</h3>
        <ul className="member-filter">
          {members.map((m) => {
            const off = hidden.has(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  className={`member-filter__item ${off ? 'is-off' : ''}`}
                  onClick={() => toggleMember(m.id)}
                  aria-pressed={!off}
                >
                  <Avatar member={m} size={28} muted={off} />
                  <span>{m.name}</span>
                  <span className="member-filter__check" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <NavLink to="/settings" className="sync-card">
        <Cloud size={18} aria-hidden />
        <span>
          <strong>{connected.length ? `Synced with ${connected.map((p) => p.label).join(' & ')}` : 'Calendar sync'}</strong>
          <small>{connected.length ? 'Tap to manage' : 'Connect Google or Outlook'}</small>
        </span>
      </NavLink>
    </aside>
  );
}
