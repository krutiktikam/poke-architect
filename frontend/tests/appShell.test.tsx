import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from './msw/server';
import { ThemeProvider } from '../src/context/ThemeContext';
import { VisualQualityProvider } from '../src/context/VisualQualityContext';
import { VersionProvider } from '../src/context/VersionContext';
import { AuthProvider } from '../src/context/AuthContext';
import { TeamProvider } from '../src/context/TeamContext';
import { SidebarProvider } from '../src/context/SidebarContext';
import { AppContent } from '../src/App';

describe('App shell skip link and landmark', () => {
  beforeEach(() => {
    localStorage.clear();
    server.use(
      http.get('*/api/pokemon', () => HttpResponse.json([])),
      http.get('*/api/meta/data-version', () =>
        HttpResponse.json({ data_version: '1.0.0', pokemon_count: 0 })
      )
    );
  });

  it('renders skip link as the first focusable element targeting #main-content', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { container } = render(
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <VisualQualityProvider>
            <QueryClientProvider client={queryClient}>
              <VersionProvider>
                <AuthProvider>
                  <TeamProvider>
                    <MemoryRouter initialEntries={['/']}>
                      <SidebarProvider>
                        <AppContent />
                      </SidebarProvider>
                    </MemoryRouter>
                  </TeamProvider>
                </AuthProvider>
              </VersionProvider>
            </QueryClientProvider>
          </VisualQualityProvider>
        </ThemeProvider>
      </MotionConfig>
    );

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#main-content');

    const focusables = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    expect(focusables.length).toBeGreaterThan(0);
    expect(focusables[0]).toBe(skipLink);

    const mainContent = document.getElementById('main-content');
    expect(mainContent).not.toBeNull();
    expect(mainContent?.tagName.toLowerCase()).toBe('main');
  });
});
