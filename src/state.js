/**
 * state.js - Store simple de la aplicación
 */

export const state = {
  weather: null,
  location: null,
  specialDate: null,
  calendarEvents: [],
  currentMessage: null,
  isGenerating: false,
  hasApiKey: false,
  apiKeyError: null,
  geoError: null,
  geoPermission: 'prompt',
  manualLocation: null,
  isLocating: false,
};

export function setState(key, value) {
  state[key] = value;
}
