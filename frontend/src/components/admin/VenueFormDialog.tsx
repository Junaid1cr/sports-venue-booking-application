import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { adminApi, ApiError, type VenueInput } from '@/lib/api';
import type { Venue } from '@/lib/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venue?: Venue | null;
}

const empty: VenueInput = {
  name: '',
  sport: '',
  city: '',
  location: '',
  pricePerSlot: 0,
  description: '',
  imageUrl: '',
  openTime: '06:00',
  closeTime: '22:00',
  amenities: '',
};

export function VenueFormDialog({ open, onOpenChange, venue }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<VenueInput>(empty);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setForm(
        venue
          ? {
              name: venue.name,
              sport: venue.sport,
              city: venue.city,
              location: venue.location,
              pricePerSlot: venue.pricePerSlot,
              description: venue.description ?? '',
              imageUrl: venue.imageUrl ?? '',
              openTime: venue.openTime,
              closeTime: venue.closeTime,
              amenities: venue.amenities,
            }
          : empty,
      );
    }
  }, [open, venue]);

  const mutation = useMutation({
    mutationFn: (data: VenueInput) =>
      venue ? adminApi.updateVenue(venue.id, data) : adminApi.createVenue(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-venues'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      onOpenChange(false);
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : 'Could not save venue'),
  });

  const set = (k: keyof VenueInput, v: string) =>
    setForm((f) => ({
      ...f,
      [k]: k === 'pricePerSlot' ? Number(v) : v,
    }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    mutation.mutate({
      ...form,
      description: form.description || undefined,
      imageUrl: form.imageUrl || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{venue ? 'Edit venue' : 'Add venue'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="v-name">Name</Label>
            <Input
              id="v-name"
              required
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="v-sport">Sport</Label>
              <Input
                id="v-sport"
                required
                value={form.sport}
                onChange={(e) => set('sport', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="v-price">Price / slot</Label>
              <Input
                id="v-price"
                type="number"
                min={0}
                required
                value={form.pricePerSlot}
                onChange={(e) => set('pricePerSlot', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="v-city">City</Label>
              <Input
                id="v-city"
                required
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="v-location">Area</Label>
              <Input
                id="v-location"
                required
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="v-open">Opens</Label>
              <Input
                id="v-open"
                type="time"
                value={form.openTime}
                onChange={(e) => set('openTime', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="v-close">Closes</Label>
              <Input
                id="v-close"
                type="time"
                value={form.closeTime}
                onChange={(e) => set('closeTime', e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-amenities">Amenities (comma-separated)</Label>
            <Input
              id="v-amenities"
              placeholder="Parking, Floodlights, Drinking Water…"
              value={form.amenities}
              onChange={(e) => set('amenities', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-image">Image URL</Label>
            <Input
              id="v-image"
              value={form.imageUrl}
              onChange={(e) => set('imageUrl', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-desc">Description</Label>
            <Input
              id="v-desc"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save venue'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
