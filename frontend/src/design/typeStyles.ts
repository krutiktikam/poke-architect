import type { CSSProperties } from 'react';

export const POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export type PokemonTypeName = (typeof POKEMON_TYPES)[number];

const TYPE_SET = new Set<string>(POKEMON_TYPES);

export interface TypeStyleTokens {
  type: PokemonTypeName;
  bg: string;
  ink: string;
  solid: string;
  solidInk: string;
  cardStyle: CSSProperties;
  chipStyle: CSSProperties;
}

export function typeStyle(type: string): TypeStyleTokens {
  const normalized = type.trim().toLowerCase();
  const key: PokemonTypeName = TYPE_SET.has(normalized)
    ? (normalized as PokemonTypeName)
    : 'normal';

  const bg = `var(--type-${key}-bg)`;
  const ink = `var(--type-${key}-ink)`;
  const solid = `var(--type-${key}-solid)`;
  const solidInk = `var(--type-${key}-solid-ink)`;

  return {
    type: key,
    bg,
    ink,
    solid,
    solidInk,
    cardStyle: {
      backgroundColor: bg,
      color: ink,
    },
    chipStyle: {
      backgroundColor: solid,
      color: solidInk,
    },
  };
}
