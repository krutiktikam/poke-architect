import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Filter, Loader2 } from 'lucide-react';
import { useTeam } from '../context/useTeam';
import type { Pokemon } from '../types';
import { API_BASE_URL } from '../config';
import { Button } from '../components/ui/Button';
import { DexCard } from '../components/ui/DexCard';
import { SearchField } from '../components/ui/SearchField';
import { SelectField } from '../components/ui/SelectField';
import { POKEMON_TYPES } from '../design/typeStyles';

const RESULT_LIMIT = 100;

const Pokedex = () => {
  const { addToTeam, team } = useTeam();
  const [pokemonList, setPokemonList] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedGen, setSelectedGen] = useState<string>('');

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPokemon();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, selectedType, selectedGen]);

  const fetchPokemon = async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await axios.get(`${API_BASE_URL}/pokemon`, {
        params: {
          search: searchTerm || undefined,
          type: selectedType || undefined,
          generation: selectedGen || undefined,
          limit: RESULT_LIMIT, // Pokedex shows more at once or uses pagination
        },
      });
      setPokemonList(response.data);
    } catch (error) {
      console.error('Error fetching pokemon:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPokemon();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedType('');
    setSelectedGen('');
  };

  const typeOptions = POKEMON_TYPES.map((t) => ({
    value: t,
    label: t.charAt(0).toUpperCase() + t.slice(1),
  }));

  const generations = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const generationOptions = generations.map((g) => ({
    value: String(g),
    label: `Gen ${g}`,
  }));

  return (
    <div className="container mx-auto px-4 pt-8 pb-[calc(8rem+env(safe-area-inset-bottom))]">
      <div className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight mb-2">
          The Grand PokéDex
        </h1>
        <p className="text-ink-muted text-sm sm:text-base">
          Browse every Pokémon by type and generation.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 mb-10 bg-surface p-4 sm:p-6 rounded-[var(--radius-card)] shadow-[var(--shadow-card)] border border-line">
        <form onSubmit={handleSearch} className="flex-grow">
          <SearchField
            icon={Search}
            aria-label="Search Pokémon by name"
            placeholder="Search encyclopedia..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>

        <div className="flex flex-col sm:flex-row gap-4">
          <SelectField
            icon={Filter}
            aria-label="Filter by Pokémon type"
            placeholder="All Types"
            options={typeOptions}
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            containerClassName="min-w-[180px]"
          />

          <SelectField
            icon={Filter}
            aria-label="Filter by generation"
            placeholder="All Gens"
            options={generationOptions}
            value={selectedGen}
            onChange={(e) => setSelectedGen(e.target.value)}
            containerClassName="min-w-[180px]"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="w-12 h-12 text-accent animate-spin" aria-hidden="true" />
          <p className="text-ink-muted font-bold text-lg">Loading Pokémon…</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center py-16 px-4 bg-surface border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] text-center gap-4"
        >
          <p className="text-ink-muted font-medium text-base m-0">
            {"Couldn't load Pokémon. Check your connection and try again."}
          </p>
          <Button variant="primary" onClick={fetchPokemon}>
            Try again
          </Button>
        </div>
      ) : pokemonList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-surface border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] text-center gap-4">
          <p className="text-ink-muted font-medium text-base m-0">
            No Pokémon match these filters.
          </p>
          <Button variant="ghost" onClick={handleResetFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <section aria-labelledby="pokedex-results-heading" className="@container">
          <h2 id="pokedex-results-heading" className="sr-only">
            Pokémon Results
          </h2>
          <div className="grid grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3 gap-6">
            {pokemonList.map((pokemon) => {
              const isAdded = team.some((p) => p.id === pokemon.id);
              const total =
                pokemon.hp +
                pokemon.attack +
                pokemon.defense +
                pokemon.special_attack +
                pokemon.special_defense +
                pokemon.speed;

              return (
                <DexCard
                  key={pokemon.id}
                  id={pokemon.id}
                  name={pokemon.name}
                  types={pokemon.type2 ? [pokemon.type1, pokemon.type2] : [pokemon.type1]}
                  spriteUrl={pokemon.sprite_url}
                  region={pokemon.region}
                  total={total}
                  stats={[
                    { label: 'HP', value: pokemon.hp, max: 255 },
                    { label: 'ATK', value: pokemon.attack, max: 190 },
                    { label: 'DEF', value: pokemon.defense, max: 230 },
                    { label: 'SPD', value: pokemon.speed, max: 200 },
                  ]}
                  onAdd={() => addToTeam(pokemon)}
                  isAdded={isAdded}
                  addLabel="Add to team"
                  addedLabel="In team"
                />
              );
            })}
          </div>

          {pokemonList.length >= RESULT_LIMIT && (
            <p className="text-sm text-ink-muted text-center mt-8">
              Showing the first {RESULT_LIMIT} results. Narrow the search to find more.
            </p>
          )}
        </section>
      )}
    </div>
  );
};

export default Pokedex;
