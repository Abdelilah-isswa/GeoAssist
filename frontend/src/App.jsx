import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Loading } from './components/Feedback.jsx';
import Login from './pages/Login.jsx';
import ClientSites from './pages/client/ClientSites.jsx';
import ClientInterventions from './pages/client/ClientInterventions.jsx';
import ClientStats from './pages/client/ClientStats.jsx';
import TechHome from './pages/technician/TechHome.jsx';
import TechSearch from './pages/technician/TechSearch.jsx';
import TechMissions from './pages/technician/TechMissions.jsx';
import InterventionDetail from './pages/InterventionDetail.jsx';

// Page d'accueil de chaque rôle
function homePath(user) {
  return user.role === 'client' ? '/client/interventions' : '/technicien';
}

// Affiche la page seulement si l'utilisateur a le bon rôle
function RoleRoute({ role, children }) {
  const { user } = useAuth();
  if (user.role !== role) {
    return <Navigate to={homePath(user)} replace />;
  }
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <Loading />;
  }

  // Pas connecté : seule la page de connexion est accessible
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/client/sites" element={<RoleRoute role="client"><ClientSites /></RoleRoute>} />
        <Route path="/client/interventions" element={<RoleRoute role="client"><ClientInterventions /></RoleRoute>} />
        <Route path="/client/stats" element={<RoleRoute role="client"><ClientStats /></RoleRoute>} />
        <Route path="/technicien" element={<RoleRoute role="technicien"><TechHome /></RoleRoute>} />
        <Route path="/technicien/recherche" element={<RoleRoute role="technicien"><TechSearch /></RoleRoute>} />
        <Route path="/technicien/missions" element={<RoleRoute role="technicien"><TechMissions /></RoleRoute>} />
        <Route path="/interventions/:id" element={<InterventionDetail />} />
      </Route>
      <Route path="*" element={<Navigate to={homePath(user)} replace />} />
    </Routes>
  );
}
