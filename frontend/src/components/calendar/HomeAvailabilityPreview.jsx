import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  ArrowRight,
  Loader2,
  Bus,
  CheckCircle2,
  XCircle,
  Wrench,
} from 'lucide-react';
import api from '../../api/client';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const CELL_STYLES = {
  available: 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100',
  limited: 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100',
  booked: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
  maintenance: 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200',
};

const DOT_STYLES = {
  available: 'bg-emerald-500',
  limited: 'bg-amber-500',
  booked: 'bg-rose-500',
  maintenance: 'bg-slate-400',
};

export default function HomeAvailabilityPreview() {
  const today = useMemo(() => dayjs(), []);
  const todayIso = today.format('YYYY-MM-DD');

  const [viewMonth, setViewMonth] = useState(today.startOf('month'));
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [monthData, setMonthData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/availability', {
        params: { year: viewMonth.year(), month: viewMonth.month() + 1 },
      });
      setMonthData(res.data.data);
    } catch {
      setMonthData(null);
    } finally {
      setLoading(false);
    }
  }, [viewMonth]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    const onFocus = () => loadMonth();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadMonth]);

  const dayMap = useMemo(() => {
    const map = new Map();
    if (monthData?.days) {
      for (const d of monthData.days) map.set(d.date, d);
    }
    return map;
  }, [monthData]);

  const cells = useMemo(() => {
    const firstIdx = viewMonth.day();
    const totalDays = viewMonth.daysInMonth();
    const list = [];
    for (let i = 0; i < firstIdx; i += 1) list.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      list.push(viewMonth.date(d).format('YYYY-MM-DD'));
    }
    return list;
  }, [viewMonth]);

  const selectedDay = dayMap.get(selectedIso) || null;
  const anyAvailable = selectedDay ? selectedDay.availableCount > 0 : false;

  return (
    <section
      id="live-availability"
      className="relative z-20 mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 pt-6 sm:-mt-14 pb-6 sm:pb-8"
    >
      <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-paris-gold/35 bg-white shadow-luxury">
        {/* Top Accent Banner */}
        <div className="flex flex-col gap-3.5 bg-gradient-to-r from-paris-dark via-paris-navy to-paris-midnight px-4 py-4 sm:px-7 sm:py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-paris-gold/20 text-paris-gold ring-1 ring-paris-gold/40">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 font-ui text-[10px] font-bold uppercase tracking-[0.22em] text-paris-gold">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live Fleet Schedule
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                Check Live Bus Availability
              </h2>
            </div>
          </div>

          <Link
            to="/availability"
            className="btn-gold !py-2.5 !px-5 !text-xs w-full sm:w-auto shrink-0"
          >
            Open Full Calendar
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Main 2-Column Body */}
        <div className="grid gap-0 lg:grid-cols-12">
          {/* Left: Interactive Mini Monthly Calendar */}
          <div className="p-4 sm:p-6 lg:col-span-7 border-b lg:border-b-0 lg:border-r border-slate-100">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg sm:text-xl font-bold text-paris-navy">
                {viewMonth.format('MMMM YYYY')}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMonth((m) => m.subtract(1, 'month'))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-paris-navy transition hover:border-paris-gold hover:bg-paris-gold/10"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMonth(today.startOf('month'));
                    setSelectedIso(todayIso);
                  }}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 font-ui text-[11px] font-semibold text-paris-navy transition hover:border-paris-gold"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setViewMonth((m) => m.add(1, 'month'))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-paris-navy transition hover:border-paris-gold hover:bg-paris-gold/10"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex h-56 flex-col items-center justify-center gap-2 text-paris-muted">
                <Loader2 className="h-6 w-6 animate-spin text-paris-gold-dark" />
                <p className="text-xs font-medium">Loading live calendar...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 gap-1 mb-1.5">
                  {WEEKDAYS.map((wd) => (
                    <div
                      key={wd}
                      className="py-1 text-center font-ui text-[10px] font-semibold uppercase tracking-wider text-paris-muted"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {cells.map((iso, idx) => {
                    if (!iso) return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
                    const isPast = iso < todayIso;
                    const info = dayMap.get(iso);
                    const status = info?.colorStatus || 'available';
                    const isSelected = iso === selectedIso;

                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={isPast}
                        onClick={() => setSelectedIso(iso)}
                        className={`relative flex h-10 sm:h-11 flex-col items-center justify-center rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                          isPast
                            ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                            : isSelected
                            ? 'border-paris-navy bg-paris-navy text-white shadow-md scale-[1.04] z-10'
                            : CELL_STYLES[status]
                        }`}
                      >
                        <span className="leading-none">{Number(iso.slice(8, 10))}</span>
                        {!isPast && (
                          <span
                            className={`mt-1 h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-paris-gold' : DOT_STYLES[status]
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Compact Color Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3.5 text-[11px] font-medium text-paris-slate">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Limited
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Fully Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Maintenance
              </span>
            </div>
          </div>

          {/* Right: Selected Date Coach Breakdown & Quick Action */}
          <div className="flex flex-col justify-between bg-paris-light/70 p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-paris-gold-dark">
                  Selected Date
                </p>
                {selectedDay && (
                  <span
                    className={`rounded-full px-3 py-0.5 font-ui text-[10px] font-bold uppercase ${
                      selectedDay.availableCount === selectedDay.totalBuses
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedDay.availableCount > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {selectedDay.availableCount}/{selectedDay.totalBuses} Coaches Free
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-paris-navy leading-tight">
                {dayjs(selectedIso).format('DD MMM YYYY')}
                <span className="block sm:inline sm:ml-2 font-sans text-xs font-medium text-paris-muted mt-0.5 sm:mt-0">
                  {dayjs(selectedIso).format('dddd')}
                </span>
              </h3>

              {/* Coach Cards */}
              <div className="mt-4 space-y-2.5">
                {selectedDay?.physicalCoaches ? (
                  selectedDay.physicalCoaches.map((c) => {
                    const isBooked = c.status === 'BOOKED';
                    const isMaint = c.status === 'MAINTENANCE' || c.status === 'UNAVAILABLE';
                    return (
                      <div
                        key={c.vehicleGroup}
                        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-2xl border bg-white p-3 sm:p-3.5 shadow-sm transition ${
                          c.isAvailable
                            ? 'border-emerald-200'
                            : isBooked
                            ? 'border-rose-200'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div
                            className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${
                              c.isAvailable
                                ? 'bg-emerald-50 text-emerald-600'
                                : isBooked
                                ? 'bg-rose-50 text-rose-600'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Bus className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-sm sm:text-base font-bold text-paris-navy leading-tight">
                              {c.label}
                            </p>
                            <p className="text-[11px] text-paris-muted truncate">
                              {c.isSharedCoach
                                ? 'Convertible (Same Coach)'
                                : c.primaryName}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 font-ui text-[10px] font-bold uppercase ${
                            c.isAvailable
                              ? 'bg-emerald-600 text-white'
                              : isBooked
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-500 text-white'
                          }`}
                        >
                          {c.isAvailable ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Free
                            </>
                          ) : isBooked ? (
                            <>
                              <XCircle className="h-3 w-3" />{' '}
                              {c.bookedAsCapacity && c.isSharedCoach
                                ? `Booked (${c.bookedAsCapacity})`
                                : 'Booked'}
                            </>
                          ) : isMaint ? (
                            <>
                              <Wrench className="h-3 w-3" /> Maint.
                            </>
                          ) : (
                            'Unavail.'
                          )}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4 text-center text-xs text-paris-muted">
                    Select any date in the calendar to view live coach status.
                  </div>
                )}
              </div>
            </div>

            {/* Action CTAs */}
            <div className="mt-5 space-y-2.5">
              {anyAvailable ? (
                <Link
                  to={`/book?startDate=${selectedIso}&endDate=${selectedIso}`}
                  className="btn-gold w-full !min-h-[48px]"
                >
                  Book for {dayjs(selectedIso).format('DD MMM')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/availability"
                  className="btn-navy w-full !min-h-[48px]"
                >
                  Check Other Available Dates
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <p className="text-center text-[11px] text-paris-muted">
                Tap any date above to preview coach availability instantly
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
