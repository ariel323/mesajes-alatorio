/**
 * api.js - Llamadas a APIs externas (Open-Meteo y Gemini)
 */

import { mapWeatherCode, getWeatherDescription } from './utils.js';
import { state } from './state.js';

const GEMINI_MODEL = 'gemini-2.5-flash';
const WEATHER_CACHE_TTL = 10 * 60 * 1000; // 10 minutos

/**
 * Intenta obtener clima desde caché localStorage
 */
function getCachedWeather() {
  try {
    const cached = localStorage.getItem('weather_cache');
    if (!cached) return null;
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp < WEATHER_CACHE_TTL) return data;
    localStorage.removeItem('weather_cache');
    return null;
  } catch {
    return null;
  }
}

/**
 * Guarda clima en caché
 */
function setCachedWeather(data) {
  try {
    localStorage.setItem('weather_cache', JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // Silently ignore storage errors
  }
}

/**
 * Obtiene clima real via Open-Meteo con caché
 */
export async function fetchWeather() {
  return new Promise((resolve) => {
    // Intentar caché primero
    const cached = getCachedWeather();
    if (cached) {
      resolve(cached);
      return;
    }

    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?` +
              `latitude=${latitude}&longitude=${longitude}` +
              `&current_weather=true&timezone=auto`,
          );

          if (!response.ok) throw new Error('Error en API de clima');

          const data = await response.json();
          const current = data.current_weather;

          const weatherData = {
            weather: {
              type: mapWeatherCode(current.weathercode),
              temp: Math.round(current.temperature),
              description: getWeatherDescription(current.weathercode),
              isDay: current.is_day === 1,
              windSpeed: current.windspeed,
            },
            location: {
              lat: latitude.toFixed(2),
              lon: longitude.toFixed(2),
              timezone: data.timezone,
            },
          };

          setCachedWeather(weatherData);
          resolve(weatherData);
        } catch (error) {
          console.warn('Error clima:', error);
          resolve(null);
        }
      },
      (error) => {
        console.warn('Geolocalización denegada:', error);
        resolve(null);
      },
      { timeout: 10000, enableHighAccuracy: false },
    );
  });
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
