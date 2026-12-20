import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/ui/button';
import { ApiError, bookingsApi, slotsApi } from '@/lib/api';
import {
  formatDateLabel,
  formatPrice,
  formatTimeRange,
  isSlotPast,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Slot } from '@/lib/types';

interface SlotPickerProps {
  venueId: string;
  pricePerSlot: number;
}

export function SlotPicker({ venueId, pricePerSlot }: SlotPickerProps) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [date, setDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [booked, setBooked] = useState<Slot | null>(null);

  const dates = useQuery({
    queryKey: ['slot-dates', venueId],
    queryFn: () => slotsApi.availableDates(venueId),
  });

  useEffect(() => {
    if (!date && dates.data && dates.data.length > 0) {
      setDate(dates.data[0]);
    }
  }, [dates.data, date]);

  const slots = useQuery({
    queryKey: ['slots', venueId, date],
    queryFn: () => slotsApi.byDate(venueId, date as string),
    enabled: !!date,
  });

  useEffect(() => {
    setSelected(null);
  }, [date]);

  // Hide slots whose start time has already passed (today's earlier hours).
  const visibleSlots = (slots.data ?? []).filter(
    (slot) => !date || !isSlotPast(date, slot.startTime),
  );

  const booking = useMutation({
    mutationFn: (slot: Slot) => bookingsApi.create(slot.id),
    onSuccess: (_data, slot) => {
      setBooked(slot);
      setSelected(null);
      // Refresh availability — the booked slot is now unavailable.
      queryClient.invalidateQueries({ queryKey: ['slots', venueId] });
      queryClient.invalidateQueries({ queryKey: ['slot-dates', venueId] });
    },
    onError: () => {
      // On a lost race (409) the grid is stale — refresh it.
      queryClient.invalidateQueries({ queryKey: ['slots', venueId, date] });
    },
  });

  const handleBook = () => {
    if (!selected) return;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setBooked(null);
    booking.mutate(selected);
  };

  const bookingError =
    booking.error instanceof ApiError
      ? booking.error.status === 409
        ? 'That time was just taken. Please pick another slot.'
        : booking.error.message
      : booking.error
        ? 'Could not complete the booking.'
        : null;

  if (dates.isLoading) {
    return <div className="h-24 animate-pulse rounded-lg bg-muted" />;
  }

  if (!dates.data || dates.data.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        No upcoming availability for this venue.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Date selector */}
      <div>
        <p className="mb-2 text-sm font-medium">Choose a date</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {dates.data.map((d) => (
            <button
              key={d}
              onClick={() => setDate(d)}
              className={cn(
                'shrink-0 rounded-md border px-3 py-1.5 text-sm transition-colors',
                d === date
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'hover:bg-accent',
              )}
            >
              {formatDateLabel(d)}
            </button>
          ))}
        </div>
      </div>

      {/* Slot grid */}
      <div>
        <p className="mb-2 text-sm font-medium">Available times</p>
        {slots.isLoading ? (
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : visibleSlots.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {visibleSlots.map((slot) => {
              const isAvailable = slot.status === 'AVAILABLE';
              const isSelected = selected?.id === slot.id;
              return (
                <button
                  key={slot.id}
                  disabled={!isAvailable}
                  onClick={() => setSelected(slot)}
                  className={cn(
                    'rounded-md border px-2 py-1.5 text-sm transition-colors',
                    isSelected &&
                      'border-primary bg-primary text-primary-foreground',
                    !isSelected && isAvailable && 'hover:bg-accent',
                    !isAvailable &&
                      'cursor-not-allowed border-dashed text-muted-foreground line-through',
                  )}
                  title={isAvailable ? undefined : 'Already booked'}
                >
                  {formatTimeRange(slot.startTime, slot.endTime)}
                </button>
              );
            })}
          </div>
        ) : (slots.data?.length ?? 0) > 0 ? (
          <p className="text-sm text-muted-foreground">
            No more available times today.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            No slots for this date.
          </p>
        )}
      </div>

      {/* Success banner */}
      {booked && (
        <div className="flex items-start gap-2 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <p className="font-medium text-primary">Booking confirmed</p>
            <p className="text-muted-foreground">
              {date && formatDateLabel(date)} ·{' '}
              {formatTimeRange(booked.startTime, booked.endTime)}.{' '}
              <Link to="/bookings" className="text-primary hover:underline">
                View my bookings
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* Error */}
      {bookingError && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {bookingError}
        </p>
      )}

      {/* Selection summary + action */}
      <div className="border-t pt-4">
        {selected ? (
          <p className="mb-3 text-sm">
            Selected:{' '}
            <span className="font-medium">
              {date && formatDateLabel(date)} ·{' '}
              {formatTimeRange(selected.startTime, selected.endTime)}
            </span>{' '}
            · {formatPrice(pricePerSlot)}
          </p>
        ) : (
          <p className="mb-3 text-sm text-muted-foreground">
            Pick an available time to continue.
          </p>
        )}
        <Button
          className="w-full"
          disabled={!selected || booking.isPending}
          onClick={handleBook}
        >
          {booking.isPending
            ? 'Booking…'
            : isAuthenticated
              ? 'Book this slot'
              : 'Log in to book'}
        </Button>
      </div>
    </div>
  );
}
