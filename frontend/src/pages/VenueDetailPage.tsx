import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SlotPicker } from '@/components/SlotPicker';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ApiError, venuesApi } from '@/lib/api';
import { formatPrice } from '@/lib/format';

export default function VenueDetailPage() {
  const { id = '' } = useParams();

  const { data: venue, isLoading, error } = useQuery({
    queryKey: ['venue', id],
    queryFn: () => venuesApi.get(id),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="aspect-[21/9] w-full animate-pulse rounded-xl bg-muted" />
        <div className="mt-6 h-8 w-1/3 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="container flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <h1 className="text-2xl font-semibold">
          {notFound ? 'Venue not found' : "Couldn't load this venue"}
        </h1>
        <Link to="/venues" className="text-primary hover:underline">
          Back to venues
        </Link>
      </div>
    );
  }

  if (!venue) return null;

  return (
    <div className="container py-8">
      <Link
        to="/venues"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All venues
      </Link>

      <div className="aspect-[21/9] w-full overflow-hidden rounded-xl border bg-muted">
        {venue.imageUrl && (
          <img
            src={venue.imageUrl}
            alt={venue.name}
            width={1600}
            height={686}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{venue.name}</h1>
            <Badge>{venue.sport}</Badge>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {venue.location} · {venue.city}
          </p>
          {venue.description && (
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {venue.description}
            </p>
          )}
        </div>

        <div>
          <Card className="p-5">
            <div className="mb-4">
              <p className="text-sm text-muted-foreground">Price per slot</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatPrice(venue.pricePerSlot)}
              </p>
            </div>

            <SlotPicker venueId={venue.id} pricePerSlot={venue.pricePerSlot} />
          </Card>
        </div>
      </div>
    </div>
  );
}
