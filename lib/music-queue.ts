import { PAGE_TRACK, getWelcomeAudio, playTrack } from "@/lib/audio";
import type { MusicTrack } from "@/lib/audius";

// Estado compartido de la búsqueda de música. Vive fuera del componente para que no se pierda
// al cerrar el panel, y para que la siguiente canción empiece sola cuando termina la actual.
type State = { results: MusicTrack[]; queue: MusicTrack[]; index: number };

let state: State = { results: [], queue: [], index: -1 };
let boundAudio: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const streamUrl = (track: MusicTrack) => `/api/music/stream/${encodeURIComponent(track.id)}`;

export const getMusicState = () => state;

export function subscribeMusic(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const currentTrack = (): MusicTrack | null => (state.index >= 0 ? (state.queue[state.index] ?? null) : null);

function onEnded() {
  if (state.index >= 0 && state.index < state.queue.length - 1) {
    playAt(state.index + 1);
  } else if (state.index >= 0) {
    state = { ...state, index: -1 };
    emit();
  }
}

function bind() {
  const audio = getWelcomeAudio();
  if (!audio || boundAudio === audio) return;
  boundAudio = audio;
  audio.addEventListener("ended", onEnded);
}

function playAt(index: number) {
  const track = state.queue[index];
  if (!track) return;
  bind();
  state = { ...state, index };
  emit();
  playTrack(streamUrl(track), { loop: false });
}

export function setResults(results: MusicTrack[]) {
  state = { ...state, results };
  emit();
}

export function playResult(index: number) {
  const track = state.results[index];
  if (!track) return;
  state = { ...state, queue: state.results.slice() };
  playAt(index);
}

export function backToPageTrack() {
  state = { ...state, index: -1 };
  emit();
  playTrack(PAGE_TRACK, { loop: true });
}
