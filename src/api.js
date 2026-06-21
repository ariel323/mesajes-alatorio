/**
 * api.js - Llamadas a APIs externas (Open-Meteo y Gemini)
 */

import { mapWeatherCode, getWeatherDescription } from './utils.js';
import { state } from './state.js';

const GEMINI_MODEL = 'gemini-2.5-flash';
const WEATHER_CACHE_TTL = 10 * 60 * 1000; // 10 minutos
const DEFAULT_WEATHER_CACHE_KEY = 'weather_cache';

function normalizeCoordinate(value) {
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
}

function getWeatherCacheKey(latitude, longitude) {
  return `weather_cache:${Number(latitude).toFixed(2)}:${Number(longitude).toFixed(2)}`;
}

function getCityWeatherCacheKey(cityName) {
  const normalizedCityName = String(cityName || '').trim().toLowerCase();
  return normalizedCityName ? `weather_cache_city:${normalizedCityName}` : null;
}

function isValidWeatherData(data) {
  const { weather, location } = data || {};

  return Boolean(
    weather &&
      location &&
      typeof weather.type === 'string' &&
      Number.isFinite(weather.temp) &&
      Number.isFinite(weather.feelsLike) &&
      Number.isFinite(weather.humidity) &&
      typeof weather.description === 'string' &&
      typeof weather.isDay === 'boolean' &&
      Number.isFinite(weather.windSpeed) &&
      typeof location.lat === 'string' &&
      typeof location.lon === 'string'
  );
}

export function getCachedWeather(key = DEFAULT_WEATHER_CACHE_KEY) {
  try {
    const cached = localStorage.getItem(key);
    if (!cached) return null;
    const { data, timestamp } = JSON.parse(cached);
    if (isValidWeatherData(data) && Date.now() - timestamp < WEATHER_CACHE_TTL) return data;
    localStorage.removeItem(key);
    return null;
  } catch {
    return null;
  }
}

function setCachedWeather(data, key = DEFAULT_WEATHER_CACHE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // Silently ignore storage errors
  }
}

function getGeolocationErrorMessage(code) {
  switch (code) {
    case 1:
      return 'Permiso denegado. Activa la ubicación en la configuración de tu navegador.';
    case 2:
      return 'No se pudo obtener tu ubicación. Intenta de nuevo.';
    case 3:
      return 'La solicitud tardó demasiado. Intenta de nuevo.';
    default:
      return 'No se pudo obtener tu ubicación. Intenta de nuevo.';
  }
}

export function requestLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Tu navegador no soporta geolocalización. Busca tu ciudad manualmente.'));
      return;
    }

    let watchId = null;
    let bestPosition = null;
    let resolved = false;
    let firstPositionReceived = false;

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
    };

    const resolveWith = (position) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    };

    const fail = (error) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      reject(new Error(getGeolocationErrorMessage(error.code)));
    };

    // Safety timeout: 20 seconds max
    const safetyTimeout = setTimeout(() => {
      if (resolved) return;
      if (bestPosition) {
        resolveWith(bestPosition);
      } else {
        fail({ code: 3 });
      }
    }, 20000);

    // Quick resolve: accept first position within 5 seconds
    const quickTimeout = setTimeout(() => {
      if (resolved || !firstPositionReceived) return;
      // We have a position but it might not be GPS-quality yet
      // Only auto-resolve if accuracy is decent (< 100m) or if we've been waiting 5s
      if (bestPosition && bestPosition.coords.accuracy < 100) {
        resolveWith(bestPosition);
      }
      // Otherwise keep waiting for safetyTimeout or better accuracy
    }, 5000);

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const acc = position.coords.accuracy;
        firstPositionReceived = true;

        // Track best (most accurate) position
        if (!bestPosition || acc < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        // If accuracy is GPS-quality (<= 50m), resolve immediately
        if (acc <= 50) {
          clearTimeout(quickTimeout);
          clearTimeout(safetyTimeout);
          resolveWith(position);
        }
      },
      (error) => {
        clearTimeout(quickTimeout);
        clearTimeout(safetyTimeout);
        fail(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  });
}

async function reverseGeocode(latitude, longitude) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=es&zoom=10`,
      { headers: { 'Accept': 'application/json' } }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const city = data.address?.city || data.address?.town || data.address?.village || data.name || null;
    const country = data.address?.country || null;
    return { city, country };
  } catch {
    return null;
  }
}

async function fetchWeatherForCoordinates(latitude, longitude, cacheKey = DEFAULT_WEATHER_CACHE_KEY, accuracy = null) {
  const cached = getCachedWeather(cacheKey);
  if (cached) return cached;

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?` +
      `latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&timezone=auto`,
  );

  if (!response.ok) throw new Error('Error en API de clima');

  const data = await response.json();
  const current = data.current;
  if (!current) throw new Error('Datos de clima inválidos');

  const geocode = await reverseGeocode(latitude, longitude);
  const location = {
    lat: latitude.toFixed(2),
    lon: longitude.toFixed(2),
    timezone: data.timezone,
    city: geocode?.city || null,
    country: geocode?.country || null,
    accuracy: accuracy,
  };
  location.formatted = [location.city, location.country].filter(Boolean).join(', ') || null;

  const weatherData = {
    weather: {
      type: mapWeatherCode(current.weather_code),
      temp: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      humidity: current.relative_humidity_2m,
      description: getWeatherDescription(current.weather_code),
      isDay: current.is_day === 1,
      windSpeed: current.wind_speed_10m,
    },
    location,
  };

  setCachedWeather(weatherData, cacheKey);
  return weatherData;
}

export async function fetchWeather({ latitude, longitude, accuracy } = {}) {
  try {
    if (latitude !== undefined && longitude !== undefined) {
      const normalizedLatitude = normalizeCoordinate(latitude);
      const normalizedLongitude = normalizeCoordinate(longitude);
      if (normalizedLatitude === null || normalizedLongitude === null) return null;

      return fetchWeatherForCoordinates(
        normalizedLatitude,
        normalizedLongitude,
        getWeatherCacheKey(normalizedLatitude, normalizedLongitude),
        accuracy,
      );
    }

    const cached = getCachedWeather();
    if (cached) return cached;

    const { latitude: currentLatitude, longitude: currentLongitude, accuracy: currentAccuracy } = await requestLocation();
    return fetchWeatherForCoordinates(currentLatitude, currentLongitude, DEFAULT_WEATHER_CACHE_KEY, currentAccuracy);
  } catch (error) {
    console.warn('Error clima:', error);
    return null;
  }
}

export async function fetchWeatherByCity(cityName) {
  try {
    const normalizedCityName = String(cityName || '').trim();
    const cacheKey = getCityWeatherCacheKey(normalizedCityName);
    if (!cacheKey) return null;

    const cached = getCachedWeather(cacheKey);
    if (cached) return cached;

    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalizedCityName)}&count=1&language=es`,
    );
    if (!response.ok) return null;

    const data = await response.json();
    const city = data.results?.[0];
    if (!city) return null;

    const weatherData = await fetchWeatherForCoordinates(city.latitude, city.longitude, cacheKey);
    weatherData.location.city = city.name || normalizedCityName;
    weatherData.location.country = city.country || weatherData.location.country || null;
    weatherData.location.formatted = [weatherData.location.city, weatherData.location.country]
      .filter(Boolean)
      .join(', ') || null;
    setCachedWeather(weatherData, cacheKey);

    return weatherData;
  } catch (error) {
    console.warn('Error clima por ciudad:', error);
    return null;
  }
}

/**
 * Genera mensaje via Gemini API
 */
export async function generateAIMessage(context, apiKey) {
  const { buildSystemPrompt, buildUserPrompt, generateSeed, parseResponse } = await import('./prompt-engine.js');

  const systemPrompt = buildSystemPrompt(context);
  const seed = generateSeed();
  const userPrompt = buildUserPrompt(seed);

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 1.0,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Error ${response.status}: `;
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage += errorJson.error?.message || errorJson.message || 'Error desconocido';
    } catch {
      errorMessage += errorText.substring(0, 100) || 'Error de autenticación';
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();
  const contentText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!contentText) throw new Error('Respuesta inválida de la API');

  return parseResponse(contentText);
}
