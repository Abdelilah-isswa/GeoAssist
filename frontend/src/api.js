// Toutes les requêtes vers le backend passent par la fonction api()
const BASE_URL = (import.meta.env.VITE_API_URL || '') + '/api';

export async function api(path, options) {
  const method = (options && options.method) || 'GET';
  const body = options && options.body;
  const query = options && options.query;

  // Construit "?a=1&b=2" en ignorant les valeurs vides
  let queryString = '';
  if (query) {
    const params = new URLSearchParams();
    for (const key in query) {
      if (query[key] !== '' && query[key] !== null && query[key] !== undefined) {
        params.append(key, query[key]);
      }
    }
    queryString = '?' + params.toString();
  }

  // Le token JWT est envoyé dans l'en-tête Authorization
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }
       
  const response = await fetch(BASE_URL + path + queryString, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
  });
        
  const data = await response.json().catch(() => null);
        
  if (!response.ok) {
    // Session expirée : on prévient l'application pour déconnecter l'utilisateur
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    const message = data && data.error ? data.error.message : 'Erreur ' + response.status;
    throw new Error(message);
  }

  return data;
}

export const STATUS_LABELS = {
  a_prendre_en_charge: 'À prendre en charge',
  affectee: 'Affectée',
  en_cours: 'En cours',
  terminee: 'Terminée',
};

// GeoJSON utilise [longitude, latitude] mais Leaflet utilise [latitude, longitude].
// Ces deux fonctions font la conversion.
export function toLatLng(point) {
  return [point.coordinates[1], point.coordinates[0]];
}

export function toPoint(latLng) {
  return { type: 'Point', coordinates: [latLng[1], latLng[0]] };
}

export function formatDate(date) {
  return new Date(date).toLocaleString('fr-FR');
}
