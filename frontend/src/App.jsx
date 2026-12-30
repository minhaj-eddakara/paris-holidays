import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PublicLayout from './components/layout/PublicLayout';
import AdminLayout from './components/admin/AdminLayout';

import HomePage from './pages/HomePage';
import FleetPage from './pages/FleetPage';
import FleetDetailPage from './pages/FleetDetailPage';
import AvailabilityPage from './pages/AvailabilityPage';
import BookPage from './pages/BookPage';
import BookingStatusPage from './pages/BookingStatusPage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import ContactPage from './pages/ContactPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminCalendarPage from './pages/admin/AdminCalendarPage';
import AdminFleetPage from './pages/admin/AdminFleetPage';
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-40 pb-24 text-center">
      <p className="font-ui text-xs font-semibold uppercase tracking-[0.26em] text-paris-gold-dark">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold text-paris-navy">
        Wrong Turn? Let&apos;s Guide You Back.
      </h1>
      <p className="mt-3 text-sm text-paris-muted">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/" className="btn-navy">Go Home</Link>
        <Link to="/fleet" className="btn-gold">Explore Fleet</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public Website Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/fleet" element={<FleetPage />} />
            <Route path="/fleet/:idOrSlug" element={<FleetDetailPage />} />
            <Route path="/availability" element={<AvailabilityPage />} />
            <Route path="/book" element={<BookPage />} />
            <Route path="/status" element={<BookingStatusPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Owner Admin Portal */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="calendar" element={<AdminCalendarPage />} />
            <Route path="fleet" element={<AdminFleetPage />} />
            <Route path="maintenance" element={<AdminMaintenancePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
