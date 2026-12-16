import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VersionProvider } from '../src/context/VersionContext';
import { VisualQualityProvider } from '../src/context/VisualQualityContext';
import { GameVersionSelector } from '../src/components/Header/GameVersionSelector';
import { VisualQualityToggle } from '../src/components/Header/VisualQualityToggle';

describe('Selector placement and compact props', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.clear();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <VisualQualityProvider>
        <VersionProvider>{children}</VersionProvider>
      </VisualQualityProvider>
    </QueryClientProvider>
  );

  it('GameVersionSelector keeps original menu position classes by default and supports placement variants', () => {
    const { rerender } = render(<GameVersionSelector />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /select game version/i }));
    const listboxDefault = screen.getByRole('listbox');
    expect(listboxDefault.className).toContain('right-0');
    expect(listboxDefault.className).toContain('mt-2');

    rerender(<GameVersionSelector placement="right-start" />);
    expect(screen.getByRole('listbox').className).toContain('left-full ml-2 top-0');

    rerender(<GameVersionSelector placement="right-end" />);
    expect(screen.getByRole('listbox').className).toContain('left-full ml-2 bottom-0');

    rerender(<GameVersionSelector placement="bottom-start" />);
    expect(screen.getByRole('listbox').className).toContain('left-0 mt-2');
  });

  it('VisualQualityToggle keeps original menu position classes by default and supports placement variants', () => {
    const { rerender } = render(<VisualQualityToggle />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /visual quality mode/i }));

    const getMenu = () => screen.getByText('Visual Quality').parentElement as HTMLElement;
    expect(getMenu().className).toContain('right-0');
    expect(getMenu().className).toContain('mt-2');

    rerender(<VisualQualityToggle placement="right-start" />);
    expect(getMenu().className).toContain('left-full ml-2 top-0');

    rerender(<VisualQualityToggle placement="right-end" />);
    expect(getMenu().className).toContain('left-full ml-2 bottom-0');

    rerender(<VisualQualityToggle placement="bottom-start" />);
    expect(getMenu().className).toContain('left-0 mt-2');
  });

  it('compact renders icon-only triggers while preserving aria-label', () => {
    render(
      <>
        <GameVersionSelector compact />
        <VisualQualityToggle compact />
      </>,
      { wrapper }
    );

    const versionBtn = screen.getByRole('button', { name: /select game version: all games/i });
    expect(versionBtn).toBeInTheDocument();
    expect(versionBtn.textContent?.trim()).toBe('');

    const qualityBtn = screen.getByRole('button', { name: /visual quality mode:/i });
    expect(qualityBtn).toBeInTheDocument();
    expect(qualityBtn.textContent?.trim()).toBe('');
  });

  it('compact wins over labelMode="always" and preserves aria-labels', () => {
    render(
      <>
        <GameVersionSelector compact labelMode="always" />
        <VisualQualityToggle compact labelMode="always" />
      </>,
      { wrapper }
    );

    const versionBtn = screen.getByRole('button', { name: /select game version: all games/i });
    expect(versionBtn.textContent?.trim()).toBe('');

    const qualityBtn = screen.getByRole('button', { name: /visual quality mode:/i });
    expect(qualityBtn.textContent?.trim()).toBe('');
  });

  it('labelMode="always" shows full labels without responsive hiding or abbreviation, and default stays responsive', () => {
    const { rerender } = render(
      <>
        <GameVersionSelector />
        <VisualQualityToggle />
      </>,
      { wrapper }
    );

    const defaultVersionBtn = screen.getByRole('button', { name: /select game version/i });
    expect(defaultVersionBtn.querySelector('.hidden.sm\\:inline')).not.toBeNull();
    expect(defaultVersionBtn.querySelector('.sm\\:hidden')).not.toBeNull();

    const defaultQualityBtn = screen.getByRole('button', { name: /visual quality mode/i });
    expect(defaultQualityBtn.querySelector('.hidden.md\\:inline')).not.toBeNull();
    expect(defaultQualityBtn).not.toHaveTextContent(/Visual quality/i);

    rerender(
      <>
        <GameVersionSelector labelMode="always" />
        <VisualQualityToggle labelMode="always" />
      </>
    );

    const alwaysVersionBtn = screen.getByRole('button', { name: /select game version/i });
    expect(alwaysVersionBtn.querySelector('.hidden.sm\\:inline')).toBeNull();
    expect(alwaysVersionBtn.querySelector('.sm\\:hidden')).toBeNull();
    expect(alwaysVersionBtn).toHaveTextContent('All Games');

    const alwaysQualityBtn = screen.getByRole('button', { name: /visual quality mode: auto/i });
    expect(alwaysQualityBtn.querySelector('.hidden.md\\:inline')).toBeNull();
    expect(alwaysQualityBtn).toHaveTextContent('Visual quality');
    expect(alwaysQualityBtn).toHaveTextContent(/Auto \((high|low)\)/);
  });

  it('applies viewport-clamped max-height and overflow-y-auto on both menus', () => {
    render(
      <>
        <GameVersionSelector />
        <VisualQualityToggle />
      </>,
      { wrapper }
    );

    fireEvent.click(screen.getByRole('button', { name: /select game version/i }));
    const listbox = screen.getByRole('listbox');
    expect(listbox.className).toContain('max-h-[min(24rem,calc(100dvh-2rem))]');
    expect(listbox.className).toContain('overflow-y-auto');

    fireEvent.click(screen.getByRole('button', { name: /visual quality mode/i }));
    const qualityMenu = screen.getByText('Visual Quality').parentElement as HTMLElement;
    expect(qualityMenu.className).toContain('max-h-[calc(100dvh-2rem)]');
    expect(qualityMenu.className).toContain('overflow-y-auto');
  });
});
