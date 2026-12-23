import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import type { Language } from '../../types';
import { Notice } from '../ui/Notice';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';

function Bounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(points, { padding: [36, 36], maxZoom: 13, animate: false });
  }, [map, points]);
  return null;
}

export function FleetToursMap({ rows, lang, onOpen }: {
  rows: FleetRow[]; lang: Language; onOpen: (row: FleetRow) => void;
}) {
  const t = fleetCopy(lang);
  const routes = useMemo(() => rows.flatMap(tour => (tour.loads ?? []).flatMap((load: FleetRow) =>
    load.points?.length ? [{ tour, load, points: load.points as [number, number][] }] : [])), [rows]);
  const points = useMemo(() => routes.flatMap(route => route.points), [routes]);

  if (!points.length) return <Notice static tone="info">{t('Nema lokacija tereta za prikaz tura na mapi.')}</Notice>;

  return <MapContainer center={points[0]} zoom={7} className="isolate h-[60dvh] min-h-72 rounded-2xl">
    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
    <Bounds points={points} />
    {routes.map(({ tour, load, points: stops }) => <Polyline key={`${tour.id}:${load.id}`} positions={stops} pathOptions={{ dashArray: '6 5' }} />)}
    {routes.map(({ tour, load, points: stops }) => <CircleMarker key={`${tour.id}:${load.id}`} center={stops[0]} radius={8} pathOptions={{ fillOpacity: 0.9 }}>
      <Popup><button type="button" className="font-bold text-primary" onClick={() => onOpen(tour)}>{tour.tour_code}</button>
        <div>{load.tracking_number || load.title}</div></Popup>
    </CircleMarker>)}
  </MapContainer>;
}
