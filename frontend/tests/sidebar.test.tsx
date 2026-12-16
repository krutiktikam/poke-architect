import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { axe } from 'jest-axe';
import { ThemeProvider } from '../src/context/ThemeContext';
import { THEME_STORAGE_KEY } from '../src/context/ThemeContext.types';
import { VisualQualityProvider } from '../src/context/VisualQualityContext';
import { VersionProvider } from '../src/context/VersionContext';
import { SidebarProvider } from '../src/context/SidebarContext';
import { SIDEBAR_STORAGE_KEY } from '../src/context/SidebarContext.types';
import * as AuthContextModule from '../src/context/AuthContext';
import { Sidebar } from '../src/components/layout/Sidebar';

const mockLogin = vi.fn();
const mockLogout = vi.fn();

const renderSidebar = (initialEntry = '/builder') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <VisualQualityProvider>
            <VersionProvider>
              <MemoryRouter initialEntries={[initialEntry]}>
                <SidebarProvider>
                  <Sidebar />
                </SidebarProvider>
              </MemoryRouter>
            </VersionProvider>
          </VisualQualityProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
};

describe('Sidebar component', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    });
    vi.restoreAllMocks();
    mockLogin.mockReset();
    mockLogout.mockReset();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      login: mockLogin,
      logout: mockLogout,
      isAuthenticated: false,
      loading: false,
    });
  });

  it('renders <nav aria-label="Main"> with 7 links including Compendium and Pokédex', () => {
    renderSidebar('/pokedex');

    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = Array.from(nav.querySelectorAll('a'));
    expect(links).toHaveLength(7);

    expect(screen.getByRole('link', { name: 'Compendium' })).toHaveAttribute('href', '/compendium');
    const pokedexLink = screen.getByRole('link', { name: 'Pokédex' });
    expect(pokedexLink).toHaveAttribute('href', '/pokedex');
    expect(pokedexLink).toHaveAttribute('aria-current', 'page');
  });

  it('marks Builder active for the "/" root route', () => {
    renderSidebar('/');

    const builderLink = screen.getByRole('link', { name: 'Builder' });
    expect(builderLink).toHaveAttribute('aria-current', 'page');
  });

  it('collapse toggles aria-expanded, persists pa-sidebar, and preserves accessible link names', () => {
    renderSidebar('/builder');

    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBeNull();

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    expect(collapseBtn).toHaveAttribute('aria-controls', 'app-sidebar');

    fireEvent.click(collapseBtn);

    const expandBtn = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('collapsed');

    // Collapsed links still have accessible names
    expect(screen.getByRole('link', { name: 'Builder' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pokédex' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Compendium' })).toBeInTheDocument();
  });

  it('works when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    renderSidebar('/builder');

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(collapseBtn);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('theme button toggles theme and flips aria-label', () => {
    renderSidebar('/builder');

    const toLightBtn = screen.getByRole('button', { name: 'Switch to light theme' });
    fireEvent.click(toLightBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
  });

  it('renders unauthenticated and authenticated auth blocks', () => {
    const { unmount } = renderSidebar('/builder');

    const connectBtn = screen.getByRole('button', { name: 'Connect trainer account' });
    expect(connectBtn).toHaveTextContent('Connect');
    fireEvent.click(connectBtn);
    expect(mockLogin).toHaveBeenCalledTimes(1);
    unmount();

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 1, email: 'ash@kanto.jp', name: 'Ash Ketchum' },
      token: 'jwt-token',
      login: mockLogin,
      logout: mockLogout,
      isAuthenticated: true,
      loading: false,
    });

    renderSidebar('/profile');

    const profileLink = screen.getByRole('link', { name: /Ash Ketchum/i });
    expect(profileLink).toHaveAttribute('href', '/profile');
    expect(profileLink).toHaveAttribute('aria-current', 'page');

    const logoutBtn = screen.getByRole('button', { name: 'Log out' });
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('passes axe accessibility checks expanded and collapsed in both dark and light themes', async () => {
    const { container, unmount } = renderSidebar('/builder');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(await axe(container)).toHaveNoViolations();
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'expanded');
    const lightRender = renderSidebar('/builder');

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(await axe(lightRender.container)).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(await axe(lightRender.container)).toHaveNoViolations();
  });

  it('sets z-[45] on the aside, passes right-end placement and always labels in expanded state', () => {
    renderSidebar('/builder');

    const aside = document.getElementById('app-sidebar') as HTMLElement;
    expect(aside).not.toBeNull();
    expect(aside.className).toContain('z-[45]');

    const versionBtn = screen.getByRole('button', { name: /select game version/i });
    expect(versionBtn).toHaveTextContent('All Games');
    fireEvent.click(versionBtn);
    expect(screen.getByRole('listbox').className).toContain('left-full ml-2 bottom-0');

    const qualityBtn = screen.getByRole('button', { name: /visual quality mode/i });
    expect(qualityBtn).toHaveTextContent('Visual quality');
    fireEvent.click(qualityBtn);
    const qualityMenu = screen.getByText('Visual Quality').parentElement as HTMLElement;
    expect(qualityMenu.className).toContain('left-full ml-2 bottom-0');
  });

  it('passes axe accessibility checks on expanded sidebar with both menus closed', async () => {
    const { container, unmount } = renderSidebar('/builder');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByText('Visual Quality')).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'expanded');
    const lightRender = renderSidebar('/builder');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByText('Visual Quality')).not.toBeInTheDocument();
    expect(await axe(lightRender.container)).toHaveNoViolations();
  });
});
