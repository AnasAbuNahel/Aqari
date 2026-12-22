import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import { compact } from "../lib/format";
import { usePrefs } from "../lib/prefs";
import type { Card } from "../lib/types";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const DEFAULT_ZOOM = 11;
const FIT_PADDING = 40;
const MAX_FIT_ZOOM = 14;

export type Bbox = [number, number, number, number];

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function Bounds({ items, fitKey, onMove }: { items: Card[]; fitKey: string; onMove?: (b: Bbox) => void }) {
  const map = useMap();
  // Fit to the results whenever the filter set (not the map position) changes.
  useEffect(() => {
    if (!items.length) return;
    const bounds = L.latLngBounds(items.map((x) => [x.lat, x.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [FIT_PADDING, FIT_PADDING], maxZoom: MAX_FIT_ZOOM });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  useMapEvents({
    moveend: (e) => {
      if (!onMove) return;
      const b = (e.target as L.Map).getBounds();
      onMove([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
    },
  });
  return null;
}

export function ResultsMap({ items, activeId, onHover, fitKey, onMove, className = "" }: {
  items: Card[]; activeId?: number | null; onHover?: (id: number | null) => void; fitKey: string; onMove?: (b: Bbox) => void; className?: string;
}) {
  const { lang } = usePrefs();
  const navigate = useNavigate();
  const center = useMemo<[number, number]>(() => (items[0] ? [items[0].lat, items[0].lng] : [24.7136, 46.6753]), [items]);
  return (
    <MapContainer center={center} zoom={DEFAULT_ZOOM} scrollWheelZoom className={className}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <Bounds items={items} fitKey={fitKey} onMove={onMove} />
      {items.map((x) => (
        <Marker
          key={x.id}
          position={[x.lat, x.lng]}
          zIndexOffset={x.id === activeId ? 1000 : 0}
          icon={L.divIcon({
            className: "",
            html: `<div class="price-pin ${x.id === activeId ? "active" : ""}">${escapeHtml(compact(x.price, lang))}</div>`,
          })}
          eventHandlers={{
            click: () => navigate(`/p/${x.slug}`),
            mouseover: () => onHover?.(x.id),
            mouseout: () => onHover?.(null),
          }}
          title={lang === "ar" ? x.title_ar : x.title_en}
        />
      ))}
    </MapContainer>
  );
}

const PIN = L.divIcon({ className: "", html: '<div class="price-pin active">●</div>' });

export function PointMap({ lat, lng, zoom = 14, className = "", onPick }: { lat: number; lng: number; zoom?: number; className?: string; onPick?: (lat: number, lng: number) => void }) {
  return (
    <MapContainer center={[lat, lng]} zoom={zoom} scrollWheelZoom={false} className={className}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <Recenter lat={lat} lng={lng} />
      {onPick && <Picker onPick={onPick} />}
      <Marker position={[lat, lng]} icon={PIN} />
    </MapContainer>
  );
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))) });
  return null;
}
