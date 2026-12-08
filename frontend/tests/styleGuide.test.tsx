import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MotionConfig } from 'framer-motion';
import { axe } from 'jest-axe';
import { ThemeProvider } from '../src/context/ThemeContext';
import { THEME_STORAGE_KEY } from '../src/context/ThemeContext.types';
import StyleGuide from '../src/pages/StyleGuide';

describe('StyleGuide page', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  const renderStyleGuide = () =>
    render(
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <StyleGuide />
        </ThemeProvider>
      </MotionConfig>
    );

  it('renders cleanly and passes axe checks in both dark and light themes', async () => {
    const { container } = renderStyleGuide();

    // Default dark theme
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('heading', { name: /PokéArchitect Style Guide/i })).toBeInTheDocument();
    expect(screen.getByText('--color-accent')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Stat Bars & Form Fields/i })).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'HP' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /search sample pokémon/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter sample by type/i })).toBeInTheDocument();

    const darkResults = await axe(container);
    expect(darkResults).toHaveNoViolations();

    // Toggle to light theme
    const toggleBtn = screen.getByRole('button', { name: /switch to light theme/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();

    const lightResults = await axe(container);
    expect(lightResults).toHaveNoViolations();
  });
});
