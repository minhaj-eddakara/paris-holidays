import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Snowflake, CalendarCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AC_LABELS } from '../../utils/constants';

export default function BusCard({ bus, compact = false }) {
  const facilities = Array.isArray(bus.facilities) ? bus.facilities : [];

  return (
    <article className="group card-luxury flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-luxury">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-paris-dark">
        <img
          src={bus.mainImage || '/images/hero-coach.jpg'}
          alt={`${bus.name} - ${bus.capacity} seater luxury tourist coach`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-paris-dark/80 via-paris-dark/15 to-transparent" />

        {/* Capacity Pill */}
        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-paris-dark/85 px-3 py-1.5 font-ui text-xs font-semibold text-paris-gold backdrop-blur-sm border border-paris-gold/35">
          <Users className="h-3.5 w-3.5" />
          {bus.capacity} Seats
        </div>

        {bus.vehicleGroup === 'COACH_A' && (
          <div className="absolute bottom-3 left-4 rounded-full bg-amber-500/95 px-3 py-1 font-ui text-[10px] font-bold uppercase tracking-wide text-paris-dark shadow">
            30 / 34 / 40 Seater (Same Coach)
          </div>
        )}

        {/* AC Pill */}
        <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-ui text-[11px] font-semibold text-paris-navy">
          <Snowflake className="h-3 w-3 text-paris-gold-dark" />
          {AC_LABELS[bus.acType] || 'AC / Non-AC'}
        </div>

        {!bus.isActive && (
          <div className="absolute bottom-3 left-4 rounded-full bg-slate-800/90 px-3 py-1 text-[11px] font-semibold text-white">
            Currently Inactive
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.18em] text-paris-gold-dark">
              {bus.code}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-paris-navy">{bus.name}</h3>
          </div>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-paris-muted line-clamp-3">
          {bus.shortDescription}
        </p>

        {!compact && facilities.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
            {facilities.slice(0, 3).map((item, idx) => (
              <li key={idx} className="flex items-center gap-2 text-xs text-paris-slate">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-paris-gold-dark" />
                <span className="truncate">{item}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-5 flex flex-col sm:flex-row gap-2.5">
          <Link
            to={`/fleet/${bus.slug || bus.id}`}
            className="btn-navy !px-4 !py-2.5 !text-xs flex-1 !min-h-[42px]"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to={`/book?busId=${bus.id}`}
            className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-paris-gold bg-paris-gold/15 px-4 py-2.5 font-ui text-xs font-semibold text-paris-navy transition-colors hover:bg-paris-gold hover:text-paris-dark"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-paris-gold-dark" />
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
}
