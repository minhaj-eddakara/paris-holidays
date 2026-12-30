import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Search,
  Loader2,
  X,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  Bus,
  Users,
  XCircle,
  Ban,
  Flag,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/common/StatusBadge';
import SeoHead from '../../components/common/SeoHead';
import { AC_LABELS } from '../../utils/constants';

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'];

export default function AdminBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modal state
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedBusId, setSelectedBusId] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [whatsappConfirmUrl, setWhatsappConfirmUrl] = useState('');

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/bookings/admin/requests', { params });
      setItems(res.data.data.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load booking requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchBookings, 200);
    return () => clearTimeout(t);
  }, [fetchBookings]);

  const openBooking = useCallback(async (id) => {
    setSelectedId(id);
    setDetail(null);
    setDetailLoading(true);
    setSelectedBusId('');
    setActionMessage('');
    setActionError('');
    setWhatsappConfirmUrl('');
    setActionReason('');
    try {
      const res = await api.get(`/bookings/admin/requests/${id}`);
      const d = res.data.data;
      setDetail(d);
      setInternalNotes(d.booking.ownerNotes || '');
      if (d.booking.whatsappConfirmUrl) {
        setWhatsappConfirmUrl(d.booking.whatsappConfirmUrl);
      }
      // Pre-select the customer's chosen coach if it is eligible for confirmation
      if (d.booking.status === 'PENDING' && d.booking.preferredBus?.id) {
        const match = d.fleetEvaluation?.buses?.find(
          (b) => b.busId === d.booking.preferredBus.id && b.isEligible
        );
        if (match) setSelectedBusId(String(match.busId));
      }
    } catch (err) {
      setActionError(err.message || 'Could not load booking details.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const openParam = searchParams.get('open');
    if (openParam) {
      openBooking(Number(openParam));
    }
  }, [searchParams, openBooking]);

  const closeModal = () => {
    setSelectedId(null);
    setDetail(null);
    if (searchParams.get('open')) {
      searchParams.delete('open');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleConfirm = async () => {
    if (!selectedBusId) {
      setActionError('Please select one eligible available bus before confirming.');
      return;
    }
    setActionLoading(true);
    setActionError('');
    setActionMessage('');
    try {
      const res = await api.post(`/bookings/admin/requests/${selectedId}/confirm`, {
        busId: Number(selectedBusId),
        internalNotes,
      });
      setWhatsappConfirmUrl(res.data.data.whatsappConfirmUrl);
      setActionMessage(
        'Booking confirmed! Bus dates are now blocked on the public availability calendar. Use the button below to send the WhatsApp confirmation message manually.'
      );
      await openBooking(selectedId);
      setWhatsappConfirmUrl(res.data.data.whatsappConfirmUrl);
      fetchBookings();
    } catch (err) {
      setActionError(err.message || 'Failed to confirm booking.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransition = async (action, label) => {
    setActionLoading(true);
    setActionError('');
    setActionMessage('');
    try {
      await api.post(`/bookings/admin/requests/${selectedId}/${action}`, {
        reason: actionReason,
        ownerNotes: internalNotes,
      });
      setActionMessage(`Booking ${label} successfully.`);
      await openBooking(selectedId);
      fetchBookings();
    } catch (err) {
      setActionError(err.message || `Failed to mark booking as ${label}.`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <SeoHead title="Booking Management" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-paris-navy">
              Booking Management
            </h2>
            <p className="text-sm text-paris-muted">
              Review enquiries, assign eligible coaches safely and confirm bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchBookings}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-paris-navy hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {/* Search & Status Filters */}
        <div className="card-luxury p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search reference, customer, mobile, destination..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-luxury pl-10 !py-2.5"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 font-ui text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-paris-navy text-white'
                    : 'bg-slate-100 text-paris-slate hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="card-luxury overflow-hidden">
          {loading ? (
            <div className="flex h-56 flex-col items-center justify-center gap-2 text-paris-muted">
              <Loader2 className="h-6 w-6 animate-spin text-paris-gold-dark" />
              <p className="text-xs">Loading bookings...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center text-sm text-paris-muted">
              No booking requests match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-paris-muted">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Journey Dates</th>
                    <th className="px-4 py-3">Pax</th>
                    <th className="px-4 py-3">Assigned Bus</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-paris-navy whitespace-nowrap">
                        {req.bookingReference}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-paris-navy">{req.customer.fullName}</p>
                        <p className="text-xs text-paris-muted">{req.customer.displayMobile}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-paris-slate max-w-[180px] truncate">
                        {req.pickupLocation} → {req.destination}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-paris-slate whitespace-nowrap">
                        {dayjs(req.startDate).format('DD MMM')} – {dayjs(req.returnDate).format('DD MMM YYYY')}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-paris-navy">
                        {req.passengerCount}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-paris-slate whitespace-nowrap">
                        {req.assignedBooking?.bus ? (
                          <span className="font-medium text-emerald-700">
                            {req.assignedBooking.bus.code} ({req.assignedBooking.bus.capacity})
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-paris-muted whitespace-nowrap">
                        {dayjs(req.createdAt).format('DD MMM, HH:mm')}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openBooking(req.id)}
                          className="btn-navy !px-3.5 !py-1.5 !text-[11px]"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Booking Detail & Intelligent Bus Assignment Modal */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-sm">
          <div className="relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-paris-dark px-6 py-4 text-white">
              <div>
                <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.22em] text-paris-gold">
                  Booking Review &amp; Coach Assignment
                </p>
                <h3 className="font-display text-xl font-bold">
                  {detail?.booking?.bookingReference || 'Loading...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 text-white/75 hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {detailLoading ? (
                <div className="flex h-48 items-center justify-center gap-2 text-paris-muted">
                  <Loader2 className="h-6 w-6 animate-spin text-paris-gold-dark" />
                  Evaluating fleet availability...
                </div>
              ) : detail ? (
                <>
                  {actionMessage && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                      <span>{actionMessage}</span>
                    </div>
                  )}
                  {actionError && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                      <span>{actionError}</span>
                    </div>
                  )}

                  {/* Summary Info */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusBadge status={detail.booking.status} className="!text-xs !px-4 !py-1.5" />
                    {whatsappConfirmUrl && (
                      <a
                        href={whatsappConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Send WhatsApp Confirmation
                      </a>
                    )}
                  </div>

                  <div className="grid gap-4 rounded-2xl bg-paris-light p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <span className="text-xs text-paris-muted block">Customer</span>
                      <strong className="text-paris-navy">{detail.booking.customer.fullName}</strong>
                      <p className="text-xs text-paris-slate">{detail.booking.customer.displayMobile}</p>
                      {detail.booking.customer.email && (
                        <p className="text-xs text-paris-muted">{detail.booking.customer.email}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-xs text-paris-muted block">Route</span>
                      <strong className="text-paris-navy">
                        {detail.booking.pickupLocation} → {detail.booking.destination}
                      </strong>
                      <p className="text-xs text-paris-slate">{detail.booking.tripCategoryLabel}</p>
                    </div>
                    <div>
                      <span className="text-xs text-paris-muted block">Dates &amp; Pickup Time</span>
                      <strong className="text-paris-navy">
                        {dayjs(detail.booking.startDate).format('DD MMM YYYY')} –{' '}
                        {dayjs(detail.booking.returnDate).format('DD MMM YYYY')}
                      </strong>
                      <p className="text-xs text-paris-slate">
                        {detail.booking.pickupTime} •{' '}
                        {detail.booking.preferredBus ? (
                          <strong>
                            Requested: {detail.booking.preferredBus.name} ({detail.booking.preferredBus.capacity} Seater)
                          </strong>
                        ) : (
                          <strong>{detail.booking.passengerCount} Passengers</strong>
                        )}
                      </p>
                    </div>
                    {(detail.booking.additionalNotes || detail.booking.specialRequirements) && (
                      <div className="sm:col-span-2 lg:col-span-3 border-t border-slate-200 pt-3">
                        <span className="text-xs text-paris-muted block">Customer Requirements</span>
                        <p className="mt-0.5 text-xs text-paris-navy">
                          {[detail.booking.additionalNotes, detail.booking.specialRequirements]
                            .filter(Boolean)
                            .join(' | ')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Assigned Coach if already confirmed */}
                  {detail.booking.assignedBooking?.bus && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Bus className="h-6 w-6 text-emerald-700" />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                            Assigned Coach
                          </p>
                          <p className="font-display text-lg font-bold text-paris-navy">
                            {detail.booking.assignedBooking.bus.name} (
                            {detail.booking.assignedBooking.bus.capacity} seats)
                          </p>
                          <p className="text-xs text-paris-slate">
                            Reg: {detail.booking.assignedBooking.bus.registrationNumber}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Intelligent 4-Bus Assignment Matrix (for Pending requests) */}
                  {detail.booking.status === 'PENDING' && (
                    <div className="space-y-3">
                      <h4 className="font-display text-lg font-bold text-paris-navy">
                        Coach Assignment
                        {detail.booking.preferredBus
                          ? ` (Customer selected: ${detail.booking.preferredBus.name})`
                          : ` (${detail.booking.passengerCount} passengers)`}
                      </h4>
                      <p className="text-xs text-paris-muted">
                        Select exactly one eligible coach. Coaches with insufficient capacity,
                        maintenance periods, or overlapping confirmed bookings are locked.
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {detail.fleetEvaluation.buses.map((bus) => {
                          const canPick = bus.isEligible;
                          const isPicked = Number(selectedBusId) === bus.busId;
                          return (
                            <button
                              key={bus.busId}
                              type="button"
                              disabled={!canPick}
                              onClick={() => setSelectedBusId(String(bus.busId))}
                              className={`text-left rounded-2xl border p-4 transition ${
                                isPicked
                                  ? 'border-paris-gold bg-paris-navy text-white shadow-md'
                                  : canPick
                                  ? 'border-emerald-200 bg-emerald-50/50 hover:border-paris-gold text-paris-navy'
                                  : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed opacity-80'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-ui text-xs font-bold">
                                  {bus.code} • {AC_LABELS[bus.acType] || bus.acType}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                    isPicked
                                      ? 'bg-paris-gold text-paris-dark'
                                      : canPick
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {canPick ? 'Eligible' : 'Unavailable'}
                                </span>
                              </div>
                              <p className="mt-1.5 font-display text-base font-bold">{bus.name}</p>
                              <p className={`text-xs inline-flex items-center gap-1 mt-0.5 ${isPicked ? 'text-white/80' : 'text-paris-muted'}`}>
                                <Users className="h-3.5 w-3.5" /> {bus.capacity} Seats • {bus.registrationNumber}
                              </p>

                              {!bus.capacitySufficient && (
                                <p className="mt-2 text-[11px] font-medium text-rose-700">
                                  Insufficient capacity ({bus.capacity} &lt; {detail.booking.passengerCount})
                                </p>
                              )}
                              {bus.reasons?.length > 0 && (
                                <ul className="mt-2 space-y-0.5 text-[11px] text-rose-700">
                                  {bus.reasons.map((r, i) => (
                                    <li key={i}>• {r}</li>
                                  ))}
                                </ul>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Internal Owner Notes */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="owner-notes" className="label-luxury">
                        Owner Internal Notes
                      </label>
                      <textarea
                        id="owner-notes"
                        rows="2"
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="Internal notes (not visible to customer)..."
                        className="input-luxury"
                      />
                    </div>
                    {['PENDING', 'CONFIRMED'].includes(detail.booking.status) && (
                      <div>
                        <label htmlFor="action-reason" className="label-luxury">
                          Rejection / Cancellation Reason (Optional)
                        </label>
                        <textarea
                          id="action-reason"
                          rows="2"
                          value={actionReason}
                          onChange={(e) => setActionReason(e.target.value)}
                          placeholder="Reason if rejecting or cancelling..."
                          className="input-luxury"
                        />
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                    {detail.booking.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleTransition('reject', 'rejected')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading || !selectedBusId}
                          onClick={handleConfirm}
                          className="btn-gold !px-6 !py-2.5 !text-xs"
                        >
                          {actionLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Assign Bus &amp; Confirm
                        </button>
                      </>
                    )}

                    {detail.booking.status === 'CONFIRMED' && (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleTransition('cancel', 'cancelled')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Ban className="h-4 w-4" /> Cancel &amp; Release Dates
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleTransition('complete', 'completed')}
                          className="btn-navy !px-6 !py-2.5 !text-xs"
                        >
                          <Flag className="h-4 w-4" /> Mark Completed
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-6 text-center text-sm text-rose-700">{actionError}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
