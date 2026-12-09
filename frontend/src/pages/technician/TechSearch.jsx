import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, toLatLng } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Empty, ErrorMsg, Loading } from '../../components/Feedback.jsx';
import { GeoMap, DEFAULT_CENTER } from '../../components/Maps.jsx';

export default function TechSearch() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [radius, setRadius] = useState(10);
  const [results, setResults] = useState(null); // null = aucune recherche lancée
  const [searchedRadius, setSearchedRadius] = useState(10); // rayon utilisé pour la dernière recherche
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const myPosition = user.location ? toLatLng(user.location) : null;
  const canSearch = user.available && user.location;

  async function search(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/interventions/proches', { query: { rayon: radius } });
      setResults(data);
      setSearchedRadius(Number(radius));
    } catch (err) {
      setError(err.message);
      setResults(null);
    }
    setLoading(false);
  }

  async function takeCharge(interventionId) {
    setError('');
    try {
      await api('/interventions/' + interventionId + '/prise-en-charge', {
        method: 'PATCH',
        body: { rayon: searchedRadius },
      });
      navigate('/interventions/' + interventionId);
    } catch (err) {
      setError(err.message);
    }
  }

  // Marqueurs : ma position + une épingle par intervention trouvée (avec sa distance)
  const markers = [];
  if (myPosition) {
    markers.push({ id: 'me', position: myPosition, label: 'Ma position', tech: true });
  }
  if (results) {
    for (const item of results) {
      markers.push({
        id: item.id,
        position: toLatLng(item.location),
        label: item.title + ' — ' + item.distanceKm + ' km',
      });
    }
  }

  return (
    <>
      <h2>Rechercher une intervention</h2>
      {!canSearch && (
        <p className="alert error">Pour rechercher, vous devez être disponible et avoir enregistré une position.</p>
      )}
      <ErrorMsg error={error} />

      <div className="grid2">
        <div>
          <div className="card">
            <form onSubmit={search} className="filters">
              <label>
                Rayon (km, de 0,1 à 50)
                <input type="number" min="0.1" max="50" step="0.1" value={radius} onChange={(e) => setRadius(e.target.value)} />
              </label>
              <button disabled={!canSearch || loading}>Rechercher</button>
            </form>
          </div>

          <div className="card">
            {loading && <Loading />}
            {!loading && results === null && <Empty>Lancez une recherche.</Empty>}
            {!loading && results !== null && results.length === 0 && <Empty>Aucune demande ouverte dans ce rayon.</Empty>}
            {!loading && results !== null && results.map((item) => (
              <div key={item.id} className="row">
                <div>
                  <strong>{item.title}</strong>
                  <br />
                  <span className="muted small">{item.siteName} · {item.sector.code} · </span>
                  <strong>{item.distanceKm} km</strong>
                </div>
                <button onClick={() => takeCharge(item.id)}>Prendre en charge</button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <GeoMap
            center={myPosition || DEFAULT_CENTER}
            markers={markers}
            circleCenter={myPosition}
            radiusKm={Number(radius)}
            height={420}
          />
          <p className="muted small">Les épingles bleues sont les interventions trouvées (distance dans la bulle).</p>
        </div>
      </div>
    </>
  );
}
