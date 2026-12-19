import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { VenueCard } from '@/components/VenueCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { venuesApi, type VenueFilters } from '@/lib/api';
import { useDebounce } from '@/lib/useDebounce';

const PAGE_SIZE = 12;

function VenueCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="aspect-[16/10] animate-pulse bg-muted" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

const selectClass =
  'h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function VenuesPage() {
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [sport, setSport] = useState(() => searchParams.get('sport') ?? '');
  const [city, setCity] = useState(() => searchParams.get('city') ?? '');
  const [page, setPage] = useState(1);

  // Debounce the free-text search so we don't fire a request per keystroke.
  const debouncedQ = useDebounce(q, 400);

  // Any filter change resets to the first page.
  useEffect(() => {
    setPage(1);
  }, [debouncedQ, sport, city]);

  const filters: VenueFilters = {
    q: debouncedQ.trim() || undefined,
    sport: sport || undefined,
    city: city || undefined,
    page,
    limit: PAGE_SIZE,
  };

  const options = useQuery({
    queryKey: ['venue-filters'],
    queryFn: venuesApi.filterOptions,
  });

  const venues = useQuery({
    queryKey: ['venues', filters],
    queryFn: () => venuesApi.list(filters),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(q || sport || city);
  const clearFilters = () => {
    setQ('');
    setSport('');
    setCity('');
  };

  const data = venues.data;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Venues</h1>
        <p className="text-muted-foreground">
          Find a court or pitch and check availability.
        </p>
      </div>

      {/* Filter bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search venues…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by sport"
          className={selectClass}
          value={sport}
          onChange={(e) => setSport(e.target.value)}
        >
          <option value="">All sports</option>
          {options.data?.sports.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by city"
          className={selectClass}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="">All cities</option>
          {options.data?.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            <SlidersHorizontal className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Results */}
      {venues.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
          <p className="font-medium text-destructive">Couldn't load venues.</p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => venues.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : venues.isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <VenueCardSkeleton key={i} />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {data.total} venue{data.total === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((venue) => (
              <VenueCard key={venue.id} venue={venue} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="font-medium">No venues match your filters.</p>
          {hasFilters && (
            <Button variant="outline" className="mt-3" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
