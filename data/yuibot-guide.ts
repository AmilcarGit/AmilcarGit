// Guía de YuiBot-MD (datos tomados del README del repositorio AmilcarGit/YuiBot-MD).

export type InstallMethod = {
  id: string;
  label: string;
  note: string;
  steps: { title: string; code?: string[]; text?: string }[];
};

export const installMethods: InstallMethod[] = [
  {
    id: "termux",
    label: "TERMUX",
    note: "Android · desde tu celular",
    steps: [
      { title: "Instala lo necesario", code: ["pkg update && pkg install nodejs git ffmpeg -y"] },
      { title: "Descarga el bot", code: ["git clone https://github.com/AmilcarGit/YuiBot-MD", "cd YuiBot-MD"] },
      { title: "Instala dependencias", code: ["npm install"] },
      { title: "Crea tu configuración", code: ["cp .env.example .env"], text: "Abre .env y pon NUMERO_BOT con el número del bot (con código de país)." },
      { title: "Inicia", code: ["bash iniciar.sh"] },
      { title: "Opcional: descargas de YouTube más estables", code: ["pkg install python ffmpeg", "pip install -U yt-dlp"] },
    ],
  },
  {
    id: "railway",
    label: "RAILWAY",
    note: "24/7 en la nube",
    steps: [
      { title: "Crea el servicio", text: "En Railway crea un servicio desde el repositorio de GitHub. Usa el Dockerfile del proyecto." },
      { title: "Variables", text: "Define las variables de .env.example. NUMERO_BOT es obligatoria." },
      { title: "Volumen", text: "Añade un volumen (por ejemplo en /vol) para no perder la sesión." },
      { title: "Rutas persistentes", code: ["ALMA_DIR=/vol/alma", "DATA_DIR=/vol/data"] },
      { title: "Vincula", text: "El código de vinculación aparece en los logs del servicio." },
    ],
  },
  {
    id: "docker",
    label: "DOCKER",
    note: "En tu servidor o PC",
    steps: [
      { title: "Construye la imagen", code: ["docker build -t yuibot-md ."] },
      {
        title: "Ejecuta",
        code: ["docker run -d --name yui --env-file .env -v yui-alma:/app/alma -v yui-data:/app/data yuibot-md"],
      },
      { title: "Vincula", text: "Mira los logs del contenedor: ahí aparece el código." },
      { title: "Pruebas (opcional)", code: ["npm test"] },
    ],
  },
];

export const linkSteps = [
  "Escribe el número del bot con código de país, por ejemplo 51999999999.",
  "En el teléfono del bot abre WhatsApp → Dispositivos vinculados.",
  "Toca «Vincular con número de teléfono».",
  "Escribe el código que te muestra el bot. ¡Listo!",
];

export const envVars: { name: string; text: string }[] = [
  { name: "NUMERO_BOT", text: "Número del bot (obligatoria la primera vez)" },
  { name: "DUENO", text: "Números dueños, separados por coma" },
  { name: "PREFIJOS", text: "Prefijos de comandos (por defecto . , ! # /)" },
  { name: "LOGIN", text: "codigo (por defecto) o qr" },
  { name: "TEMA", text: "Tema visual del menú" },
  { name: "MAX_SUBBOTS", text: "Cuántos sub-bots se permiten" },
  { name: "ALMA_DIR", text: "Carpeta de la sesión de WhatsApp" },
  { name: "DATA_DIR", text: "Carpeta de datos" },
];

export type CommandGroup = { id: string; label: string; icon: string; commands: string[]; hint?: string };

export const commandGroups: CommandGroup[] = [
  {
    id: "descargas", label: "Descargas", icon: "⬇",
    commands: ["play", "yts", "ytmp3", "ytmp4", "tiktok", "instagram", "facebook", "twitter", "threads", "spotify", "soundcloud", "pin", "pinvid", "mediafire", "apk"],
  },
  {
    id: "herramientas", label: "Herramientas", icon: "⚙",
    commands: ["ia", "clima", "hora", "calc", "cambio", "traducir", "wiki", "noticias", "letra", "tts", "qr", "acortar", "ssweb", "anime", "reaccion"],
    hint: "Ejemplo: .reaccion @amigo",
  },
  { id: "stickers", label: "Stickers", icon: "✂", commands: ["s", "saudio", "audio", "brat", "attp", "stickerly", "toimg"] },
  {
    id: "juegos", label: "Juegos y economía", icon: "🎮",
    commands: ["registrar", "perfil", "inventario", "daily", "trabajar", "tienda", "gacha", "dar", "top", "ruleta", "ppt", "adivina", "dado", "moneda", "ship", "verdadoreto", "web"],
    hint: "Ejemplo: .top xp  (también monedas, semana, trabajos)",
  },
  { id: "grupos", label: "Grupos", icon: "👥", commands: ["antienlaces", "antifalsos", "bienvenida", "modoadmin", "todos", "hidetag", "kick", "promote", "demote", "sorteo"] },
  { id: "subbots", label: "Sub-bots", icon: "🤖", commands: ["serbot", "mibot", "nombrebot", "prefijo", "cupos", "detenerbot"], hint: "Cualquiera puede crear su propio bot con .serbot" },
  { id: "dueno", label: "Solo dueño", icon: "👑", commands: ["datos", "subbots", "quitarbot", "tema", "reiniciar", "dueno"], hint: "Ejemplo: .quitarbot número" },
];

export const folders: { name: string; text: string }[] = [
  { name: "yui.js", text: "arranque" },
  { name: "ajustes.js", text: "configuración (lee el .env)" },
  { name: "nucleo/", text: "conexión, cerebro, memoria, IA, stickers, sub-bots" },
  { name: "habilidades/", text: "los comandos: un archivo = un comando" },
  { name: "estilo/", text: "temas y voz" },
  { name: "alma/", text: "sesión de WhatsApp (no se sube al repo)" },
];
