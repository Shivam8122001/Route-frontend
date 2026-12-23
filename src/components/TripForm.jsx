import { useEffect, useState } from 'react';
import { resolveFileUrl } from '../api';

function getCurrentTimeParts() {
  const now = new Date();
  let totalMinutes = now.getHours() * 60 + now.getMinutes();
  totalMinutes = Math.round(totalMinutes / 5) * 5;
  const wrapped = totalMinutes % (24 * 60);
  let h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return {
    hour: String(h).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period
  };
}

function formatTodayLabel(isoDate) {
  if (isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  }
  return new Date().toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

export default function TripForm({
  companies,
  todayDate,
  editingTrip,
  onAddCompany,
  onSubmit,
  onCancelEdit
}) {
  const initialTime = getCurrentTimeParts();
  const [hour, setHour] = useState(initialTime.hour);
  const [minute, setMinute] = useState(initialTime.minute);
  const [period, setPeriod] = useState(initialTime.period);
  const [tripType, setTripType] = useState('Pickup');
  const [company, setCompany] = useState('');
  const [guard, setGuard] = useState('no');
  const [note, setNote] = useState('');
  const [routeFile, setRouteFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [removeExistingRoute, setRemoveExistingRoute] = useState(false);

  const [showAddCompany, setShowAddCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingTrip) {
      setHour(String(editingTrip.time.hour).padStart(2, '0'));
      const roundedMin = Math.round(editingTrip.time.minute / 5) * 5;
      setMinute(String(roundedMin === 60 ? 55 : roundedMin).padStart(2, '0'));
      setPeriod(editingTrip.time.period);
      setTripType(editingTrip.tripType);
      setCompany(editingTrip.company);
      setGuard(editingTrip.guard ? 'yes' : 'no');
      setNote(editingTrip.note || '');
      setRouteFile(null);
      setRemoveExistingRoute(false);
      setPreviewUrl(editingTrip.routeImage ? resolveFileUrl(editingTrip.routeImage.url) : '');
      setError('');
    } else {
      resetFields();
    }
  }, [editingTrip]);

  function resetFields() {
    const now = getCurrentTimeParts();
    setHour(now.hour);
    setMinute(now.minute);
    setPeriod(now.period);
    setTripType('Pickup');
    setCompany('');
    setGuard('no');
    setNote('');
    setRouteFile(null);
    setPreviewUrl('');
    setRemoveExistingRoute(false);
    setError('');
  }

  function handleSetNow() {
    const now = getCurrentTimeParts();
    setHour(now.hour);
    setMinute(now.minute);
    setPeriod(now.period);
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, JPEG, WEBP, GIF).');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be 10 MB or smaller.');
      e.target.value = '';
      return;
    }
    setError('');
    setRouteFile(file);
    setRemoveExistingRoute(false);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveImage() {
    setRouteFile(null);
    setPreviewUrl('');
    if (editingTrip?.routeImage) {
      setRemoveExistingRoute(true);
    }
  }

  async function handleSaveNewCompany() {
    const clean = newCompanyName.trim();
    if (!clean) return;
    try {
      const added = await onAddCompany(clean);
      setCompany(added);
      setNewCompanyName('');
      setShowAddCompany(false);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!company) {
      setError('Please select a company name.');
      return;
    }

    const formData = new FormData();
    formData.append('hour', String(Number(hour)));
    formData.append('minute', String(Number(minute)));
    formData.append('period', period);
    formData.append('tripType', tripType);
    formData.append('company', company);
    formData.append('guard', guard);
    formData.append('note', note.trim());
    if (removeExistingRoute) formData.append('removeRoute', 'true');
    if (routeFile) formData.append('routeImage', routeFile);

    setSaving(true);
    try {
      await onSubmit(formData, editingTrip?._id || null);
      if (!editingTrip) resetFields();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2>{editingTrip ? 'Edit Entry' : 'New Driver Entry'}</h2>
        <span className="badge badge-info" title="Automatically set to current day">
          {formatTodayLabel(editingTrip ? editingTrip.tripDate : todayDate)}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {/* Single Time Field: Hour : Min : AM/PM */}
        <div className="field">
          <div className="label-row">
            <label htmlFor="time-hour">Time *</label>
            <button type="button" className="link-btn" onClick={handleSetNow}>
              Use Current Time
            </button>
          </div>

          <div className="time-picker">
            <select
              id="time-hour"
              value={hour}
              onChange={(e) => setHour(e.target.value)}
              aria-label="Hour"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>

            <span className="time-colon">:</span>

            <select
              id="time-minute"
              value={minute}
              onChange={(e) => setMinute(e.target.value)}
              aria-label="Minute"
            >
              {MINUTES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <div className="segmented compact" role="group" aria-label="AM or PM">
              <button
                type="button"
                className={period === 'AM' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setPeriod('AM')}
              >
                AM
              </button>
              <button
                type="button"
                className={period === 'PM' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setPeriod('PM')}
              >
                PM
              </button>
            </div>
          </div>
        </div>

        {/* Pickup or Drop */}
        <div className="field">
          <label>Trip Type *</label>
          <div className="segmented full" role="group" aria-label="Trip Type">
            <button
              type="button"
              className={tripType === 'Pickup' ? 'seg-btn active pickup' : 'seg-btn'}
              onClick={() => setTripType('Pickup')}
            >
              Pickup
            </button>
            <button
              type="button"
              className={tripType === 'Drop' ? 'seg-btn active drop' : 'seg-btn'}
              onClick={() => setTripType('Drop')}
            >
              Drop
            </button>
          </div>
        </div>

        {/* Company Name */}
        <div className="field">
          <div className="label-row">
            <label htmlFor="company-select">Company Name *</label>
            <button
              type="button"
              className="link-btn"
              onClick={() => setShowAddCompany((v) => !v)}
            >
              + New Company
            </button>
          </div>
          <select
            id="company-select"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            required
          >
            <option value="">Select company...</option>
            {companies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {showAddCompany && (
            <div className="inline-add">
              <input
                type="text"
                placeholder="Enter company name"
                value={newCompanyName}
                maxLength={80}
                onChange={(e) => setNewCompanyName(e.target.value)}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleSaveNewCompany}>
                Add
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setShowAddCompany(false);
                  setNewCompanyName('');
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Guard (Yes / No) */}
        <div className="field">
          <label>Guard *</label>
          <div className="segmented full" role="group" aria-label="Guard">
            <button
              type="button"
              className={guard === 'yes' ? 'seg-btn active yes' : 'seg-btn'}
              onClick={() => setGuard('yes')}
            >
              Yes
            </button>
            <button
              type="button"
              className={guard === 'no' ? 'seg-btn active no' : 'seg-btn'}
              onClick={() => setGuard('no')}
            >
              No
            </button>
          </div>
        </div>

        {/* Upload Route (Image) */}
        <div className="field">
          <label htmlFor="route-image-input">
            Upload Route (Image) <span className="optional">(optional)</span>
          </label>
          <label htmlFor="route-image-input" className="dropzone">
            <input
              id="route-image-input"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageSelect}
              hidden
            />
            <span className="dropzone-title">Tap or click to upload route image</span>
            <span className="dropzone-hint">PNG, JPG, WEBP or GIF (max 10 MB)</span>
          </label>

          {previewUrl && (
            <div className="file-preview">
              <img src={previewUrl} alt="Route preview" />
              <div className="file-meta">
                <strong>{routeFile ? routeFile.name : editingTrip?.routeImage?.originalName}</strong>
                <span>
                  {routeFile
                    ? formatBytes(routeFile.size)
                    : `Uploaded (${formatBytes(editingTrip?.routeImage?.size)})`}
                </span>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleRemoveImage}>
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Note */}
        <div className="field">
          <label htmlFor="trip-note">
            Note <span className="optional">(optional)</span>
          </label>
          <textarea
            id="trip-note"
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write any remark, waiting time, location, or toll note..."
          />
          <div className="char-count">{note.length}/1000</div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingTrip ? 'Update Entry' : 'Save'}
          </button>
          {editingTrip && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
