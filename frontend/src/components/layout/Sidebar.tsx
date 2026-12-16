import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogIn,
  LogOut,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/useTheme';
import { useSidebar } from '../../context/useSidebar';
import { Button } from '../ui/Button';
import GameVersionSelector from '../Header/GameVersionSelector';
import VisualQualityToggle from '../Header/VisualQualityToggle';
import type { SelectorPlacement } from '../Header/GameVersionSelector';
import { NAV_ITEMS, isActive } from './nav';

export interface SidebarContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  showBrand?: boolean;
  controlsId?: string;
  gameSelectorPlacement?: SelectorPlacement;
  qualityPlacement?: SelectorPlacement;
}

export const SidebarContent: React.FC<SidebarContentProps> = ({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  showBrand = true,
  controlsId = 'app-sidebar',
  gameSelectorPlacement = 'right-end',
  qualityPlacement = 'right-end',
}) => {
  const { pathname } = useLocation();
  const { isAuthenticated, user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const themeLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  const collapseLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      {(showBrand || onToggleCollapse) && (
        <div
          className={`flex items-center shrink-0 pb-3 border-b border-line ${
            collapsed ? 'flex-col gap-2' : 'justify-between gap-2'
          }`}
        >
          {showBrand && (
            <Link
              to="/"
              onClick={onNavigate}
              aria-label="PokéArchitect home"
              title={collapsed ? 'PokéArchitect' : undefined}
              className="flex items-center gap-2.5 min-w-0 rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <span className="w-9 h-9 rounded-full bg-accent text-accent-ink flex items-center justify-center shrink-0 shadow-[var(--shadow-card)]">
                <Shield size={18} aria-hidden="true" />
              </span>
              {!collapsed && (
                <span className="font-bold text-base tracking-tight text-ink truncate">
                  PokéArchitect
                </span>
              )}
            </Link>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapseLabel}
              aria-expanded={!collapsed}
              aria-controls={controlsId}
              title={collapseLabel}
              className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink-muted hover:text-ink transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen size={18} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={18} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      )}

      <nav aria-label="Main" className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? item.name : undefined}
              title={collapsed ? item.name : undefined}
              className={`flex items-center ${
                collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
              } rounded-[var(--radius-control)] text-sm transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                active
                  ? 'bg-accent text-accent-ink font-semibold shadow-[var(--shadow-card)]'
                  : 'text-ink-muted font-medium hover:bg-panel hover:text-ink'
              }`}
            >
              <Icon size={18} aria-hidden="true" className="shrink-0" />
              {!collapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Middle: Game Version Selector */}
      <div className="pt-3 border-t border-line shrink-0">
        <GameVersionSelector
          placement={gameSelectorPlacement}
          compact={collapsed}
          labelMode="always"
        />
      </div>

      {/* Bottom: Settings & Auth */}
      <div className="pt-3 border-t border-line space-y-2 shrink-0">
        <VisualQualityToggle
          placement={qualityPlacement}
          compact={collapsed}
          labelMode="always"
        />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={collapsed ? themeLabel : undefined}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2'
          } rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink text-xs font-semibold transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface`}
        >
          {theme === 'dark' ? (
            <Sun size={16} aria-hidden="true" className="shrink-0" />
          ) : (
            <Moon size={16} aria-hidden="true" className="shrink-0" />
          )}
          {!collapsed && (
            <span className="truncate">
              {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </span>
          )}
        </button>

        {isAuthenticated ? (
          <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'gap-2'}`}>
            <Link
              to="/profile"
              onClick={onNavigate}
              aria-current={pathname === '/profile' ? 'page' : undefined}
              aria-label={collapsed ? user?.name || 'Trainer profile' : undefined}
              title={collapsed ? user?.name || 'Trainer profile' : undefined}
              className={`flex items-center ${
                collapsed ? 'justify-center p-2 w-full' : 'flex-1 min-w-0 gap-2.5 px-3 py-2'
              } rounded-[var(--radius-control)] border text-xs font-semibold transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                pathname === '/profile'
                  ? 'bg-accent text-accent-ink border-accent'
                  : 'bg-panel hover:bg-card border-line text-ink'
              }`}
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name || 'Trainer avatar'}
                  className="w-6 h-6 rounded-md border border-line object-cover shrink-0"
                />
              ) : (
                <User size={16} aria-hidden="true" className="shrink-0" />
              )}
              {!collapsed && <span className="truncate">{user?.name || 'Profile'}</span>}
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className={`flex items-center justify-center p-2 rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink-muted hover:text-ink transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface shrink-0 ${
                collapsed ? 'w-full' : ''
              }`}
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={login}
            aria-label="Connect trainer account"
            title={collapsed ? 'Connect trainer account' : undefined}
            className={collapsed ? 'w-full px-0 justify-center' : 'w-full justify-center'}
          >
            <LogIn size={16} aria-hidden="true" className="shrink-0" />
            {!collapsed && <span>Connect</span>}
          </Button>
        )}
      </div>
    </div>
  );
};

export const Sidebar: React.FC = () => {
  const { collapsed, toggleCollapsed } = useSidebar();

  return (
    <aside
      id="app-sidebar"
      aria-label="Sidebar"
      className="hidden md:flex flex-col fixed inset-y-0 left-0 z-[45] w-[var(--sidebar-w)] bg-surface border-r border-line p-3 transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-out)] motion-reduce:transition-none"
    >
      <SidebarContent
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        controlsId="app-sidebar"
        gameSelectorPlacement="right-end"
        qualityPlacement="right-end"
      />
    </aside>
  );
};

export default Sidebar;
