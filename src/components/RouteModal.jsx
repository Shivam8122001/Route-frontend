import { useEffect } from 'react';
import { resolveFileUrl } from '../api';

export default function RouteModal({ trip, onClose }) {
  useEffect(() => {
    if (!trip) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trip, onClose]);

  if (!trip || !trip.routeImage) return null;

  const imgUrl = resolveFileUrl(trip.routeImage.url);

  return (
    <div className="modal">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content">
        <div className="modal-header">
          <strong>{trip.company} — {trip.tripDate} {trip.time?.display} ({trip.tripType})</strong>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="modal-body">
          <img src={imgUrl} alt={trip.routeImage.originalName} />
        </div>
        <div className="modal-footer">
          <a
            className="btn btn-primary btn-sm"
            href={imgUrl}
            download={trip.routeImage.originalName}
          >
            Download Image
          </a>
        </div>
      </div>
    </div>
  );
}
