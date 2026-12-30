import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from './msw/server';
import EntityList from '../src/components/Compendium/EntityList';

interface SampleItem {
  id: number;
  name: string;
}

function makeItems(start: number, count: number): SampleItem[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: start + idx,
    name: `item-${start + idx}`,
  }));
}

describe('EntityList pagination', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  const renderList = (endpoint = 'pokemon') =>
    render(
      <QueryClientProvider client={queryClient}>
        <EntityList<SampleItem>
          endpoint={endpoint}
          itemKey="id"
          renderItem={(item) => <span>{item.name}</span>}
        />
      </QueryClientProvider>
    );

  it('page 2 requests skip=50, displays total from header, and disables Next on the last page', async () => {
    const seenSkips: Array<string | null> = [];
    server.use(
      http.get('*/api/pokemon', ({ request }) => {
        const url = new URL(request.url);
        const skip = url.searchParams.get('skip');
        seenSkips.push(skip);
        const skipNum = Number(skip ?? '0');
        const count = skipNum === 0 ? 50 : 25;
        return HttpResponse.json(makeItems(skipNum + 1, count), {
          headers: { 'X-Total-Count': '75' },
        });
      })
    );

    renderList('pokemon');

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
      expect(screen.getByText('Showing 1-50 of 75')).toBeInTheDocument();
    });

    const nextBtn = screen.getByRole('button', { name: 'Next' });
    expect(nextBtn).not.toBeDisabled();
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(seenSkips).toContain('50');
      expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
      expect(screen.getByText('Showing 51-75 of 75')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous' })).not.toBeDisabled();
  });

  it('falls back cleanly when X-Total-Count header is absent and disables Next when fewer than 50 items', async () => {
    server.use(
      http.get('*/api/moves', () => HttpResponse.json(makeItems(1, 12)))
    );

    renderList('moves');

    await waitFor(() => {
      expect(screen.getByText('Page 1')).toBeInTheDocument();
    });

    expect(screen.queryByText(/ of /i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Showing /i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('resets back to page 1 (skip=0) when the search query changes', async () => {
    const seenParams: Array<{ skip: string | null; search: string | null }> = [];
    server.use(
      http.get('*/api/items', ({ request }) => {
        const url = new URL(request.url);
        const skip = url.searchParams.get('skip');
        const search = url.searchParams.get('search');
        seenParams.push({ skip, search });
        const skipNum = Number(skip ?? '0');
        return HttpResponse.json(makeItems(skipNum + 1, search ? 5 : 50), {
          headers: { 'X-Total-Count': search ? '5' : '120' },
        });
      })
    );

    renderList('items');

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    await waitFor(() => {
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText('Search...'), {
      target: { value: 'potion' },
    });

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
      expect(seenParams).toContainEqual({ skip: '0', search: 'potion' });
    });
  });
});
