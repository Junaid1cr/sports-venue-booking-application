import { Outlet, Route, Routes } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import BookingsPage from '@/pages/BookingsPage';
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import Placeholder from '@/pages/Placeholder';
import RegisterPage from '@/pages/RegisterPage';
import VenueDetailPage from '@/pages/VenueDetailPage';
import VenuesPage from '@/pages/VenuesPage';

function Layout() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Outlet />
      </main>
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
          <Route path="/admin" element={<Placeholder title="Admin" />} />
        </Route>

        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  );
}
