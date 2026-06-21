/**
 * ui.js - Funciones de renderizado separadas por componente
 */

import { getTimeOfDay, getGreetingByTime, getWeatherContext } from './utils.js';

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------
export function updateLoading(percent, text) {
  const progress = document.getElementById('loadingProgress');
  const loadingText = document.getElementById('loadingText');
  if (progress) progress.style.width = percent + '%';
  if (loadingText && text) loadingText.textContent = text;
}

export function showMain() {
  document.getElementById('loadingScreen').classList.add('hidden');
  document.getElementById('mainContainer').style.display = 'flex';
}

export function showError(message) {
  document.getElementById('loadingScreen').style.display = 'none';
  const errEl = document.getElementById('errorScreen');
  const errMsg = document.getElementById('errorMessage');
  if (errMsg) errMsg.textContent = message;
  if (errEl) errEl.style.display = 'flex';
}

// ---------------------------------------------------------------------------
// Date / Time
// ---------------------------------------------------------------------------
export function renderDateTime() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
  document.getElementById('timeDisplay').textContent = timeStr;

  const dateStr = now.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('dateDisplay').textContent = dateStr;

  setInterval(() => {
    const newTime = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
    document.getElementById('timeDisplay').textContent = newTime;
  }, 60000);
}

// ---------------------------------------------------------------------------
// Special Banner
// ---------------------------------------------------------------------------
export function renderSpecialBanner(special) {
  const banner = document.getElementById('specialBanner');
  const icon = document.getElementById('specialIcon');
  const text = document.getElementById('specialText');
  if (!banner || !special) return;
  icon.textContent = special.icon || '✨';
  text.textContent = `Hoy es ${special.name}`;
  banner.style.display = 'flex';
}

// ---------------------------------------------------------------------------
// Weather
// ---------------------------------------------------------------------------
export function renderWeather(weather, location) {
  const timeOfDay = getTimeOfDay();
  const icons = {
    sunny:  { morning: '☀️', afternoon: '☀️', evening: '🌅', night: '🌙' },
    rainy:  { morning: '🌧️', afternoon: '🌦️', evening: '🌧️', night: '🌙' },
    cloudy: { morning: '☁️', afternoon: '⛅', evening: '☁️', night: '☁️' },
    snowy:  { morning: '❄️', afternoon: '🌨️', evening: '❄️', night: '🌨️' },
    stormy: { morning: '⛈️', afternoon: '⛈️', evening: '⛈️', night: '⛈️' },
  };

  // Show weather display, hide loading and request
  document.getElementById('weatherDisplay').style.display = 'flex';
  document.getElementById('weatherDisplay').style.flexDirection = 'column';
  document.getElementById('locationLoading').style.display = 'none';
  document.getElementById('locationRequest').style.display = 'none';
  document.getElementById('geoError').style.display = 'none';

  document.getElementById('weatherIcon').textContent = icons[weather.type]?.[timeOfDay] || '🌤';
  document.getElementById('weatherTemp').textContent = `${weather.temp}°C`;
  document.getElementById('weatherDesc').textContent = weather.description;

  // New detail fields
  const detailsEl = document.getElementById('weatherDetails');
  if (detailsEl) {
    detailsEl.style.display = 'grid';
    const feelsLikeEl = document.getElementById('weatherFeelsLike');
    if (feelsLikeEl) feelsLikeEl.textContent = `${weather.feelsLike !== undefined ? weather.feelsLike : weather.temp}°C`;
    const humidityEl = document.getElementById('weatherHumidity');
    if (humidityEl) humidityEl.textContent = `${weather.humidity !== undefined ? weather.humidity : '--'}%`;
    const windEl = document.getElementById('weatherWind');
    if (windEl) windEl.textContent = `${weather.windSpeed !== undefined ? weather.windSpeed : '--'} km/h`;
  }

  if (location) {
    const locName = location.formatted || (location.city ? `${location.city}${location.country ? ', ' + location.country : ''}` : `${location.timezone !== 'auto' ? location.timezone : 'Ubicación actual'}`);
    
    // Show accuracy indicator
    let accuracyText = '';
    if (location.accuracy != null) {
      const acc = Math.round(location.accuracy);
      if (acc <= 20) {
        accuracyText = ' • GPS 🎯';
      } else if (acc <= 100) {
        accuracyText = ' • Preciso 📍';
      } else if (acc <= 500) {
        accuracyText = ' • Aproximado 📡';
      } else {
        accuracyText = ' • Impreciso 🌐';
      }
    }
    
    document.getElementById('locationInfo').textContent = `📍 ${locName}${accuracyText}`;
  }

  // Show change location button
  const changeBtn = document.getElementById('btnChangeLocation');
  if (changeBtn) changeBtn.style.display = 'block';
}

// ---------------------------------------------------------------------------
// Location UI
// ---------------------------------------------------------------------------
export function showLocationLoading(show) {
  const el = document.getElementById('locationLoading');
  if (el) el.style.display = show ? 'flex' : 'none';
  if (show) {
    document.getElementById('locationRequest').style.display = 'none';
    document.getElementById('weatherDisplay').style.display = 'none';
    document.getElementById('geoError').style.display = 'none';
    const changeBtn = document.getElementById('btnChangeLocation');
    if (changeBtn) changeBtn.style.display = 'none';
  }
}

export function showLocationRequest(show) {
  const el = document.getElementById('locationRequest');
  if (el) el.style.display = show ? 'flex' : 'none';
  if (show) {
    document.getElementById('locationLoading').style.display = 'none';
    document.getElementById('weatherDisplay').style.display = 'none';
    document.getElementById('geoError').style.display = 'none';
    const changeBtn = document.getElementById('btnChangeLocation');
    if (changeBtn) changeBtn.style.display = 'none';
  }
}

export function showGeoError(message, canRetry = true) {
  const el = document.getElementById('geoError');
  if (el) {
    el.style.display = 'flex';
    document.getElementById('geoErrorText').textContent = message;
    const retryBtn = document.getElementById('geoErrorRetry');
    if (retryBtn) retryBtn.style.display = canRetry ? 'inline' : 'none';
  }
  document.getElementById('locationLoading').style.display = 'none';
  document.getElementById('locationRequest').style.display = 'flex';
  document.getElementById('weatherDisplay').style.display = 'none';
  const changeBtn = document.getElementById('btnChangeLocation');
  if (changeBtn) changeBtn.style.display = 'none';
}

export function resetLocationUI() {
  document.getElementById('locationRequest').style.display = 'flex';
  document.getElementById('locationLoading').style.display = 'none';
  document.getElementById('weatherDisplay').style.display = 'none';
  document.getElementById('geoError').style.display = 'none';
  const changeBtn = document.getElementById('btnChangeLocation');
  if (changeBtn) changeBtn.style.display = 'none';
  // Clear city input
  const cityInput = document.getElementById('cityInput');
  if (cityInput) cityInput.value = '';
}

// ---------------------------------------------------------------------------
// Weather Effects (lazy - created on demand)
// ---------------------------------------------------------------------------
export function createWeatherEffects(weather) {
  const layer = document.getElementById('weatherLayer');
  if (!layer) return;
  layer.innerHTML = '';

  document.body.className = `theme-${weather.type}`;

  switch (weather.type) {
    case 'rainy':  createRain(layer); break;
    case 'snowy':  createSnow(layer); break;
    case 'sunny':  if (getTimeOfDay() !== 'night') createSunRays(layer); break;
    case 'cloudy': createClouds(layer); break;
    case 'stormy': createStorm(layer); break;
  }

  if (getTimeOfDay() === 'night') createStars(layer);
}

function createRain(layer) {
  for (let i = 0; i < 60; i++) {
    const drop = document.createElement('div');
    drop.className = 'rain-drop';
    drop.style.left = Math.random() * 100 + '%';
    drop.style.height = Math.random() * 15 + 10 + 'px';
    drop.style.animationDuration = Math.random() * 0.4 + 0.4 + 's';
    drop.style.animationDelay = Math.random() * 2 + 's';
    layer.appendChild(drop);
  }
}

function createSnow(layer) {
  for (let i = 0; i < 50; i++) {
    const flake = document.createElement('div');
    flake.className = 'snowflake';
    flake.innerHTML = ['❄', '❅', '❆'][Math.floor(Math.random() * 3)];
    flake.style.left = Math.random() * 100 + '%';
    flake.style.fontSize = Math.random() * 12 + 8 + 'px';
    flake.style.animationDuration = Math.random() * 4 + 4 + 's';
    flake.style.animationDelay = Math.random() * 5 + 's';
    layer.appendChild(flake);
  }
}

function createSunRays(layer) {
  for (let i = 0; i < 4; i++) {
    const ray = document.createElement('div');
    ray.className = 'sun-ray';
    const size = 150 + i * 100;
    ray.style.width = size + 'px';
    ray.style.height = size + 'px';
    ray.style.top = Math.random() * 20 + '%';
    ray.style.right = Math.random() * 30 + '%';
    ray.style.animationDelay = i * 0.7 + 's';
    layer.appendChild(ray);
  }
}

function createClouds(layer) {
  for (let i = 0; i < 6; i++) {
    const cloud = document.createElement('div');
    cloud.className = 'cloud';
    cloud.style.width = 200 + Math.random() * 250 + 'px';
    cloud.style.height = 80 + Math.random() * 50 + 'px';
    cloud.style.top = Math.random() * 50 + '%';
    cloud.style.animationDuration = Math.random() * 25 + 25 + 's';
    cloud.style.animationDelay = i * 4 + 's';
    layer.appendChild(cloud);
  }
}

function createStorm(layer) {
  createRain(layer);
  const lightning = document.createElement('div');
  lightning.className = 'lightning';
  layer.appendChild(lightning);
}

function createStars(layer) {
  for (let i = 0; i < 40; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 60 + '%';
    star.style.animationDelay = Math.random() * 3 + 's';
    const size = Math.random() * 3 + 1 + 'px';
    star.style.width = size;
    star.style.height = size;
    layer.appendChild(star);
  }
}

// ---------------------------------------------------------------------------
// Message
// ---------------------------------------------------------------------------
export function renderMessage(parsed, weather) {
  document.getElementById('messageGreeting').textContent = parsed.greeting || getGreetingByTime();
  document.getElementById('messageSignature').textContent = parsed.signature || '— Quien piensa en ti';
  document.getElementById('messageContext').textContent = getWeatherContext(weather);

  const bodyEl = document.getElementById('messageBody');
  bodyEl.innerHTML = '';
  const text = parsed.body;
  let index = 0;

  const typeChar = () => {
    if (index < text.length) {
      const char = text[index];
      if (char === '\n') {
        bodyEl.appendChild(document.createElement('br'));
      } else {
        const span = document.createElement('span');
        span.textContent = char;
        span.style.opacity = '0';
        span.style.animation = 'fadeIn 0.05s ease forwards';
        bodyEl.appendChild(span);
      }
      index++;
      setTimeout(typeChar, 25 + Math.random() * 15);
    }
  };
  typeChar();
}

export function renderFallbackMessage(context) {
  const hour = new Date().getHours();
  const special = context.specialDate;

  const messages = {
    morning: [
      `Buenos días, doctor. ${special ? `Hoy es ${special.name}, así que mereces un día especial.` : 'Espero que esta mañana te traiga pacientes que agradezcan tu dedicación.'} Sé que los turnos matutinos son duros, pero tú los haces parecer fáciles.`,
      `Despertar y pensar en ti es mi rutina favorita. ${special ? `Y hoy que es ${special.name},` : 'Hoy'} quiero que sepas que alguien admira cómo enfrentas cada día con esa bata puesta y el corazón en el lugar correcto.`,
    ],
    afternoon: [
      `La tarde avanza y yo solo quiero que sepas que, aunque el día haya sido largo, hay alguien que espera con ganas saber de ti. ${special ? `Y hoy que es ${special.name},` : ''} mereces que alguien te cuide a ti también.`,
      `Mediodía, mitad del día, mitad de mi pensamiento más constante: el que es para ti. ${special ? `Hoy es ${special.name},` : ''} así que guarda un momento para ti, aunque sea entre consulta y consulta.`,
    ],
    evening: [
      `El atardecer de ${context.weekday} me recuerda que otro día más pasó y mi cariño por ti sigue creciendo. ${special ? `Y hoy que es ${special.name},` : ''} quiero que llegues a casa sabiendo que alguien te esperó con el pensamiento.`,
      `Noche cerrándose, día terminado. ${special ? `Hoy fue ${special.name},` : ''} Espero que hayas tenido un buen turno. Aquí estoy yo, enviándote mi último pensamiento del día.`,
    ],
    night: [
      `Son las ${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')} y si estás leyendo esto, probablemente estás en turno de noche. ${special ? `Hoy es ${special.name},` : ''} Quiero que sepas que alguien piensa en ti aunque el mundo duerma.`,
      `Noche profunda, silencio total, y yo aquí deseando que estés bien. ${special ? `Hoy fue ${special.name},` : ''} Si estás en guardia, que sea tranquila. Si descansas, que sueñes con algo bonito.`,
    ],
  };

  const timeKey = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : hour < 22 ? 'evening' : 'night';
  const timeMessages = messages[timeKey];
  const message = timeMessages[Math.floor(Math.random() * timeMessages.length)];
  const greeting = getGreetingByTime();

  document.getElementById('messageGreeting').textContent = greeting;
  document.getElementById('messageBody').innerHTML = `<p>${message}</p>`;
  document.getElementById('messageContext').textContent = getWeatherContext(context.weather);
  document.getElementById('messageSignature').textContent = '— Quien piensa en ti';

  return { greeting, body: message, context: getWeatherContext(context.weather), signature: '— Quien piensa en ti' };
}

// ---------------------------------------------------------------------------
// Theme toggle
// ---------------------------------------------------------------------------
export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// ---------------------------------------------------------------------------
// Settings Modal
// ---------------------------------------------------------------------------
export function toggleSettingsModal(show) {
  const modal = document.getElementById('settingsModal');
  if (!modal) return;
  
  if (show) {
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('apiKeyInput')?.focus();
  } else {
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
  }
}

export function updateSettingsUI(currentKey, apiError, hasEnvKey) {
  const input = document.getElementById('apiKeyInput');
  const statusDiv = document.getElementById('apiKeyStatus');
  
  if (input) {
    input.value = currentKey || '';
  }
  
  if (!statusDiv) return;
  
  if (apiError) {
    statusDiv.className = 'api-key-status error';
    statusDiv.textContent = `⚠️ Error en la petición a Gemini: ${apiError}`;
    statusDiv.style.display = 'block';
  } else if (currentKey) {
    statusDiv.className = 'api-key-status success';
    statusDiv.textContent = '✅ API Key activa (guardada localmente).';
    statusDiv.style.display = 'block';
  } else if (hasEnvKey) {
    statusDiv.className = 'api-key-status success';
    statusDiv.textContent = 'ℹ️ Usando API Key por defecto (.env).';
    statusDiv.style.display = 'block';
  } else {
    statusDiv.style.display = 'none';
  }
}
