import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  BarChart3,
  Library,
  BookOpen,
  Users,
  Trophy,
  Activity,
} from 'lucide-react';

export interface NavItem {
  name: string;
  path: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { name: 'Builder', path: '/builder', icon: LayoutDashboard },
  { name: 'Analysis', path: '/analysis', icon: BarChart3 },
  { name: 'Pokédex', path: '/pokedex', icon: Library },
  { name: 'Compendium', path: '/compendium', icon: BookOpen },
  { name: 'Community', path: '/community', icon: Users },
  { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
  { name: 'Analytics', path: '/analytics', icon: Activity },
];

export function isActive(pathname: string, item: Pick<NavItem, 'path'>): boolean {
  return pathname === item.path || (item.path === '/builder' && pathname === '/');
}
