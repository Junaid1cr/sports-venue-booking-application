import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2, XCircle } from 'lucide-react';
import { getHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

function HealthBadge() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  });

  const ok = data?.status === 'ok';
  const label = isLoading
    ? 'Checking API…'
    : isError
      ? 'API unreachable'
      : ok
        ? `API ok · db ${data?.db}`
        : `API ${data?.status} · db ${data?.db}`;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium',
        isLoading && 'text-muted-foreground',
        !isLoading && (ok ? 'border-primary/30 text-primary' : 'border-destructive/30 text-destructive'),
      )}
    >
      {isLoading ? (
        <Activity className="h-4 w-4 animate-pulse" />
      ) : ok ? (
        <CheckCircle2 className="h-4 w-4" />
      ) : (
        <XCircle className="h-4 w-4" />
      )}
      {label}
    </div>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Activity className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Sports Venue Booking
        </h1>
        <p className="max-w-md text-muted-foreground">
          Phase 1 scaffold is live. Discovery, booking and admin screens arrive
          in the next phases.
        </p>
      </div>
      <HealthBadge />
    </div>
  );
}
