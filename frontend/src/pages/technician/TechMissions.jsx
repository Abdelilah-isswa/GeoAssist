import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate } from '../../api.js';
import { Empty, ErrorMsg, Loading } from '../../components/Feedback.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function TechMissions() {
  const [missions, setMissions] = useState(null); // null = chargement
  const [error, setError] = useState('');

  useEffect(() => {
    api('/interventions')
      .then(setMissions)
      .catch((err) => {
        setError(err.message);
        setMissions([]);
      });
  }, []);

  return (
    <>
      <h2>Mes missions</h2>
      <ErrorMsg error={error} />
      <div className="card">
        {missions === null && <Loading />}
        {missions !== null && missions.length === 0 && <Empty>Aucune mission pour le moment.</Empty>}
        {missions !== null && missions.length > 0 && (
          <table>
            <thead>
              <tr><th>Titre</th><th>Site</th><th>Statut</th><th>Créée</th></tr>
            </thead>
            <tbody>
              {missions.map((mission) => (
                <tr key={mission._id}>
                  <td><Link to={'/interventions/' + mission._id}>{mission.title}</Link></td>
                  <td>{mission.site.name}</td>
                  <td><StatusBadge status={mission.status} /></td>
                  <td>{formatDate(mission.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
