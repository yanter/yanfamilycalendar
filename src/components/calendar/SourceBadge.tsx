import type { EventSource } from '../../types';

const LABELS: Record<Exclude<EventSource, 'local'>, string> = { google: 'Google', outlook: 'Outlook' };

export function SourceBadge({ source }: { source: EventSource }) {
  if (source === 'local') return null;
  return <span className={`source-badge source-badge--${source}`}>{LABELS[source]}</span>;
}
