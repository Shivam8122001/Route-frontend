import { useEffect, useState } from 'react';
import { fetchReport, getCsvExportUrl } from '../api';

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function ReportsView({ companies, refreshKey, onEdit, onDelete, onViewRoute }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [company, setCompany] = useState('ALL');
  const [tripType, setTripType] = useState('ALL');
  const [guard, setGuard] = useState('ALL');
  const [activePreset, setActivePreset] = useState('all');

  const [report, setReport] = useState({
    summary: {
      totalEntries: 0,
      pickupCount: 0,
      dropCount: 0,
      guardYesCount: 0,
      guardNoCount: 0,
      activeCompanies: 0,
      routesUploaded: 0
    },
    companyBreakdown: [],
    trips: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function buildParams(override = {}) {
    const src = { from, to, company, tripType, guard, ...override };
    const params = {};
    if (src.from) params.from = src.from;
    if (src.to) params.to = src.to;
    if (src.company && src.company !== 'ALL') params.company = src.company;
    if (src.tripType && src.tripType !== 'ALL') params.tripType = src.tripType;
    if (src.guard && src.guard !== 'ALL') params.guard = src.guard;
    return params;
  }

  async function loadReport(override = {}) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReport(buildParams(override));
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, [refreshKey]);

  function applyPreset(preset) {
    setActivePreset(preset);
    const now = new Date();
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0);
    const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59);

    let nextFrom = '';
    let nextTo = '';
    if (preset === 'today') {
      nextFrom = toLocalInputValue(startOfDay(now));
      nextTo = toLocalInputValue(endOfDay(now));
    } else if (preset === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      nextFrom = toLocalInputValue(startOfDay(y));
      nextTo = toLocalInputValue(endOfDay(y));
    } else if (preset === 'last7') {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      nextFrom = toLocalInputValue(startOfDay(s));
      nextTo = toLocalInputValue(endOfDay(now));
    } else if (preset === 'month') {
      nextFrom = toLocalInputValue(new Date(now.getFullYear(), now.getMonth(), 1, 0, 0));
      nextTo = toLocalInputValue(endOfDay(now));
    }

    setFrom(nextFrom);
    setTo(nextTo);
    loadReport({ from: nextFrom, to: nextTo });
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    setActivePreset('');
    loadReport();
  }

  function handleReset() {
    setFrom('');
    setTo('');
    setCompany('ALL');
    setTripType('ALL');
    setGuard('ALL');
    setActivePreset('all');
    loadReport({ from: '', to: '', company: 'ALL', tripType: 'ALL', guard: 'ALL' });
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="card-header">
          <h2>Custom Date &amp; Time Filter</h2>
          <a
            className="btn btn-secondary btn-sm"
            href={getCsvExportUrl(buildParams())}
          >
            Export CSV
          </a>
        </div>

        <div className="presets">
          {[
            ['today', 'Today'],
            ['yesterday', 'Yesterday'],
            ['last7', 'Last 7 Days'],
            ['month', 'This Month'],
            ['all', 'All Time']
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={activePreset === key ? 'preset-btn active' : 'preset-btn'}
              onClick={() => applyPreset(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <form className="filter-grid" onSubmit={handleFilterSubmit}>
          <div className="field">
            <label htmlFor="filter-from">From Date &amp; Time</label>
            <input
              id="filter-from"
              type="datetime-local"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-to">To Date &amp; Time</label>
            <input
              id="filter-to"
              type="datetime-local"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-company">Company</label>
            <select
              id="filter-company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            >
              <option value="ALL">All Companies</option>
              {companies.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              value={tripType}
              onChange={(e) => setTripType(e.target.value)}
            >
              <option value="ALL">All</option>
              <option value="Pickup">Pickup</option>
              <option value="Drop">Drop</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-guard">Guard</label>
            <select
              id="filter-guard"
              value={guard}
              onChange={(e) => setGuard(e.target.value)}
            >
              <option value="ALL">All</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>

          <div className="filter-actions">
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>Reset</button>
          </div>
        </form>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Trips</span>
          <strong className="kpi-value">{report.summary.totalEntries}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pickups</span>
          <strong className="kpi-value">{report.summary.pickupCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Drops</span>
          <strong className="kpi-value">{report.summary.dropCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Guard (Yes)</span>
          <strong className="kpi-value">{report.summary.guardYesCount}</strong>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Company-wise Work Summary</h2>
          <span className="badge badge-muted">
            {loading ? 'Loading...' : `${report.summary.activeCompanies} companies`}
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Total</th>
                <th>Pickups</th>
                <th>Drops</th>
                <th>Guard Yes / No</th>
                <th>Share</th>
                <th>Routes</th>
              </tr>
            </thead>
            <tbody>
              {report.companyBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-cell">No work found for the selected filter.</td>
                </tr>
              ) : (
                report.companyBreakdown.map((row) => (
                  <tr key={row.company}>
                    <td><strong>{row.company}</strong></td>
                    <td><span className="badge badge-info">{row.totalEntries}</span></td>
                    <td>{row.pickups}</td>
                    <td>{row.drops}</td>
                    <td>{row.guardYes} / {row.guardNo}</td>
                    <td>
                      <div className="share-bar-wrap">
                        <div className="share-bar">
                          <div className="share-bar-fill" style={{ width: `${row.workSharePercent}%` }} />
                        </div>
                        <span>{row.workSharePercent}%</span>
                      </div>
                    </td>
                    <td>{row.routesUploaded}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Filtered Entries</h2>
          <span className="badge badge-info">{report.trips.length} entries</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Type</th>
                <th>Company</th>
                <th>Guard</th>
                <th>Route Image</th>
                <th>Note</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {report.trips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-cell">No entries match the selected filter.</td>
                </tr>
              ) : (
                report.trips.map((t) => (
                  <tr key={t._id}>
                    <td>{t.tripDate}</td>
                    <td><strong>{t.time?.display}</strong></td>
                    <td>
                      <span className={`badge ${t.tripType === 'Pickup' ? 'badge-info' : 'badge-warn'}`}>
                        {t.tripType}
                      </span>
                    </td>
                    <td><strong>{t.company}</strong></td>
                    <td>
                      <span className={`badge ${t.guard ? 'badge-success' : 'badge-muted'}`}>
                        {t.guard ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      {t.routeImage ? (
                        <button type="button" className="link-btn" onClick={() => onViewRoute(t)}>
                          View Image
                        </button>
                      ) : (
                        <span className="optional">None</span>
                      )}
                    </td>
                    <td className="notes-cell">{t.note || '—'}</td>
                    <td>
                      <div className="action-group">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(t)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(t._id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
