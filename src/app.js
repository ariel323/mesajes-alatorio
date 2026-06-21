/**
 * app.js - Punto de entrada principal
 * Orquesta state, ui, api y utils en módulos ES6
 */

import { state, setState } from './state.js';
import { getTimeOfDay, getSeason, getStoredTheme, storeTheme } from './utils.js';
import { fetchWeather, fetchWeatherByCity, generateAIMessage, getCachedWeather, requestLocation as requestBrowserLocation } from './api.js';
import {
  updateLoading,
  showMain,
  showError,
  renderDateTime,
  renderSpecialBanner,
  renderWeather,
  createWeatherEffects,
  renderMessage,
  renderFallbackMessage,
  applyTheme,
  toggleSettingsModal,
  updateSettingsUI,
  showLocationLoading,
  showLocationRequest,
  showGeoError,
  resetLocationUI,
} from './ui.js';

// ---------------------------------------------------------------------------
// Inicialización
// ---------------------------------------------------------------------------
async function init() {
  const savedTheme = getStoredTheme();
  applyTheme(savedTheme);

  updateLoading(10, 'Despertando el corazón...');

  try {
    updateLoading(15, 'Verificando configuración...');
    checkApiKey();

    updateLoading(25, 'Leyendo el tiempo...');
    renderDateTime();

    updateLoading(35, 'Buscando momentos especiales...');
    detectSpecialDates();

    updateLoading(50, 'Sintiendo el clima...');
    const cachedResult = getCachedWeather();
    if (cachedResult) {
      setState('weather', cachedResult.weather);
      setState('location', cachedResult.location);
      renderWeather(state.weather, state.location);
      createWeatherEffects(state.weather);
    } else {
      setState('weather', null);
      setState('location', null);
    }

    updateLoading(70, 'Escribiendo con el alma...');
    await generateMessage();

    updateLoading(100, 'Listo...');
    setTimeout(() => {
      showMain();
      if (!state.weather) {
        showLocationRequest(true);
      }
    }, 500);
  } catch (error) {
    console.error('Error inicializando:', error);
    showError(error.message);
  }
}

function checkApiKey() {
  const localKey = localStorage.getItem('gemini_api_key');
  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  const key = localKey !== null ? localKey : envKey;
  
  if (key) {
    setState('hasApiKey', true);
    state.apiKey = key;
  } else {
    setState('hasApiKey', false);
    state.apiKey = '';
  }
}

// ---------------------------------------------------------------------------
// Fechas especiales
// ---------------------------------------------------------------------------
function detectSpecialDates() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekday = now.getDay();
  let special = null;

  if (weekday === 0 || weekday === 6) special = { name: weekday === 0 ? 'Domingo' : 'Sábado', type: 'weekend', icon: '🌟' };
  if (day === 1) special = { name: `Inicio de ${now.toLocaleDateString('es-ES', { month: 'long' })}`, type: 'month_start', icon: '📅' };
  if (day === 15) special = { name: 'Mitad de mes', type: 'milestone', icon: '⏳' };

  const lastDay = new Date(now.getFullYear(), month, 0).getDate();
  if (day === lastDay) special = { name: `Último día de ${now.toLocaleDateString('es-ES', { month: 'long' })}`, type: 'month_end', icon: '🌙' };

  const seasons = [
    { month: 3, day: 20, name: 'Inicio de Primavera', icon: '🌸' },
    { month: 6, day: 21, name: 'Inicio de Verano', icon: '☀️' },
    { month: 9, day: 23, name: 'Inicio de Otoño', icon: '🍂' },
    { month: 12, day: 21, name: 'Inicio de Invierno', icon: '❄️' },
  ];
  const season = seasons.find((s) => s.month === month && s.day === day);
  if (season) special = { name: season.name, type: 'season', icon: season.icon };

  if (weekday === 1) special = { name: 'Inicio de semana', type: 'week_start', icon: '💪' };
  if (weekday === 5) special = { name: 'Viernes', type: 'weekend_eve', icon: '🎉' };

  if (special) {
    setState('specialDate', special);
    renderSpecialBanner(special);
  }
}

// ---------------------------------------------------------------------------
// Clima
// ---------------------------------------------------------------------------
async function loadWeather(coords) {
  // Clear old cache to force fresh GPS-based weather
  if (coords && coords.accuracy != null) {
    try { localStorage.removeItem('weather_cache'); } catch { /* ignore */ }
  }
  const result = await fetchWeather(coords);
  if (result) {
    setState('weather', result.weather);
    setState('location', result.location);
    setState('geoError', null);
  } else {
    setState('weather', { type: 'sunny', temp: 22, feelsLike: 22, humidity: 50, description: 'Despejado', isDay: true, windSpeed: 5 });
    setState('location', { timezone: 'auto' });
  }
  renderWeather(state.weather, state.location);
  createWeatherEffects(state.weather);
}

async function loadWeatherByCoords(latitude, longitude) {
  showLocationLoading(true);
  setState('isLocating', true);
  try {
    setState('geoError', null);
    await loadWeather({ latitude, longitude });
    setState('geoPermission', 'granted');
  } catch (error) {
    console.error('Error cargando clima:', error);
    showGeoError(error.message || 'Error al obtener el clima.');
  } finally {
    setState('isLocating', false);
    showLocationLoading(false);
  }
}

async function requestLocation() {
  if (state.isLocating) return;
  setState('isLocating', true);
  setState('geoError', null);
  showLocationLoading(true);

  // Update loading text to give feedback while waiting
  const loadingText = document.getElementById('locationLoadingText');
  const steps = [
    { text: 'Activando GPS del celular...', delay: 0 },
    { text: 'Buscando satélites...', delay: 3000 },
    { text: 'Obteniendo ubicación precisa...', delay: 7000 },
    { text: 'Casi listo...', delay: 12000 },
  ];
  const timers = steps.map(({ text, delay }) =>
    setTimeout(() => {
      if (loadingText && state.isLocating) {
        loadingText.textContent = text;
      }
    }, delay)
  );

  try {
    const coords = await requestBrowserLocation();
    setState('geoPermission', 'granted');
    await loadWeather(coords);
    renderWeather(state.weather, state.location);
    createWeatherEffects(state.weather);
  } catch (error) {
    console.warn('Geolocalización error:', error);
    if (error.message && error.message.includes('denegado')) {
      setState('geoPermission', 'denied');
    } else if (error.message && error.message.includes('soporta')) {
      setState('geoPermission', 'unavailable');
    }
    showGeoError(error.message || 'No se pudo obtener tu ubicación.');
  } finally {
    timers.forEach(clearTimeout);
    setState('isLocating', false);
    showLocationLoading(false);
  }
}

async function searchCity() {
  const input = document.getElementById('cityInput');
  if (!input) return;
  const city = input.value.trim();
  if (!city) return;

  showLocationLoading(true);
  setState('isLocating', true);
  setState('geoError', null);

  try {
    const result = await fetchWeatherByCity(city);
    if (result) {
      setState('weather', result.weather);
      setState('location', result.location);
      setState('manualLocation', { city: result.location?.city, country: result.location?.country });
      setState('geoPermission', 'granted');
      renderWeather(state.weather, state.location);
      createWeatherEffects(state.weather);
    } else {
      showGeoError('No se encontró la ciudad "' + city + '". Intenta con otro nombre.', false);
    }
  } catch (error) {
    console.error('Error buscando ciudad:', error);
    showGeoError('Error al buscar la ciudad. Intenta de nuevo.');
  } finally {
    setState('isLocating', false);
    showLocationLoading(false);
  }
}

function showLocationOptions() {
  if (state.isLocating) return;
  setState('weather', null);
  setState('location', null);
  // Clear ALL weather caches (by coords and by city)
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('weather_cache')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  } catch { /* ignore */ }
  resetLocationUI();
}

// ---------------------------------------------------------------------------
// Generación de mensaje
// ---------------------------------------------------------------------------
async function generateMessage() {
  if (!state.hasApiKey) {
    const msg = renderFallbackMessage(buildContext());
    setState('currentMessage', msg);
    return;
  }

  if (state.isGenerating) return;
  setState('isGenerating', true);

  try {
    const context = buildContext();
    const parsed = await generateAIMessage(context, state.apiKey);
    setState('currentMessage', parsed);
    renderMessage(parsed, state.weather);
    setState('apiKeyError', null);
  } catch (error) {
    console.error('Error generando mensaje:', error);
    setState('apiKeyError', error.message);
    const msg = renderFallbackMessage(buildContext());
    setState('currentMessage', msg);
  } finally {
    setState('isGenerating', false);
  }
}

function buildContext() {
  const now = new Date();
  return {
    timeOfDay: getTimeOfDay(),
    weekday: now.toLocaleDateString('es-ES', { weekday: 'long' }),
    season: getSeason(),
    weatherType: state.weather?.type || 'sunny',
    weatherDesc: state.weather?.description || 'Despejado',
    temp: state.weather?.temp || 22,
    feelsLike: state.weather?.feelsLike || state.weather?.temp || 22,
    humidity: state.weather?.humidity || null,
    windSpeed: state.weather?.windSpeed || null,
    weather: state.weather,
    specialDate: state.specialDate,
    fullDate: now.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    location: state.location?.formatted || state.location?.timezone || 'desconocida',
  };
}

// ---------------------------------------------------------------------------
// Botón nuevo mensaje
// ---------------------------------------------------------------------------
async function generateNewMessage() {
  if (!state.hasApiKey) {
    const msg = renderFallbackMessage(buildContext());
    setState('currentMessage', msg);
    return;
  }
  const btn = document.getElementById('btnNewMessage');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span>✍️</span> Escribiendo...'; }
  await generateMessage();
  if (btn) { btn.disabled = false; btn.innerHTML = '<span>✨</span> Nuevo mensaje'; }
}

// ---------------------------------------------------------------------------
// Compartir
// ---------------------------------------------------------------------------
function getCurrentShareMessage() {
  if (state.currentMessage) return state.currentMessage;
  return {
    greeting: document.getElementById('messageGreeting')?.textContent?.trim() || '',
    body: document.getElementById('messageBody')?.innerText?.trim() || '',
    context: document.getElementById('messageContext')?.textContent?.trim() || '',
    signature: document.getElementById('messageSignature')?.textContent?.trim() || '',
  };
}

async function shareMessage() {
  const message = getCurrentShareMessage();
  if (!message) return;
  const parts = [message.greeting, message.body, message.context, message.signature].filter(Boolean);
  const shareText = parts.join('\n\n');

  if (navigator.share) {
    try {
      await navigator.share({ title: 'Para ti, hoy', text: shareText });
    } catch {
      await copyToClipboard(shareText);
    }
  } else {
    await copyToClipboard(shareText);
  }
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    alert('Mensaje copiado al portapapeles 💙');
  } catch {
    alert('No pudimos copiar el mensaje. Selecciónalo manualmente.');
  }
}

// ---------------------------------------------------------------------------
// Dark mode toggle
// ---------------------------------------------------------------------------
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  storeTheme(next);
}

// ---------------------------------------------------------------------------
// Settings Modal
// ---------------------------------------------------------------------------
let isSettingsOpen = false;

function toggleSettings() {
  isSettingsOpen = !isSettingsOpen;
  toggleSettingsModal(isSettingsOpen);
  if (isSettingsOpen) {
    const localKey = localStorage.getItem('gemini_api_key');
    const hasEnvKey = !!import.meta.env.VITE_GEMINI_API_KEY;
    updateSettingsUI(localKey, state.apiKeyError, hasEnvKey);
  }
}

async function saveSettings() {
  const input = document.getElementById('apiKeyInput');
  if (!input) return;
  
  const key = input.value.trim();
  if (key) {
    localStorage.setItem('gemini_api_key', key);
  } else {
    localStorage.removeItem('gemini_api_key');
  }
  
  setState('apiKeyError', null);
  
  checkApiKey();
  toggleSettings();
  
  await generateNewMessage();
}

// ---------------------------------------------------------------------------
// Exponer al HTML (onclick handlers)
// ---------------------------------------------------------------------------
window.App = {
  generateNewMessage,
  shareMessage,
  toggleTheme,
  toggleSettings,
  saveSettings,
  requestLocation,
  searchCity,
  showLocationOptions,
};

// ---------------------------------------------------------------------------
// Arrancar
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', init);
