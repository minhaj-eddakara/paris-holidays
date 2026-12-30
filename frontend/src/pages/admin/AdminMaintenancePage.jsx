import React, { useEffect, useState, useCallback } from 'react';
import dayjs from 'dayjs';
import {
  Wrench,
  Plus,
  Trash2,
  Edit3,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import api from '../../api/client';
import SeoHead from '../../components/common/SeoHead';

const EMPTY_FORM = {
  busId: '',
  startDate: '',
  endDate: '',
  reason: '',
  notes: '',
};

export default function AdminMaintenancePage() {
  const [buses, setBuses] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [busRes, maintRes] = await Promise.all([
        api.get('/buses/admin/all'),
        api.get('/maintenance'),
      ]);
      setBuses(busRes.data.data.buses || []);
      setRecords(maintRes.data.data.records || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not load maintenance data.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = { ...form, busId: Number(form.busId) };
      if (editingId) {
        await api.put(`/maintenance/${editingId}`, payload);
        setFeedback({ type: 'success', message: 'Maintenance record updated.' });
      } else {
        await api.post('/maintenance', payload);
        setFeedback({
          type: 'success',
          message: 'Maintenance scheduled. Affected bus dates are now blocked immediately.',
        });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save maintenance record.' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rec) => {
    setEditingId(rec.id);
    setForm({
      busId: String(rec.busId),
      startDate: rec.startDate,
      endDate: rec.endDate,
      reason: rec.reason,
      notes: rec.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this maintenance block and restore coach availability?')) return;
    setFeedback({ type: '', message: '' });
    try {
      await api.delete(`/maintenance/${id}`);
      setFeedback({
        type: 'success',
        message: 'Maintenance record removed. Public availability updated.',
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not delete record.' });
    }
  };

  return (
    <>
      <SeoHead title="Maintenance Management" />
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-paris-navy">
            Maintenance Management
          </h2>
          <p className="text-sm text-paris-muted">
            Schedule service blocks for any coach. Maintenance immediately updates public
            availability and prevents booking assignments during those dates.
          </p>
        </div>

        {feedback.message && (
          <div
            className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            {feedback.message}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="card-luxury p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-paris-navy inline-flex items-center gap-2">
              <Wrench className="h-5 w-5 text-paris-gold-dark" />
              {editingId ? 'Edit Maintenance Period' : 'Add Maintenance Period'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-paris-muted hover:text-paris-navy"
              >
                <X className="h-4 w-4" /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-luxury">Select Coach *</label>
              <select
                required
                value={form.busId}
                onChange={(e) => setForm((p) => ({ ...p, busId: e.target.value }))}
                className="input-luxury"
              >
                <option value="">Choose coach...</option>
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name} ({b.capacity})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-luxury">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">End Date *</label>
              <input
                type="date"
                required
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Reason *</label>
              <input
                type="text"
                required
                placeholder="e.g. Scheduled Service"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                className="input-luxury"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label-luxury">Notes (Optional)</label>
              <input
                type="text"
                placeholder="Workshop details, technician notes..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="input-luxury"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-gold !px-6 !py-3 shrink-0">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editingId ? 'Update Maintenance' : 'Schedule Maintenance'}
            </button>
          </div>
        </form>

        {/* Records Table */}
        <div className="card-luxury overflow-hidden">
          {loading ? (
            <div className="flex h-40 items-center justify-center gap-2 text-paris-muted">
              <Loader2 className="h-6 w-6 animate-spin text-paris-gold-dark" /> Loading...
            </div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-sm text-paris-muted">
              No maintenance periods scheduled. All active coaches are clear of maintenance blocks.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-paris-muted">
                  <tr>
                    <th className="px-5 py-3">Coach</th>
                    <th className="px-5 py-3">Dates</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Notes</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-semibold text-paris-navy whitespace-nowrap">
                        {rec.bus?.code} — {rec.bus?.name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-paris-slate whitespace-nowrap">
                        {dayjs(rec.startDate).format('DD MMM YYYY')} –{' '}
                        {dayjs(rec.endDate).format('DD MMM YYYY')}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-paris-navy">
                        {rec.reason}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-paris-muted">{rec.notes || '—'}</td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEdit(rec)}
                          className="mr-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-paris-navy hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rec.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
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
    </>
  );
}
