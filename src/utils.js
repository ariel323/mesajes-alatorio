/**
 * utils.js - Funciones de utilidad comunes
 */

/**
 * Escapa HTML para evitar inyección de contenido
 */
export function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Devuelve la parte del día según la hora actual
 */
export function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

/**
 * Devuelve el saludo apropiado según la hora
 */
export function getGreetingByTime() {
  const hour = new Date().getHours();
  if (hour < 6) return 'Buenas madrugadas, doctor';
  if (hour < 12) return 'Buenos días, mi doctor favorito';
  if (hour < 18) return 'Buenas tardes, amor';
  if (hour < 22) return 'Buenas noches, corazón';
  return 'Hola, aunque sea tarde';
}

/**
 * Devuelve la estación del año actual
 */
export function getSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return 'primavera';
  if (month >= 6 && month <= 8) return 'verano';
  if (month >= 9 && month <= 11) return 'otoño';
  return 'invierno';
}

/**
 * Mapea el código WMO de clima a tipo interno
 */
export function mapWeatherCode(code) {
  if (code === 0 || code === 1) return 'sunny';
  if (code === 2 || code === 3) return 'cloudy';
  if (code >= 51 && code <= 67) return 'rainy';
  if (code >= 71 && code <= 77) return 'snowy';
  if (code >= 80 && code <= 82) return 'rainy';
  if (code >= 95) return 'stormy';
  return 'cloudy';
}

/**
 * Descripción legible del código WMO
 */
export function getWeatherDescription(code) {
  const descriptions = {
    0: 'Despejado',
    1: 'Principalmente despejado',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Niebla',
    48: 'Niebla con escarcha',
    51: 'Llovizna ligera',
    53: 'Llovizna moderada',
    55: 'Llovizna intensa',
    61: 'Lluvia ligera',
    63: 'Lluvia moderada',
    65: 'Lluvia intensa',
    71: 'Nevada ligera',
    73: 'Nevada moderada',
    75: 'Nevada intensa',
    95: 'Tormenta eléctrica',
    96: 'Tormenta con granizo',
  };
  return descriptions[code] || 'Despejado';
}

/**
 * Contexto de clima para el mensaje
 */
export function getWeatherContext(weather) {
  if (!weather) return 'Mi cariño por ti no depende del clima. Siempre está ahí.';
  const contexts = {
    sunny: 'El sol brilla fuerte hoy. Espero que eso te dé un poco de energía extra entre turnos.',
    rainy: 'Con esta lluvia, solo quiero que estés seco y calentito. Ojalá pudiera ser el paraguas que te acompañe.',
    cloudy: 'Día gris afuera, pero mi pensamiento en ti siempre tiene color. Eres mi contraste perfecto.',
    snowy: 'Nieve afuera, calor adentro. Eso es lo que me das tú: un refugio en medio de cualquier invierno.',
    stormy: 'Tormenta afuera, calma adentro. Eso es lo que me das tú: paz en medio de cualquier caos.',
  };
  return contexts[weather.type] || 'Mi cariño por ti no depende del clima. Siempre está ahí.';
}

/**
 * Guarda y recupera el tema del localStorage
 */
export function getStoredTheme() {
  return localStorage.getItem('theme') || 'dark';
}

export function storeTheme(theme) {
  localStorage.setItem('theme', theme);
}
