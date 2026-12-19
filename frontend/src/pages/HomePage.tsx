import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { buttonVariants } from '@/components/ui/button';
import { getHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

function HealthBadge() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  });
  const ok = data?.status === 'ok';
  if (isLoading) return null;
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium',
        !isError && ok
          ? 'border-primary/30 text-primary'
          : 'border-destructive/30 text-destructive',
      )}
    >
      {!isError && ok ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <XCircle className="h-3.5 w-3.5" />
      )}
      {isError ? 'API offline' : `API ${data?.status} · db ${data?.db}`}
    </div>
  );
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="container flex flex-col items-center gap-6 py-16 text-center sm:py-24">
      <HealthBadge />
      <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
        Book your next game in seconds
      </h1>
      <p className="max-w-md text-muted-foreground">
        {isAuthenticated
          ? `Welcome back, ${user?.name}. Browse venues and grab an available slot.`
          : 'Discover sports venues near you, check live availability, and lock in a slot.'}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/venues" className={cn(buttonVariants({ size: 'lg' }))}>
          Browse venues
        </Link>
        {!isAuthenticated && (
          <Link
            to="/register"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Create an account
          </Link>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Venue discovery lands in the next phase.
      </p>
    </div>
  );
}
