import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useInRouterContext } from 'react-router-dom';
import {
  SIDEBAR_STORAGE_KEY,
  SidebarContextInstance,
  type SidebarContextType,
} from './SidebarContext.types';

function readInitialCollapsed(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored === 'collapsed') return true;
      if (stored === 'expanded') return false;
    }
  } catch {
    // LocalStorage unavailable
  }
  if (typeof window !== 'undefined' && typeof window.innerWidth === 'number') {
    return window.innerWidth < 1280;
  }
  return false;
}

const SidebarRouteWatcher: React.FC<{ onRouteChange: () => void }> = ({ onRouteChange }) => {
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      onRouteChange();
    }
  }, [pathname, onRouteChange]);

  return null;
};

export const SidebarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const inRouter = useInRouterContext();

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? 'collapsed' : 'expanded');
        }
      } catch {
        // Ignore storage write failure
      }
      return next;
    });
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const value = useMemo<SidebarContextType>(
    () => ({ collapsed, toggleCollapsed, mobileOpen, setMobileOpen }),
    [collapsed, toggleCollapsed, mobileOpen]
  );

  return (
    <SidebarContextInstance.Provider value={value}>
      {inRouter && <SidebarRouteWatcher onRouteChange={closeMobile} />}
      {children}
    </SidebarContextInstance.Provider>
  );
};

export default SidebarProvider;
