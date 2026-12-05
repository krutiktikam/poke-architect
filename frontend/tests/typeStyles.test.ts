import { describe, it, expect } from 'vitest';
import { POKEMON_TYPES, typeStyle } from '../src/design/typeStyles';

describe('typeStyle helper', () => {
  it('returns defined CSS-variable tokens for all 18 Pokémon types', () => {
    expect(POKEMON_TYPES).toHaveLength(18);

    for (const typeName of POKEMON_TYPES) {
      const style = typeStyle(typeName);
      expect(style.type).toBe(typeName);
      expect(style.bg).toBe(`var(--type-${typeName}-bg)`);
      expect(style.ink).toBe(`var(--type-${typeName}-ink)`);
      expect(style.solid).toBe(`var(--type-${typeName}-solid)`);
      expect(style.solidInk).toBe(`var(--type-${typeName}-solid-ink)`);
      expect(style.cardStyle.backgroundColor).toBe(style.bg);
      expect(style.cardStyle.color).toBe(style.ink);
      expect(style.chipStyle.backgroundColor).toBe(style.solid);
      expect(style.chipStyle.color).toBe(style.solidInk);
    }
  });

  it('normalizes casing/whitespace and falls back to normal for unknown types', () => {
    expect(typeStyle('  Electric ').type).toBe('electric');

    const unknown = typeStyle('shadow');
    expect(unknown.type).toBe('normal');
    expect(unknown.bg).toBe('var(--type-normal-bg)');
    expect(unknown.ink).toBe('var(--type-normal-ink)');

    const empty = typeStyle('');
    expect(empty.type).toBe('normal');
  });
});
