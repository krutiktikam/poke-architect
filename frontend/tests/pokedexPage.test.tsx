import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import React from 'react';
import { MotionConfig } from 'framer-motion';
import { http, HttpResponse } from 'msw';
import { axe } from 'jest-axe';
import { server } from './msw/server';
import { ThemeProvider } from '../src/context/ThemeContext';
import { TeamProvider } from '../src/context/TeamContext';
import { TeamContext } from '../src/context/TeamContext.types';
import { THEME_STORAGE_KEY } from '../src/context/ThemeContext.types';
import Pokedex from '../src/pages/Pokedex';
import type { Pokemon } from '../src/types';

function makePokemon(id: number, overrides: Partial<Pokemon> = {}): Pokemon {
  return {
    id,
    name: `mon-${id}`,
    hp: 60,
    attack: 70,
    defense: 65,
    special_attack: 80,
    special_defense: 75,
    speed: 90,
    bst: 440,
    type1: 'electric',
    type2: null,
    sprite_url: `https://example.com/${id}.png`,
    region: 'kanto',
    generation: 1,
    ...overrides,
  };
}

const samplePokemon: Pokemon[] = [
  makePokemon(25, {
    name: 'pikachu',
    hp: 35,
    attack: 55,
    defense: 40,
    special_attack: 50,
    special_defense: 50,
    speed: 90,
    bst: 320,
    type1: 'electric',
  }),
  makePokemon(6, {
    name: 'charizard',
    hp: 78,
    attack: 84,
    defense: 78,
    special_attack: 109,
    special_defense: 85,
    speed: 100,
    bst: 534,
    type1: 'fire',
    type2: 'flying',
  }),
];

describe('Pokedex page', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderPokedex = () =>
    render(
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <TeamProvider>
            <Pokedex />
          </TeamProvider>
        </ThemeProvider>
      </MotionConfig>
    );

  it('renders DexCards with stats and total, and hides limit note when under 100 results', async () => {
    server.use(
      http.get('*/api/pokemon', () => HttpResponse.json(samplePokemon))
    );

    renderPokedex();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'charizard' })).toBeInTheDocument();
    });

    expect(screen.getByText('320')).toBeInTheDocument();
    expect(screen.getByText('534')).toBeInTheDocument();
    expect(screen.getAllByRole('meter', { name: 'HP' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(screen.getByText('Page 1')).toBeInTheDocument();
  });

  it('changing the type filter issues a debounced request with type param', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const seenTypes: Array<string | null> = [];

    server.use(
      http.get('*/api/pokemon', ({ request }) => {
        const url = new URL(request.url);
        const typeParam = url.searchParams.get('type');
        seenTypes.push(typeParam);
        if (typeParam === 'fire') {
          return HttpResponse.json([samplePokemon[1]]);
        }
        return HttpResponse.json(samplePokemon);
      })
    );

    renderPokedex();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
    });

    const typeSelect = screen.getByRole('combobox', { name: /filter by pokémon type/i });
    fireEvent.change(typeSelect, { target: { value: 'fire' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(seenTypes).toContain('fire');
      expect(screen.getByRole('heading', { name: 'charizard' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'pikachu' })).not.toBeInTheDocument();
    });
  });

  it('clicking "Add to team" calls addToTeam once and added cards show "In team" disabled', async () => {
    server.use(
      http.get('*/api/pokemon', () => HttpResponse.json(samplePokemon))
    );

    const addSpy = vi.fn();
    const Wrapper: React.FC = () => {
      const [team, setTeam] = React.useState<Pokemon[]>([]);
      return (
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            <TeamContext.Provider
              value={{
                team,
                addToTeam: (p) => {
                  addSpy(p);
                  setTeam((prev) => [...prev, p]);
                },
                removeFromTeam: vi.fn(),
                replaceInTeam: vi.fn(),
                clearTeam: vi.fn(),
                loadTeam: vi.fn(),
                targetGen: 9,
                setTargetGen: vi.fn(),
                updateTeamMember: vi.fn(),
              }}
            >
              <Pokedex />
            </TeamContext.Provider>
          </ThemeProvider>
        </MotionConfig>
      );
    };

    render(<Wrapper />);

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /add to team/i })).toHaveLength(2);
    });

    const addButtons = screen.getAllByRole('button', { name: /add to team/i });
    fireEvent.click(addButtons[0]);

    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(addSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 25, name: 'pikachu' }));

    const inTeamBtn = screen.getByRole('button', { name: /in team/i });
    expect(inTeamBtn).toBeDisabled();
  });

  it('paginates with X-Total-Count: Next requests skip=60 and pager text uses header total', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const seenSkips: Array<string | null> = [];

    server.use(
      http.get('*/api/pokemon', ({ request }) => {
        const url = new URL(request.url);
        const skip = url.searchParams.get('skip');
        const limit = Number(url.searchParams.get('limit') ?? '60');
        seenSkips.push(skip);
        const skipNum = Number(skip ?? '0');
        const totalCount = 125;
        const count = Math.max(0, Math.min(limit, totalCount - skipNum));
        const rows = Array.from({ length: count }, (_, i) => makePokemon(skipNum + i + 1));
        return HttpResponse.json(rows, {
          headers: { 'X-Total-Count': String(totalCount) },
        });
      })
    );

    renderPokedex();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(screen.getByText('Showing 1-60 of 125')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    const nextBtn = screen.getByRole('button', { name: 'Next page' });
    expect(nextBtn).not.toBeDisabled();

    fireEvent.click(nextBtn);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(seenSkips).toContain('60');
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
      expect(screen.getByText('Showing 61-120 of 125')).toBeInTheDocument();
    });
  });

  it('resets page to 1 when search, type, or generation filter changes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const seenRequests: Array<{ skip: string | null; type: string | null; gen: string | null; search: string | null }> = [];

    server.use(
      http.get('*/api/pokemon', ({ request }) => {
        const url = new URL(request.url);
        const skip = url.searchParams.get('skip');
        const type = url.searchParams.get('type');
        const gen = url.searchParams.get('generation');
        const search = url.searchParams.get('search');
        seenRequests.push({ skip, type, gen, search });
        const skipNum = Number(skip ?? '0');
        const rows = Array.from({ length: 60 }, (_, i) => makePokemon(skipNum + i + 1));
        return HttpResponse.json(rows, {
          headers: { 'X-Total-Count': '180' },
        });
      })
    );

    renderPokedex();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    });

    // Type filter resets page
    fireEvent.change(screen.getByRole('combobox', { name: /filter by pokémon type/i }), {
      target: { value: 'fire' },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(seenRequests).toContainEqual({ skip: '0', type: 'fire', gen: null, search: null });
    });

    // Advance to page 2 again, then verify generation filter resets page
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole('combobox', { name: /filter by generation/i }), {
      target: { value: '2' },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(seenRequests).toContainEqual({ skip: '0', type: 'fire', gen: '2', search: null });
    });

    // Advance to page 2 again, then verify search resets page
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole('textbox', { name: /search pokémon by name/i }), {
      target: { value: 'pika' },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });
    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(seenRequests).toContainEqual({ skip: '0', type: 'fire', gen: '2', search: 'pika' });
    });
  });

  it('works cleanly when X-Total-Count header is absent', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fullPage = Array.from({ length: 60 }, (_, i) => makePokemon(i + 1));

    server.use(
      http.get('*/api/pokemon', ({ request }) => {
        const url = new URL(request.url);
        const skip = Number(url.searchParams.get('skip') ?? '0');
        return HttpResponse.json(skip === 0 ? fullPage : [makePokemon(61)]);
      })
    );

    renderPokedex();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByText('Page 1')).toBeInTheDocument();
    });
    expect(screen.queryByText(/ of /i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Showing /i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByText('Page 2')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('renders empty state and Clear filters resets all three filters', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let returnEmpty = true;

    server.use(
      http.get('*/api/pokemon', () =>
        HttpResponse.json(returnEmpty ? [] : samplePokemon)
      )
    );

    renderPokedex();

    const searchInput = screen.getByRole('textbox', { name: /search pokémon by name/i }) as HTMLInputElement;
    const typeSelect = screen.getByRole('combobox', { name: /filter by pokémon type/i }) as HTMLSelectElement;
    const genSelect = screen.getByRole('combobox', { name: /filter by generation/i }) as HTMLSelectElement;

    fireEvent.change(searchInput, { target: { value: 'missingno' } });
    fireEvent.change(typeSelect, { target: { value: 'fire' } });
    fireEvent.change(genSelect, { target: { value: '1' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByText('No Pokémon match these filters.')).toBeInTheDocument();
    });

    returnEmpty = false;
    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(searchInput.value).toBe('');
    expect(typeSelect.value).toBe('');
    expect(genSelect.value).toBe('');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(550);
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
    });
  });

  it('passes axe accessibility checks in both dark and light themes', async () => {
    server.use(
      http.get('*/api/pokemon', () => HttpResponse.json(samplePokemon))
    );

    const { container, unmount } = renderPokedex();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
    });
    expect(document.documentElement.dataset.theme).toBe('dark');
    const darkResults = await axe(container);
    expect(darkResults).toHaveNoViolations();
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const lightRender = renderPokedex();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
    });
    expect(document.documentElement.dataset.theme).toBe('light');
    const lightResults = await axe(lightRender.container);
    expect(lightResults).toHaveNoViolations();
  });

  it('shows error panel on failed request, hides empty state, and recovers on Try again', async () => {
    let shouldFail = true;
    server.use(
      http.get('*/api/pokemon', () => {
        if (shouldFail) {
          return HttpResponse.json({ detail: 'Server error' }, { status: 500 });
        }
        return HttpResponse.json(samplePokemon);
      })
    );

    renderPokedex();

    await waitFor(
      () => {
        expect(
          screen.getByText("Couldn't load Pokémon. Check your connection and try again.")
        ).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(screen.queryByText('No Pokémon match these filters.')).not.toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'pikachu' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'charizard' })).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(
      screen.queryByText("Couldn't load Pokémon. Check your connection and try again.")
    ).not.toBeInTheDocument();
  });

  it('shows empty state for a successful empty response and not error text', async () => {
    server.use(
      http.get('*/api/pokemon', () => HttpResponse.json([]))
    );

    renderPokedex();

    await waitFor(
      () => {
        expect(screen.getByText('No Pokémon match these filters.')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(
      screen.queryByText("Couldn't load Pokémon. Check your connection and try again.")
    ).not.toBeInTheDocument();
  });

  it('passes axe accessibility checks for the error state in both dark and light themes', async () => {
    server.use(
      http.get('*/api/pokemon', () =>
        HttpResponse.json({ detail: 'Server error' }, { status: 500 })
      )
    );

    const { container, unmount } = renderPokedex();

    await waitFor(
      () => {
        expect(
          screen.getByText("Couldn't load Pokémon. Check your connection and try again.")
        ).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(document.documentElement.dataset.theme).toBe('dark');
    const darkResults = await axe(container);
    expect(darkResults).toHaveNoViolations();
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const lightRender = renderPokedex();
    await waitFor(
      () => {
        expect(
          screen.getByText("Couldn't load Pokémon. Check your connection and try again.")
        ).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(document.documentElement.dataset.theme).toBe('light');
    const lightResults = await axe(lightRender.container);
    expect(lightResults).toHaveNoViolations();
  });
});
