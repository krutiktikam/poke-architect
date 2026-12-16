import { useContext } from 'react';
import { SidebarContextInstance } from './SidebarContext.types';
import type { SidebarContextType } from './SidebarContext.types';

export const useSidebar = (): SidebarContextType => {
  const context = useContext(SidebarContextInstance);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

export default useSidebar;
