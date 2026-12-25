'use client';

import React, { useEffect, useRef } from 'react';
import type { DhakaArea } from '@/lib/types';

interface LeafletMarker {
  addTo: (map: unknown) => LeafletMarker;
  bindPopup: (html: string) => LeafletMarker;
  openPopup: () => LeafletMarker;
  on: (event: string, handler: () => void) => LeafletMarker;
  setStyle: (opts: Record<string, unknown>) => LeafletMarker;
  setRadius: (r: number) => LeafletMarker;
  bringToFront: () => LeafletMarker;
}

interface LeafletMap {
  setView: (coords: [number, number], zoom: number, opts?: Record<string, unknown>) => LeafletMap;
  flyTo: (coords: [number, number], zoom: number, opts?: Record<string, unknown>) => LeafletMap;
  remove: () => void;
}

declare global {
  interface Window {
    L?: {
      map: (el: HTMLElement, opts: Record<string, unknown>) => LeafletMap;
      tileLayer: (url: string, opts: Record<string, unknown>) => { addTo: (map: unknown) => void };
      circleMarker: (coords: [number, number], opts: Record<string, unknown>) => LeafletMarker;
    };
  }
}

interface DhakaAreaMapProps {
  areas: DhakaArea[];
  selectedArea: string | null;
  onSelectArea?: (area: string) => void;
  techCountByArea?: Record<string, number>;
  jobCountByArea?: Record<string, number>;
  locale?: 'bn' | 'en';
}

export function DhakaAreaMap({
  areas,
  selectedArea,
  onSelectArea,
  techCountByArea = {},
  jobCountByArea = {},
  locale = 'bn',
}: DhakaAreaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Map<string, { marker: LeafletMarker; area: DhakaArea }>>(new Map());
  const onSelectRef = useRef(onSelectArea);
  onSelectRef.current = onSelectArea;

  useEffect(() => {
    if (!containerRef.current || areas.length === 0) return;
    let cancelled = false;

    const ensureLeaflet = (): Promise<void> =>
      new Promise((resolve) => {
        if (window.L) {
          resolve();
          return;
        }
        if (!document.getElementById('leaflet-css')) {
          const css = document.createElement('link');
          css.id = 'leaflet-css';
          css.rel = 'stylesheet';
          css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(css);
        }
        const existingScript = document.getElementById('leaflet-js') as HTMLScriptElement | null;
        if (existingScript) {
          existingScript.addEventListener('load', () => resolve());
          return;
        }
        const script = document.createElement('script');
        script.id = 'leaflet-js';
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        script.onload = () => resolve();
        document.body.appendChild(script);
      });

    void ensureLeaflet().then(() => {
      if (cancelled || !containerRef.current || !window.L) return;
      if (mapRef.current) {
        mapRef.current.remove();
      }
      markersRef.current.clear();

      const map = window.L.map(containerRef.current, {
        scrollWheelZoom: false,
        zoomControl: true,
      });
      map.setView([23.79, 90.40], 11.4);

      // Free zero-key OpenStreetMap tiles softened via .thikkoro-map .leaflet-tile-pane CSS
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      for (const area of areas) {
        const techs = techCountByArea[area.name] ?? 0;
        const jobs = jobCountByArea[area.name] ?? 0;
        const isSel = selectedArea === area.name;

        const marker = window.L.circleMarker([area.lat, area.lng], {
          radius: isSel ? 13 : 9,
          color: '#083333',
          weight: isSel ? 3.5 : 2.5,
          fillColor: isSel ? '#0D4F4F' : '#F59E0B',
          fillOpacity: 0.96,
        }).addTo(map);

        const title = locale === 'bn' ? `${area.nameBn} (${area.name})` : area.name;
        const statsLine =
          locale === 'bn'
            ? `${techs} জন ভেরিফায়েড · ${jobs} টি খোলা কাজ`
            : `${techs} verified pros · ${jobs} open jobs`;

        marker.bindPopup(
          `<div style="font-family:system-ui,sans-serif;padding:2px 0;min-width:140px">
            <strong style="color:#083333;font-size:13px;display:block">${title}</strong>
            <span style="color:#0D4F4F;font-size:11px;font-weight:600">${statsLine}</span>
          </div>`,
        );

        marker.on('click', () => {
          onSelectRef.current?.(area.name);
        });

        markersRef.current.set(area.name, { marker, area });
      }

      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, [areas, techCountByArea, jobCountByArea, locale]);

  // Smoothly fly/highlight when selectedArea changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach(({ marker }, name) => {
      const active = selectedArea === name;
      marker.setRadius(active ? 13 : 9);
      marker.setStyle({
        color: '#083333',
        weight: active ? 3.5 : 2.5,
        fillColor: active ? '#0D4F4F' : '#F59E0B',
        fillOpacity: 0.96,
      });
      if (active) marker.bringToFront();
    });

    if (!selectedArea) {
      map.flyTo([23.79, 90.40], 11.4, { duration: 0.55 });
      return;
    }

    const entry = markersRef.current.get(selectedArea);
    if (entry) {
      map.flyTo([entry.area.lat, entry.area.lng], 13.2, { duration: 0.6 });
      entry.marker.openPopup();
    }
  }, [selectedArea]);

  return (
    <div className="thikkoro-map relative z-0 isolate rounded-3xl overflow-hidden border-2 border-[#083333]/12 bg-[#E6F4F1] shadow-[0_10px_28px_rgba(8,51,51,0.08)]">
      <div ref={containerRef} className="w-full h-[320px] sm:h-[380px]" />
    </div>
  );
}
