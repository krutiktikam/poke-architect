import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sun, Moon, X, Search, Filter } from 'lucide-react';
import { useTheme } from '../context/useTheme';
import { POKEMON_TYPES } from '../design/typeStyles';
import { useMotionSafe } from '../design/motion';
import { Button } from '../components/ui/Button';
import { TypeChip } from '../components/ui/TypeChip';
import { DexCard } from '../components/ui/DexCard';
import { StatBar } from '../components/ui/StatBar';
import { SearchField } from '../components/ui/SearchField';
import { SelectField } from '../components/ui/SelectField';

const SWATCHES = [
  { token: '--color-page', label: 'Page', className: 'bg-page' },
  { token: '--color-surface', label: 'Surface', className: 'bg-surface' },
  { token: '--color-panel', label: 'Panel', className: 'bg-panel' },
  { token: '--color-card', label: 'Card', className: 'bg-card' },
  { token: '--color-line', label: 'Line', className: 'bg-line' },
  { token: '--color-ink', label: 'Ink', className: 'bg-ink' },
  { token: '--color-ink-muted', label: 'Ink Muted', className: 'bg-ink-muted' },
  { token: '--color-accent', label: 'Accent', className: 'bg-accent' },
  { token: '--color-accent-ink', label: 'Accent Ink', className: 'bg-accent-ink' },
];

const SAMPLE_POKEMON = [
  {
    id: 1,
    name: 'Bulbasaur',
    types: ['grass', 'poison'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
  },
  {
    id: 4,
    name: 'Charmander',
    types: ['fire'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/4.png',
  },
  {
    id: 7,
    name: 'Squirtle',
    types: ['water'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/7.png',
  },
  {
    id: 25,
    name: 'Pikachu',
    types: ['electric'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
  },
  {
    id: 94,
    name: 'Gengar',
    types: ['ghost', 'poison'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/94.png',
  },
  {
    id: 149,
    name: 'Dragonite',
    types: ['dragon', 'flying'],
    spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/149.png',
  },
];

const StyleGuide: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { popIn, listStagger } = useMotionSafe();
  const [addedIds, setAddedIds] = useState<number[]>([25]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sampleSearch, setSampleSearch] = useState('');
  const [sampleType, setSampleType] = useState('');

  const toggleAdded = (id: number) => {
    setAddedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-page text-ink px-4 sm:px-8 py-8 transition-colors duration-[var(--duration-normal)]">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header & Theme Toggle */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-ink-muted m-0">
              UX-A Design System
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 m-0">
              PokéArchitect Style Guide
            </h1>
          </div>

          <Button
            variant="secondary"
            size="md"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? (
              <Sun size={16} aria-hidden="true" />
            ) : (
              <Moon size={16} aria-hidden="true" />
            )}
            <span>Theme: {theme === 'dark' ? 'Neural Dark' : 'Dex Light'}</span>
          </Button>
        </header>

        {/* Palette Swatches */}
        <section aria-labelledby="sg-palette" className="space-y-4">
          <h2 id="sg-palette" className="text-xl font-bold m-0">
            Palette Tokens
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="bg-surface border border-line rounded-[var(--radius-card)] p-3 shadow-[var(--shadow-card)]"
              >
                <div
                  className={`h-12 w-full rounded-[var(--radius-control)] border border-line mb-2 ${swatch.className}`}
                />
                <div className="text-xs font-bold text-ink">{swatch.label}</div>
                <code className="text-[11px] text-ink-muted font-mono">{swatch.token}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Typography Scale */}
        <section
          aria-labelledby="sg-typography"
          className="bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)] space-y-3"
        >
          <h2 id="sg-typography" className="text-xl font-bold m-0">
            Typography Scale (Roboto Variable)
          </h2>
          <div className="space-y-2">
            <p className="text-3xl font-bold tracking-tight m-0">
              Display Heading — #025 Pikachu
            </p>
            <p className="text-xl font-bold m-0">Section Heading — Battle Coverage</p>
            <p className="text-base font-medium m-0">
              Body Copy — Balanced five-step neutral slate scale with crisp legibility.
            </p>
            <p className="text-xs text-ink-muted m-0">
              Caption / Muted Metadata — Version Group: Scarlet & Violet
            </p>
          </div>
        </section>

        {/* Buttons */}
        <section
          aria-labelledby="sg-buttons"
          className="bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)] space-y-4"
        >
          <h2 id="sg-buttons" className="text-xl font-bold m-0">
            Buttons
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="md">
              Primary Action
            </Button>
            <Button variant="primary" size="sm">
              Primary Small
            </Button>
            <Button variant="secondary" size="md">
              Secondary
            </Button>
            <Button variant="ghost" size="md">
              Ghost
            </Button>
            <Button variant="primary" size="md" disabled>
              Disabled
            </Button>
          </div>
        </section>

        {/* All 18 Type Chips */}
        <section
          aria-labelledby="sg-types"
          className="bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)] space-y-4"
        >
          <h2 id="sg-types" className="text-xl font-bold m-0">
            Type Chips (18 Types)
          </h2>
          <div className="flex flex-wrap gap-2">
            {POKEMON_TYPES.map((typeName) => (
              <TypeChip key={typeName} type={typeName} />
            ))}
          </div>
        </section>

        {/* 6 Sample DexCards */}
        <section aria-labelledby="sg-cards" className="space-y-4">
          <h2 id="sg-cards" className="text-xl font-bold m-0">
            DexCard Grid
          </h2>
          <motion.div
            variants={listStagger}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {SAMPLE_POKEMON.map((mon) => (
              <DexCard
                key={mon.id}
                id={mon.id}
                name={mon.name}
                types={mon.types}
                spriteUrl={mon.spriteUrl}
                isAdded={addedIds.includes(mon.id)}
                onAdd={() => toggleAdded(mon.id)}
                onInfo={() => setIsModalOpen(true)}
              />
            ))}
          </motion.div>
        </section>

        {/* StatBar, SearchField & SelectField Primitives */}
        <section
          aria-labelledby="sg-inputs"
          className="bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)] space-y-6"
        >
          <h2 id="sg-inputs" className="text-xl font-bold m-0">
            Stat Bars & Form Fields
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <StatBar label="HP" value={90} max={255} />
              <StatBar label="ATK" value={134} max={190} />
              <StatBar label="DEF" value={95} max={230} />
              <StatBar label="SPD" value={100} max={200} />
            </div>
            <div className="space-y-4">
              <SearchField
                label="Search Filter"
                aria-label="Search sample Pokémon"
                icon={Search}
                placeholder="Search encyclopedia..."
                value={sampleSearch}
                onChange={(e) => setSampleSearch(e.target.value)}
              />
              <SelectField
                label="Type Filter"
                aria-label="Filter sample by type"
                icon={Filter}
                placeholder="All Types"
                value={sampleType}
                onChange={(e) => setSampleType(e.target.value)}
                options={POKEMON_TYPES.map((t) => ({
                  value: t,
                  label: t.charAt(0).toUpperCase() + t.slice(1),
                }))}
              />
            </div>
          </div>
        </section>

        {/* Sheet-Free Pop-In Modal Demo */}
        <section
          aria-labelledby="sg-motion"
          className="bg-surface border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-card)] space-y-3"
        >
          <h2 id="sg-motion" className="text-xl font-bold m-0">
            Motion & Pop-In Modal Demo
          </h2>
          <p className="text-sm text-ink-muted m-0">
            Uses shared <code>popIn</code> variants and respects reduced-motion preferences via{' '}
            <code>useMotionSafe()</code>.
          </p>
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            Open Pop-In Preview
          </Button>

          <AnimatePresence>
            {isModalOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
                role="dialog"
                aria-modal="true"
                aria-labelledby="sg-modal-title"
              >
                <motion.div
                  variants={popIn}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="w-full max-w-md bg-surface text-ink border border-line rounded-[var(--radius-card)] p-6 shadow-[var(--shadow-elevated)] space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 id="sg-modal-title" className="text-lg font-bold m-0">
                      Pop-In Transition Demo
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Close pop-in preview"
                      onClick={() => setIsModalOpen(false)}
                    >
                      <X size={16} aria-hidden="true" />
                    </Button>
                  </div>
                  <p className="text-sm text-ink-muted m-0">
                    Sheet-free pop-in container styled exclusively with semantic CSS tokens.
                  </p>
                  <div className="flex justify-end">
                    <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                      Dismiss
                    </Button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
};

export default StyleGuide;
