import { useEffect, useState } from 'react';
import { api, toPoint, toLatLng } from '../../api.js';
import { Empty, ErrorMsg, Loading, Success } from '../../components/Feedback.jsx';
import { GeoMap, pointToMarker, DEFAULT_CENTER } from '../../components/Maps.jsx';

export default function ClientSites() {
  const [sites, setSites] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Formulaire de création
  const [form, setForm] = useState({ name: '', address: '', sector: '' });
  const [position, setPosition] = useState(null); // [lat, lng] choisi sur la carte

  // Site en cours de modification (nom et adresse seulement)
  const [editing, setEditing] = useState(null);

  async function loadData() {
    try {
      const sitesData = await api('/sites');
      const sectorsData = await api('/secteurs', { query: { active: 'true' } });
      setSites(sitesData);
      setSectors(sectorsData);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function createSite(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!position) {
      setError('Cliquez sur la carte pour placer le site');
      return;
    }

    try {
      const body = { name: form.name, address: form.address, sector: form.sector, location: toPoint(position) };
      await api('/sites', { method: 'POST', body: body });
      setMessage('Site créé');
      setForm({ name: '', address: '', sector: '' });
      setPosition(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveEdit() {
    setError('');
    setMessage('');
    try {
      const body = { name: editing.name, address: editing.address };
      await api('/sites/' + editing._id, { method: 'PATCH', body: body });
      setMessage('Site mis à jour');
      setEditing(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <Loading />;
  }

  // Marqueurs : tous les sites + le nouveau point choisi
  const markers = sites.map((site) => pointToMarker(site._id, site.location, site.name));
  if (position) {
    markers.push({ id: 'new', position: position, label: 'Nouveau site' });
  }

  let mapCenter = DEFAULT_CENTER;
  if (position) {
    mapCenter = position;
  } else if (sites.length > 0) {
    mapCenter = toLatLng(sites[0].location);
  }

  return (
    <>
      <h2>Mes sites</h2>
      <ErrorMsg error={error} />
      <Success message={message} />

      <div className="grid2">
        <div>
          <div className="card">
            <h3>Nouveau site</h3>
            <form onSubmit={createSite}>
              <label>
                Nom
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </label>
              <label>
                Adresse
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
              </label>
              <label>
                Secteur (actifs seulement)
                <select value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} required>
                  <option value="">— choisir —</option>
                  {sectors.map((sector) => (
                    <option key={sector._id} value={sector._id}>{sector.code} — {sector.label}</option>
                  ))}
                </select>
              </label>
              <p className="muted small">
                Position : {position ? position[0].toFixed(5) + ', ' + position[1].toFixed(5) : 'cliquez sur la carte'}
              </p>
              <button>Créer le site</button>
            </form>
          </div>

          <div className="card">
            <h3>Liste</h3>
            {sites.length === 0 && <Empty>Aucun site pour le moment.</Empty>}
            {sites.map((site) => (
              <div key={site._id} className="row">
                {editing && editing._id === site._id ? (
                  <>
                    <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                    <input value={editing.address} onChange={(e) => setEditing({ ...editing, address: e.target.value })} />
                    <button onClick={saveEdit}>OK</button>
                    <button className="ghost" onClick={() => setEditing(null)}>Annuler</button>
                  </>
                ) : (
                  <>
                    <div>
                      <strong>{site.name}</strong>
                      <br />
                      <span className="muted small">{site.address} · {site.sector.code}</span>
                    </div>
                    <button className="ghost" onClick={() => setEditing(site)}>Modifier</button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <GeoMap center={mapCenter} onPick={setPosition} markers={markers} height={480} />
        </div>
      </div>
    </>
  );
}
