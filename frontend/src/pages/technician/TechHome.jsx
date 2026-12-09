import { useState } from 'react';
import { api, toPoint, toLatLng, formatDate } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ErrorMsg, Success } from '../../components/Feedback.jsx';
import { GeoMap, DEFAULT_CENTER } from '../../components/Maps.jsx';

export default function TechHome() {
  const { user, setUser } = useAuth();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [chosenPosition, setChosenPosition] = useState(null); // point cliqué sur la carte
  const [busy, setBusy] = useState(false);

  // Dernière position enregistrée (null si aucune)
  const savedPosition = user.location ? toLatLng(user.location) : null;

  // Envoie la position au serveur
  async function savePosition(latLng) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const updatedUser = await api('/techniciens/me/position', {
        method: 'PATCH',
        body: { location: toPoint(latLng) },
      });
      setUser(updatedUser);
      setMessage('Position enregistrée');
      setChosenPosition(null);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  // Position donnée par le navigateur (navigator.geolocation)
  function useBrowserPosition() {
    setError('');
    setMessage('');

    if (!navigator.geolocation) {
      setError('Géolocalisation indisponible : cliquez sur la carte.');
      return;
    }
       
    navigator.geolocation.getCurrentPosition(
      (result) => savePosition([result.coords.latitude, result.coords.longitude]),
      () => setError('Autorisation refusée : choisissez votre position en cliquant sur la carte.')
    );
  }

  async function toggleAvailability() {
    setError('');
    setMessage('');
    try {
      const updatedUser = await api('/techniciens/me/disponibilite', {
        method: 'PATCH',
        body: { available: !user.available },
      });
      setUser(updatedUser);
      setMessage(updatedUser.available ? 'Vous êtes disponible' : 'Vous êtes indisponible');
    } catch (err) {
      setError(err.message);
    }
  }

  const markers = [];
  if (savedPosition) {
    markers.push({ id: 'saved', position: savedPosition, label: 'Ma dernière position', tech: true });
  }
  if (chosenPosition) {
    markers.push({ id: 'chosen', position: chosenPosition, label: 'Position à enregistrer' });
  }

  return (
    <>
      <h2>Position et disponibilité</h2>
      <ErrorMsg error={error} />
      <Success message={message} />

      <div className="grid2">
        <div className="card">
          <p>Disponibilité : <strong>{user.available ? 'Disponible' : 'Indisponible'}</strong></p>
          <button onClick={toggleAvailability}>
            {user.available ? 'Passer indisponible' : 'Passer disponible'}
          </button>

          <hr />

          <p>
            Dernière position :{' '}
            {savedPosition ? savedPosition[0].toFixed(5) + ', ' + savedPosition[1].toFixed(5) : 'aucune'}
            {user.locationUpdatedAt && (
              <span className="muted small"> (mise à jour le {formatDate(user.locationUpdatedAt)})</span>
            )}
          </p>
          <button onClick={useBrowserPosition} disabled={busy}>Utiliser ma position (navigateur)</button>{' '}
          {chosenPosition && (
            <button onClick={() => savePosition(chosenPosition)} disabled={busy}>Enregistrer le point choisi</button>
          )}
          <p className="muted small">Sinon, cliquez sur la carte pour saisir votre position manuellement.</p>
        </div>

        <div className="card">
          <GeoMap
            center={chosenPosition || savedPosition || DEFAULT_CENTER}
            onPick={setChosenPosition}
            markers={markers}
            height={400}
          />
        </div>
      </div>
    </>
  );
}
