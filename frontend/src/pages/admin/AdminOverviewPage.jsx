import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Bus,
  CheckCircle2,
  Clock,
  CalendarCheck,
  Navigation,
  Flag,
  Loader2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/common/StatusBadge';
import SeoHead from '../../components/common/SeoHead';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/admin/overview');
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Could not load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 text-paris-muted">
        <Loader2 className="h-7 w-7 animate-spin text-paris-gold-dark" />
        <p className="text-sm">Loading dashboard overview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-sm">
          <AlertTriangle className="h-5 w-5" />
          {error}
        </span>
        <button type="button" onClick={loadOverview} className="btn-navy !text-xs !py-2">
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const stats = data.stats;
  const kpis = [
    { label: 'Physical Coaches', value: stats.totalFleet, sub: `30/34/40 + 49 (${stats.totalCapacity} max seats)`, icon: Bus, accent: 'bg-paris-navy text-paris-gold' },
    { label: 'Available Today', value: stats.availableToday, sub: 'Ready to assign', icon: CheckCircle2, accent: 'bg-emerald-100 text-emerald-700' },
    { label: 'Pending Requests', value: stats.pendingRequests, sub: 'Awaiting review', icon: Clock, accent: 'bg-amber-100 text-amber-700' },
    { label: 'Confirmed Bookings', value: stats.confirmedBookings, sub: 'Dates locked', icon: CalendarCheck, accent: 'bg-sky-100 text-sky-700' },
    { label: 'Upcoming Journeys', value: stats.upcomingJourneys, sub: 'Active / future', icon: Navigation, accent: 'bg-indigo-100 text-indigo-700' },
    { label: 'Completed Trips', value: stats.completedTrips, sub: 'Finished tours', icon: Flag, accent: 'bg-slate-200 text-slate-700' },
  ];

  return (
    <>
      <SeoHead title="Admin Overview" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-paris-navy">Dashboard Overview</h2>
            <p className="text-sm text-paris-muted">
              Live snapshot of your 4-coach fleet and incoming booking requests.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-paris-navy hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="card-luxury flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 sm:p-5">
                <div className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl ${kpi.accent}`}>
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-ui text-[11px] sm:text-xs font-medium text-paris-muted truncate">{kpi.label}</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-paris-navy leading-tight">
                    {kpi.value}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-paris-muted leading-snug">{kpi.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Today's 4-Bus Live Status */}
        <div className="card-luxury p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-paris-navy">
              Today&apos;s Fleet Status ({dayjs().format('DD MMM YYYY')})
            </h3>
            <Link to="/admin/calendar" className="text-xs font-semibold text-paris-gold-dark hover:underline inline-flex items-center gap-1">
              Full Calendar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.todayFleetStatus.map((bus) => (
              <div key={bus.busId} className="rounded-2xl border border-slate-200 bg-paris-light p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-ui text-xs font-bold text-paris-navy">{bus.code}</span>
                  <StatusBadge status={bus.status} className="!text-[10px] !px-2.5 !py-0.5" />
                </div>
                <p className="mt-2 font-display text-base font-bold text-paris-navy">{bus.name}</p>
                <p className="text-xs text-paris-muted">
                  {bus.capacity} Seats • {bus.registrationNumber}
                </p>
                {bus.reasons?.length > 0 && (
                  <p className="mt-2 text-[11px] text-rose-700 leading-snug">{bus.reasons[0]}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Requests */}
        <div className="card-luxury overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="font-display text-xl font-bold text-paris-navy">
              Recent Booking Enquiries
            </h3>
            <Link to="/admin/bookings" className="text-xs font-semibold text-paris-gold-dark hover:underline inline-flex items-center gap-1">
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.recentRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-paris-muted">
              No booking enquiries received yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-paris-muted">
                  <tr>
                    <th className="px-5 py-3">Ref</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Route</th>
                    <th className="px-5 py-3">Dates</th>
                    <th className="px-5 py-3">Pax</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-paris-navy whitespace-nowrap">
                        {req.bookingReference}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-paris-navy">{req.customer.fullName}</p>
                        <p className="text-xs text-paris-muted">{req.customer.displayMobile}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-paris-slate">
                        {req.pickupLocation} → {req.destination}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-paris-slate whitespace-nowrap">
                        {dayjs(req.startDate).format('DD MMM')} – {dayjs(req.returnDate).format('DD MMM YYYY')}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-paris-navy">
                        {req.passengerCount}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/bookings?open=${req.id}`}
                          className="text-xs font-semibold text-paris-gold-dark hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
