import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { RoutePoint } from '../types/fitness';

interface GpsMapProps {
  points: RoutePoint[];
  accentColor?: string;
  heightClass?: string;
}

export const GpsMap: React.FC<GpsMapProps> = ({
  points,
  accentColor = '#C95B84',
  heightClass = 'h-48 sm:h-52',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const startMarkerRef = useRef<L.CircleMarker | null>(null);
  const currentMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      points.length > 0 ? [points[0].lat, points[0].lng] : [-23.5874, -46.6576];

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView(initialCenter, 15);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      polylineRef.current = null;
      startMarkerRef.current = null;
      currentMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords: [number, number][] = points.map((p) => [p.lat, p.lng]);

    if (coords.length === 0) return;

    if (!polylineRef.current) {
      polylineRef.current = L.polyline(coords, {
        color: accentColor,
        weight: 4,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    } else {
      polylineRef.current.setLatLngs(coords);
      polylineRef.current.setStyle({ color: accentColor });
    }

    if (!startMarkerRef.current) {
      startMarkerRef.current = L.circleMarker(coords[0], {
        radius: 6,
        fillColor: '#7C5DB8',
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 1,
      }).addTo(map);
    } else {
      startMarkerRef.current.setLatLng(coords[0]);
    }

    const last = coords[coords.length - 1];
    if (!currentMarkerRef.current) {
      currentMarkerRef.current = L.circleMarker(last, {
        radius: 7,
        fillColor: accentColor,
        color: '#FFFFFF',
        weight: 2.5,
        fillOpacity: 1,
      }).addTo(map);
    } else {
      currentMarkerRef.current.setLatLng(last);
      currentMarkerRef.current.setStyle({ fillColor: accentColor });
    }

    if (coords.length >= 2) {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 17 });
    } else {
      map.setView(last, 16);
    }
  }, [points, accentColor]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#EFE3EA] bg-[#F6F2FD]`}>
      <div ref={containerRef} className="w-full h-full" />
      {points.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F6F2FD]/85 backdrop-blur-[1px] pointer-events-none px-4 text-center">
          <p className="text-xs font-medium text-[#7C5DB8]">
            Aguardando sinal do percurso
          </p>
          <p className="text-[11px] text-[#6E5D6B] mt-1">
            Toque em Iniciar para acompanhar pelo GPS ou simular uma rota.
          </p>
        </div>
      )}
    </div>
  );
};
