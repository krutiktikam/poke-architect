import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Search, Filter } from 'lucide-react';
import * as motionDesign from '../src/design/motion';
import { StatBar } from '../src/components/ui/StatBar';
import { SearchField } from '../src/components/ui/SearchField';
import { SelectField } from '../src/components/ui/SelectField';

vi.mock('../src/design/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof motionDesign>();
  return {
    ...actual,
    useMotionSafe: vi.fn(() => ({
      reducedMotion: false,
      transition: (fast: Record<string, unknown>) => fast,
    })),
  };
});

describe('UI form & meter primitives', () => {
  it('StatBar renders meter ARIA attributes and respects reduced motion', () => {
    vi.mocked(motionDesign.useMotionSafe).mockReturnValue({
      reducedMotion: true,
      transition: () => ({ duration: 0 }),
    });

    try {
      const { container } = render(<StatBar label="ATK" value={134} max={190} />);

      const meter = screen.getByRole('meter', { name: 'ATK' });
      expect(meter).toHaveAttribute('aria-valuenow', '134');
      expect(meter).toHaveAttribute('aria-valuemin', '0');
      expect(meter).toHaveAttribute('aria-valuemax', '190');
      expect(screen.getByText('134')).toBeInTheDocument();

      // When reducedMotion is true, StatBar renders a static div with immediate width
      const fill = container.querySelector('.bg-accent') as HTMLElement;
      expect(fill).not.toBeNull();
      expect(fill.style.width).toBe(`${(134 / 190) * 100}%`);
    } finally {
      vi.mocked(motionDesign.useMotionSafe).mockReset();
    }
  });

  it('SearchField renders label, icon, aria-label and fires onChange', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SearchField
        label="Search"
        aria-label="Search Pokémon"
        icon={Search}
        placeholder="Find..."
        value=""
        onChange={onChange}
      />
    );

    expect(screen.getByText('Search')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();

    const input = screen.getByRole('textbox', { name: 'Search Pokémon' });
    fireEvent.change(input, { target: { value: 'pikachu' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('SelectField renders label/aria-label, placeholder, custom chevron and fires onChange', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SelectField
        label="Type"
        aria-label="Filter by type"
        icon={Filter}
        placeholder="All Types"
        options={[
          { value: 'fire', label: 'Fire' },
          { value: 'water', label: 'Water' },
        ]}
        value=""
        onChange={onChange}
      />
    );

    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All Types' })).toBeInTheDocument();
    expect(container.querySelectorAll('svg').length).toBe(2); // leading icon + custom chevron

    const select = screen.getByRole('combobox', { name: 'Filter by type' });
    fireEvent.change(select, { target: { value: 'fire' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
