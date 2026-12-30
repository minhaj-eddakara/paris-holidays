import React, { useEffect, useState, useCallback } from 'react';
import {
  Bus,
  Save,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Users,
  Plus,
  X,
} from 'lucide-react';
import api from '../../api/client';
import SeoHead from '../../components/common/SeoHead';

export default function AdminFleetPage() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [facilityInput, setFacilityInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadBuses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/buses/admin/all');
      setBuses(res.data.data.buses || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Unable to load fleet.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuses();
  }, [loadBuses]);

  const startEdit = (bus) => {
    setFeedback({ type: '', message: '' });
    setEditing({
      ...bus,
      facilities: Array.isArray(bus.facilities) ? [...bus.facilities] : [],
      unavailableFrom: bus.unavailableFrom || '',
      unavailableUntil: bus.unavailableUntil || '',
      unavailableReason: bus.unavailableReason || '',
    });
    setFacilityInput('');
  };

  const addFacility = () => {
    const val = facilityInput.trim();
    if (!val || !editing) return;
    setEditing((prev) => ({ ...prev, facilities: [...prev.facilities, val] }));
    setFacilityInput('');
  };

  const removeFacility = (idx) => {
    setEditing((prev) => ({
      ...prev,
      facilities: prev.facilities.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      await api.put(`/buses/admin/${editing.id}`, {
        name: editing.name,
        registrationNumber: editing.registrationNumber,
        capacity: Number(editing.capacity),
        acType: editing.acType,
        shortDescription: editing.shortDescription,
        description: editing.description,
        facilities: editing.facilities,
        isActive: editing.isActive,
        isManuallyUnavailable: editing.isManuallyUnavailable,
        unavailableReason: editing.unavailableReason || null,
        unavailableFrom: editing.unavailableFrom || null,
        unavailableUntil: editing.unavailableUntil || null,
      });
      setFeedback({ type: 'success', message: `${editing.name} updated successfully.` });
      await loadBuses();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update coach.' });
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e, setAsMain = true) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    setFeedback({ type: '', message: '' });
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('setAsMain', String(setAsMain));
      const res = await api.post(`/buses/admin/${editing.id}/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = res.data.data.bus;
      setEditing((prev) => ({
        ...prev,
        mainImage: updated.mainImage,
        galleryImages: updated.galleryImages,
      }));
      setFeedback({ type: 'success', message: 'Coach photograph uploaded successfully.' });
      await loadBuses();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Image upload failed.' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <>
      <SeoHead title="Fleet Management" />
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-paris-navy">Fleet Management</h2>
          <p className="text-sm text-paris-muted">
            Edit details, facilities, photos and availability controls for your four coaches.
            Exactly four bus records are maintained.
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

        {loading ? (
          <div className="flex h-48 items-center justify-center gap-2 text-paris-muted">
            <Loader2 className="h-6 w-6 animate-spin text-paris-gold-dark" /> Loading fleet...
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {buses.map((bus) => (
              <div
                key={bus.id}
                className={`card-luxury overflow-hidden flex flex-col ${
                  editing?.id === bus.id ? 'ring-2 ring-paris-gold' : ''
                }`}
              >
                <div className="relative h-36 bg-paris-dark">
                  <img
                    src={bus.mainImage}
                    alt={bus.name}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      bus.isActive && !bus.isManuallyUnavailable
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    {!bus.isActive
                      ? 'Inactive'
                      : bus.isManuallyUnavailable
                      ? 'Manually Unavail.'
                      : 'Active'}
                  </span>
                </div>
                <div className="p-4 flex flex-1 flex-col">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-paris-gold-dark">
                    {bus.code}
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-paris-navy">
                    {bus.name}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-paris-muted">
                    <Users className="h-3.5 w-3.5" /> {bus.capacity} Seats • {bus.registrationNumber}
                  </p>
                  <button
                    type="button"
                    onClick={() => startEdit(bus)}
                    className="btn-navy !py-2 !text-xs w-full mt-4"
                  >
                    Edit Coach
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Editor Form */}
        {editing && (
          <form onSubmit={handleSave} className="card-luxury p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <Bus className="h-6 w-6 text-paris-gold-dark" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-paris-gold-dark">
                    Editing {editing.code}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-paris-navy">
                    {editing.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-paris-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label-luxury">Bus Name</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="label-luxury">Registration Number</label>
                <input
                  type="text"
                  required
                  value={editing.registrationNumber}
                  onChange={(e) =>
                    setEditing((p) => ({ ...p, registrationNumber: e.target.value }))
                  }
                  className="input-luxury uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-luxury">Capacity</label>
                  <input
                    type="number"
                    min="10"
                    max="80"
                    required
                    value={editing.capacity}
                    onChange={(e) => setEditing((p) => ({ ...p, capacity: e.target.value }))}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="label-luxury">AC Type</label>
                  <select
                    value={editing.acType}
                    onChange={(e) => setEditing((p) => ({ ...p, acType: e.target.value }))}
                    className="input-luxury"
                  >
                    <option value="AC">AC</option>
                    <option value="NON_AC">Non-AC</option>
                    <option value="BOTH">AC &amp; Non-AC</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="label-luxury">Short Description (Shown on Cards)</label>
              <input
                type="text"
                required
                value={editing.shortDescription}
                onChange={(e) => setEditing((p) => ({ ...p, shortDescription: e.target.value }))}
                className="input-luxury"
              />
            </div>

            <div>
              <label className="label-luxury">Full Description (Detail Page)</label>
              <textarea
                rows="3"
                required
                value={editing.description}
                onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                className="input-luxury"
              />
            </div>

            {/* Facilities Editor */}
            <div>
              <label className="label-luxury">Facilities</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={facilityInput}
                  onChange={(e) => setFacilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addFacility();
                    }
                  }}
                  placeholder="Add facility (e.g. Pushback Seats)"
                  className="input-luxury flex-1"
                />
                <button type="button" onClick={addFacility} className="btn-navy !px-5">
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {editing.facilities.map((fac, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full bg-paris-light px-3.5 py-1.5 text-xs font-medium text-paris-navy border border-slate-200"
                  >
                    {fac}
                    <button
                      type="button"
                      onClick={() => removeFacility(idx)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label={`Remove ${fac}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Availability Controls */}
            <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) => setEditing((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-paris-navy"
                />
                <div>
                  <p className="text-sm font-semibold text-paris-navy">Bus Active in Fleet</p>
                  <p className="text-xs text-paris-muted">
                    Deactivating hides the bus from public availability.
                  </p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isManuallyUnavailable}
                  onChange={(e) =>
                    setEditing((p) => ({ ...p, isManuallyUnavailable: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-rose-600"
                />
                <div>
                  <p className="text-sm font-semibold text-paris-navy">Manual Unavailable Block</p>
                  <p className="text-xs text-paris-muted">
                    Block this bus manually (leave dates blank for indefinite).
                  </p>
                </div>
              </label>

              {editing.isManuallyUnavailable && (
                <>
                  <div>
                    <label className="label-luxury">Unavailable From</label>
                    <input
                      type="date"
                      value={editing.unavailableFrom}
                      onChange={(e) =>
                        setEditing((p) => ({ ...p, unavailableFrom: e.target.value }))
                      }
                      className="input-luxury"
                    />
                  </div>
                  <div>
                    <label className="label-luxury">Unavailable Until</label>
                    <input
                      type="date"
                      value={editing.unavailableUntil}
                      onChange={(e) =>
                        setEditing((p) => ({ ...p, unavailableUntil: e.target.value }))
                      }
                      className="input-luxury"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-luxury">Reason</label>
                    <input
                      type="text"
                      value={editing.unavailableReason}
                      onChange={(e) =>
                        setEditing((p) => ({ ...p, unavailableReason: e.target.value }))
                      }
                      placeholder="e.g. Permit renewal / reserved offline"
                      className="input-luxury"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Image Upload */}
            <div className="rounded-2xl border border-dashed border-slate-300 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={editing.mainImage}
                    alt={editing.name}
                    className="h-16 w-28 rounded-xl object-cover border"
                  />
                  <div>
                    <p className="text-sm font-semibold text-paris-navy">Coach Photographs</p>
                    <p className="text-xs text-paris-muted">JPG, PNG or WEBP up to 5 MB.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-paris-navy/20 bg-white px-4 py-2 text-xs font-semibold text-paris-navy hover:bg-slate-50">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Main Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImageUpload(e, true)}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-paris-slate hover:bg-slate-100">
                    <Plus className="h-3.5 w-3.5" />
                    Add to Gallery
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImageUpload(e, false)}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 px-6 py-2.5 text-xs font-semibold text-paris-slate hover:bg-slate-50"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-gold !px-7">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
