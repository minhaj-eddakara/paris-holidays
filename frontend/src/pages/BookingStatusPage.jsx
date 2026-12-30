import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Search,
  Loader2,
  AlertTriangle,
  Bus,
  Users,
  Calendar,
  MapPin,
  Clock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import api from '../api/client';
import SeoHead from '../components/common/SeoHead';
import StatusBadge from '../components/common/StatusBadge';
import { AC_LABELS } from '../utils/constants';

export default function BookingStatusPage() {
  const [searchParams] = useSearchParams();
  const [bookingReference, setBookingReference] = useState(searchParams.get('ref') || '');
  const [mobileNumber, setMobileNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post('/bookings/track', {
        bookingReference: bookingReference.trim().toUpperCase(),
        mobileNumber: mobileNumber.trim(),
      });
      setResult(res.data.data);
    } catch (err) {
      setError(
        err.message ||
          'No matching booking was found. Please check your Booking Reference and registered Mobile Number.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Track Booking Status"
        description="Track your PARIS HOLIDAYS private tourist coach booking status using your booking reference and registered mobile number."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-14 text-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Verified Lookup
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Booking Status</h1>
          <p className="mt-3 text-sm text-white/75 sm:text-base">
            Enter both your Booking Reference and registered Mobile Number to view your journey
            status and assigned coach details.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <form onSubmit={handleSearch} className="card-luxury p-6 sm:p-8 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="track-ref" className="label-luxury">Booking Reference *</label>
              <input
                id="track-ref"
                type="text"
                required
                placeholder="e.g. PH-20261229-ABCDE"
                value={bookingReference}
                onChange={(e) => setBookingReference(e.target.value)}
                className="input-luxury uppercase"
              />
            </div>
            <div>
              <label htmlFor="track-mobile" className="label-luxury">
                Registered Mobile Number *
              </label>
              <input
                id="track-mobile"
                type="tel"
                required
                placeholder="e.g. 9876543210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="input-luxury"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
              <ShieldCheck className="h-4 w-4 text-paris-gold-dark" />
              Protected verification — customer data stays private.
            </p>
            <button type="submit" disabled={loading} className="btn-navy !px-7">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Check Status
            </button>
          </div>
        </form>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="card-luxury overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-paris-dark px-6 py-5 text-white">
              <div>
                <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-paris-gold">
                  Booking Reference
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold tracking-wide">
                  {result.bookingReference}
                </h2>
              </div>
              <StatusBadge status={result.status} className="!text-xs !px-4 !py-1.5" />
            </div>

            <div className="p-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-paris-light p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
                    <MapPin className="h-3.5 w-3.5 text-paris-gold-dark" /> Journey Route
                  </span>
                  <p className="mt-1 font-semibold text-paris-navy">
                    {result.pickupLocation} → {result.destination}
                  </p>
                </div>
                <div className="rounded-xl bg-paris-light p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
                    <Calendar className="h-3.5 w-3.5 text-paris-gold-dark" /> Journey Dates
                  </span>
                  <p className="mt-1 font-semibold text-paris-navy">
                    {dayjs(result.startDate).format('DD MMM YYYY')} –{' '}
                    {dayjs(result.returnDate).format('DD MMM YYYY')}
                  </p>
                </div>
                <div className="rounded-xl bg-paris-light p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
                    <Clock className="h-3.5 w-3.5 text-paris-gold-dark" /> Pickup Time
                  </span>
                  <p className="mt-1 font-semibold text-paris-navy">{result.pickupTime}</p>
                </div>
                <div className="rounded-xl bg-paris-light p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
                    <Users className="h-3.5 w-3.5 text-paris-gold-dark" /> Coach &amp; Purpose
                  </span>
                  <p className="mt-1 font-semibold text-paris-navy">
                    {(result.assignedBus || result.selectedBus)?.name ||
                      `${result.passengerCount} Seater`}{' '}
                    • {result.tripCategoryLabel}
                  </p>
                </div>
              </div>

              {result.assignedBus ? (
                <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center">
                  <img
                    src={result.assignedBus.mainImage || '/images/hero-coach.jpg'}
                    alt={result.assignedBus.name}
                    className="h-24 w-36 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <p className="font-ui text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Assigned Coach
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-bold text-paris-navy">
                      {result.assignedBus.name}
                    </h3>
                    <p className="mt-1 text-sm text-paris-slate">
                      Capacity: <strong>{result.assignedBus.capacity} Passengers</strong> •{' '}
                      {AC_LABELS[result.assignedBus.acType] || 'AC / Non-AC'}
                    </p>
                    {result.confirmedAt && (
                      <p className="mt-1 text-xs text-emerald-800">
                        Confirmed on {dayjs(result.confirmedAt).format('DD MMM YYYY, h:mm A')}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-paris-slate">
                  <Bus className="mt-0.5 h-5 w-5 shrink-0 text-paris-gold-dark" />
                  <p>
                    {result.status === 'PENDING'
                      ? 'Your enquiry is pending owner review. Coach assignment details will appear here once confirmed.'
                      : `Current status: ${result.status}. Please reach out on WhatsApp if you need any assistance.`}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-paris-muted">
                  Need to update your trip details or discuss rental pricing?
                </p>
                <a
                  href={result.businessWhatsApp?.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp {result.businessWhatsApp?.display}
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
