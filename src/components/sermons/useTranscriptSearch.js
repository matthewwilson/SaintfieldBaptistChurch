import { useEffect, useState } from 'react';

export function useTranscriptSearch(query, eligibleIds, limit) {
  const [search, setSearch] = useState(null);
  const [page, setPage] = useState(null);

  useEffect(() => {
    if (!query || eligibleIds?.length === 0) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const moduleUrl = '/pagefind/pagefind.js';
        const pagefind = await import(/* @vite-ignore */ moduleUrl);
        if (!active) return;
        const { results } = await pagefind.search(
          query,
          eligibleIds ? { filters: { sermon: { any: eligibleIds } } } : {},
        );
        if (active) setSearch({ query, eligibleIds, results });
      } catch {
        if (active) setSearch({ query, eligibleIds, error: true });
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, eligibleIds]);

  const current = search?.query === query && search.eligibleIds === eligibleIds ? search : null;
  useEffect(() => {
    if (!current?.results?.length) return;
    let active = true;
    Promise.all(current.results.slice(0, limit).map((result) => result.data()))
      .then((matches) => {
        if (active) setPage({ search: current, limit, matches });
      })
      .catch(() => {
        if (active) setPage({ search: current, limit, error: true });
      });
    return () => {
      active = false;
    };
  }, [current, limit]);

  if (!query || eligibleIds?.length === 0) return { matches: [], count: 0 };
  const currentPage = page?.search === current ? page : null;
  const count = current?.results?.length ?? 0;
  return {
    matches: currentPage?.matches ?? [],
    count,
    error: Boolean(current?.error || currentPage?.error),
    loading: !current || (count > 0 && !currentPage),
    loadingMore: Boolean(currentPage && currentPage.limit !== limit),
  };
}
