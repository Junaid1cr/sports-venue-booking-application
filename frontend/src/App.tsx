import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import BookingsPage from '@/pages/BookingsPage';
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import Placeholder from '@/pages/Placeholder';
import RegisterPage from '@/pages/RegisterPage';
import VenueDetailPage from '@/pages/VenueDetailPage';
import VenuesPage from '@/pages/VenuesPage';
import AdminBookingsPage from '@/pages/admin/AdminBookingsPage';
import AdminVenuesPage from '@/pages/admin/AdminVenuesPage';

function Layout() {
  return (
    <div className="bg-dots flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/venues" element={<VenuesPage />} />
        <Route path="/venues/:id" element={<VenueDetailPage />} />

        {/* Authenticated users only */}
        <Route element={<ProtectedRoute />}>
          <Route path="/bookings" element={<BookingsPage />} />
        </Route>

        {/* Admins only */}
        <Route element={<ProtectedRoute requireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/venues" replace />} />
            <Route path="venues" element={<AdminVenuesPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  );
}
