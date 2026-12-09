import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, formatDate, STATUS_LABELS, toLatLng } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMsg, Loading, Success } from '../components/Feedback.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { GeoMap } from '../components/Maps.jsx';

export default function InterventionDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [intervention, setIntervention] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadIntervention() {
    try {
      const data = await api('/interventions/' + id);
      setIntervention(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadIntervention();
  }, [id]);

  // Démarrer ou terminer la mission (technicien affecté)
  async function changeStatus(newStatus) {
    setError('');
    setMessage('');
    try {
      await api('/interventions/' + id + '/statut', { method: 'PATCH', body: { statut: newStatus } });
      setMessage('Statut mis à jour');
      loadIntervention();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addNote(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/interventions/' + id + '/notes', { method: 'POST', body: { text: noteText } });
      setNoteText('');
      setMessage('Note ajoutée');
      loadIntervention();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!intervention) {
    return error ? <ErrorMsg error={error} /> : <Loading />;
  }

  const isClosed = intervention.status === 'terminee';
  const isAssignedTechnician =
    user.role === 'technicien' && intervention.technician && intervention.technician._id === user._id;

  // Le journal regroupe les changements de statut et les notes, du plus ancien au plus récent
  const journal = [];
  for (const entry of intervention.history) {
    journal.push({ date: entry.date, type: 'status', text: 'Statut : ' + STATUS_LABELS[entry.status], by: entry.actor.name });
  }
  for (const note of intervention.notes) {
    journal.push({ date: note.date, type: 'note', text: note.text, by: note.author.name });
  }
  journal.sort((a, b) => new Date(a.date) - new Date(b.date));

  const siteMarker = { id: 'site', position: toLatLng(intervention.location), label: intervention.site.name };

  return (
    <>
      <h2>
        {intervention.title} <StatusBadge status={intervention.status} />
      </h2>
      <ErrorMsg error={error} />
      <Success message={message} />

      <div className="grid2">
        <div>
          <div className="card">
            <p>{intervention.description}</p>
            <p className="muted small">
              Site : {intervention.site.name} — {intervention.site.address} · Secteur : {intervention.sector.code} ·
              Client : {intervention.client.name} · Technicien : {intervention.technician ? intervention.technician.name : '—'}
            </p>
            {isAssignedTechnician && intervention.status === 'affectee' && (
              <button onClick={() => changeStatus('en_cours')}>Démarrer</button>
            )}
            {isAssignedTechnician && intervention.status === 'en_cours' && (
              <button onClick={() => changeStatus('terminee')}>Terminer</button>
            )}
          </div>

          <div className="card">
            <h3>Journal</h3>
            {journal.map((item, index) => (
              <div key={index} className={'log ' + item.type}>
                <span className="muted small">{formatDate(item.date)} · {item.by}</span>
                <br />
                {item.text}
              </div>
            ))}

            {isClosed ? (
              <p className="muted small">Intervention clôturée : les notes sont fermées.</p>
            ) : (
              <form onSubmit={addNote}>
                <textarea
                  rows={2}
                  maxLength={1000}
                  placeholder="Ajouter une note (1 à 1000 caractères)"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  required
                />
                <button>Ajouter</button>
              </form>
            )}
          </div>
        </div>

        <div className="card">
          <GeoMap center={siteMarker.position} zoom={14} markers={[siteMarker]} height={380} />
        </div>
      </div>
    </>
  );
}
