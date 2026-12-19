import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { adminApi, bookingsApi, type AdminBooking } from '@/lib/api';
import { formatDateLabel, slotStartDate } from '@/lib/format';

function isUpcoming(b: AdminBooking): boolean {
  if (!b.slot) return false;
  return (
    b.status === 'CONFIRMED' &&
    slotStartDate(b.slot.date, b.slot.startTime).getTime() >= Date.now()
  );
}

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const bookings = useQuery({
    queryKey: ['admin-bookings', page],
    queryFn: () => adminApi.bookings(page, 15),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => {
      setConfirmId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    },
  });

  const data = bookings.data;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Bookings</h1>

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
                        ? `${formatDateLabel(b.slot.date)} · ${b.slot.startTime}–${b.slot.endTime}`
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
                        {isUpcoming(b) &&
                          (confirmId === b.id ? (
                            <>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={cancel.isPending}
                                onClick={() => cancel.mutate(b.id)}
                              >
                                {cancel.isPending ? 'Cancelling…' : 'Confirm'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmId(null)}
                              >
                                Keep
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmId(b.id)}
                            >
                              Cancel
                            </Button>
                          ))}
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

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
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
    </div>
  );
}
