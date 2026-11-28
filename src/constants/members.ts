import type { MemberColor } from '../types';

/** Colours map to CSS tokens (--m-<name> and --m-<name>-soft) so they adapt to light and dark themes. */
export const MEMBER_COLORS: { id: MemberColor; label: string }[] = [
  { id: 'rose', label: 'Rose' },
  { id: 'sage', label: 'Sage' },
  { id: 'sky', label: 'Sky' },
  { id: 'lilac', label: 'Lilac' },
  { id: 'sand', label: 'Sand' },
  { id: 'teal', label: 'Teal' },
];

export const MAX_FAMILY_MEMBERS = 5;

export const memberColorVars = (color: MemberColor) => ({
  '--chip': `var(--m-${color})`,
  '--chip-soft': `var(--m-${color}-soft)`,
}) as React.CSSProperties;
