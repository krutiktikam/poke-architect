import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { API_BASE_URL } from '../../config';

interface EntityListProps<T> {
  endpoint: string;
  renderItem: (item: T) => ReactNode;
  itemKey: keyof T & string;
}

interface EntityPage<T> {
  items: T[];
  total: number | null;
}

function parseTotalCount(headers: Record<string, unknown> | undefined): number | null {
  const raw = headers?.['x-total-count'];
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string' && raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

const EntityList = <T,>({ endpoint, renderItem, itemKey }: EntityListProps<T>) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 50;

  const { data, isLoading, error } = useQuery<EntityPage<T>, Error>({
    queryKey: ['compendium-v2', endpoint, search, page],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/${endpoint}`, {
        params: {
          skip: page * limit,
          limit,
          search,
        },
      });
      const total = parseTotalCount(response.headers as Record<string, unknown> | undefined);
      return {
        items: response.data,
        total,
      };
    },
  });

  if (isLoading) return <div className="flex min-h-[200px] items-center justify-center">Loading...</div>;
  if (error) return <div className="flex min-h-[200px] items-center justify-center text-red-500">Error: {error.message}</div>;

  const items = data?.items ?? [];
  const total = data?.total ?? null;
  const totalPages = total !== null ? Math.max(1, Math.ceil(total / limit)) : null;
  const isNextDisabled = total !== null ? (page + 1) * limit >= total : items.length < limit;
  const from = items.length > 0 ? page * limit + 1 : 0;
  const to = page * limit + items.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col">
        <label className="mb-2 text-sm font-medium text-gray-300">Search</label>
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0); // reset to first page on new search
          }}
          className="w-full px-4 py-2 rounded border border-gray-600 bg-gray-800/50 text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={String(item[itemKey])} className="p-4 bg-gray-800/50 rounded-lg hover:bg-gray-800/70 transition-colors cursor-pointer">
            {renderItem(item as T)}
          </div>
        ))}
      </div>
      {(items.length > 0 || page > 0) && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4">
          <button
            onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
            disabled={page === 0}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            Previous
          </button>
          <div className="text-center">
            <div className="px-4 py-1 text-sm font-medium">
              Page {page + 1}
              {totalPages !== null ? ` of ${totalPages}` : ''}
            </div>
            {total !== null && items.length > 0 && (
              <div className="text-xs text-gray-400">
                Showing {from}-{to} of {total}
              </div>
            )}
          </div>
          <button
            onClick={() => setPage((prev) => prev + 1)}
            disabled={isNextDisabled}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default EntityList;