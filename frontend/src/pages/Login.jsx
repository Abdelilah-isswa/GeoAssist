import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMsg } from '../components/Feedback.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('client1@geoassist.test');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="login card">
      <h1>GeoAssist</h1>
      <p className="muted">Interventions techniques de proximité</p>
      <form onSubmit={handleSubmit}>
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Mot de passe
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <ErrorMsg error={error} />
        <button disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
      <p className="muted small">Comptes de démo : client1@, client2@, tech1@, tech2@geoassist.test</p>
    </div>
  );
}
