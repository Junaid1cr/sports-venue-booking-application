import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatPrice } from '@/lib/format';
import type { Venue } from '@/lib/types';

export function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Link
      to={`/venues/${venue.id}`}
      className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="overflow-hidden transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg">
        <div className="aspect-[16/10] overflow-hidden bg-muted">
          {venue.imageUrl ? (
            <img
              src={venue.imageUrl}
              alt={venue.name}
              width={1200}
              height={750}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold leading-tight">{venue.name}</h3>
            <Badge>{venue.sport}</Badge>
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">
              {venue.location} · {venue.city}
            </span>
          </p>
          <p className="pt-1 text-sm">
            <span className="text-lg font-semibold tabular-nums">
              {formatPrice(venue.pricePerSlot)}
            </span>
            <span className="text-muted-foreground"> / slot</span>
          </p>
        </div>
      </Card>
    </Link>
  );
}
