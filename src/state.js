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
};

export function setState(key, value) {
  state[key] = value;
}
