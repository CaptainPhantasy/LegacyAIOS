import { NextRequest, NextResponse } from 'next/server';

interface WeatherCache {
  data: any;
  timestamp: number;
}

const cache = new Map<string, WeatherCache>();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes in milliseconds

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get('city') || 'San Francisco';
    const units = searchParams.get('units') || 'metric';

    const apiKey = process.env.OPENWEATHER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Weather API key not configured. Please add OPENWEATHER_API_KEY to your .env.local file.' },
        { status: 500 }
      );
    }

    // Check cache
    const cacheKey = `${city}-${units}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return NextResponse.json(cached.data);
    }

    // Fetch current weather
    const currentResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${apiKey}`
    );

    if (!currentResponse.ok) {
      if (currentResponse.status === 404) {
        return NextResponse.json({ error: 'City not found. Please check the spelling and try again.' }, { status: 404 });
      }
      throw new Error('Failed to fetch current weather');
    }

    const currentData = await currentResponse.json();

    // Fetch 5-day forecast
    const forecastResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&units=${units}&appid=${apiKey}`
    );

    if (!forecastResponse.ok) {
      throw new Error('Failed to fetch forecast');
    }

    const forecastData = await forecastResponse.json();

    // Process current weather
    const current = {
      location: currentData.name,
      country: currentData.sys.country,
      temperature: currentData.main.temp,
      feelsLike: currentData.main.feels_like,
      description: currentData.weather[0].description,
      humidity: currentData.main.humidity,
      windSpeed: currentData.wind.speed,
      pressure: currentData.main.pressure,
      visibility: currentData.visibility,
      icon: currentData.weather[0].icon,
      timestamp: currentData.dt,
    };

    // Process 5-day forecast (get one forecast per day at noon)
    const forecastByDay = new Map<string, any>();

    forecastData.list.forEach((item: any) => {
      const date = new Date(item.dt * 1000);
      const dateString = date.toISOString().split('T')[0];
      const hour = date.getHours();

      // Try to get the midday forecast (12:00) for each day
      if (!forecastByDay.has(dateString) || Math.abs(hour - 12) < Math.abs(forecastByDay.get(dateString).hour - 12)) {
        forecastByDay.set(dateString, {
          date: dateString,
          tempMax: item.main.temp_max,
          tempMin: item.main.temp_min,
          description: item.weather[0].description,
          icon: item.weather[0].icon,
          humidity: item.main.humidity,
          windSpeed: item.wind.speed,
          hour,
        });
      }
    });

    // Convert to array and get first 5 days
    const forecast = Array.from(forecastByDay.values())
      .slice(0, 5)
      .map(({ hour, ...rest }) => rest);

    const responseData = { current, forecast };

    // Cache the result
    cache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now(),
    });

    // Clean old cache entries (simple cleanup)
    if (cache.size > 100) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error('Weather API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch weather data' },
      { status: 500 }
    );
  }
}