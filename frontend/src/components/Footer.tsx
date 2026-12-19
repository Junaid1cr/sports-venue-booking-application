import { Activity } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-auto border-t">
      <div className="container flex flex-col items-center justify-between gap-3 py-6 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="font-medium text-foreground">Sports Venue Booking</span>
        </div>
        <p>Book courts and pitches, check live availability, manage your games.</p>
      </div>
    </footer>
  );
}
