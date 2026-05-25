import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with bundlers
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface LocationMapProps {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
}

export default function LocationMap({ latitude, longitude, accuracy }: LocationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const isLowAccuracy = accuracy != null && accuracy > 500;

  useEffect(() => {
    if (!mapRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
    }

    const map = L.map(mapRef.current).setView([latitude, longitude], isLowAccuracy ? 12 : 16);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map);

    L.marker([latitude, longitude]).addTo(map);

    if (accuracy != null && accuracy > 0) {
      L.circle([latitude, longitude], {
        radius: accuracy,
        color: isLowAccuracy ? '#f59e0b' : '#2563eb',
        fillColor: isLowAccuracy ? '#f59e0b' : '#2563eb',
        fillOpacity: 0.1,
        weight: 1,
      }).addTo(map);
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [latitude, longitude, accuracy]);

  return (
    <div className="space-y-1">
      {isLowAccuracy && (
        <div className="flex items-center gap-1.5 text-xs text-warning bg-warning/10 px-3 py-1.5 rounded-lg">
          <span>⚠️ Precisão baixa (~{Math.round(accuracy!)}m) — localização via Wi-Fi/IP, pode não ser exata</span>
        </div>
      )}
      <div ref={mapRef} className="h-48 w-full rounded-lg overflow-hidden" />
    </div>
  );
}
