// Frases del día (una por día, rotan solas). Edita o agrega las que quieras.
export const dailyPhrases: string[] = [
  "Cada línea de código es un paso más cerca de lo que imaginas.",
  "Un bot pequeño hoy puede ser una gran idea mañana.",
  "Lo difícil de hoy es lo que vas a explicar con una sonrisa mañana.",
  "Si no funciona a la primera, felicidades: estás aprendiendo.",
  "Crear es la mejor forma de entender cómo funcionan las cosas.",
  "Un error es solo una pista con mala fama.",
  "Hoy toca construir algo que antes no existía.",
  "La constancia le gana al talento cuando el talento no practica.",
  "Un buen comando ahorra mil mensajes.",
  "Despacio también se llega, pero con commits pequeños.",
  "La mejor versión de tu proyecto es la que ya salió a internet.",
  "Compartir lo que sabes te hace crecer el doble.",
  "Una idea sin probar es solo una promesa. ¡Pruébala!",
  "Tu celular también puede ser un laboratorio.",
];

// Índice estable para el día de Perú (no cambia durante el día).
export function phraseOfTheDay(date: Date): string {
  const lima = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  const days = Math.floor(Date.parse(`${lima}T00:00:00Z`) / 86400000);
  return dailyPhrases[((days % dailyPhrases.length) + dailyPhrases.length) % dailyPhrases.length];
}

export function greetingFor(date: Date): { text: string; icon: string } {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", hour: "2-digit", hour12: false }).format(date)) % 24;
  if (hour >= 5 && hour < 12) return { text: "Buenos días", icon: "☀" };
  if (hour >= 12 && hour < 19) return { text: "Buenas tardes", icon: "☼" };
  return { text: "Buenas noches", icon: "☾" };
}
