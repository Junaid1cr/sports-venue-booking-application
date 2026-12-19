import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Clock,
  MapPin,
  Share2,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SlotPicker } from '@/components/SlotPicker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ApiError, venuesApi } from '@/lib/api';
import { formatPrice, formatTime12 } from '@/lib/format';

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

  const amenities = venue.amenities
    ? venue.amenities.split(',').map((a) => a.trim()).filter(Boolean)
    : [];
  const mapQuery = encodeURIComponent(
    `${venue.location}, ${venue.city}, India`,
  );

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

      {/* Title row */}
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{venue.name}</h1>
        <Badge>{venue.sport}</Badge>
        {venue.rating != null && (
          <span className="inline-flex items-center gap-1 text-sm">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-semibold">{venue.rating.toFixed(1)}</span>
            <span className="text-muted-foreground">
              ({venue.ratingCount} ratings)
            </span>
          </span>
        )}
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-muted-foreground">
        <MapPin className="h-4 w-4" aria-hidden="true" />
        {venue.location} · {venue.city}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Left: details */}
        <div className="space-y-8 lg:col-span-2">
          {venue.description && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">About this venue</h2>
              <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                {venue.description}
              </p>
            </section>
          )}

          {amenities.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {amenities.map((a) => (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm"
                  >
                    <Check
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden="true"
                    />
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-semibold">Location</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              {venue.location}, {venue.city}, India
            </p>
            <iframe
              title={`Map showing ${venue.name}`}
              src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
              loading="lazy"
              className="h-72 w-full rounded-xl border"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </section>
        </div>

        {/* Right: sticky booking card */}
        <div>
          <Card className="p-5 lg:sticky lg:top-24">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Price per slot</p>
                <p className="text-2xl font-bold tabular-nums">
                  {formatPrice(venue.pricePerSlot)}
                </p>
              </div>
              <ShareButton />
            </div>

            <div className="mb-4 flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-muted-foreground">Open</span>
              <span className="font-medium">
                {formatTime12(venue.openTime)} – {formatTime12(venue.closeTime)}
              </span>
            </div>

            <SlotPicker venueId={venue.id} pricePerSlot={venue.pricePerSlot} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function ShareButton() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — ignore
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={share}>
      {copied ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Share2 className="h-4 w-4" aria-hidden="true" />
      )}
      {copied ? 'Copied' : 'Share'}
    </Button>
  );
}
