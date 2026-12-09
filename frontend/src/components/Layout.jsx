import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const CLIENT_LINKS = [
  { to: '/client/sites', label: 'Mes sites' },
  { to: '/client/interventions', label: 'Mes interventions' },
  { to: '/client/stats', label: 'Statistiques' },
];

const TECHNICIAN_LINKS = [
  { to: '/technicien', label: 'Position et disponibilité' },
  { to: '/technicien/recherche', label: 'Recherche' },
  { to: '/technicien/missions', label: 'Mes missions' },
];

// Barre de navigation commune aux deux espaces (le menu dépend du rôle)
export default function Layout() {
  const { user, logout } = useAuth();
  const links = user.role === 'client' ? CLIENT_LINKS : TECHNICIAN_LINKS;

  return (
    <>
      <header className="topbar">
        <strong>GeoAssist</strong>
        <nav>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <span className="spacer" />
        <span className="muted">{user.name} ({user.role})</span>
        <button onClick={logout}>Déconnexion</button>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
