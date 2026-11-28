import { googleProvider } from './google';
import { outlookProvider } from './outlook';
import type { CalendarProvider, Provider } from './types';

export const providers: Record<Provider, CalendarProvider> = {
  google: googleProvider,
  outlook: outlookProvider,
};
export { SyncError } from './types';
export type { Provider, CalendarProvider } from './types';
