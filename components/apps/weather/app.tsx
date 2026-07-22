'use client';

import { useEffect, useState, useCallback } from 'react';
import { Cloud, CloudRain, CloudSnow, CloudDrizzle, Sun, CloudFog, Wind, Droplets, Eye, Gauge, MapPin, Search, RefreshCw, Star, Trash2, Brain, Loader2 } from 'lucide-react';
import { useAI } from '@/lib/ai/client';

interface WeatherData {
  location: string;
  country: string;
  temperature: number;
  feelsLike: number;
  description: string;
  humidity: number;
  windSpeed: number;
  pressure: number;
  visibility: number;
  icon: string;
  timestamp: number;
}

interface ForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
}

interface HourlyForecast {
  time: string;
  temperature: number;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
}

type UnitsType = 'metric' | 'imperial';

const WEATHER_ICONS: Record<string, React.ComponentType<any>> = {
  '01d': Sun,
  '01n': Sun,
  '02d': Cloud,
  '02n': Cloud,
  '03d': Cloud,
  '03n': Cloud,
  '04d': Cloud,
  '04n': Cloud,
  '09d': CloudDrizzle,
  '09n': CloudDrizzle,
  '10d': CloudRain,
  '10n': CloudRain,
  '11d': CloudRain,
  '11n': CloudRain,
  '13d': CloudSnow,
  '13n': CloudSnow,
  '50d': CloudFog,
  '50n': CloudFog,
};

// Mock data generator for when API key is missing
function getMockWeatherData(city: string, units: UnitsType) {
  const temp = units === 'metric' ? 22 : 72;
  const tempMax = units === 'metric' ? 25 : 77;
  const tempMin = units === 'metric' ? 18 : 64;

  return {
    current: {
      location: city,
      country: 'US',
      temperature: temp,
      feelsLike: temp - 2,
      description: 'partly cloudy',
      humidity: 65,
      windSpeed: units === 'metric' ? 3.5 : 8,
      pressure: 1013,
      visibility: 10000,
      icon: '02d',
      timestamp: Date.now() / 1000,
    },
    forecast: Array.from({ length: 5 }, (_, i) => ({
      date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
      tempMax: tempMax + Math.random() * 3,
      tempMin: tempMin - Math.random() * 2,
      description: ['sunny', 'partly cloudy', 'cloudy', 'light rain'][Math.floor(Math.random() * 4)],
      icon: ['01d', '02d', '03d', '10d'][Math.floor(Math.random() * 4)],
      humidity: 60 + Math.random() * 20,
      windSpeed: (units === 'metric' ? 2 : 5) + Math.random() * 3,
    })),
    hourly: Array.from({ length: 24 }, (_, i) => ({
      time: new Date(Date.now() + i * 3600000).toISOString(),
      temperature: temp + Math.sin(i / 4) * 5,
      description: 'partly cloudy',
      icon: '02d',
      humidity: 60 + Math.random() * 20,
      windSpeed: units === 'metric' ? 3 : 7,
    })),
  };
}

export default function WeatherApp() {
  const [city, setCity] = useState('San Francisco');
  const [searchInput, setSearchInput] = useState('');
  const [currentWeather, setCurrentWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecast[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [units, setUnits] = useState<UnitsType>('metric');
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [aiInsights, setAiInsights] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);

  const aiClient = useAI();

  // Load favorites from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('weatherFavorites');
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (err) {
      console.error('Failed to load favorites:', err);
    }
  }, []);

  // Save favorites to localStorage
  const saveFavorites = useCallback((newFavorites: string[]) => {
    try {
      localStorage.setItem('weatherFavorites', JSON.stringify(newFavorites));
      setFavorites(newFavorites);
    } catch (err) {
      console.error('Failed to save favorites:', err);
    }
  }, []);

  const addFavorite = useCallback(() => {
    if (!favorites.includes(city)) {
      saveFavorites([...favorites, city]);
    }
  }, [city, favorites, saveFavorites]);

  const removeFavorite = useCallback((cityToRemove: string) => {
    saveFavorites(favorites.filter(f => f !== cityToRemove));
  }, [favorites, saveFavorites]);

  const fetchWeather = useCallback(async (locationQuery: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(locationQuery)}&units=${units}`);

      if (!response.ok) {
        const errorData = await response.json();

        // If API key is missing, use mock data
        if (errorData.error?.includes('API key not configured')) {
          const mockData = getMockWeatherData(locationQuery, units);
          setCurrentWeather(mockData.current);
          setForecast(mockData.forecast);
          setHourlyForecast(mockData.hourly);
          setLastUpdate(new Date());
          setError('Using demo data. Add OPENWEATHER_API_KEY to .env.local for real weather data.');
          return;
        }

        throw new Error(errorData.error || 'Failed to fetch weather data');
      }

      const data = await response.json();
      setCurrentWeather(data.current);
      setForecast(data.forecast);
      setHourlyForecast(data.hourly || []);
      setLastUpdate(new Date());
    } catch (err: any) {
      // Fallback to mock data on any error
      const mockData = getMockWeatherData(locationQuery, units);
      setCurrentWeather(mockData.current);
      setForecast(mockData.forecast);
      setHourlyForecast(mockData.hourly);
      setLastUpdate(new Date());
      setError('Using demo data. Check console for details.');
      console.error('Weather fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [units]);

  const generateInsights = useCallback(async (weatherData: WeatherData) => {
    if (!weatherData) return;

    setAiLoading(true);
    setAiInsights('');

    try {
      const prompt = `Based on this weather data, provide a brief insight (2-3 sentences) about what to expect and any recommendations:
Location: ${weatherData.location}
Temperature: ${weatherData.temperature}°
Feels Like: ${weatherData.feelsLike}°
Conditions: ${weatherData.description}
Humidity: ${weatherData.humidity}%
Wind Speed: ${weatherData.windSpeed}

Keep it practical and helpful.`;

      const result = await aiClient.complete(prompt, {
        model: 'openai/gpt-4o-mini',
        maxTokens: 200,
        temperature: 0.7,
      });

      setAiInsights(result.content);
    } catch (err) {
      console.error('AI insights error:', err);
      setAiInsights('AI insights unavailable. Sign in to enable this feature.');
    } finally {
      setAiLoading(false);
    }
  }, [aiClient]);

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setCity(searchInput.trim());
      fetchWeather(searchInput.trim());
    }
  }, [searchInput, fetchWeather]);

  const handleRefresh = useCallback(() => {
    fetchWeather(city);
  }, [city, fetchWeather]);

  const handleUnitToggle = useCallback(() => {
    setUnits(prev => prev === 'metric' ? 'imperial' : 'metric');
  }, []);

  const handleFavoriteClick = useCallback((favoriteCity: string) => {
    setCity(favoriteCity);
    setSearchInput(favoriteCity);
    fetchWeather(favoriteCity);
  }, [fetchWeather]);

  useEffect(() => {
    fetchWeather(city);
  }, [city, units, fetchWeather]);

  // Generate AI insights when weather data changes
  useEffect(() => {
    if (currentWeather && !aiInsights) {
      generateInsights(currentWeather);
    }
  }, [currentWeather, aiInsights, generateInsights]);

  const getWeatherIcon = (iconCode: string) => {
    const Icon = WEATHER_ICONS[iconCode] || Cloud;
    return Icon;
  };

  const formatTemperature = (temp: number) => {
    return `${Math.round(temp)}°${units === 'metric' ? 'C' : 'F'}`;
  };

  const formatSpeed = (speed: number) => {
    return `${Math.round(speed)} ${units === 'metric' ? 'm/s' : 'mph'}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Cloud className="h-5 w-5 text-blue-300" />
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-white">Weather</h1>
          <p className="text-xs text-slate-400">Current conditions and forecast with AI insights</p>
        </div>
        <button
          type="button"
          onClick={handleUnitToggle}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
        >
          {units === 'metric' ? 'Metric (°C)' : 'Imperial (°F)'}
        </button>
        <button
          type="button"
          onClick={addFavorite}
          disabled={favorites.includes(city)}
          className="rounded-lg border border-amber-400/40 bg-amber-500/20 p-2 text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
        >
          <Star className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <div className="flex-1 overflow-auto">
        <div className="space-y-6 p-6">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Enter city name..."
                className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-slate-200 placeholder:text-slate-500 focus:border-blue-400/40 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-6 py-3 text-blue-200 hover:bg-blue-500/30 disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </form>

          {/* Favorites */}
          {favorites.length > 0 && (
            <div>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Favorites</h2>
              <div className="flex flex-wrap gap-2">
                {favorites.map((fav) => (
                  <button
                    key={fav}
                    type="button"
                    onClick={() => handleFavoriteClick(fav)}
                    className="group inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:border-blue-400/40 hover:bg-blue-500/10"
                  >
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {fav}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFavorite(fav);
                      }}
                      className="ml-1 opacity-0 transition group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3 text-rose-400" />
                    </button>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-amber-200">
              {error}
            </div>
          )}

          {/* Current Weather */}
          {currentWeather && (
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500/20 to-purple-500/20 p-8">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-slate-300">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">
                      {currentWeather.location}, {currentWeather.country}
                    </span>
                  </div>
                  <div className="mt-6 flex items-center gap-6">
                    {(() => {
                      const Icon = getWeatherIcon(currentWeather.icon);
                      return <Icon className="h-24 w-24 text-white" />;
                    })()}
                    <div>
                      <div className="text-7xl font-light text-white">
                        {formatTemperature(currentWeather.temperature)}
                      </div>
                      <div className="mt-2 text-sm text-slate-300">
                        Feels like {formatTemperature(currentWeather.feelsLike)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-lg capitalize text-slate-200">
                    {currentWeather.description}
                  </div>
                </div>
              </div>

              {/* Weather Details Grid */}
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6 md:grid-cols-4">
                <div className="flex items-center gap-3">
                  <Droplets className="h-5 w-5 text-blue-300" />
                  <div>
                    <div className="text-xs text-slate-400">Humidity</div>
                    <div className="text-lg font-medium text-white">{currentWeather.humidity}%</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Wind className="h-5 w-5 text-blue-300" />
                  <div>
                    <div className="text-xs text-slate-400">Wind Speed</div>
                    <div className="text-lg font-medium text-white">{formatSpeed(currentWeather.windSpeed)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Gauge className="h-5 w-5 text-blue-300" />
                  <div>
                    <div className="text-xs text-slate-400">Pressure</div>
                    <div className="text-lg font-medium text-white">{currentWeather.pressure} hPa</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-blue-300" />
                  <div>
                    <div className="text-xs text-slate-400">Visibility</div>
                    <div className="text-lg font-medium text-white">
                      {Math.round(currentWeather.visibility / 1000)} km
                    </div>
                  </div>
                </div>
              </div>

              {lastUpdate && (
                <div className="mt-4 text-xs text-slate-400">
                  Last updated: {lastUpdate.toLocaleTimeString()}
                </div>
              )}
            </div>
          )}

          {/* AI Insights */}
          {currentWeather && (
            <div className="rounded-2xl border border-purple-400/40 bg-purple-500/10 p-6">
              <div className="mb-3 flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-300" />
                <h2 className="text-sm font-semibold uppercase tracking-wide text-purple-200">AI Weather Insights</h2>
              </div>
              {aiLoading ? (
                <div className="flex items-center gap-2 text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Generating insights...</span>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-slate-200">{aiInsights || 'Click refresh to generate insights.'}</p>
              )}
              {aiInsights && (
                <button
                  type="button"
                  onClick={() => generateInsights(currentWeather)}
                  disabled={aiLoading}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-purple-400/40 bg-purple-500/20 px-3 py-1.5 text-xs text-purple-200 hover:bg-purple-500/30 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${aiLoading ? 'animate-spin' : ''}`} />
                  Refresh Insights
                </button>
              )}
            </div>
          )}

          {/* Hourly Forecast */}
          {hourlyForecast.length > 0 && (
            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">24-Hour Forecast</h2>
              <div className="overflow-x-auto">
                <div className="flex gap-3 pb-2">
                  {hourlyForecast.slice(0, 24).map((hour, index) => {
                    const Icon = getWeatherIcon(hour.icon);
                    const time = new Date(hour.time);
                    return (
                      <div
                        key={index}
                        className="flex min-w-[100px] flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3"
                      >
                        <div className="text-xs font-medium text-slate-300">
                          {time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })}
                        </div>
                        <Icon className="h-8 w-8 text-blue-300" />
                        <div className="text-sm font-semibold text-white">
                          {formatTemperature(hour.temperature)}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <Droplets className="h-3 w-3" />
                          {Math.round(hour.humidity)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5-Day Forecast */}
          {forecast.length > 0 && (
            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">5-Day Forecast</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {forecast.map((day, index) => {
                  const Icon = getWeatherIcon(day.icon);
                  return (
                    <div
                      key={index}
                      className="rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-blue-400/40 hover:bg-blue-500/10"
                    >
                      <div className="text-center">
                        <div className="text-sm font-medium text-slate-300">{formatDate(day.date)}</div>
                        <Icon className="mx-auto mt-3 h-12 w-12 text-blue-300" />
                        <div className="mt-3 text-xs capitalize text-slate-400">{day.description}</div>
                        <div className="mt-3 flex items-center justify-center gap-2">
                          <span className="text-lg font-semibold text-white">
                            {formatTemperature(day.tempMax)}
                          </span>
                          <span className="text-sm text-slate-500">/</span>
                          <span className="text-sm text-slate-400">
                            {formatTemperature(day.tempMin)}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <Droplets className="h-3 w-3" />
                            {Math.round(day.humidity)}%
                          </div>
                          <div className="flex items-center gap-1">
                            <Wind className="h-3 w-3" />
                            {formatSpeed(day.windSpeed)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {loading && !currentWeather && (
            <div className="flex h-64 items-center justify-center">
              <div className="text-center">
                <RefreshCw className="mx-auto h-8 w-8 animate-spin text-blue-300" />
                <p className="mt-4 text-sm text-slate-400">Loading weather data...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}