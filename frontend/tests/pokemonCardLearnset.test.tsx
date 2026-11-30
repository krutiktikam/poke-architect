import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from './msw/server';
import { VersionProvider } from '../src/context/VersionContext';
import { VERSION_STORAGE_KEY } from '../src/context/VersionContext.types';
import { useVersion } from '../src/context/useVersion';
import PokemonCard from '../src/components/PokemonCard';
import type { Pokemon } from '../src/types';

const mockPokemon: Pokemon = {
  id: 25,
  name: 'Pikachu',
  type1: 'electric',
  type2: null,
  hp: 35,
  attack: 55,
  defense: 40,
  special_attack: 50,
  special_defense: 50,
  speed: 90,
  bst: 320,
  sprite_url: 'https://example.com/25.png',
  region: 'kanto',
  generation: 1,
};

const mockGlobalMoves = [
  { id: 1, name: 'pound' },
  { id: 38, name: 'double-edge' },
  { id: 85, name: 'thunderbolt' },
  { id: 86, name: 'thunder-wave' },
  { id: 98, name: 'quick-attack' },
  { id: 999, name: 'will-o-wisp' },
];

const mockLearnsetResponse = {
  pokemon_id: 25,
  version_group: { id: 1, identifier: 'red-blue', generation_id: 1 },
  total: 4,
  moves: [
    {
      move: {
        id: 98,
        name: 'quick-attack',
        type: 'normal',
        power: 40,
        accuracy: 100,
        pp: 30,
        priority: 1,
        damage_class: 'physical',
        effect_chance: null,
      },
      method: 'level-up',
      level: 16,
      order: 1,
    },
    {
      move: {
        id: 86,
        name: 'thunder-wave',
        type: 'electric',
        power: null,
        accuracy: 90,
        pp: 20,
        priority: 0,
        damage_class: 'status',
        effect_chance: null,
      },
      method: 'level-up',
      level: 9,
      order: 2,
    },
    {
      move: {
        id: 85,
        name: 'thunderbolt',
        type: 'electric',
        power: 90,
        accuracy: 100,
        pp: 15,
        priority: 0,
        damage_class: 'special',
        effect_chance: 10,
      },
      method: 'machine',
      level: 0,
      order: 3,
    },
    {
      move: {
        id: 38,
        name: 'double-edge',
        type: 'normal',
        power: 120,
        accuracy: 100,
        pp: 15,
        priority: 0,
        damage_class: 'physical',
        effect_chance: null,
      },
      method: 'egg',
      level: 0,
      order: 4,
    },
  ],
};

const GameSwitcherHelper = () => {
  const { setSelectedVersionId } = useVersion();
  return (
    <button type="button" onClick={() => setSelectedVersionId(1)}>
      Switch to Red
    </button>
  );
};

describe('PokemonCard game-aware move picker', () => {
  let queryClient: QueryClient;
  let learnsetRequestCount: number;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.clear();
    learnsetRequestCount = 0;

    server.use(
      http.get('*/api/moves', () => HttpResponse.json(mockGlobalMoves)),
      http.get('*/api/abilities', () => HttpResponse.json([{ id: 1, name: 'Static' }])),
      http.get('*/api/natures', () => HttpResponse.json([{ id: 1, name: 'Hardy' }])),
      http.get('*/api/items', () => HttpResponse.json([{ id: 1, name: 'Light Ball' }])),
      http.get('*/api/pokemon/25/moves', ({ request }) => {
        learnsetRequestCount += 1;
        const url = new URL(request.url);
        if (url.searchParams.get('version_group') === 'red-blue') {
          return HttpResponse.json(mockLearnsetResponse);
        }
        return HttpResponse.json({
          pokemon_id: 25,
          version_group: { id: 0, identifier: 'none', generation_id: 1 },
          total: 0,
          moves: [],
        });
      })
    );
  });

  const renderCard = (extra?: React.ReactNode) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <VersionProvider>
          {extra}
          <PokemonCard pokemon={mockPokemon} onAdd={() => {}} isAdded={false} />
        </VersionProvider>
      </QueryClientProvider>
    );
  };

  it('(a) configuring + game selected -> options come from mocked learnset and are grouped by method', async () => {
    localStorage.setItem(VERSION_STORAGE_KEY, '1');

    renderCard();

    fireEvent.click(screen.getByRole('button', { name: /configure loadout/i }));

    await waitFor(() => {
      expect(screen.getByText('Loadout Config')).toBeInTheDocument();
      expect(document.querySelector('optgroup[label="Level-up"]')).toBeInTheDocument();
      expect(document.querySelector('optgroup[label="Machine"]')).toBeInTheDocument();
      expect(document.querySelector('optgroup[label="Egg"]')).toBeInTheDocument();
    });

    expect(screen.getAllByText(/Lv 9 thunder wave/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/Lv 16 quick attack/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText('thunderbolt')[0]).toBeInTheDocument();
    expect(screen.getAllByText('double edge')[0]).toBeInTheDocument();
    expect(screen.queryByText('will o wisp')).not.toBeInTheDocument();
  });

  it('(b) non-configuring card makes no request to /api/pokemon/{id}/moves even with a game selected', async () => {
    localStorage.setItem(VERSION_STORAGE_KEY, '1');

    renderCard();

    // Wait for VersionProvider to resolve /api/versions so selectedVersion is populated
    await waitFor(() => {
      expect(screen.getByText('Pikachu')).toBeInTheDocument();
    });
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(learnsetRequestCount).toBe(0);
  });

  it('(c) already-selected illegal move shows "⚠ ... not learnable" label without clearing when switching games', async () => {
    localStorage.clear();

    renderCard(<GameSwitcherHelper />);

    fireEvent.click(screen.getByRole('button', { name: /configure loadout/i }));

    await waitFor(() => {
      expect(screen.getAllByText('will o wisp')[0]).toBeInTheDocument();
    });

    // Select move 999 (will-o-wisp) in Move Slot 1 while All Games is active
    const slot1 = screen
      .getAllByRole('combobox')
      .find((el) => Array.from((el as HTMLSelectElement).options).some((o) => o.text.includes('-- Move Slot 1 --'))) as HTMLSelectElement;
    expect(slot1).toBeDefined();
    fireEvent.change(slot1, { target: { value: '999' } });
    expect(slot1.value).toBe('999');

    // Switch game to Red
    fireEvent.click(screen.getByRole('button', { name: 'Switch to Red' }));

    await waitFor(() => {
      expect(screen.getByText(/⚠ will o wisp \(not learnable in Red\)/i)).toBeInTheDocument();
    });
    expect(slot1.value).toBe('999');
  });

  it('(d) no game selected -> global list and header hint', async () => {
    localStorage.clear();

    renderCard();

    fireEvent.click(screen.getByRole('button', { name: /configure loadout/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Select a game in the header to see only learnable moves')
      ).toBeInTheDocument();
      expect(screen.getAllByText('will o wisp')[0]).toBeInTheDocument();
      expect(screen.getAllByText('thunderbolt')[0]).toBeInTheDocument();
    });
    expect(document.querySelector('optgroup')).toBeNull();
  });

  it('(e1) empty learnset -> falls back to global list with hint', async () => {
    localStorage.setItem(VERSION_STORAGE_KEY, '1');

    server.use(
      http.get('*/api/pokemon/25/moves', () =>
        HttpResponse.json({
          pokemon_id: 25,
          version_group: { id: 1, identifier: 'red-blue', generation_id: 1 },
          total: 0,
          moves: [],
        })
      )
    );

    renderCard();

    fireEvent.click(screen.getByRole('button', { name: /configure loadout/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/No learnset available for Red\. Showing all moves/i)
      ).toBeInTheDocument();
      expect(screen.getAllByText('will o wisp')[0]).toBeInTheDocument();
    });
    expect(document.querySelector('optgroup')).toBeNull();
  });

  it('(e2) failed learnset -> falls back to global list with hint', async () => {
    localStorage.setItem(VERSION_STORAGE_KEY, '1');

    server.use(
      http.get('*/api/pokemon/25/moves', () => new HttpResponse(null, { status: 500 }))
    );

    renderCard();

    fireEvent.click(screen.getByRole('button', { name: /configure loadout/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Could not load learnset for Red\. Showing all moves/i)
      ).toBeInTheDocument();
      expect(screen.getAllByText('will o wisp')[0]).toBeInTheDocument();
    });
    expect(document.querySelector('optgroup')).toBeNull();
  });
});
