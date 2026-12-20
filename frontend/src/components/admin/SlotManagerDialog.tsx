import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, adminApi, slotsApi } from '@/lib/api';
import { formatTimeRange, isAdminSlotPast } from '@/lib/format';
import type { Venue } from '@/lib/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venue: Venue | null;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function SlotManagerDialog({ open, onOpenChange, venue }: Props) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayStr());
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const venueId = venue?.id ?? '';

  const slots = useQuery({
    queryKey: ['admin-slots', venueId, date],
    queryFn: () => slotsApi.byDate(venueId, date),
    enabled: open && !!venueId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-slots', venueId, date] });
    queryClient.invalidateQueries({ queryKey: ['slots', venueId] });
    queryClient.invalidateQueries({ queryKey: ['slot-dates', venueId] });
  };

  const add = useMutation({
    mutationFn: () =>
      adminApi.createSlots(venueId, date, [{ startTime: start, endTime: end }]),
    onSuccess: () => {
      setStart('');
      setEnd('');
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminApi.deleteSlot(id),
    onSuccess: invalidate,
  });

  const validTimes =
    /^\d{2}:\d{2}$/.test(start) && /^\d{2}:\d{2}$/.test(end) && end > start;
  const startInPast = validTimes && isAdminSlotPast(date, start);
  const canAdd = validTimes && !startInPast;

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage slots — {venue?.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="s-date">Date</Label>
            <Input
              id="s-date"
              type="date"
              min={todayStr()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="s-start" className="text-xs">
                Start
              </Label>
              <Input
                id="s-start"
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="s-end" className="text-xs">
                End
              </Label>
              <Input
                id="s-end"
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
            <Button
              type="button"
              disabled={!canAdd || add.isPending}
              onClick={() => add.mutate()}
            >
              Add
            </Button>
          </div>

          {startInPast ? (
            <p className="text-xs text-destructive">
              That start time has already passed for the selected date.
            </p>
          ) : /^\d{2}:\d{2}$/.test(start) &&
            /^\d{2}:\d{2}$/.test(end) &&
            end <= start ? (
            <p className="text-xs text-destructive">
              End time must be after the start time.
            </p>
          ) : add.isError ? (
            <p className="text-xs text-destructive">
              {add.error instanceof ApiError
                ? add.error.message
                : 'Could not add the slot.'}
            </p>
          ) : null}

          <div className="max-h-60 space-y-2 overflow-y-auto">
            {slots.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : slots.data && slots.data.length > 0 ? (
              slots.data.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                >
                  <span className="flex items-center gap-2">
                    {formatTimeRange(slot.startTime, slot.endTime)}
                    <Badge
                      variant={
                        slot.status === 'AVAILABLE' ? 'success' : 'secondary'
                      }
                    >
                      {slot.status}
                    </Badge>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={slot.status === 'BOOKED' || remove.isPending}
                    aria-label={`Delete ${formatTimeRange(slot.startTime, slot.endTime)} slot`}
                    title={
                      slot.status === 'BOOKED'
                        ? 'Cannot delete a booked slot'
                        : 'Delete slot'
                    }
                    onClick={() =>
                      setDeleteTarget({
                        id: slot.id,
                        label: formatTimeRange(slot.startTime, slot.endTime),
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No slots on this date yet.
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Delete this slot?"
        description={
          deleteTarget
            ? `The ${deleteTarget.label} slot on ${date} will be removed. This can't be undone.`
            : undefined
        }
        confirmLabel="Delete slot"
        loadingLabel="Deleting…"
        destructive
        loading={remove.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          remove.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
      />
    </>
  );
}
