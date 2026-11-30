import type { PokemonLearnsetResponse } from '../../api/learnsets';

export interface GroupedMoveOption {
  id: number;
  label: string;
}

export interface MoveOptionGroup {
  label: string;
  moves: GroupedMoveOption[];
}

export interface GroupedLearnsetResult {
  groups: MoveOptionGroup[];
  moveIds: Set<number>;
}

const METHOD_CATEGORIES: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'level-up', label: 'Level-up' },
  { key: 'machine', label: 'Machine' },
  { key: 'egg', label: 'Egg' },
  { key: 'tutor', label: 'Tutor' },
  { key: 'other', label: 'Other' },
];

const KNOWN_METHODS = new Set(['level-up', 'machine', 'egg', 'tutor']);

export function formatMoveName(name: string): string {
  return name.replace(/-/g, ' ');
}

export function buildGroupedLearnsetOptions(
  learnsetData: PokemonLearnsetResponse | undefined
): GroupedLearnsetResult | null {
  if (!learnsetData?.moves || learnsetData.moves.length === 0) {
    return null;
  }

  const seen = new Set<number>();
  const groups: MoveOptionGroup[] = [];

  for (const cat of METHOD_CATEGORIES) {
    const catMoves: GroupedMoveOption[] = [];
    for (const item of learnsetData.moves) {
      const itemCat = KNOWN_METHODS.has(item.method) ? item.method : 'other';

      if (itemCat === cat.key && !seen.has(item.move.id)) {
        seen.add(item.move.id);
        const displayName = formatMoveName(item.move.name);
        catMoves.push({
          id: item.move.id,
          label: cat.key === 'level-up' ? `Lv ${item.level} ${displayName}` : displayName,
        });
      }
    }
    if (catMoves.length > 0) {
      groups.push({ label: cat.label, moves: catMoves });
    }
  }

  return { groups, moveIds: seen };
}

export function getIllegalMoveOption(
  moveId: number | null,
  groupedLearnset: GroupedLearnsetResult | null,
  globalMoves: Array<{ id: number; name: string }> | undefined,
  gameName: string
): GroupedMoveOption | null {
  if (groupedLearnset === null || moveId === null || groupedLearnset.moveIds.has(moveId)) {
    return null;
  }

  const rawName = globalMoves?.find((m) => m.id === moveId)?.name;
  const displayName = rawName ? formatMoveName(rawName) : `Move ${moveId}`;
  return {
    id: moveId,
    label: `⚠ ${displayName} (not learnable in ${gameName})`,
  };
}

export function getLearnsetHintText(params: {
  isGameSelected: boolean;
  isLoading: boolean;
  isError: boolean;
  learnsetData: PokemonLearnsetResponse | undefined;
  gameName: string;
}): string | null {
  const { isGameSelected, isLoading, isError, learnsetData, gameName } = params;
  if (!isGameSelected) {
    return 'Select a game in the header to see only learnable moves';
  }
  if (isLoading) {
    return `Loading learnset for ${gameName}... Showing all moves`;
  }
  if (isError) {
    return `Could not load learnset for ${gameName}. Showing all moves`;
  }
  if (learnsetData && learnsetData.moves.length === 0) {
    return `No learnset available for ${gameName}. Showing all moves`;
  }
  return null;
}
