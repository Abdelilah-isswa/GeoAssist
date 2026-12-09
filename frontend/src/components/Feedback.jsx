// Petits composants pour afficher l'état d'une page

export function Loading() {
  return <p className="muted">Chargement…</p>;
}

export function ErrorMsg({ error }) {
  if (!error) return null;
  return <p className="alert error">{error}</p>;
}

export function Success({ message }) {
  if (!message) return null;
  return <p className="alert ok">{message}</p>;
}

export function Empty({ children }) {
  return <p className="muted empty">{children}</p>;
}
