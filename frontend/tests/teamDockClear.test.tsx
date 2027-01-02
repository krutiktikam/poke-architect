import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TeamDock from '../src/components/TeamDock';
import type { Pokemon } from '../src/types';

vi.mock('../src/components/Compendium/ObtainabilityBadge', () => ({
  ObtainabilityBadge: () => null,
}));

const member = { id: 25, name: 'pikachu', sprite_url: 'pikachu.png' } as unknown as Pokemon;

function renderDock(team: Pokemon[], onClear?: () => void) {
  return render(
    <MemoryRouter>
      <TeamDock team={team} onRemove={() => {}} onClear={onClear} />
    </MemoryRouter>
  );
}

describe('TeamDock clear button', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('is not rendered when no onClear handler is given', () => {
    renderDock([member]);
    expect(screen.queryByRole('button', { name: 'Clear team' })).toBeNull();
  });

  it('is disabled when the team is empty', () => {
    renderDock([], vi.fn());
    const button = screen.getByRole('button', { name: 'Clear team' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('first tap only asks for confirmation', () => {
    const onClear = vi.fn();
    renderDock([member], onClear);
    fireEvent.click(screen.getByRole('button', { name: 'Clear team' }));
    expect(onClear).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm clear team' })).toBeTruthy();
  });

  it('second tap clears the team and resets the button', () => {
    const onClear = vi.fn();
    renderDock([member], onClear);
    fireEvent.click(screen.getByRole('button', { name: 'Clear team' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm clear team' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Clear team' })).toBeTruthy();
  });

  it('forgets the confirmation after 3 seconds', () => {
    vi.useFakeTimers();
    const onClear = vi.fn();
    renderDock([member], onClear);
    fireEvent.click(screen.getByRole('button', { name: 'Clear team' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole('button', { name: 'Clear team' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear team' }));
    expect(onClear).not.toHaveBeenCalled();
  });

  it('unarmed clear button uses theme tokens instead of translucent white classes', () => {
    renderDock([member], vi.fn());
    const button = screen.getByRole('button', { name: 'Clear team' });
    expect(button.className).not.toContain('bg-white/');
    expect(button.className).not.toContain('text-white/');
    expect(button.className).not.toContain('border-white/');
  });
});