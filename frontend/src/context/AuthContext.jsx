import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

// Le contexte partage l'utilisateur connecté avec toute l'application
const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  // Au démarrage : s'il y a un token, on récupère l'utilisateur
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      return;
    }
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, []);

  // Si le serveur répond 401, on déconnecte
  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, []);

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email: email, password: password } });
    localStorage.setItem('token', data.token);
    setUser(data.user);
  }

  const value = { user, setUser, loading, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
