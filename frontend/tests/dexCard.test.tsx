import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { DexCard } from '../src/components/ui/DexCard';

describe('DexCard primitive', () => {
  it('renders name, number chip, types, sprite img with alt, and fires callbacks', () => {
    const onAdd = vi.fn();
    const onInfo = vi.fn();

    render(
      <DexCard
        id={25}
        name="Pikachu"
        types={['electric']}
        spriteUrl="https://example.com/25.png"
        onAdd={onAdd}
        onInfo={onInfo}
      />
    );

    expect(screen.getByText('#025')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pikachu' })).toBeInTheDocument();
    expect(screen.getByText('electric')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'Pikachu' });
    expect(img).toHaveAttribute('src', 'https://example.com/25.png');

    const addBtn = screen.getByRole('button', { name: /add/i });
    fireEvent.click(addBtn);
    expect(onAdd).toHaveBeenCalledTimes(1);

    const infoBtn = screen.getByRole('button', { name: /details for pikachu/i });
    fireEvent.click(infoBtn);
    expect(onInfo).toHaveBeenCalledTimes(1);
  });

  it('disables primary action when isAdded is true', () => {
    render(
      <DexCard
        id={1}
        name="Bulbasaur"
        types={['grass', 'poison']}
        spriteUrl="https://example.com/1.png"
        onAdd={vi.fn()}
        isAdded={true}
      />
    );

    expect(screen.getByText('#001')).toBeInTheDocument();
    const addedBtn = screen.getByRole('button', { name: /in roster/i });
    expect(addedBtn).toBeDisabled();
  });

  it('renders extended props (region, stats, total, custom labels, secondaryActions, children) and ink border on primary Button', () => {
    render(
      <DexCard
        id={25}
        name="Pikachu"
        types={['electric']}
        spriteUrl="https://example.com/25.png"
        region="kanto"
        total={320}
        stats={[
          { label: 'HP', value: 35, max: 255 },
          { label: 'SPD', value: 90, max: 200 },
        ]}
        onAdd={vi.fn()}
        addLabel="Add to team"
        addedLabel="In team"
        secondaryActions={<button type="button">Compare</button>}
        badge={<span>Starter</span>}
      >
        <div>Expandable slot</div>
      </DexCard>
    );

    expect(screen.getByText('kanto')).toBeInTheDocument();
    expect(screen.getByText('Starter')).toBeInTheDocument();
    expect(screen.getByText('320')).toBeInTheDocument();
    expect(screen.getByText('Expandable slot')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'HP' })).toHaveAttribute('aria-valuenow', '35');
    expect(screen.getByRole('meter', { name: 'SPD' })).toHaveAttribute('aria-valuenow', '90');
    expect(screen.getByRole('button', { name: 'Compare' })).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /add to team/i });
    expect(addBtn.className).toContain('border');
    expect(addBtn.className).toContain('border-ink');
  });
});
