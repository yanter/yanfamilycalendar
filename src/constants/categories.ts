import {
  Briefcase,
  Cake,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  PartyPopper,
  Plane,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import type { EventCategory } from '../types';

export const CATEGORIES: { id: EventCategory; label: string; icon: LucideIcon }[] = [
  { id: 'general', label: 'General', icon: Sparkles },
  { id: 'school', label: 'School', icon: GraduationCap },
  { id: 'work', label: 'Work', icon: Briefcase },
  { id: 'sport', label: 'Sport', icon: Dumbbell },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'social', label: 'Social', icon: PartyPopper },
  { id: 'meal', label: 'Meals', icon: UtensilsCrossed },
  { id: 'travel', label: 'Travel', icon: Plane },
  { id: 'birthday', label: 'Birthday', icon: Cake },
];

export const categoryIcon = (id: EventCategory): LucideIcon =>
  CATEGORIES.find((c) => c.id === id)?.icon ?? Sparkles;
