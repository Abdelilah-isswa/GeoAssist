import { useEffect } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { toLatLng } from '../api.js';

// Corrige les icônes par défaut de Leaflet avec Vite
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// Icône standard des marqueurs (on la donne toujours explicitement à <Marker> :
// passer icon={undefined} efface l'icône par défaut de Leaflet et provoque
// l'erreur "Cannot read properties of undefined (reading 'createIcon')")
const defaultIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Icône du technicien (même image, couleur changée en CSS)
const technicianIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  className: 'tech-marker',
});

export const DEFAULT_CENTER = [33.5731, -7.5898]; // Casablanca

// Appelle onPick([lat, lng]) quand on clique sur la carte
function ClickHandler({ onPick }) {
  useMapEvents({
    click: (event) => onPick([event.latlng.lat, event.latlng.lng]),
  });
  return null;
}

// Recentre la carte quand "center" change
function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center]);
  return null;
}

/*
 Carte réutilisable :
  - onPick : appelée quand l'utilisateur clique (sélection manuelle d'une position)
  - markers : liste de { id, position: [lat, lng], label, tech }
  - circleCenter + radiusKm : dessine le rayon de recherche
*/
export function GeoMap({ center, zoom, onPick, markers, circleCenter, radiusKm, height }) {
  const markerList = markers || [];

  return (
    <MapContainer center={center || DEFAULT_CENTER} zoom={zoom || 11} style={{ height: height || 320 }} className="map">
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Recenter center={center || DEFAULT_CENTER} />
      {onPick && <ClickHandler onPick={onPick} />}

      {markerList.map((marker) => (
        <Marker key={marker.id} position={marker.position} icon={marker.tech ? technicianIcon : defaultIcon}>
          {marker.label && <Popup>{marker.label}</Popup>}
        </Marker>
      ))}

      {circleCenter && radiusKm > 0 && <Circle center={circleCenter} radius={radiusKm * 1000} />}
    </MapContainer>
  );
}

// Transforme un Point GeoJSON en marqueur Leaflet
export function pointToMarker(id, point, label) {
  return { id: id, position: toLatLng(point), label: label };
}
