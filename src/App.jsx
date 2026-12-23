import { useEffect, useState } from 'react';
import {
  addCompany,
  checkAuth,
  createTrip,
  deleteTrip,
  fetchCompanies,
  fetchTrips,
  login,
  logout,
  setUnauthorizedHandler,
  updateTrip
} from './api';
import LoginView from './components/LoginView';
import TripForm from './components/TripForm';
import ReportsView from './components/ReportsView';
import RouteModal from './components/RouteModal';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState(null);

  const [activeTab, setActiveTab] = useState('entry');
  const [companies, setCompanies] = useState([]);
  const [trips, setTrips] = useState([]);
  const [todayDate, setTodayDate] = useState('');
  const [editingTrip, setEditingTrip] = useState(null);
  const [previewTrip, setPreviewTrip] = useState(null);
  const [reportRefreshKey, setReportRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);

  function showToast(message, variant = 'success') {
    setToast({ message, variant });
    setTimeout(() => setToast(null), 3500);
  }

  async function loadData() {
    try {
      const [compData, tripData] = await Promise.all([fetchCompanies(), fetchTrips()]);
      setCompanies(compData.companies || []);
      setTrips(tripData.trips || []);
      if (tripData.today) setTodayDate(tripData.today);
    } catch (err) {
      showToast(`Could not load data: ${err.message}`, 'error');
    }
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });

    (async () => {
      try {
        const session = await checkAuth();
        if (session?.authenticated) {
          setUser({ email: session.email, expiresAt: session.expiresAt });
          await loadData();
        }
      } catch {
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    })();
  }, []);

  async function handleLogin(email, password) {
    const data = await login(email, password);
    setUser({ email: data.email, expiresAt: data.expiresAt });
    await loadData();
    showToast('Signed in successfully');
  }

  async function handleLogout() {
    await logout();
    setUser(null);
    setEditingTrip(null);
    setPreviewTrip(null);
    setTrips([]);
    setCompanies([]);
  }

  async function handleAddCompany(name) {
    const data = await addCompany(name);
    setCompanies(data.companies || []);
    showToast(`Added "${data.company}".`);
    return data.company;
  }

  async function handleSubmitTrip(formData, editId) {
    if (editId) {
      const data = await updateTrip(editId, formData);
      if (data.companies) setCompanies(data.companies);
      setEditingTrip(null);
      showToast('Successfully updated');
    } else {
      const data = await createTrip(formData);
      if (data.companies) setCompanies(data.companies);
      showToast('Successfully added');
    }
    const tripData = await fetchTrips();
    setTrips(tripData.trips || []);
    setReportRefreshKey((k) => k + 1);
  }

  async function handleDeleteTrip(id) {
    if (!window.confirm('Delete this trip entry?')) return;
    try {
      await deleteTrip(id);
      if (editingTrip?._id === id) setEditingTrip(null);
      const tripData = await fetchTrips();
      setTrips(tripData.trips || []);
      setReportRefreshKey((k) => k + 1);
      showToast('Entry deleted');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function handleStartEdit(trip) {
    setEditingTrip(trip);
    setActiveTab('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (authChecking) {
    return (
      <div className="login-shell">
        <p className="subtitle">Checking session...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">🚗</div>
          <div>
            <h1>RouteLog</h1>
            <p className="subtitle">{user.email}</p>
          </div>
        </div>

        <div className="topbar-right">
          <nav className="tab-nav" aria-label="Main Navigation">
            <button
              type="button"
              className={activeTab === 'entry' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setActiveTab('entry')}
            >
              Driver Entry
            </button>
            <button
              type="button"
              className={activeTab === 'reports' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setActiveTab('reports')}
            >
              Company Reports
            </button>
          </nav>

          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {activeTab === 'entry' ? (
        <main className="grid-two">
          <TripForm
            companies={companies}
            todayDate={todayDate}
            editingTrip={editingTrip}
            onAddCompany={handleAddCompany}
            onSubmit={handleSubmitTrip}
            onCancelEdit={() => setEditingTrip(null)}
          />

          <section className="card">
            <div className="card-header">
              <h2>Recent Entries</h2>
              <span className="badge badge-info">{trips.length} total</span>
            </div>

            {trips.length === 0 ? (
              <p className="empty-state">No entries logged yet. Use the form to add your first trip.</p>
            ) : (
              <div className="recent-list">
                {trips.slice(0, 12).map((t) => (
                  <article key={t._id} className="recent-item">
                    <div className="recent-item-top">
                      <strong>{t.company}</strong>
                      <div className="chip-row">
                        <span className={`badge ${t.tripType === 'Pickup' ? 'badge-info' : 'badge-warn'}`}>
                          {t.tripType}
                        </span>
                        <span className={`badge ${t.guard ? 'badge-success' : 'badge-muted'}`}>
                          Guard: {t.guard ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>

                    <div className="recent-item-time">
                      {t.tripDate} &bull; <strong>{t.time?.display}</strong>
                    </div>

                    {t.note && <p className="recent-item-notes">{t.note}</p>}

                    <div className="recent-item-actions">
                      {t.routeImage && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setPreviewTrip(t)}
                        >
                          View Route
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleStartEdit(t)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteTrip(t._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      ) : (
        <main>
          <ReportsView
            companies={companies}
            refreshKey={reportRefreshKey}
            onEdit={handleStartEdit}
            onDelete={handleDeleteTrip}
            onViewRoute={setPreviewTrip}
          />
        </main>
      )}

      <RouteModal trip={previewTrip} onClose={() => setPreviewTrip(null)} />

      {toast && (
        <div className={`toast ${toast.variant || 'success'}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
