import { CalendarCheck, LayoutGrid, MapPinned } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/admin/venues', label: 'Venues', icon: MapPinned },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
];

export function AdminLayout() {
  return (
    <div className="container flex flex-col gap-6 py-6 md:flex-row">
      <aside className="md:w-56 md:shrink-0">
        <div className="mb-3 flex items-center gap-2 px-2 text-sm font-semibold text-muted-foreground">
          <LayoutGrid className="h-4 w-4" />
          Admin
        </div>
        <nav className="flex gap-1 md:flex-col">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground hover:bg-accent',
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
