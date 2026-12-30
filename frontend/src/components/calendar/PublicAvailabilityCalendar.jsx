import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/client';
import { AVAILABILITY_LEGEND } from '../../utils/constants';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const COLOR_STYLES = {
  available: 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100',
  limited: 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100',
  booked: 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100',
  maintenance: 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200',
};

const DOT_COLORS = {
  available: 'bg-emerald-500',
  limited: 'bg-amber-500',
  booked: 'bg-rose-500',
  maintenance: 'bg-slate-400',
};

export default function PublicAvailabilityCalendar({
  initialPassengers = '',
  onRangeSelect,
  busId = null,
}) {
  const today = dayjs();
  const [viewMonth, setViewMonth] = useState(today.startOf('month'));
  const [monthData, setMonthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [passengers] = useState(initialPassengers);
  const [rangeResult, setRangeResult] = useState(null);
  const [checkingRange, setCheckingRange] = useState(false);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const year = viewMonth.year();
      const month = viewMonth.month() + 1;
      const endpoint = busId ? `/availability/bus/${busId}` : '/availability';
      const res = await api.get(endpoint, { params: { year, month } });
      setMonthData(res.data.data);
    } catch (err) {
      setError(err.message || 'Unable to load availability data from server.');
    } finally {
      setLoading(false);
    }
  }, [viewMonth, busId]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  // Auto-refresh when user switches back to this tab so admin edits appear immediately
  useEffect(() => {
    const handleFocus = () => loadMonth();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadMonth]);

  const checkRange = useCallback(
    async (sDate, eDate, pax) => {
      if (!sDate || !eDate) return;
      setCheckingRange(true);
      try {
        const params = { startDate: sDate, endDate: eDate };
        if (pax && Number(pax) > 0) params.passengers = Number(pax);
        const res = await api.get('/availability/check', { params });
        setRangeResult(res.data.data);
        if (onRangeSelect) {
          onRangeSelect({ startDate: sDate, endDate: eDate, result: res.data.data });
        }
      } catch (err) {
        setError(err.message || 'Could not evaluate selected date range.');
      } finally {
        setCheckingRange(false);
      }
    },
    [onRangeSelect]
  );

  useEffect(() => {
    if (startDate && endDate) {
      checkRange(startDate, endDate, passengers);
    }
  }, [startDate, endDate, passengers, checkRange]);

  const dayMap = useMemo(() => {
    const map = new Map();
    if (monthData?.days) {
      for (const d of monthData.days) {
        map.set(d.date, d);
      }
    }
    return map;
  }, [monthData]);

  const calendarCells = useMemo(() => {
    const firstDayIdx = viewMonth.day();
    const totalDays = viewMonth.daysInMonth();
    const cells = [];
    for (let i = 0; i < firstDayIdx; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      cells.push(viewMonth.date(day).format('YYYY-MM-DD'));
    }
    return cells;
  }, [viewMonth]);

  const handleDayClick = (iso) => {
    if (iso < today.format('YYYY-MM-DD')) return;
    if (!startDate || (startDate && endDate)) {
      setStartDate(iso);
      setEndDate('');
      setRangeResult(null);
    } else if (iso < startDate) {
      setStartDate(iso);
      setEndDate(startDate);
    } else {
      setEndDate(iso);
    }
  };

  const clearSelection = () => {
    setStartDate('');
    setEndDate('');
    setRangeResult(null);
  };

  const isInRange = (iso) => {
    if (!startDate) return false;
    if (startDate && !endDate) return iso === startDate;
    return iso >= startDate && iso <= endDate;
  };

  return (
    <div className="space-y-6">
      <div className="card-luxury overflow-hidden">
        {/* Calendar Header */}
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-paris-dark px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.22em] text-paris-gold">
              Live Fleet Availability
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold">
              {viewMonth.format('MMMM YYYY')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMonth((m) => m.subtract(1, 'month'))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:border-paris-gold hover:text-paris-gold"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMonth(today.startOf('month'))}
              className="rounded-full border border-white/20 bg-white/5 px-4 py-2 font-ui text-xs font-medium text-white transition hover:border-paris-gold hover:text-paris-gold"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setViewMonth((m) => m.add(1, 'month'))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:border-paris-gold hover:text-paris-gold"
              aria-label="Next month"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={loadMonth}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:border-paris-gold hover:text-paris-gold"
              aria-label="Refresh availability"
              title="Refresh live availability"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Legend Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {AVAILABILITY_LEGEND.map((item) => (
              <div key={item.key} className="inline-flex items-center gap-2 text-xs text-paris-slate">
                <span className={`h-2.5 w-2.5 rounded-full ${item.dotClass}`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-2.5 sm:p-6">
          {error && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {error}
              </span>
              <button
                type="button"
                onClick={loadMonth}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-100"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex h-72 flex-col items-center justify-center gap-3 text-paris-muted">
              <Loader2 className="h-7 w-7 animate-spin text-paris-gold-dark" />
              <p className="text-sm font-medium">Checking live fleet availability...</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1.5 sm:mb-2">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="py-1.5 sm:py-2 text-center font-ui text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-paris-muted"
                  >
                    <span className="sm:hidden">{wd.slice(0, 2)}</span>
                    <span className="hidden sm:inline">{wd}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {calendarCells.map((iso, idx) => {
                  if (!iso) {
                    return <div key={`empty-${idx}`} className="h-16 sm:h-20" />;
                  }

                  const info = dayMap.get(iso);
                  const isPast = iso < today.format('YYYY-MM-DD');
                  const selected = isInRange(iso);
                  const isEndpoint = iso === startDate || iso === endDate;
                  const status = info?.colorStatus || 'available';
                  const styleClass = isPast
                    ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                    : COLOR_STYLES[status] || COLOR_STYLES.available;

                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={isPast}
                      onClick={() => handleDayClick(iso)}
                      className={`relative flex min-h-[68px] sm:min-h-[96px] flex-col items-start justify-between rounded-lg sm:rounded-xl border p-1 sm:p-2 text-left transition-all ${styleClass} ${
                        selected ? '!ring-2 !ring-paris-navy !border-paris-navy' : ''
                      } ${isEndpoint ? '!bg-paris-navy !text-white' : ''}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs sm:text-sm font-bold">
                          {Number(iso.slice(8, 10))}
                        </span>
                        {!isPast && (
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isEndpoint ? 'bg-paris-gold' : DOT_COLORS[status]
                            }`}
                          />
                        )}
                      </div>

                      {!isPast && info && (
                        <div className="w-full space-y-1">
                          {busId ? (
                            <span className={`block text-[9px] sm:text-[11px] font-semibold truncate ${isEndpoint ? 'text-paris-gold' : ''}`}>
                              {info.isAvailable ? 'Free' : info.status === 'BOOKED' ? 'Booked' : 'Maint.'}
                            </span>
                          ) : (
                            <>
                              <span className={`block text-[9px] sm:text-[10px] font-semibold leading-tight ${isEndpoint ? 'text-paris-gold' : ''}`}>
                                {info.availableCount}/{info.totalBuses} free
                              </span>
                              {/* Show physical coach badges: 30/34/40 (one shared bus) & 49 */}
                              {Array.isArray(info.physicalCoaches) && info.physicalCoaches.length > 0 && (
                                <div className="flex flex-col gap-0.5">
                                  {info.physicalCoaches.map((c) => (
                                    <span
                                      key={c.vehicleGroup}
                                      title={`${c.label}: ${
                                        c.isAvailable
                                          ? 'Available'
                                          : c.status === 'BOOKED'
                                          ? `Booked${c.bookedAsCapacity ? ` (${c.bookedAsCapacity} Seater)` : ''}`
                                          : 'Maintenance / Unavailable'
                                      }`}
                                      className={`truncate rounded px-0.5 sm:px-1 py-[1px] text-center text-[7px] sm:text-[9px] font-bold leading-tight tracking-tighter sm:tracking-normal ${
                                        c.isAvailable
                                          ? isEndpoint
                                            ? 'bg-emerald-500/85 text-white'
                                            : 'bg-emerald-600/15 text-emerald-900'
                                          : c.status === 'BOOKED'
                                          ? 'bg-rose-600 text-white'
                                          : 'bg-slate-500 text-white'
                                      }`}
                                    >
                                      {c.shortLabel}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-xs text-paris-muted">
                Note: <strong>30, 34 &amp; 40 Seater</strong> are three seating options of the{' '}
                <strong>same physical coach</strong> — booking any one blocks all three for those
                dates. <span className="font-semibold text-emerald-700">Green = available</span>,{' '}
                <span className="font-semibold text-rose-700">red = booked</span>,{' '}
                <span className="font-semibold text-slate-600">grey = maintenance</span>.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Selected Date Range Summary */}
      {(startDate || rangeResult) && (
        <div className="card-luxury border-paris-gold/40 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-paris-gold-dark">
                <Calendar className="h-3.5 w-3.5" />
                Selected Journey Range
              </div>
              <p className="mt-1.5 font-display text-xl font-bold text-paris-navy">
                {dayjs(startDate).format('DD MMM YYYY')}
                {endDate ? ` — ${dayjs(endDate).format('DD MMM YYYY')}` : ' (Select return date)'}
              </p>
              {rangeResult && (
                <p className="mt-1 text-sm text-paris-muted">
                  {rangeResult.totalDays} day{rangeResult.totalDays > 1 ? 's' : ''} selected •{' '}
                  <strong className="text-paris-navy">
                    {rangeResult.availableCount} of {rangeResult.totalFleet}
                  </strong>{' '}
                  buses free for the entire range
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-paris-slate hover:bg-slate-50"
              >
                Clear Dates
              </button>
              {startDate && endDate && rangeResult?.canAccommodate && (
                <Link
                  to={`/book?startDate=${startDate}&endDate=${endDate}${busId ? `&busId=${busId}` : ''}`}
                  className="btn-gold !py-2.5 !px-5 !text-xs"
                >
                  Book These Dates
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {checkingRange && (
            <div className="mt-4 flex items-center gap-2 text-xs text-paris-muted">
              <Loader2 className="h-4 w-4 animate-spin text-paris-gold-dark" />
              Evaluating all 4 buses for the entire date range...
            </div>
          )}

          {/* Show physical coach status immediately when clicking a single date */}
          {!busId && startDate && !endDate && dayMap.get(startDate)?.physicalCoaches && (
            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-paris-muted">
                Coach Status on {dayjs(startDate).format('DD MMM YYYY')}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {dayMap.get(startDate).physicalCoaches.map((c) => (
                  <div
                    key={c.vehicleGroup}
                    className={`rounded-xl border p-4 ${
                      c.isAvailable
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : c.status === 'BOOKED'
                        ? 'border-rose-200 bg-rose-50'
                        : 'border-slate-200 bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-xs font-bold text-paris-navy">
                        {c.isSharedCoach ? 'Convertible Coach (Same Bus)' : 'Dedicated Coach'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          c.isAvailable
                            ? 'bg-emerald-600 text-white'
                            : c.status === 'BOOKED'
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-500 text-white'
                        }`}
                      >
                        {c.isAvailable
                          ? 'Available'
                          : c.status === 'BOOKED'
                          ? c.bookedAsCapacity && c.isSharedCoach
                            ? `Booked (${c.bookedAsCapacity} Seater)`
                            : 'Booked'
                          : 'Maint.'}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-base font-bold text-paris-navy">
                      {c.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-paris-slate">
                      {c.isSharedCoach
                        ? `Bookable as ${c.capacities.join(', ')} seats (${c.codes.join(' / ')})`
                        : `${c.primaryName} (${c.codes.join(' / ')})`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rangeResult && !checkingRange && (
            <div className="mt-5 border-t border-slate-100 pt-5">
              {rangeResult.exceedsFleetCapacity ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  Our current fleet cannot accommodate <strong>{rangeResult.passengerCount}</strong>{' '}
                  passengers in a single bus (maximum single-bus capacity is{' '}
                  <strong>{rangeResult.maxFleetCapacity}</strong>). Please contact us on WhatsApp to
                  discuss alternate arrangements.
                </div>
              ) : rangeResult.canAccommodate ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    {rangeResult.eligibleCount} eligible coach
                    {rangeResult.eligibleCount > 1 ? 'es are' : ' is'} available for your entire
                    journey ({rangeResult.eligibleCapacities.join(', ')} seater options).
                  </div>
                  <p className="text-xs text-paris-muted">
                    Final coach assignment is completed by the owner after verifying your enquiry and
                    passenger requirements on WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  No coach with sufficient capacity is available for every day in this selected
                  range. Please choose alternate dates or message us on WhatsApp.
                </div>
              )}

              {/* Per-bus status cards showing exact coach name & booked/free state */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {rangeResult.buses.map((b) => (
                  <div
                    key={b.busId}
                    className={`rounded-xl border p-3.5 ${
                      b.isAvailable && b.capacitySufficient
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : b.status === 'BOOKED'
                        ? 'border-rose-200 bg-rose-50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-xs font-bold text-paris-navy">{b.code}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          b.isAvailable && b.capacitySufficient
                            ? 'bg-emerald-600 text-white'
                            : b.status === 'BOOKED'
                            ? 'bg-rose-600 text-white'
                            : b.isAvailable
                            ? 'bg-slate-400 text-white'
                            : 'bg-slate-500 text-white'
                        }`}
                      >
                        {!b.isAvailable
                          ? b.status === 'BOOKED'
                            ? 'Booked'
                            : 'Maint.'
                          : b.capacitySufficient
                          ? 'Available'
                          : 'Too Small'}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-sm font-bold text-paris-navy">
                      {b.name}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-paris-muted">
                      <Users className="h-3 w-3 text-paris-gold-dark" />
                      {b.capacity} Seats
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
