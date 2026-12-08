import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { POKEMON_TYPES } from '../src/design/typeStyles';

function parseBlockVariables(cssBlock: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const varRegex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null = varRegex.exec(cssBlock);
  while (match !== null) {
    vars[match[1]] = match[2].trim();
    match = varRegex.exec(cssBlock);
  }
  return vars;
}

function extractThemeBlock(css: string, selectorRegex: RegExp): string {
  const match = selectorRegex.exec(css);
  if (!match || match.index === undefined) {
    throw new Error(`Could not find CSS block matching ${selectorRegex}`);
  }
  const openBrace = css.indexOf('{', match.index);
  let depth = 0;
  for (let i = openBrace; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return css.slice(openBrace + 1, i);
      }
    }
  }
  throw new Error(`Unclosed CSS block for ${selectorRegex}`);
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) {
    throw new Error(`Expected 6-digit hex color, got: ${hex}`);
  }
  const channels = [0, 2, 4].map((idx) => {
    const srgb = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('CSS token WCAG contrast', () => {
  const cssPath = path.resolve(__dirname, '..', 'src', 'index.css');
  const cssContent = fs.readFileSync(cssPath, 'utf-8');
  const lightVars = parseBlockVariables(extractThemeBlock(cssContent, /:root\s*\{/));
  const darkVars = {
    ...lightVars,
    ...parseBlockVariables(extractThemeBlock(cssContent, /\[data-theme="dark"\]\s*\{/)),
  };

  it('enforces >= 4.5:1 contrast for core semantic text pairs in both light and dark themes', () => {
    for (const [themeName, vars] of [
      ['light', lightVars],
      ['dark', darkVars],
    ] as const) {
      expect(
        contrastRatio(vars['--color-ink'], vars['--color-surface']),
        `${themeName} ink on surface`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(vars['--color-ink'], vars['--color-page']),
        `${themeName} ink on page`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(vars['--color-ink-muted'], vars['--color-surface']),
        `${themeName} muted ink on surface`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(vars['--color-ink-muted'], vars['--color-page']),
        `${themeName} muted ink on page`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(vars['--color-accent-ink'], vars['--color-accent']),
        `${themeName} accent-ink on accent`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('enforces >= 4.5:1 contrast for all 18 type ink/bg and solid chip pairs in both light and dark themes', () => {
    const rawDarkVars = parseBlockVariables(extractThemeBlock(cssContent, /\[data-theme="dark"\]\s*\{/));

    for (const typeName of POKEMON_TYPES) {
      for (const [themeName, vars, checkExplicitDark] of [
        ['light', lightVars, false],
        ['dark', darkVars, true],
      ] as const) {
        const bg = vars[`--type-${typeName}-bg`];
        const ink = vars[`--type-${typeName}-ink`];
        const solid = vars[`--type-${typeName}-solid`];
        const solidInk = vars[`--type-${typeName}-solid-ink`];

        if (checkExplicitDark) {
          expect(
            rawDarkVars[`--type-${typeName}-bg`],
            `missing explicit dark --type-${typeName}-bg`
          ).toBeDefined();
          expect(
            rawDarkVars[`--type-${typeName}-ink`],
            `missing explicit dark --type-${typeName}-ink`
          ).toBeDefined();
        }

        expect(bg, `missing ${themeName} --type-${typeName}-bg`).toBeDefined();
        expect(ink, `missing ${themeName} --type-${typeName}-ink`).toBeDefined();
        expect(solid, `missing ${themeName} --type-${typeName}-solid`).toBeDefined();
        expect(solidInk, `missing ${themeName} --type-${typeName}-solid-ink`).toBeDefined();

        expect(
          contrastRatio(ink, bg),
          `${themeName} ${typeName} ink on bg`
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          contrastRatio(solidInk, solid),
          `${themeName} ${typeName} chip ink on solid fill`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
