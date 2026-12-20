import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Pagination } from '@/components/ui/pagination';
import { adminApi, bookingsApi, type AdminBooking } from '@/lib/api';
import { formatDateLabelIso, formatTimeRange } from '@/lib/format';

function isUpcoming(b: AdminBooking): boolean {
  if (!b.slot) return false;
  return (
    b.status === 'CONFIRMED' &&
    new Date(b.slot.startTime).getTime() >= Date.now()
  );
}

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);

  const bookings = useQuery({
    queryKey: ['admin-bookings', page],
    queryFn: () => adminApi.bookings(page, 15),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => {
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    },
  });

  const data = bookings.data;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl font-normal">Bookings</h1>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Venue</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              ) : data && data.items.length > 0 ? (
                data.items.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{b.user?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.user?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">{b.slot?.venue?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {b.slot
                        ? `${formatDateLabelIso(b.slot.startTime)} · ${formatTimeRange(b.slot.startTime, b.slot.endTime)}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={b.status === 'CONFIRMED' ? 'success' : 'secondary'}
                      >
                        {b.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {isUpcoming(b) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(b)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No bookings yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4">
        <Pagination page={page} totalPages={totalPages} onPage={setPage} />
      </div>

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Cancel this booking?"
        description={
          cancelTarget?.slot
            ? `${cancelTarget.user?.name ?? 'User'} · ${cancelTarget.slot.venue?.name ?? ''} · ${formatDateLabelIso(cancelTarget.slot.startTime)} ${formatTimeRange(cancelTarget.slot.startTime, cancelTarget.slot.endTime)}. The slot will be freed.`
            : 'The slot will be freed.'
        }
        confirmLabel="Cancel booking"
        loadingLabel="Cancelling…"
        destructive
        loading={cancel.isPending}
        onConfirm={() => cancelTarget && cancel.mutate(cancelTarget.id)}
      />
    </div>
  );
}
