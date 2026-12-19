import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCog, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SlotManagerDialog } from '@/components/admin/SlotManagerDialog';
import { VenueFormDialog } from '@/components/admin/VenueFormDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { adminApi, venuesApi } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { Venue } from '@/lib/types';

export default function AdminVenuesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Venue | null>(null);
  const [slotVenue, setSlotVenue] = useState<Venue | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const venues = useQuery({
    queryKey: ['admin-venues', page],
    queryFn: () => venuesApi.list({ page, limit: 10 }),
  });
  const totalPages = venues.data?.totalPages ?? 1;

  const del = useMutation({
    mutationFn: (id: string) => adminApi.deleteVenue(id),
    onSuccess: () => {
      setConfirmId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-venues'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (v: Venue) => {
    setEditing(v);
    setFormOpen(true);
  };

  return (
    <div className="flex min-h-[calc(100vh-10rem)] flex-col">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Venues</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add venue
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Sport</th>
                <th className="px-4 py-3 font-medium">City / Area</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {venues.isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              ) : venues.data && venues.data.items.length > 0 ? (
                venues.data.items.map((v) => (
                  <tr key={v.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{v.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{v.sport}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {v.city} · {v.location}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatPrice(v.pricePerSlot)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {confirmId === v.id ? (
                          <>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={del.isPending}
                              onClick={() => del.mutate(v.id)}
                            >
                              {del.isPending ? 'Deleting…' : 'Confirm'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={del.isPending}
                              onClick={() => setConfirmId(null)}
                            >
                              Keep
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSlotVenue(v)}
                            >
                              <CalendarCog className="h-4 w-4" />
                              Slots
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit"
                              aria-label={`Edit ${v.name}`}
                              onClick={() => openEdit(v)}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete"
                              aria-label={`Delete ${v.name}`}
                              onClick={() => setConfirmId(v.id)}
                            >
                              <Trash2
                                className="h-4 w-4 text-destructive"
                                aria-hidden="true"
                              />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No venues yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-auto pt-6">
        <Pagination page={page} totalPages={totalPages} onPage={setPage} />
      </div>

      <VenueFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        venue={editing}
      />
      <SlotManagerDialog
        open={!!slotVenue}
        onOpenChange={(o) => !o && setSlotVenue(null)}
        venue={slotVenue}
      />
    </div>
  );
}
