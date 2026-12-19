import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { slotsApi } from '@/lib/api';
import { formatDateLabel, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Slot } from '@/lib/types';

interface SlotPickerProps {
  venueId: string;
  pricePerSlot: number;
  /** Provided in a later phase to enable booking. */
  onBook?: (slot: Slot) => void;
}

export function SlotPicker({ venueId, pricePerSlot, onBook }: SlotPickerProps) {
  const [date, setDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);

  const dates = useQuery({
    queryKey: ['slot-dates', venueId],
    queryFn: () => slotsApi.availableDates(venueId),
  });

  // Default to the first available date once loaded.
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

  // Clear a stale selection whenever the day changes.
  useEffect(() => {
    setSelected(null);
  }, [date]);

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
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : slots.data && slots.data.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {slots.data.map((slot) => {
              const isAvailable = slot.status === 'AVAILABLE';
              const isSelected = selected?.id === slot.id;
              return (
                <button
                  key={slot.id}
                  disabled={!isAvailable}
                  onClick={() => setSelected(slot)}
                  className={cn(
                    'rounded-md border px-2 py-1.5 text-sm transition-colors',
                    isSelected && 'border-primary bg-primary text-primary-foreground',
                    !isSelected && isAvailable && 'hover:bg-accent',
                    !isAvailable &&
                      'cursor-not-allowed border-dashed text-muted-foreground line-through',
                  )}
                  title={isAvailable ? undefined : 'Already booked'}
                >
                  {slot.startTime}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No slots for this date.
          </p>
        )}
      </div>

      {/* Selection summary + action */}
      <div className="border-t pt-4">
        {selected ? (
          <p className="mb-3 text-sm">
            Selected:{' '}
            <span className="font-medium">
              {date && formatDateLabel(date)} · {selected.startTime}–
              {selected.endTime}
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
          disabled={!selected || !onBook}
          onClick={() => selected && onBook?.(selected)}
        >
          {onBook ? 'Book this slot' : 'Booking arrives in the next phase'}
        </Button>
      </div>
    </div>
  );
}
