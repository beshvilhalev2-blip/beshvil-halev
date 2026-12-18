"use client";

import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import type { PlannerPoint } from "@/lib/trip-planner/types";

export type MapMarker = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
  symbol: string;
  large: boolean;
  status: string;
};
export type MapRoute = { color: string; points: PlannerPoint[] };

type Props = {
  markers: MapMarker[];
  routes: MapRoute[];
  lodgings: PlannerPoint[];
  selectedId: string | null;
  /** The view refits only when this key changes, so editing never moves the map. */
  fitKey: string;
  onSelect: (id: string) => void;
};

export default function PlannerMap({ markers, routes, lodgings, selectedId, fitKey, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const fittedRef = useRef<string | null>(null);
  const selectRef = useRef(onSelect);
  const [map, setMap] = useState<LeafletMap | null>(null);

  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let created: LeafletMap | undefined;
    import("leaflet").then((L) => {
      if (disposed) return;
      leafletRef.current = L;
      created = L.map(container, { scrollWheelZoom: false }).setView([32.2, 35.1], 8);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      }).addTo(created);
      layerRef.current = L.layerGroup().addTo(created);
      setMap(created);
    });
    return () => {
      disposed = true;
      fittedRef.current = null;
      created?.remove();
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const layer = layerRef.current;
    if (!map || !L || !layer) return;
    layer.clearLayers();

    for (const route of routes) {
      L.polyline(route.points.map((point) => [point.lat, point.lng]), {
        color: route.color,
        weight: 3,
        opacity: 0.75,
        dashArray: "6 7",
        interactive: false,
      }).addTo(layer);
    }

    const pin = (color: string, symbol: string, size: number, selected: boolean) =>
      L.divIcon({
        className: "",
        html: `<span aria-hidden="true" style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid #fff;color:#fff;font:700 13px/1 var(--font-heebo),Arial,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.4)${selected ? ",0 0 0 4px rgba(28,25,23,.55)" : ""}">${symbol}</span>`,
        iconSize: [size, size],
      });

    for (const marker of markers) {
      const label = `${marker.name}, ${marker.status}`;
      L.marker([marker.lat, marker.lng], {
        icon: pin(marker.color, marker.symbol, marker.large ? 28 : 18, marker.id === selectedId),
        title: label,
        alt: label,
        zIndexOffset: marker.large ? 500 : 0,
      })
        .on("click", () => selectRef.current(marker.id))
        .addTo(layer);
    }
    for (const base of lodgings) {
      L.marker([base.lat, base.lng], {
        icon: pin("#1c1917", "⌂", 30, false),
        title: `לינה: ${base.name}`,
        alt: `לינה: ${base.name}`,
        zIndexOffset: 400,
        interactive: false,
      }).addTo(layer);
    }

    if (fittedRef.current !== fitKey && markers.length > 0) {
      fittedRef.current = fitKey;
      map.fitBounds(L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng])), {
        padding: [32, 32],
        maxZoom: 12,
      });
    }
  }, [map, markers, routes, lodgings, selectedId, fitKey]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="מפת המקומות בארץ"
      className="relative z-0 h-[58vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 dark:border-stone-700 lg:h-[640px]"
    />
  );
}
