import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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
import * as AuthContextModule from '../src/context/AuthContext';
import { MobileTopBar } from '../src/components/layout/MobileTopBar';
import { clearActiveBackHandlers } from '../src/hooks/useBackToClose';

const renderMobileTopBar = (initialEntry = '/') => {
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
                  <MobileTopBar />
                </SidebarProvider>
              </MemoryRouter>
            </VersionProvider>
          </VisualQualityProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
};

describe('MobileTopBar & Drawer navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    clearActiveBackHandlers();
    delete document.documentElement.dataset.theme;
    vi.restoreAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
      loading: false,
    });
  });

  it('hamburger opens the drawer containing nav and marks Builder active on "/"', () => {
    renderMobileTopBar('/');

    const menuBtn = screen.getByRole('button', { name: 'Open navigation menu' });
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(menuBtn);

    expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();

    const builderLink = screen.getByRole('link', { name: 'Builder' });
    expect(builderLink).toHaveAttribute('aria-current', 'page');
  });

  it('closes drawer on Escape key press and on link click', async () => {
    renderMobileTopBar('/');

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Pokédex' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('passes axe accessibility checks when open drawer is rendered in both themes', async () => {
    const { baseElement, unmount } = renderMobileTopBar('/');
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(await axe(baseElement)).toHaveNoViolations();
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const lightRender = renderMobileTopBar('/');
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(await axe(lightRender.baseElement)).toHaveNoViolations();
  });
});
