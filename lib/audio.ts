export const WELCOME_AUDIO_ID = "amilcargit-welcome-audio";
// Pista ambiental de la página (la que continúa sonando en /inicio).
export const PAGE_TRACK =
  "https://www.image2url.com/r2/default/audio/1797692745287-5e1da890-42e5-441f-86cd-470c428841f6.mp3";

export function getWelcomeAudio(): HTMLAudioElement | null {
  return document.getElementById(WELCOME_AUDIO_ID) as HTMLAudioElement | null;
}

// Garantiza que solo suene una pista: pausa cualquier otro audio, silencia todos los videos
// (los fondos son decorativos) y cambia la pista del reproductor global solo si es distinta.
export function playTrack(src: string, options?: { loop?: boolean }) {
  const audio = getWelcomeAudio();
  if (!audio) return;
  document.querySelectorAll("audio").forEach((other) => {
    if (other !== audio) other.pause();
  });
  document.querySelectorAll("video").forEach((video) => {
    video.muted = true;
  });
  audio.loop = options?.loop ?? true;
  if (audio.getAttribute("src") !== src) {
    audio.pause();
    audio.src = src;
    audio.load();
  }
  audio.play().catch(() => {
    // El navegador puede exigir una interacción; el botón de música permite iniciarla.
  });
}

// Cuando suena un reproductor externo (Spotify o YouTube incrustado), la música de la página se pausa
// para que no se mezclen. Y si la música de la página vuelve a sonar, el reproductor externo se quita.
export function pausePageAudio() {
  if (typeof document !== "undefined") getWelcomeAudio()?.pause();
}

export function onPageAudioPlay(callback: () => void): () => void {
  const audio = typeof document !== "undefined" ? getWelcomeAudio() : null;
  if (!audio) return () => {};
  audio.addEventListener("play", callback);
  return () => audio.removeEventListener("play", callback);
}
