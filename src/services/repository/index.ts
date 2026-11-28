import { isSupabaseConfigured } from '../../config';
import { localRepository } from './localRepository';
import { supabaseRepository } from './supabaseRepository';

export const repository = isSupabaseConfigured ? supabaseRepository : localRepository;
export type { Repository } from './types';
export { resetLocalData } from './localRepository';
