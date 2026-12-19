import { Activity } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { MobileNav } from '@/components/MobileNav';
import { buttonVariants } from '@/components/ui/button';
import { UserMenu } from '@/components/UserMenu';
import { cn } from '@/lib/utils';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
    isActive
      ? 'bg-secondary text-foreground'
      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
  );

export function Navbar() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <header className="sticky top-0 z-40 px-4 pt-3">
      <div className="container px-0">
        <div className="flex h-14 items-center justify-between gap-2 rounded-2xl border bg-background/70 pl-4 pr-2.5 shadow-sm backdrop-blur-md">
          <Link
            to="/"
            className="font-display flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden sm:inline">Sports Venue Booking</span>
            <span className="sm:hidden">SVB</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/venues" className={navLink}>
              Venues
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/bookings" className={navLink}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLink}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-1.5">
            {isAuthenticated ? (
              <div className="hidden md:block">
                <UserMenu />
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                    'hidden md:inline-flex',
                  )}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className={cn(
                    buttonVariants({ size: 'sm' }),
                    'hidden md:inline-flex',
                  )}
                >
                  Sign up
                </Link>
              </>
            )}
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
}
