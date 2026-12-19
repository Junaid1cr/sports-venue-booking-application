import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarX2, Clock, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { bookingsApi } from '@/lib/api';
import { formatDateLabel, slotStartDate } from '@/lib/format';
import type { Booking } from '@/lib/types';

function isUpcoming(b: Booking): boolean {
  if (!b.slot) return false;
  return (
    b.status === 'CONFIRMED' &&
    slotStartDate(b.slot.date, b.slot.startTime).getTime() >= Date.now()
  );
}

function BookingRow({ booking }: { booking: Booking }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(booking.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['slots'] });
      queryClient.invalidateQueries({ queryKey: ['slot-dates'] });
    },
  });

  const slot = booking.slot;
  const venue = slot?.venue;
  const cancellable = isUpcoming(booking);

  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Link
            to={venue ? `/venues/${venue.id}` : '#'}
            className="font-semibold hover:underline"
          >
            {venue?.name ?? 'Venue'}
          </Link>
          {venue && <Badge variant="secondary">{venue.sport}</Badge>}
          <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'secondary'}>
            {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
          </Badge>
        </div>
        {slot && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDateLabel(slot.date)} · {slot.startTime}–{slot.endTime}
            </span>
            {venue && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {venue.location}
              </span>
            )}
          </div>
        )}
      </div>

      {cancellable && (
        <div className="flex shrink-0 items-center gap-2">
          {cancel.isError && (
            <span className="text-sm text-destructive">Failed — retry</span>
          )}
          {confirming ? (
            <>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate()}
              >
                {cancel.isPending ? 'Cancelling…' : 'Confirm cancel'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={cancel.isPending}
                onClick={() => setConfirming(false)}
              >
                Keep
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirming(true)}
            >
              Cancel
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

export default function BookingsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: bookingsApi.listMine,
  });

  const upcoming = data?.filter(isUpcoming) ?? [];
  const pastOrCancelled =
    data?.filter((b) => !isUpcoming(b)) ?? [];

  return (
    <div className="container max-w-3xl py-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">My Bookings</h1>

      {isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
          <p className="font-medium text-destructive">
            Couldn't load your bookings.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Upcoming
            </h2>
            {upcoming.length > 0 ? (
              <div className="space-y-3">
                {upcoming.map((b) => (
                  <BookingRow key={b.id} booking={b} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No upcoming bookings.
              </p>
            )}
          </section>

          {pastOrCancelled.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Past &amp; cancelled
              </h2>
              <div className="space-y-3 opacity-80">
                {pastOrCancelled.map((b) => (
                  <BookingRow key={b.id} booking={b} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <CalendarX2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">You have no bookings yet.</p>
          <Link
            to="/venues"
            className="mt-3 inline-block text-primary hover:underline"
          >
            Browse venues
          </Link>
        </div>
      )}
    </div>
  );
}
