import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate, STATUS_LABELS } from '../../api.js';
import { Empty, ErrorMsg, Loading, Success } from '../../components/Feedback.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ClientInterventions() {
  const [interventions, setInterventions] = useState([]);
  const [sites, setSites] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [filters, setFilters] = useState({ status: '', sector: '' });
  const [form, setForm] = useState({ site: '', title: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadInterventions() {
    setLoading(true);
    try {
      const data = await api('/interventions', { query: filters });
      setInterventions(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  // Les sites et secteurs servent au formulaire et aux filtres (chargés une seule fois)
  useEffect(() => {
    api('/sites').then(setSites).catch((err) => setError(err.message));
    api('/secteurs').then(setSectors).catch((err) => setError(err.message));
  }, []);

  // La liste est rechargée à chaque changement de filtre
  useEffect(() => {
    loadInterventions();
  }, [filters]);

  async function createIntervention(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/interventions', { method: 'POST', body: form });
      setMessage('Panne signalée');
      setForm({ site: '', title: '', description: '' });
      loadInterventions();
    } catch (err) {
      setError(err.message);
    }
  }

  // On ne propose que les sites dont le secteur est actif
  const usableSites = sites.filter((site) => site.sector.active);

  return (
    <>
      <h2>Mes interventions</h2>
      <ErrorMsg error={error} />
      <Success message={message} />

      <div className="card">
        <h3>Signaler une panne</h3>
        <form onSubmit={createIntervention}>
          <label>
            Site
            <select value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })} required>
              <option value="">— choisir un site —</option>
              {usableSites.map((site) => (
                <option key={site._id} value={site._id}>{site.name} ({site.sector.code})</option>
              ))}
            </select>
          </label>
          <label>
            Titre
            <input value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </label>
          <label>
            Description
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </label>
          <button>Signaler</button>
        </form>
      </div>

      <div className="card">
        <div className="filters">
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Tous les statuts</option>
            {Object.keys(STATUS_LABELS).map((status) => (
              <option key={status} value={status}>{STATUS_LABELS[status]}</option>
            ))}
          </select>
          <select value={filters.sector} onChange={(e) => setFilters({ ...filters, sector: e.target.value })}>
            <option value="">Tous les secteurs</option>
            {sectors.map((sector) => (
              <option key={sector._id} value={sector._id}>{sector.code}</option>
            ))}
          </select>
        </div>

        {loading && <Loading />}
        {!loading && interventions.length === 0 && <Empty>Aucune intervention ne correspond.</Empty>}
        {!loading && interventions.length > 0 && (
          <table>
            <thead>
              <tr><th>Titre</th><th>Site</th><th>Secteur</th><th>Statut</th><th>Créée</th></tr>
            </thead>
            <tbody>
              {interventions.map((item) => (
                <tr key={item._id}>
                  <td><Link to={'/interventions/' + item._id}>{item.title}</Link></td>
                  <td>{item.site.name}</td>
                  <td>{item.sector.code}</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
