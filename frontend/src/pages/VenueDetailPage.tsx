import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarClock, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
        <ArrowLeft className="h-4 w-4" />
        All venues
      </Link>

      <div className="aspect-[21/9] w-full overflow-hidden rounded-xl bg-muted">
        {venue.imageUrl && (
          <img
            src={venue.imageUrl}
            alt={venue.name}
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
            <MapPin className="h-4 w-4" />
            {venue.location}
          </p>
          {venue.description && (
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {venue.description}
            </p>
          )}
        </div>

        <div>
          <Card className="p-5">
            <p className="text-sm text-muted-foreground">Price per slot</p>
            <p className="text-2xl font-bold">
              {formatPrice(venue.pricePerSlot)}
            </p>

            <div className="mt-5 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              <CalendarClock className="mx-auto mb-2 h-6 w-6" />
              Date picker &amp; available slots arrive in the next phase.
            </div>

            <Button className="mt-4 w-full" disabled>
              Select a slot
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
