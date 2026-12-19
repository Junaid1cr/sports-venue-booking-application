import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { buttonVariants } from '@/components/ui/button';
import { UserMenu } from '@/components/UserMenu';
import { cn } from '@/lib/utils';

export function Navbar() {
  const { isAuthenticated, isAdmin } = useAuth();

  const navLink = cn(buttonVariants({ variant: 'ghost', size: 'sm' }));

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Activity className="h-5 w-5" />
          </span>
          <span className="hidden sm:inline">Sports Venue Booking</span>
          <span className="sm:hidden">SVB</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {isAuthenticated ? (
            <>
              <Link to="/venues" className={cn(navLink, 'hidden sm:inline-flex')}>
                Venues
              </Link>
              <Link
                to="/bookings"
                className={cn(navLink, 'hidden sm:inline-flex')}
              >
                My Bookings
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className={cn(navLink, 'hidden sm:inline-flex')}
                >
                  Admin
                </Link>
              )}
              <UserMenu />
            </>
          ) : (
            <>
              <Link to="/login" className={navLink}>
                Log in
              </Link>
              <Link
                to="/register"
                className={cn(buttonVariants({ size: 'sm' }))}
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
