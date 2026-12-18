import { supabase } from '../../lib/supabase';
import type { CalendarEvent, FamilyMember } from '../../types';
import type { Repository } from './types';

/** Row shapes match supabase/migrations/20261119000000_init.sql */
interface MemberRow {
  id: string;
  family_id: string;
  user_id: string | null;
  name: string;
  color: FamilyMember['color'];
  role: FamilyMember['role'];
  email: string | null;
}
interface EventRow {
  id: string;
  family_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  member_ids: string[];
  category: CalendarEvent['category'];
  location: string | null;
  notes: string | null;
  source: CalendarEvent['source'];
  external_id: string | null;
}

const toMember = (r: MemberRow): FamilyMember => ({
  id: r.id,
  name: r.name,
  color: r.color,
  role: r.role,
  email: r.email,
  userId: r.user_id,
});
const toEvent = (r: EventRow): CalendarEvent => ({
  id: r.id,
  title: r.title,
  start: r.starts_at,
  end: r.ends_at,
  allDay: r.all_day,
  memberIds: r.member_ids ?? [],
  category: r.category,
  location: r.location ?? undefined,
  notes: r.notes ?? undefined,
  source: r.source,
  externalId: r.external_id,
});

function db() {
  if (!supabase) throw new Error('Supabase is not configured. Add your keys to .env.local.');
  return supabase;
}

/** The signed-in user's family. Created on first sign-in by the `ensure_family` database function. */
let familyIdCache: string | null = null;
async function familyId(): Promise<string> {
  if (familyIdCache) return familyIdCache;
  const { data, error } = await db().rpc('ensure_family');
  if (error) throw error;
  familyIdCache = data as string;
  return familyIdCache;
}
export const clearFamilyCache = () => {
  familyIdCache = null;
};

const toEventRow = async (e: CalendarEvent) => ({
  id: e.id,
  family_id: await familyId(),
  title: e.title,
  starts_at: e.start,
  ends_at: e.end,
  all_day: e.allDay,
  member_ids: e.memberIds,
  category: e.category,
  location: e.location ?? null,
  notes: e.notes ?? null,
  source: e.source,
  external_id: e.externalId ?? null,
});

export const supabaseRepository: Repository = {
  async listMembers() {
    const { data, error } = await db()
      .from('family_members')
      .select('*')
      .eq('family_id', await familyId())
      .order('created_at');
    if (error) throw error;
    return (data as MemberRow[]).map(toMember);
  },
  async saveMember(m) {
    const { data, error } = await db()
      .from('family_members')
      .upsert({
        id: m.id,
        family_id: await familyId(),
        name: m.name,
        color: m.color,
        role: m.role,
        email: m.email ?? null,
        user_id: m.userId ?? null,
      })
      .select()
      .single();
    if (error) throw error;
    return toMember(data as MemberRow);
  },
  async deleteMember(id) {
    const { error } = await db().from('family_members').delete().eq('id', id);
    if (error) throw error;
  },
  async listEvents({ from, to }) {
    const { data, error } = await db()
      .from('events')
      .select('*')
      .eq('family_id', await familyId())
      .gte('ends_at', from.toISOString())
      .lte('starts_at', to.toISOString());
    if (error) throw error;
    return (data as EventRow[]).map(toEvent);
  },
  async saveEvent(e) {
    const { data, error } = await db().from('events').upsert(await toEventRow(e)).select().single();
    if (error) throw error;
    return toEvent(data as EventRow);
  },
  async deleteEvent(id) {
    const { error } = await db().from('events').delete().eq('id', id);
    if (error) throw error;
  },
  async upsertExternal(events) {
    if (!events.length) return;
    const rows = await Promise.all(events.map(toEventRow));
    // member_ids is left out for untagged events so assignments made in the app survive a re-sync.
    // Events from a family member's own calendar carry that member and are sent in a second batch
    // (one upsert needs the same columns in every row).
    const strip = (r: (typeof rows)[number], keepMembers: boolean) => {
      const row: Partial<typeof r> = { ...r };
      delete row.id;
      if (!keepMembers) delete row.member_ids;
      return row;
    };
    const tagged = rows.filter((r) => r.member_ids.length).map((r) => strip(r, true));
    const untagged = rows.filter((r) => !r.member_ids.length).map((r) => strip(r, false));
    for (const batch of [tagged, untagged]) {
      if (!batch.length) continue;
      const { error } = await db().from('events').upsert(batch, { onConflict: 'family_id,source,external_id' });
      if (error) throw error;
    }
  },
};
