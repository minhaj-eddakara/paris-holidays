import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Snowflake,
  CheckCircle2,
  CalendarCheck,
  MessageCircle,
  Loader2,
  Info,
} from 'lucide-react';
import api from '../api/client';
import SeoHead from '../components/common/SeoHead';
import PublicAvailabilityCalendar from '../components/calendar/PublicAvailabilityCalendar';
import { AC_LABELS, getWhatsAppLink } from '../utils/constants';

export default function FleetDetailPage() {
  const { idOrSlug } = useParams();
  const [bus, setBus] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/buses/${idOrSlug}`)
      .then((res) => {
        if (!active) return;
        const found = res.data.data.bus;
        setBus(found);
        setActiveImage(found.mainImage || '/images/hero-coach.jpg');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Coach details could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 pt-24 text-paris-muted">
        <Loader2 className="h-7 w-7 animate-spin text-paris-gold-dark" />
        <p className="text-sm">Loading coach profile...</p>
      </div>
    );
  }

  if (error || !bus) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36 pb-20 text-center">
        <h1 className="font-display text-3xl font-bold text-paris-navy">Coach Not Found</h1>
        <p className="mt-3 text-sm text-paris-muted">{error}</p>
        <Link to="/fleet" className="btn-navy mt-6">
          <ArrowLeft className="h-4 w-4" /> Back to Our Fleet
        </Link>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([bus.mainImage, ...(Array.isArray(bus.galleryImages) ? bus.galleryImages : [])].filter(Boolean))
  );
  const facilities = Array.isArray(bus.facilities) ? bus.facilities : [];

  return (
    <>
      <SeoHead
        title={`${bus.name} — ${bus.capacity} Seater Coach`}
        description={bus.shortDescription}
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/fleet"
            className="inline-flex items-center gap-2 text-xs font-medium text-paris-gold hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Our Fleet
          </Link>
          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-ui text-xs font-semibold uppercase tracking-[0.22em] text-paris-gold">
                {bus.code} • Private Tourist Coach
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{bus.name}</h1>
            </div>
            <div className="flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-paris-gold/40 bg-paris-gold/15 px-4 py-2 font-ui text-xs font-semibold text-paris-gold">
                <Users className="h-4 w-4" />
                {bus.capacity} Passengers
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-ui text-xs font-semibold text-white">
                <Snowflake className="h-4 w-4" />
                {AC_LABELS[bus.acType] || 'AC / Non-AC'}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Gallery */}
          <div className="lg:col-span-3 space-y-4">
            <div className="overflow-hidden rounded-3xl bg-paris-dark shadow-luxury">
              <img
                src={activeImage || bus.mainImage}
                alt={bus.name}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`overflow-hidden rounded-xl border-2 transition ${
                      activeImage === img
                        ? 'border-paris-gold shadow-md'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${bus.name} gallery ${i + 1}`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Panel */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card-luxury p-6">
              <h2 className="font-display text-2xl font-bold text-paris-navy">Coach Overview</h2>
              <p className="mt-3 text-sm leading-relaxed text-paris-muted">{bus.description}</p>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="font-ui text-xs font-semibold uppercase tracking-[0.2em] text-paris-gold-dark">
                  Facilities &amp; Features
                </h3>
                <ul className="mt-3 space-y-2">
                  {facilities.map((fac, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-paris-slate">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-paris-gold-dark" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-paris-light p-3.5 text-xs text-paris-slate">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-paris-navy" />
                <span>
                  Click <strong>Book This Coach</strong> below to pre-select{' '}
                  <strong>{bus.name}</strong> in the booking enquiry form and confirm via WhatsApp.
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to={`/book?busId=${bus.id}`}
                  className="btn-gold w-full"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Book This Coach
                </Link>
                <a
                  href={getWhatsAppLink(
                    `Hello PARIS HOLIDAYS, I am interested in hiring a ${bus.capacity}-seater private tourist coach (${bus.name}). Please share availability and rental details.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enquire on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Individual Coach Availability Calendar */}
        <div>
          <h2 className="font-display text-2xl font-bold text-paris-navy mb-4">
            {bus.name} Availability Calendar
          </h2>
          <PublicAvailabilityCalendar busId={bus.id} initialPassengers={String(bus.capacity)} />
        </div>
      </section>
    </>
  );
}
