import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function MobileNav() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const roleLabel = user?.role === 'ADMIN' ? 'Admin' : 'Member';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[14rem]">
        {isAuthenticated && user && (
          <>
            <div className="flex items-center gap-3 px-2 py-2">
              <Avatar name={user.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {roleLabel}
                </p>
              </div>
            </div>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuItem onSelect={() => navigate('/venues')}>
          Venues
        </DropdownMenuItem>
        {isAuthenticated && (
          <DropdownMenuItem onSelect={() => navigate('/bookings')}>
            My Bookings
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem onSelect={() => navigate('/admin')}>
            Admin
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {isAuthenticated ? (
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => {
              logout();
              navigate('/');
            }}
          >
            <LogOut className="h-4 w-4" />
            Log out
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuItem onSelect={() => navigate('/login')}>
              Log in
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/register')}>
              Sign up
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
