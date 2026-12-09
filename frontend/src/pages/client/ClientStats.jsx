import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Empty, ErrorMsg, Loading } from '../../components/Feedback.jsx';

export default function ClientStats() {
  const [period, setPeriod] = useState({ from: '', to: '' });
  const [rows, setRows] = useState(null); // null = en cours de chargement
  const [error, setError] = useState('');

  async function loadStats() {
    setRows(null);
    setError('');

    // Les dates du formulaire (AAAA-MM-JJ) sont converties en dates complètes
    const query = {};
    if (period.from) {
      query.from = new Date(period.from).toISOString();
    }
    if (period.to) {
      query.to = new Date(period.to + 'T23:59:59').toISOString();
    }

    try {
      const data = await api('/statistiques/secteurs', { query: query });
      setRows(data);
    } catch (err) {
      setError(err.message);
      setRows([]);
    }
  }

  useEffect(() => {
    loadStats();
  }, [period]);

  return (
    <>
      <h2>Indicateurs par secteur</h2>
      <ErrorMsg error={error} />

      <div className="card filters">
        <label>
          Du
          <input type="date" value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} />
        </label>
        <label>
          Au
          <input type="date" value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} />
        </label>
      </div>

      <div className="card">
        {rows === null && <Loading />}
        {rows !== null && rows.length === 0 && <Empty>Aucune intervention sur la période.</Empty>}
        {rows !== null && rows.length > 0 && (
          <table>
            <thead>
              <tr><th>Secteur</th><th>Total</th><th>Terminées</th><th>Délai moyen (min)</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.sectorId}>
                  <td>
                    {row.code} — {row.label}
                    {!row.active && <span className="muted"> (inactif)</span>}
                  </td>
                  <td>{row.total}</td>
                  <td>{row.completed}</td>
                  <td>{row.avgResolutionMinutes === null ? 'Non renseigné' : row.avgResolutionMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
