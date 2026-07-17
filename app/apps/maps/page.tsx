'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Search, MapPin, Navigation, Star, StarOff, Trash2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Import the MapClickHandler separately to avoid SSR issues
const MapClickHandler = dynamic(
  () => import('./map-click-handler').then((mod) => ({ default: mod.MapClickHandler })),
  { ssr: false }
);

// Dynamic import to avoid SSR issues with leaflet
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);
// Import useMapEvents separately since it's a hook, not a component
// We'll import it dynamically at runtime within the component

interface Location {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
}

interface FavoriteLocation extends Location {
  savedAt: string;
}

const STORAGE_KEY = 'legacyai-maps-favorites';

// Default center (San Francisco)
const DEFAULT_CENTER: [number, number] = [37.7749, -122.4194];

export default function MapsApp() {
  const [searchQuery, setSearchQuery] = useState('');
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [zoom, setZoom] = useState(13);
  const [markers, setMarkers] = useState<Location[]>([]);
  const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Load favorites from localStorage
  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setFavorites(JSON.parse(saved));
      }
    } catch (err) {
      console.error('Failed to load favorites:', err);
    }
  }, []);

  // Save favorites to localStorage
  const saveFavorites = useCallback((newFavorites: FavoriteLocation[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newFavorites));
      setFavorites(newFavorites);
    } catch (err) {
      console.error('Failed to save favorites:', err);
    }
  }, []);

  // Search for location using Nominatim API (OpenStreetMap)
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const result = data[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);

        const newLocation: Location = {
          id: crypto.randomUUID(),
          name: result.display_name.split(',')[0],
          lat,
          lng,
          address: result.display_name,
        };

        setCenter([lat, lng]);
        setZoom(15);
        setMarkers([newLocation]);
      } else {
        setError('Location not found. Try a different search term.');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search location. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const addToFavorites = (location: Location) => {
    const favorite: FavoriteLocation = {
      ...location,
      savedAt: new Date().toISOString(),
    };
    saveFavorites([favorite, ...favorites]);
  };

  const removeFromFavorites = (id: string) => {
    saveFavorites(favorites.filter((fav) => fav.id !== id));
  };

  const isFavorite = (location: Location) => {
    return favorites.some((fav) =>
      fav.lat === location.lat && fav.lng === location.lng
    );
  };

  const goToLocation = (location: Location) => {
    setCenter([location.lat, location.lng]);
    setZoom(15);
    setMarkers([location]);
  };

  const getDirections = (location: Location) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
    window.open(url, '_blank');
  };

  const handleAddMarker = useCallback((newMarker: Location) => {
    setMarkers((prev) => [...prev, newMarker]);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 text-slate-500">
        Loading map...
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-slate-50">
      {/* Search Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Search for a location..."
            className="flex-1 text-sm text-slate-900 placeholder-slate-400 outline-none"
            disabled={isSearching}
          />
        </div>
        <button
          onClick={handleSearch}
          disabled={isSearching || !searchQuery.trim()}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Map */}
        <div className="relative flex-1">
          <MapContainer
            center={center}
            zoom={zoom}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onAddMarker={handleAddMarker} />
            {markers.map((marker) => (
              <Marker key={marker.id} position={[marker.lat, marker.lng]}>
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold text-slate-900">{marker.name}</h3>
                    {marker.address && (
                      <p className="mt-1 text-xs text-slate-600">{marker.address}</p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => getDirections(marker)}
                        className="flex items-center gap-1 rounded-md bg-blue-500 px-2 py-1 text-xs font-medium text-white hover:bg-blue-400"
                      >
                        <Navigation size={12} />
                        Directions
                      </button>
                      {isFavorite(marker) ? (
                        <button
                          onClick={() => removeFromFavorites(marker.id)}
                          className="flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-200"
                        >
                          <StarOff size={12} />
                          Unfavorite
                        </button>
                      ) : (
                        <button
                          onClick={() => addToFavorites(marker)}
                          className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                        >
                          <Star size={12} />
                          Favorite
                        </button>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Favorites Sidebar */}
        <aside className="w-72 border-l border-slate-200 bg-white overflow-y-auto">
          <div className="border-b border-slate-200 p-4">
            <div className="flex items-center gap-2">
              <Star size={18} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                Favorite Locations
              </h2>
            </div>
          </div>

          <div className="p-3">
            {favorites.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-8">
                No favorites yet. Search for a location and add it to favorites.
              </p>
            ) : (
              <div className="space-y-2">
                {favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 hover:border-slate-300 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => goToLocation(fav)}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-slate-500 flex-shrink-0" />
                          <h3 className="font-medium text-slate-900 text-sm">
                            {fav.name}
                          </h3>
                        </div>
                        {fav.address && (
                          <p className="mt-1 text-xs text-slate-500 line-clamp-2 ml-6">
                            {fav.address}
                          </p>
                        )}
                        <p className="mt-2 text-[10px] text-slate-400 ml-6">
                          Saved {new Date(fav.savedAt).toLocaleDateString()}
                        </p>
                      </button>
                      <button
                        onClick={() => removeFromFavorites(fav.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Remove from favorites"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => goToLocation(fav)}
                        className="flex-1 rounded-md bg-emerald-500 px-2 py-1.5 text-xs font-medium text-white hover:bg-emerald-400"
                      >
                        View on Map
                      </button>
                      <button
                        onClick={() => getDirections(fav)}
                        className="flex items-center gap-1 rounded-md bg-blue-500 px-2 py-1.5 text-xs font-medium text-white hover:bg-blue-400"
                      >
                        <Navigation size={12} />
                        Directions
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-3 text-xs text-slate-400">
            <p className="mb-1">Click on the map to place custom markers.</p>
            <p>Directions open in Google Maps.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}