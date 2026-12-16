import { createContext } from 'react';

export type SidebarState = 'expanded' | 'collapsed';

export interface SidebarContextType {
  collapsed: boolean;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const SIDEBAR_STORAGE_KEY = 'pa-sidebar';

export const SidebarContextInstance = createContext<SidebarContextType | undefined>(undefined);
