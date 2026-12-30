import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import dayjs from 'dayjs';
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Bus,
  Plus,
  X,
  Wrench,
  CalendarCheck,
  Trash2,
  Save,
  Ban,
  Flag,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import api from '../../api/client';
import SeoHead from '../../components/common/SeoHead';
import { TRIP_CATEGORIES } from '../../utils/constants';

function addOneDayInclusive(isoDate) {
  return dayjs(isoDate).add(1, 'day').format('YYYY-MM-DD');
}

function subtractOneDayInclusive(dateObj) {
  return dayjs(dateObj).subtract(1, 'day').format('YYYY-MM-DD');
}

export default function AdminCalendarPage() {
  const navigate = useNavigate();
  const [busFilter, setBusFilter] = useState('ALL');
  const [feed, setFeed] = useState({
    buses: [],
    confirmedBookings: [],
    pendingRequests: [],
    maintenance: [],
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [rangeBounds, setRangeBounds] = useState(() => ({
    startDate: dayjs().startOf('month').subtract(7, 'day').format('YYYY-MM-DD'),
    endDate: dayjs().endOf('month').add(7, 'day').format('YYYY-MM-DD'),
  }));

  // Inline Editor Modal State
  // modalMode: null | 'CREATE' | 'EDIT_BOOKING' | 'EDIT_MAINTENANCE' | 'VIEW_PENDING'
  const [modalMode, setModalMode] = useState(null);
  const [createTab, setCreateTab] = useState('MAINTENANCE'); // 'MAINTENANCE' | 'BOOKING'
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [confirmWhatsappUrl, setConfirmWhatsappUrl] = useState('');

  const [maintForm, setMaintForm] = useState({
    id: null,
    busId: '',
    startDate: '',
    endDate: '',
    reason: '',
    notes: '',
  });

  const [bookingForm, setBookingForm] = useState({
    id: null,
    bookingRequestId: null,
    bookingReference: '',
    busId: '',
    fullName: '',
    mobileNumber: '',
    email: '',
    pickupLocation: 'Nilambur',
    destination: '',
    startDate: '',
    returnDate: '',
    pickupTime: '06:00 AM',
    passengerCount: '',
    tripCategory: 'TOURISM',
    internalNotes: '',
    status: 'CONFIRMED',
  });

  const [pendingInfo, setPendingInfo] = useState(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        startDate: rangeBounds.startDate,
        endDate: rangeBounds.endDate,
      };
      if (busFilter !== 'ALL') params.busId = Number(busFilter);
      const res = await api.get('/availability/admin/calendar', { params });
      setFeed(res.data.data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not load fleet calendar.' });
    } finally {
      setLoading(false);
    }
  }, [rangeBounds, busFilter]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const showNotice = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev));
    }, 6000);
  };

  const closeModal = () => {
    setModalMode(null);
    setModalError('');
    setConfirmWhatsappUrl('');
    setPendingInfo(null);
  };

  const openCreateModal = ({ busId = '', startDate, endDate, defaultTab = 'MAINTENANCE' }) => {
    const resolvedBusId = busId
      ? String(busId)
      : busFilter !== 'ALL'
      ? String(busFilter)
      : feed.buses[0]?.id
      ? String(feed.buses[0].id)
      : '';
    const busObj = feed.buses.find((b) => String(b.id) === resolvedBusId);
    const sDate = startDate || dayjs().format('YYYY-MM-DD');
    const eDate = endDate || sDate;

    setModalError('');
    setConfirmWhatsappUrl('');
    setCreateTab(defaultTab);
    setMaintForm({
      id: null,
      busId: resolvedBusId,
      startDate: sDate,
      endDate: eDate,
      reason: '',
      notes: '',
    });
    setBookingForm({
      id: null,
      bookingRequestId: null,
      bookingReference: '',
      busId: resolvedBusId,
      fullName: '',
      mobileNumber: '',
      email: '',
      pickupLocation: 'Nilambur',
      destination: '',
      startDate: sDate,
      returnDate: eDate,
      pickupTime: '06:00 AM',
      passengerCount: busObj ? String(busObj.capacity) : '',
      tripCategory: 'TOURISM',
      internalNotes: '',
      status: 'CONFIRMED',
    });
    setModalMode('CREATE');
  };

  const openEditMaintenance = (m) => {
    setModalError('');
    setConfirmWhatsappUrl('');
    setMaintForm({
      id: m.id,
      busId: String(m.busId),
      startDate: m.startDate,
      endDate: m.endDate,
      reason: m.reason || '',
      notes: m.notes || '',
    });
    setModalMode('EDIT_MAINTENANCE');
  };

  const openEditBooking = (b) => {
    setModalError('');
    setConfirmWhatsappUrl('');
    setBookingForm({
      id: b.id,
      bookingRequestId: b.bookingRequestId,
      bookingReference: b.bookingReference,
      busId: String(b.busId),
      fullName: b.customerName,
      mobileNumber: b.mobileNumber,
      email: '',
      pickupLocation: b.pickupLocation,
      destination: b.destination,
      startDate: b.startDate,
      returnDate: b.endDate,
      pickupTime: '06:00 AM',
      passengerCount: String(b.passengerCount),
      tripCategory: 'TOURISM',
      internalNotes: '',
      status: b.status,
    });
    setModalMode('EDIT_BOOKING');
    // Fetch full detail to populate exact pickup time, notes & WhatsApp confirmation URL
    api
      .get(`/bookings/admin/requests/${b.bookingRequestId}`)
      .then((res) => {
        const full = res.data.data.booking;
        setBookingForm((prev) => ({
          ...prev,
          pickupTime: full.pickupTime || prev.pickupTime,
          internalNotes: full.ownerNotes || '',
          tripCategory: full.tripCategory || prev.tripCategory,
          status: full.status,
        }));
        if (full.whatsappConfirmUrl) {
          setConfirmWhatsappUrl(full.whatsappConfirmUrl);
        }
      })
      .catch(() => {});
  };

  // Save new Maintenance block
  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      await api.post('/maintenance', {
        busId: Number(maintForm.busId),
        startDate: maintForm.startDate,
        endDate: maintForm.endDate,
        reason: maintForm.reason,
        notes: maintForm.notes,
      });
      await loadFeed();
      closeModal();
      showNotice('success', 'Maintenance block added to the calendar. Public availability updated.');
    } catch (err) {
      setModalError(err.message || 'Could not add maintenance block.');
    } finally {
      setSaving(false);
    }
  };

  // Update existing Maintenance block
  const handleUpdateMaintenance = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      await api.put(`/maintenance/${maintForm.id}`, {
        busId: Number(maintForm.busId),
        startDate: maintForm.startDate,
        endDate: maintForm.endDate,
        reason: maintForm.reason,
        notes: maintForm.notes,
      });
      await loadFeed();
      closeModal();
      showNotice('success', 'Maintenance dates updated on the calendar.');
    } catch (err) {
      setModalError(err.message || 'Could not update maintenance block.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMaintenance = async () => {
    if (!window.confirm('Remove this maintenance block and make the coach available again?')) return;
    setSaving(true);
    setModalError('');
    try {
      await api.delete(`/maintenance/${maintForm.id}`);
      await loadFeed();
      closeModal();
      showNotice('success', 'Maintenance block removed. Dates are now free.');
    } catch (err) {
      setModalError(err.message || 'Could not remove maintenance block.');
    } finally {
      setSaving(false);
    }
  };

  // Create new Confirmed Offline Booking directly from Calendar
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      const isPending = bookingForm.status === 'PENDING';
      const res = await api.post('/bookings/admin/manual', {
        status: bookingForm.status,
        busId: isPending ? null : Number(bookingForm.busId),
        fullName: bookingForm.fullName,
        mobileNumber: bookingForm.mobileNumber,
        email: bookingForm.email,
        pickupLocation: bookingForm.pickupLocation,
        destination: bookingForm.destination,
        startDate: bookingForm.startDate,
        returnDate: bookingForm.returnDate,
        pickupTime: bookingForm.pickupTime,
        passengerCount: Number(bookingForm.passengerCount),
        tripCategory: bookingForm.tripCategory,
        internalNotes: bookingForm.internalNotes,
      });
      await loadFeed();
      setConfirmWhatsappUrl(res.data.data.whatsappConfirmUrl || '');
      showNotice(
        'success',
        isPending
          ? `Pending booking ${res.data.data.booking.bookingReference} added (dates are not blocked yet).`
          : `Confirmed booking ${res.data.data.booking.bookingReference} added to calendar.`
      );
      closeModal();
    } catch (err) {
      setModalError(err.message || 'Could not add booking.');
    } finally {
      setSaving(false);
    }
  };

  // Update Confirmed Booking (dates, coach, route, notes)
  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      await api.put(`/bookings/admin/requests/${bookingForm.bookingRequestId}/reschedule`, {
        busId: Number(bookingForm.busId),
        startDate: bookingForm.startDate,
        returnDate: bookingForm.returnDate,
        pickupLocation: bookingForm.pickupLocation,
        destination: bookingForm.destination,
        pickupTime: bookingForm.pickupTime,
        passengerCount: Number(bookingForm.passengerCount),
        internalNotes: bookingForm.internalNotes,
      });
      await loadFeed();
      closeModal();
      showNotice('success', 'Booking schedule updated successfully.');
    } catch (err) {
      setModalError(err.message || 'Could not update booking schedule.');
    } finally {
      setSaving(false);
    }
  };

  const handleBookingStatusAction = async (action, label) => {
    if (
      action === 'cancel' &&
      !window.confirm('Cancel this booking and release the assigned coach dates?')
    ) {
      return;
    }
    setSaving(true);
    setModalError('');
    try {
      await api.post(`/bookings/admin/requests/${bookingForm.bookingRequestId}/${action}`, {
        reason: `Updated from Fleet Calendar`,
        ownerNotes: bookingForm.internalNotes,
      });
      await loadFeed();
      closeModal();
      showNotice('success', `Booking ${label}. Fleet availability updated.`);
    } catch (err) {
      setModalError(err.message || `Could not mark booking as ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  // FullCalendar Drag & Drop / Resize handler
  const handleEventMoveOrResize = async (changeInfo) => {
    const { kind, data } = changeInfo.event.extendedProps;
    const newStart = dayjs(changeInfo.event.start).format('YYYY-MM-DD');
    const newEnd = changeInfo.event.end
      ? subtractOneDayInclusive(changeInfo.event.end)
      : newStart;

    try {
      if (kind === 'MAINTENANCE') {
        await api.put(`/maintenance/${data.id}`, {
          startDate: newStart,
          endDate: newEnd < newStart ? newStart : newEnd,
        });
        showNotice('success', `Maintenance moved to ${newStart} – ${newEnd < newStart ? newStart : newEnd}.`);
      } else if (kind === 'BOOKING' && data.status === 'CONFIRMED') {
        await api.put(`/bookings/admin/requests/${data.bookingRequestId}/reschedule`, {
          startDate: newStart,
          returnDate: newEnd < newStart ? newStart : newEnd,
        });
        showNotice(
          'success',
          `Booking ${data.bookingReference} rescheduled to ${newStart} – ${newEnd < newStart ? newStart : newEnd}.`
        );
      } else {
        changeInfo.revert();
        return;
      }
      await loadFeed();
    } catch (err) {
      changeInfo.revert();
      showNotice('error', err.message || 'Could not move event due to a schedule conflict.');
    }
  };

  const events = useMemo(() => {
    const list = [];

    for (const b of feed.confirmedBookings) {
      list.push({
        id: `booking-${b.id}`,
        title: `${b.busCode}: ${b.customerName} (${b.destination})`,
        start: b.startDate,
        end: addOneDayInclusive(b.endDate),
        allDay: true,
        editable: b.status === 'CONFIRMED',
        backgroundColor: b.status === 'COMPLETED' ? '#0284c7' : '#e11d48',
        borderColor: b.status === 'COMPLETED' ? '#0284c7' : '#e11d48',
        textColor: '#ffffff',
        extendedProps: { kind: 'BOOKING', data: b },
      });
    }

    if (busFilter === 'ALL') {
      for (const p of feed.pendingRequests) {
        list.push({
          id: `pending-${p.id}`,
          title: `PENDING: ${p.customerName} (${p.passengerCount} pax)`,
          start: p.startDate,
          end: addOneDayInclusive(p.endDate),
          allDay: true,
          editable: false,
          backgroundColor: '#f59e0b',
          borderColor: '#d97706',
          textColor: '#071827',
          extendedProps: { kind: 'PENDING', data: p },
        });
      }
    }

    for (const m of feed.maintenance) {
      list.push({
        id: `maint-${m.id}`,
        title: `MAINT ${m.busCode}: ${m.reason}`,
        start: m.startDate,
        end: addOneDayInclusive(m.endDate),
        allDay: true,
        editable: true,
        backgroundColor: '#64748b',
        borderColor: '#475569',
        textColor: '#ffffff',
        extendedProps: { kind: 'MAINTENANCE', data: m },
      });
    }

    return list;
  }, [feed, busFilter]);

  const upcomingDays = useMemo(() => {
    const start = dayjs();
    return Array.from({ length: 14 }, (_, i) => start.add(i, 'day').format('YYYY-MM-DD'));
  }, []);

  const getCellState = (bus, iso) => {
    const groupBusIds = feed.buses
      .filter((x) => (x.vehicleGroup || x.code) === (bus.vehicleGroup || bus.code))
      .map((x) => x.id);

    const confirmed = feed.confirmedBookings.find(
      (b) => groupBusIds.includes(b.busId) && b.status === 'CONFIRMED' && b.startDate <= iso && b.endDate >= iso
    );
    if (confirmed) {
      const isSibling = confirmed.busId !== bus.id;
      return {
        kind: 'BOOKING',
        label: isSibling ? `(${confirmed.capacity})` : 'Booked',
        cls: isSibling
          ? 'bg-rose-200 text-rose-900 hover:bg-rose-300'
          : 'bg-rose-500 text-white hover:bg-rose-600',
        data: confirmed,
      };
    }

    const completed = feed.confirmedBookings.find(
      (b) => groupBusIds.includes(b.busId) && b.status === 'COMPLETED' && b.startDate <= iso && b.endDate >= iso
    );
    if (completed) {
      const isSibling = completed.busId !== bus.id;
      return {
        kind: 'BOOKING',
        label: isSibling ? `(${completed.capacity})` : 'Done',
        cls: isSibling
          ? 'bg-sky-100 text-sky-900 hover:bg-sky-200'
          : 'bg-sky-600 text-white hover:bg-sky-700',
        data: completed,
      };
    }

    const maint = feed.maintenance.find(
      (m) => groupBusIds.includes(m.busId) && m.startDate <= iso && m.endDate >= iso
    );
    if (maint) return { kind: 'MAINTENANCE', label: 'Maint.', cls: 'bg-slate-400 text-white hover:bg-slate-500', data: maint };

    if (
      !bus.isActive ||
      (bus.isManuallyUnavailable &&
        (!bus.unavailableFrom || bus.unavailableFrom <= iso) &&
        (!bus.unavailableUntil || bus.unavailableUntil >= iso))
    ) {
      return { kind: 'UNAVAILABLE', label: 'Unavail.', cls: 'bg-slate-500 text-white' };
    }

    return { kind: 'FREE', label: 'Free', cls: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 hover:ring-1 hover:ring-emerald-400' };
  };

  return (
    <>
      <SeoHead title="Admin Fleet Calendar" />
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-paris-navy">Fleet Calendar</h2>
            <p className="text-sm text-paris-muted">
              Click any coach cell or calendar date to add/edit bookings &amp; maintenance. Drag
              events to reschedule.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={busFilter}
              onChange={(e) => setBusFilter(e.target.value)}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-paris-navy focus:border-paris-gold focus:outline-none"
            >
              <option value="ALL">All 4 Coaches</option>
              {feed.buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name} ({b.capacity})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => openCreateModal({ defaultTab: 'BOOKING' })}
              className="btn-gold !px-4 !py-2 !text-xs"
            >
              <Plus className="h-4 w-4" /> Add Booking / Block
            </button>
            <button
              type="button"
              onClick={loadFeed}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-paris-navy hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback.message && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              {feedback.message}
            </span>
            <button
              type="button"
              onClick={() => setFeedback({ type: '', message: '' })}
              className="text-current opacity-60 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-paris-slate">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-emerald-500" /> Available (Click to book/block)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-rose-600" /> Confirmed Booking (Click/Drag to edit)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-amber-500" /> Pending Request (non-blocking)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-slate-500" /> Maintenance / Unavailable (Click/Drag to edit)
          </span>
        </div>

        {/* 14-Day Interactive 4-Bus Row Timeline Matrix */}
        {feed.buses.length > 0 && (
          <div className="card-luxury overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bus className="h-4 w-4 text-paris-gold-dark" />
                <h3 className="font-ui text-xs font-semibold uppercase tracking-wider text-paris-navy">
                  14-Day 4-Coach Schedule Matrix
                </h3>
              </div>
              <span className="text-[11px] text-paris-muted">
                Click any cell to edit or schedule instantly
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-50 px-4 py-2.5 text-left font-semibold text-paris-navy">
                      Coach
                    </th>
                    {upcomingDays.map((iso) => (
                      <th key={iso} className="px-1.5 py-2 text-center font-medium text-paris-muted">
                        <div>{dayjs(iso).format('ddd')}</div>
                        <div className="font-bold text-paris-navy">{dayjs(iso).format('DD')}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {feed.buses.map((bus) => (
                    <tr key={bus.id}>
                      <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-semibold text-paris-navy whitespace-nowrap border-r border-slate-100">
                        {bus.code}{' '}
                        <span className="text-paris-muted font-normal">({bus.capacity})</span>
                        {bus.vehicleGroup === 'COACH_A' && (
                          <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                            Same Bus
                          </span>
                        )}
                      </td>
                      {upcomingDays.map((iso) => {
                        const cell = getCellState(bus, iso);
                        return (
                          <td key={iso} className="px-1 py-2 text-center">
                            <button
                              type="button"
                              title={
                                cell.kind === 'BOOKING'
                                  ? `Edit booking: ${cell.data.customerName} (${cell.data.destination})`
                                  : cell.kind === 'MAINTENANCE'
                                  ? `Edit maintenance: ${cell.data.reason}`
                                  : cell.kind === 'FREE'
                                  ? `Add booking or maintenance for ${bus.code} on ${iso}`
                                  : 'Manage coach status in Fleet Manager'
                              }
                              onClick={() => {
                                if (cell.kind === 'FREE') {
                                  openCreateModal({ busId: bus.id, startDate: iso, endDate: iso, defaultTab: 'BOOKING' });
                                } else if (cell.kind === 'BOOKING') {
                                  openEditBooking(cell.data);
                                } else if (cell.kind === 'MAINTENANCE') {
                                  openEditMaintenance(cell.data);
                                } else {
                                  navigate('/admin/fleet');
                                }
                              }}
                              className={`block w-full rounded-md py-1 text-[10px] font-semibold transition cursor-pointer ${cell.cls}`}
                            >
                              {cell.label}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FullCalendar Interactive View */}
        <div className="card-luxury p-4 sm:p-6 relative">
          {loading && (
            <div className="absolute right-6 top-6 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs text-paris-muted shadow">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-paris-gold-dark" /> Updating...
            </div>
          )}
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,listDay',
            }}
            events={events}
            height="auto"
            selectable
            selectMirror
            editable
            eventDurationEditable
            datesSet={(arg) => {
              const s = dayjs(arg.start).format('YYYY-MM-DD');
              const e = dayjs(arg.end).format('YYYY-MM-DD');
              setRangeBounds((prev) =>
                prev.startDate === s && prev.endDate === e ? prev : { startDate: s, endDate: e }
              );
            }}
            dateClick={(info) => {
              openCreateModal({
                startDate: info.dateStr,
                endDate: info.dateStr,
                defaultTab: 'BOOKING',
              });
            }}
            select={(info) => {
              const startIso = dayjs(info.start).format('YYYY-MM-DD');
              const endIso = subtractOneDayInclusive(info.end);
              openCreateModal({
                startDate: startIso,
                endDate: endIso < startIso ? startIso : endIso,
                defaultTab: 'BOOKING',
              });
            }}
            eventClick={(info) => {
              const { kind, data } = info.event.extendedProps;
              if (kind === 'BOOKING') {
                openEditBooking(data);
              } else if (kind === 'MAINTENANCE') {
                openEditMaintenance(data);
              } else if (kind === 'PENDING') {
                setPendingInfo(data);
                setModalError('');
                setModalMode('VIEW_PENDING');
              }
            }}
            eventDrop={handleEventMoveOrResize}
            eventResize={handleEventMoveOrResize}
          />
        </div>
      </div>

      {/* Inline Editor Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-sm">
          <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-paris-dark px-6 py-4 text-white">
              <div>
                <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.22em] text-paris-gold">
                  Fleet Calendar Editor
                </p>
                <h3 className="font-display text-xl font-bold">
                  {modalMode === 'CREATE' && 'Add Booking or Maintenance Block'}
                  {modalMode === 'EDIT_BOOKING' && `Edit Booking ${bookingForm.bookingReference}`}
                  {modalMode === 'EDIT_MAINTENANCE' && 'Edit Maintenance Period'}
                  {modalMode === 'VIEW_PENDING' && `Pending Enquiry ${pendingInfo?.bookingReference || ''}`}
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

            <div className="p-6 space-y-5">
              {modalError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="break-words">{modalError}</span>
                </div>
              )}

              {/* CREATE MODE: Toggle Booking vs Maintenance */}
              {modalMode === 'CREATE' && (
                <>
                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateTab('BOOKING');
                        setModalError('');
                      }}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                        createTab === 'BOOKING'
                          ? 'bg-paris-navy text-white shadow'
                          : 'text-paris-slate hover:text-paris-navy'
                      }`}
                    >
                      <CalendarCheck className="h-4 w-4" /> Add Booking
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateTab('MAINTENANCE');
                        setModalError('');
                      }}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                        createTab === 'MAINTENANCE'
                          ? 'bg-paris-navy text-white shadow'
                          : 'text-paris-slate hover:text-paris-navy'
                      }`}
                    >
                      <Wrench className="h-4 w-4" /> Maintenance / Block
                    </button>
                  </div>

                  {createTab === 'BOOKING' ? (
                    <form onSubmit={handleCreateBooking} className="space-y-4">
                      {/* Booking Status Toggle: Confirmed vs Pending */}
                      <div>
                        <label className="label-luxury">Booking Status *</label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setBookingForm((p) => ({ ...p, status: 'CONFIRMED' }))}
                            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                              bookingForm.status === 'CONFIRMED'
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-paris-slate hover:border-emerald-300'
                            }`}
                          >
                            Confirmed (Blocks Coach Dates)
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingForm((p) => ({ ...p, status: 'PENDING' }))}
                            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                              bookingForm.status === 'PENDING'
                                ? 'border-amber-500 bg-amber-500 text-paris-dark shadow-sm'
                                : 'border-slate-200 bg-white text-paris-slate hover:border-amber-300'
                            }`}
                          >
                            Pending (Non-Blocking)
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        {bookingForm.status === 'CONFIRMED' ? (
                          <div className="sm:col-span-2">
                            <label className="label-luxury">Assign Coach *</label>
                            <select
                              required
                              value={bookingForm.busId}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                const b = feed.buses.find((x) => String(x.id) === nextId);
                                setBookingForm((p) => ({
                                  ...p,
                                  busId: nextId,
                                  passengerCount: p.passengerCount || (b ? String(b.capacity) : ''),
                                }));
                              }}
                              className="input-luxury"
                            >
                              <option value="">Choose coach...</option>
                              {feed.buses.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.code} — {b.name} ({b.capacity} seats)
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                            Pending bookings appear in <strong>Orange</strong> on the calendar and do
                            not block coach dates until you assign a bus and confirm them.
                          </div>
                        )}
                        <div>
                          <label className="label-luxury">Customer Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Rahul Menon"
                            value={bookingForm.fullName}
                            onChange={(e) => setBookingForm((p) => ({ ...p, fullName: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Mobile Number *</label>
                          <input
                            type="tel"
                            required
                            placeholder="10-digit number"
                            value={bookingForm.mobileNumber}
                            onChange={(e) => setBookingForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Pickup Location *</label>
                          <input
                            type="text"
                            required
                            value={bookingForm.pickupLocation}
                            onChange={(e) => setBookingForm((p) => ({ ...p, pickupLocation: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Destination *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Ooty / Wayanad"
                            value={bookingForm.destination}
                            onChange={(e) => setBookingForm((p) => ({ ...p, destination: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Start Date *</label>
                          <input
                            type="date"
                            required
                            value={bookingForm.startDate}
                            onChange={(e) => setBookingForm((p) => ({ ...p, startDate: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Return Date *</label>
                          <input
                            type="date"
                            required
                            min={bookingForm.startDate || undefined}
                            value={bookingForm.returnDate}
                            onChange={(e) => setBookingForm((p) => ({ ...p, returnDate: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Pickup Time *</label>
                          <input
                            type="text"
                            required
                            value={bookingForm.pickupTime}
                            onChange={(e) => setBookingForm((p) => ({ ...p, pickupTime: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Passengers *</label>
                          <input
                            type="number"
                            min="1"
                            max="80"
                            required
                            value={bookingForm.passengerCount}
                            onChange={(e) => setBookingForm((p) => ({ ...p, passengerCount: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">Trip Category</label>
                          <select
                            value={bookingForm.tripCategory}
                            onChange={(e) => setBookingForm((p) => ({ ...p, tripCategory: e.target.value }))}
                            className="input-luxury"
                          >
                            {TRIP_CATEGORIES.map((c) => (
                              <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="label-luxury">Internal Notes</label>
                          <input
                            type="text"
                            placeholder="Phone/walk-in booking note"
                            value={bookingForm.internalNotes}
                            onChange={(e) => setBookingForm((p) => ({ ...p, internalNotes: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                        <button type="button" onClick={closeModal} className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-paris-slate">
                          Cancel
                        </button>
                        <button type="submit" disabled={saving} className="btn-gold !px-6 !py-2.5 !text-xs">
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          {bookingForm.status === 'PENDING'
                            ? 'Save Pending Booking'
                            : 'Save Confirmed Booking'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleCreateMaintenance} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="label-luxury">Select Coach *</label>
                          <select
                            required
                            value={maintForm.busId}
                            onChange={(e) => setMaintForm((p) => ({ ...p, busId: e.target.value }))}
                            className="input-luxury"
                          >
                            <option value="">Choose coach...</option>
                            {feed.buses.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.code} — {b.name} ({b.capacity} seats)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="label-luxury">Start Date *</label>
                          <input
                            type="date"
                            required
                            value={maintForm.startDate}
                            onChange={(e) => setMaintForm((p) => ({ ...p, startDate: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div>
                          <label className="label-luxury">End Date *</label>
                          <input
                            type="date"
                            required
                            min={maintForm.startDate || undefined}
                            value={maintForm.endDate}
                            onChange={(e) => setMaintForm((p) => ({ ...p, endDate: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="label-luxury">Reason *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Scheduled Service / Tyre Change / Owner Block"
                            value={maintForm.reason}
                            onChange={(e) => setMaintForm((p) => ({ ...p, reason: e.target.value }))}
                            className="input-luxury"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="label-luxury">Notes (Optional)</label>
                          <textarea
                            rows="2"
                            value={maintForm.notes}
                            onChange={(e) => setMaintForm((p) => ({ ...p, notes: e.target.value }))}
                            placeholder="Workshop details..."
                            className="input-luxury"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                        <button type="button" onClick={closeModal} className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-paris-slate">
                          Cancel
                        </button>
                        <button type="submit" disabled={saving} className="btn-navy !px-6 !py-2.5 !text-xs">
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
                          Block Dates
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}

              {/* EDIT MAINTENANCE MODE */}
              {modalMode === 'EDIT_MAINTENANCE' && (
                <form onSubmit={handleUpdateMaintenance} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="label-luxury">Coach *</label>
                      <select
                        required
                        value={maintForm.busId}
                        onChange={(e) => setMaintForm((p) => ({ ...p, busId: e.target.value }))}
                        className="input-luxury"
                      >
                        {feed.buses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} — {b.name} ({b.capacity} seats)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-luxury">Start Date *</label>
                      <input
                        type="date"
                        required
                        value={maintForm.startDate}
                        onChange={(e) => setMaintForm((p) => ({ ...p, startDate: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">End Date *</label>
                      <input
                        type="date"
                        required
                        min={maintForm.startDate || undefined}
                        value={maintForm.endDate}
                        onChange={(e) => setMaintForm((p) => ({ ...p, endDate: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label-luxury">Reason *</label>
                      <input
                        type="text"
                        required
                        value={maintForm.reason}
                        onChange={(e) => setMaintForm((p) => ({ ...p, reason: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label-luxury">Notes</label>
                      <textarea
                        rows="2"
                        value={maintForm.notes}
                        onChange={(e) => setMaintForm((p) => ({ ...p, notes: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDeleteMaintenance}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove Block
                    </button>
                    <div className="flex gap-2">
                      <button type="button" onClick={closeModal} className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-paris-slate">
                        Cancel
                      </button>
                      <button type="submit" disabled={saving} className="btn-gold !px-6 !py-2 !text-xs">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Save Changes
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* EDIT BOOKING MODE */}
              {modalMode === 'EDIT_BOOKING' && (
                <form onSubmit={handleUpdateBooking} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paris-light p-3.5 text-xs">
                    <div>
                      <strong className="text-paris-navy">{bookingForm.fullName}</strong> •{' '}
                      <span className="text-paris-slate">{bookingForm.mobileNumber}</span>
                    </div>
                    {confirmWhatsappUrl && (
                      <a
                        href={confirmWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Confirm
                      </a>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="label-luxury">Assigned Coach *</label>
                      <select
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.busId}
                        onChange={(e) => setBookingForm((p) => ({ ...p, busId: e.target.value }))}
                        className="input-luxury"
                      >
                        {feed.buses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} — {b.name} ({b.capacity} seats)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-luxury">Start Date *</label>
                      <input
                        type="date"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.startDate}
                        onChange={(e) => setBookingForm((p) => ({ ...p, startDate: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">Return Date *</label>
                      <input
                        type="date"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        min={bookingForm.startDate || undefined}
                        value={bookingForm.returnDate}
                        onChange={(e) => setBookingForm((p) => ({ ...p, returnDate: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">Pickup Location</label>
                      <input
                        type="text"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.pickupLocation}
                        onChange={(e) => setBookingForm((p) => ({ ...p, pickupLocation: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">Destination</label>
                      <input
                        type="text"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.destination}
                        onChange={(e) => setBookingForm((p) => ({ ...p, destination: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">Pickup Time</label>
                      <input
                        type="text"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.pickupTime}
                        onChange={(e) => setBookingForm((p) => ({ ...p, pickupTime: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div>
                      <label className="label-luxury">Passengers</label>
                      <input
                        type="number"
                        min="1"
                        max="80"
                        required
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.passengerCount}
                        onChange={(e) => setBookingForm((p) => ({ ...p, passengerCount: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label-luxury">Internal Notes</label>
                      <input
                        type="text"
                        disabled={bookingForm.status !== 'CONFIRMED'}
                        value={bookingForm.internalNotes}
                        onChange={(e) => setBookingForm((p) => ({ ...p, internalNotes: e.target.value }))}
                        className="input-luxury"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    {bookingForm.status === 'CONFIRMED' ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleBookingStatusAction('cancel', 'cancelled')}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Ban className="h-3.5 w-3.5" /> Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleBookingStatusAction('complete', 'completed')}
                          className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                        >
                          <Flag className="h-3.5 w-3.5" /> Complete
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-paris-muted">
                        Status: {bookingForm.status} (Read-only)
                      </span>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/bookings?open=${bookingForm.bookingRequestId}`)}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold text-paris-slate hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Full View
                      </button>
                      {bookingForm.status === 'CONFIRMED' && (
                        <button type="submit" disabled={saving} className="btn-gold !px-5 !py-2 !text-xs">
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          Save Changes
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              )}

              {/* PENDING ENQUIRY VIEW */}
              {modalMode === 'VIEW_PENDING' && pendingInfo && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                    <p className="font-bold">{pendingInfo.customerName} — {pendingInfo.passengerCount} Passengers</p>
                    <p className="mt-1 text-xs">
                      {pendingInfo.pickupLocation} → {pendingInfo.destination}
                    </p>
                    <p className="mt-0.5 text-xs">
                      {dayjs(pendingInfo.startDate).format('DD MMM YYYY')} – {dayjs(pendingInfo.endDate).format('DD MMM YYYY')}
                    </p>
                  </div>
                  <p className="text-xs text-paris-muted">
                    Pending requests do not block availability. Open the booking manager to assign
                    an eligible coach and confirm.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={closeModal} className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-paris-slate">
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/bookings?open=${pendingInfo.id}`)}
                      className="btn-gold !px-6 !py-2 !text-xs"
                    >
                      Assign Bus &amp; Review
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
