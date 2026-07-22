'use client';

import { useMapEvents } from 'react-leaflet';

interface Location {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
}

interface MapClickHandlerProps {
  onAddMarker: (marker: Location) => void;
}

export function MapClickHandler({ onAddMarker }: MapClickHandlerProps) {
  useMapEvents({
    click: (e) => {
      const newMarker: Location = {
        id: crypto.randomUUID(),
        name: 'Custom Marker',
        lat: e.latlng.lat,
        lng: e.latlng.lng,
      };
      onAddMarker(newMarker);
    },
  });
  return null;
}