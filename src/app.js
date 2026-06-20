/**
 * app.js - Punto de entrada principal
 * Orquesta state, ui, api y utils en módulos ES6
 */

import { state, setState } from './state.js';
import { getTimeOfDay, getSeason, getStoredTheme, storeTheme } from './utils.js';
import { fetchWeather, generateAIMessage } from './api.js';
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
} from './ui.js';

// ---------------------------------------------------------------------------
// Inicialización
// ---------------------------------------------------------------------------
async function init() {
  // Aplicar tema guardado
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
    await loadWeather();

    updateLoading(70, 'Escribiendo con el alma...');
    await generateMessage();

    updateLoading(100, 'Listo...');
    setTimeout(() => showMain(), 500);
  } catch (error) {
    console.error('Error inicializando:', error);
    showError(error.message);
  }
}

function checkApiKey() {
  const localKey = localStorage.getItem('gemini_api_key');
  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  const key = localKey !== null ? localKey : envKey;
  const isSuspended = sessionStorage.getItem('gemini_api_suspended') === 'true';
  
  if (key && !isSuspended) {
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
async function loadWeather() {
  const result = await fetchWeather();
  if (result) {
    setState('weather', result.weather);
    setState('location', result.location);
  } else {
    setState('weather', { type: 'sunny', temp: 22, description: 'Despejado', isDay: true, windSpeed: 5 });
    setState('location', { timezone: 'auto' });
  }
  renderWeather(state.weather, state.location);
  createWeatherEffects(state.weather);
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
  } catch (error) {
    console.error('Error generando mensaje:', error);
    if (error.message.includes('400') || error.message.includes('401') || error.message.includes('Unauthorized') || error.message.includes('403') || error.message.includes('API_KEY_INVALID')) {
      setState('hasApiKey', false);
      sessionStorage.setItem('gemini_api_suspended', 'true');
      console.warn('API key suspendida temporalmente por error en la petición a Gemini. Usando mensajes locales.');
    }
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
    weather: state.weather,
    specialDate: state.specialDate,
    fullDate: now.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    location: state.location?.timezone || 'desconocida',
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
    const isSuspended = sessionStorage.getItem('gemini_api_suspended') === 'true';
    const hasEnvKey = !!import.meta.env.VITE_GEMINI_API_KEY;
    updateSettingsUI(localKey, isSuspended, hasEnvKey);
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
  
  sessionStorage.removeItem('gemini_api_suspended');
  
  checkApiKey();
  toggleSettings();
  
  // Generar nuevo mensaje con la clave actualizada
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
};

// ---------------------------------------------------------------------------
// Arrancar
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', init);
