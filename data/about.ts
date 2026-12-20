// Textos de "Sobre mí". Edita aquí para cambiar lo que dice la página.
// Las habilidades salen de lo que realmente usas en tus repositorios (package.json y proyectos).

export const about = {
  name: "AmilcarGit",
  role: "Creador de bots, herramientas web y proyectos con IA",
  place: "Perú",
  bio: "Me gusta construir cosas que la gente pueda usar de verdad: bots de WhatsApp y Telegram, utilidades web y experimentos de inteligencia artificial que corren en local.",
  phrases: ["Bots de WhatsApp", "Herramientas web", "IA en local", "Apps para celular"],
};

export type SkillGroup = { id: string; label: string; icon: string; skills: string[] };

export const skillGroups: SkillGroup[] = [
  { id: "bots", label: "Bots", icon: "🤖", skills: ["Node.js", "WhatsApp Multi-Device", "Baileys", "Telegram", "Comandos y automatización"] },
  { id: "web", label: "Web", icon: "🌐", skills: ["Next.js", "React", "TypeScript", "JavaScript", "HTML y CSS", "Three.js", "PWA sin conexión"] },
  { id: "nube", label: "Nube y datos", icon: "☁", skills: ["Vercel", "Railway", "Docker", "Supabase", "GitHub"] },
  { id: "movil", label: "Móvil e IA", icon: "📱", skills: ["Android y Termux", "Shell", "Python", "IA local"] },
];
