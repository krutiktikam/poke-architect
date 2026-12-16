import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Shield } from 'lucide-react';
import { useSidebar } from '../../context/useSidebar';
import { Drawer } from '../ui/Drawer';
import GameVersionSelector from '../Header/GameVersionSelector';
import { SidebarContent } from './Sidebar';

export const MobileTopBar: React.FC = () => {
  const { mobileOpen, setMobileOpen } = useSidebar();

  return (
    <>
      <header className="md:hidden sticky top-0 z-40 h-14 bg-surface border-b border-line px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface shrink-0"
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <Link
            to="/"
            aria-label="PokéArchitect home"
            className="flex items-center gap-2 min-w-0 rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <span className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center shrink-0">
              <Shield size={16} aria-hidden="true" />
            </span>
            <span className="font-bold text-sm tracking-tight text-ink truncate">
              PokéArchitect
            </span>
          </Link>
        </div>

        <GameVersionSelector placement="bottom-end" />
      </header>

      <Drawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        id="mobile-nav-drawer"
        title="Navigation"
      >
        <SidebarContent
          collapsed={false}
          onNavigate={() => setMobileOpen(false)}
          showBrand={false}
          gameSelectorPlacement="bottom-start"
          qualityPlacement="bottom-start"
        />
      </Drawer>
    </>
  );
};

export default MobileTopBar;
