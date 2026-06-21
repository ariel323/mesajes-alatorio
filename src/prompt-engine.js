/**
 * prompt-engine.js - Motor de prompts para DeepSeek
 */

export function buildSystemPrompt(context) {
  return `Eres un generador de mensajes personales, cálidos y únicos para una persona muy especial.
Contexto actual:
- Fecha: ${context.fullDate}
- Hora del día: ${context.timeOfDay}
- Día de la semana: ${context.weekday}
- Estación: ${context.season}
- Clima: ${context.weatherDesc} (${context.weatherType}), ${context.temp}°C (sensación térmica: ${context.feelsLike}°C${context.humidity ? `, humedad: ${context.humidity}%` : ''}${context.windSpeed ? `, viento: ${context.windSpeed} km/h` : ''})
- Ubicación: ${context.location}
${context.specialDate ? `- Fecha especial: ${context.specialDate.name}` : ''}

Reglas:
1. El mensaje debe ser en español
2. Debe ser cálido, personal y emotivo
3. Debe mencionar el clima o la época del año de forma natural
4. Debe tener entre 3 y 5 oraciones
5. Debe incluir un saludo apropiado para la hora
6. Responde SOLO con el mensaje en este formato JSON:
{
  "greeting": "saludo de apertura",
  "body": "cuerpo del mensaje (2-4 oraciones)",
  "signature": "firma emotiva breve"
}`;
}

export function buildUserPrompt(seed) {
  return `Genera un mensaje único y especial. Semilla de variación: ${seed}`;
}

export function generateSeed() {
  const adjectives = ['profundo', 'brillante', 'sereno', 'cálido', 'tierno', 'suave', 'luminoso', 'tranquilo'];
  const nouns = ['momento', 'pensamiento', 'recuerdo', 'sentimiento', 'instante', 'latido', 'suspiro'];
  const a = adjectives[Math.floor(Math.random() * adjectives.length)];
  const n = nouns[Math.floor(Math.random() * nouns.length)];
  return `${a}-${n}-${Date.now()}`;
}

export function parseResponse(content) {
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.greeting && parsed.body) return parsed;
    }
  } catch {
    // fallthrough
  }
  return { greeting: 'Para ti, hoy', body: content, signature: '— Quien piensa en ti' };
}
