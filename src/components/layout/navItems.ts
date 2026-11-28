import { CalendarDays, ListTodo, Settings, Users, type LucideIcon } from 'lucide-react';

export const NAV_ITEMS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Calendar', icon: CalendarDays },
  { to: '/agenda', label: 'Agenda', icon: ListTodo },
  { to: '/family', label: 'Family', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];
