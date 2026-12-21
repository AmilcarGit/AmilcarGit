"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { MAX_INPUT, MODES, detectImageRequest, isModeId, type ChatTurn, type ModeId } from "@/lib/ai-chat";
import { STORAGE_KEY, followUps, sanitizeStored, speechText, transcript, whatsappUrl, type StoredMessage } from "@/lib/chat-tools";
import { highlight } from "@/lib/highlight";
import { parseBlocks, type Inline } from "@/lib/markdown-lite";

type Message = StoredMessage & {
  image?: string; // dirección local (blob:) de la imagen creada; no se guarda en el celular
  pending?: "image";
};

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

const SUGGESTIONS = ["Escribe una función en JavaScript que ordene una lista de objetos por fecha", "Explícame qué es una API como si tuviera 10 años", "Crea una imagen de un dragón de neón", "Escríbeme una bio divertida para TikTok"];
const WELCOME: Message = { id: 0, role: "ai", text: "¡Hola! Soy **Yui** ✨ Puedo ayudarte a **programar**, estudiar, traducir, escribir textos, resolver dudas y darte código o textos para copiar, y también **crear imágenes** 🎨\n\nPrueba con: *crea una imagen de un gato astronauta*." };

let counter = 1;
// Las imágenes viven solo mientras la pestaña esté abierta (son pesadas para guardarlas en el celular).
const imageCache = new Map<number, string>();

function loadSaved(): { messages: Message[]; mode: ModeId } {
  try {
    if (typeof window !== "undefined") {
      const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null") as { v?: number; mode?: unknown; messages?: unknown } | null;
      if (raw && raw.v === 1) {
        const stored = sanitizeStored(raw.messages).filter((item) => item.id !== 0);
        stored.forEach((item) => {
          counter = Math.max(counter, item.id + 1);
        });
        const messages: Message[] = stored.map((item) => ({ ...item, image: imageCache.get(item.id) }));
        return { messages: [WELCOME, ...messages], mode: isModeId(raw.mode) ? raw.mode : "amiga" };
      }
    }
  } catch {
    /* sin almacenamiento: empieza de cero */
  }
  return { messages: [WELCOME], mode: "amiga" };
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ text, label = "COPIAR", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`chat-copy ${done ? "is-done" : ""} ${className}`}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          window.setTimeout(() => setDone(false), 1600);
        }
      }}
    >
      {done ? "COPIADO ✓" : label}
    </button>
  );
}

function Inlines({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.kind === "bold") return <strong key={index}>{part.text}</strong>;
        if (part.kind === "italic") return <em key={index}>{part.text}</em>;
        if (part.kind === "code") return <code key={index}>{part.text}</code>;
        if (part.kind === "link" && part.href && /^https?:\/\//i.test(part.href)) {
          return <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>;
        }
        return <Fragment key={index}>{part.text}</Fragment>;
      })}
    </>
  );
}

function Code({ lang, text }: { lang: string; text: string }) {
  const tokens = useMemo(() => highlight(text, lang), [text, lang]);
  return (
    <div className="chat-code">
      <div className="chat-code-bar"><span>{lang || "texto"}</span><CopyButton text={text} /></div>
      <pre>
        <code>
          {tokens.map((token, index) => (token.type === "plain" ? <Fragment key={index}>{token.text}</Fragment> : <span key={index} className={`tok-${token.type}`}>{token.text}</span>))}
        </code>
      </pre>
    </div>
  );
}

// Dibuja la respuesta (texto, listas, tablas, enlaces y código con colores), sin insertar HTML.
function Rich({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "code") return <Code key={index} lang={block.lang} text={block.text} />;
        if (block.type === "table") {
          return (
            <div className="chat-table" key={index}>
              <table>
                <thead>
                  <tr>{block.head.map((cell, i) => <th key={i}><Inlines parts={cell} /></th>)}</tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={r}>{row.map((cell, c) => <td key={c}><Inlines parts={cell} /></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const items: ReactNode[] = [];
        let bullets: ReactNode[] = [];
        const flush = () => {
          if (bullets.length) items.push(<ul key={`u${items.length}`}>{bullets}</ul>);
          bullets = [];
        };
        block.lines.forEach((line, lineIndex) => {
          if (line.bullet) bullets.push(<li key={lineIndex}><Inlines parts={line.inline} /></li>);
          else {
            flush();
            items.push(<p key={`p${lineIndex}`}><Inlines parts={line.inline} /></p>);
          }
        });
        flush();
        return <Fragment key={index}>{items}</Fragment>;
      })}
    </>
  );
}

// Efecto de escritura para la última respuesta.
function Typed({ text, animate }: { text: string; animate: boolean }) {
  const [shown, setShown] = useState(animate ? "" : text);
  useEffect(() => {
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    let length = 0;
    const step = Math.max(2, Math.ceil(text.length / 140));
    const timer = window.setInterval(() => {
      length = Math.min(text.length, length + step);
      setShown(text.slice(0, length));
      if (length >= text.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [text, animate]);
  return <Rich text={shown} />;
}

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const [initial] = useState(loadSaved);
  const [messages, setMessages] = useState<Message[]>(initial.messages);
  const [mode, setMode] = useState<ModeId>(initial.mode);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fresh = useRef<number>(-1);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<Recognition | null>(null);

  // Guarda la conversación en el celular (sin imágenes) cada vez que cambia.
  useEffect(() => {
    try {
      const keep: StoredMessage[] = messages
        .filter((item) => item.id !== 0 && !item.pending)
        .map(({ image, pending, ...rest }) => ({ ...rest, hadImage: image || rest.hadImage ? true : undefined }));
      if (keep.length === 0) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, mode, messages: keep.slice(-60) }));
    } catch {
      /* almacenamiento lleno o bloqueado: el chat sigue funcionando */
    }
  }, [messages, mode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    setCanListen(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    setCanSpeak("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined");
    return () => {
      abortRef.current?.abort();
      recRef.current?.abort();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const push = (message: Message) => setMessages((list) => [...list, message]);
  const replace = (id: number, message: Message) => setMessages((list) => list.map((item) => (item.id === id ? message : item)));
  const stopped = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

  const makeImage = async (idea: string, signal: AbortSignal) => {
    const id = counter++;
    push({ id, role: "ai", text: "", pending: "image", idea });
    try {
      const response = await fetch("/api/ai-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: idea }),
        signal,
      });
      if (!response.ok || !(response.headers.get("content-type") || "").startsWith("image/")) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "No pude crear la imagen ahora. Inténtalo de nuevo.");
      }
      const url = URL.createObjectURL(await response.blob());
      imageCache.set(id, url);
      replace(id, { id, role: "ai", text: `Aquí tienes: **${idea}** 🎨`, image: url, idea, hadImage: true });
    } catch (error) {
      const text = stopped(error) ? "Respuesta detenida ⏹" : error instanceof Error ? error.message : "No pude crear la imagen.";
      replace(id, { id, role: "ai", text, error: true, idea });
    }
  };

  const askText = async (text: string, history: ChatTurn[], signal: AbortSignal) => {
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, mode }),
        signal,
      });
      const data = (await response.json()) as { reply?: string; engine?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error || "error");
      const id = counter++;
      fresh.current = id;
      push({ id, role: "ai", text: data.reply, engine: data.engine });
    } catch (error) {
      const message = stopped(error) ? "Respuesta detenida ⏹" : error instanceof Error && error.message !== "error" ? error.message : "No pude responder ahora. Inténtalo de nuevo.";
      push({ id: counter++, role: "ai", text: message, error: true });
    }
  };

  // Pide la respuesta de Yui. "base" son los mensajes anteriores al del usuario (sirven de memoria).
  const answer = async (text: string, base: Message[], idea: string | null) => {
    if (!navigator.onLine) {
      push({ id: counter++, role: "ai", text: "Sin internet no puedo responder 📶 Vuelve a intentarlo cuando tengas conexión.", error: true });
      return;
    }
    const history = base.filter((m) => !m.error && !m.pending && m.id !== 0 && m.text).map(({ role, text: t }) => ({ role, text: t }));
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    if (idea) await makeImage(idea, controller.signal);
    else await askText(text, history, controller.signal);
    abortRef.current = null;
    setBusy(false);
  };

  const send = async (raw: string, forceImage = false) => {
    const text = raw.trim();
    if (!text || busy) return;
    recRef.current?.stop();
    const base = messages;
    push({ id: counter++, role: "user", text });
    setInput("");
    await answer(text, base, forceImage ? text : detectImageRequest(text));
  };

  const lastUserIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === "user") return i;
    return -1;
  })();
  const lastIndex = messages.length - 1;

  const regenerate = async () => {
    if (busy || lastUserIndex < 0) return;
    const user = messages[lastUserIndex];
    const lastAi = messages[lastIndex];
    const idea = lastAi.role === "ai" && lastAi.idea ? lastAi.idea : detectImageRequest(user.text);
    setMessages(messages.slice(0, lastUserIndex + 1));
    await answer(user.text, messages.slice(0, lastUserIndex), idea);
  };

  const editLast = () => {
    if (busy || lastUserIndex < 0) return;
    setInput(messages[lastUserIndex].text);
    setMessages(messages.slice(0, lastUserIndex));
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const newChat = () => {
    if (!confirmNew) {
      setConfirmNew(true);
      window.setTimeout(() => setConfirmNew(false), 3200);
      return;
    }
    abortRef.current?.abort();
    imageCache.forEach((url) => URL.revokeObjectURL(url));
    imageCache.clear();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setConfirmNew(false);
    setMessages([WELCOME]);
    setInput("");
    fresh.current = -1;
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "es-PE";
    rec.interimResults = true;
    rec.continuous = false;
    const start = input.trim() ? `${input.trim()} ` : "";
    rec.onresult = (event) => {
      let heard = "";
      for (let i = 0; i < event.results.length; i++) heard += event.results[i][0].transcript;
      setInput((start + heard).slice(0, MAX_INPUT));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const speak = (message: Message) => {
    if (!canSpeak) return;
    const synth = window.speechSynthesis;
    if (speakingId === message.id) {
      synth.cancel();
      setSpeakingId(null);
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText(message.text));
    utterance.lang = "es-PE";
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith("es"));
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(message.id);
    synth.speak(utterance);
  };

  const share = async () => {
    const text = transcript(messages);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Conversación con Yui", text });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
  };

  const exportTxt = () => {
    const blob = new Blob([transcript(messages)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "conversacion-yui.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input, imageMode);
  };

  const last = messages[lastIndex];
  const chips = !busy && last && last.role === "ai" && !last.error && !last.pending && last.id !== 0 ? followUps(last.text) : [];
  const hasChat = messages.length > 1;

  return (
    <div className="chat-overlay" role="dialog" aria-modal="true" aria-label="Chat con IA">
      <header className="chat-top">
        <button type="button" className="wall-overlay-back" onClick={onClose}>← VOLVER</button>
        <div className="chat-title">
          <span className={`chat-orb ${busy ? "is-busy" : ""}`} aria-hidden="true" />
          <div><strong>YUI · IA</strong><small>{busy ? "pensando…" : "en línea"}</small></div>
        </div>
      </header>

      {hasChat && (
        <div className="chat-tools">
          <button type="button" className={confirmNew ? "is-warn" : ""} onClick={newChat}>{confirmNew ? "¿BORRAR TODO? TOCA OTRA VEZ" : "＋ NUEVA"}</button>
          <button type="button" onClick={() => void share()}>COMPARTIR ↗</button>
          <button type="button" onClick={exportTxt}>EXPORTAR .TXT ↓</button>
        </div>
      )}

      <div className="chat-log" aria-live="polite">
        {messages.map((message, index) => (
          <div key={message.id} className={`chat-msg chat-${message.role} ${message.error ? "chat-error" : ""}`}>
            {message.pending ? (
              <div className="chat-imgwait" aria-label="Creando imagen">
                <span /><p>Creando tu imagen… 🎨 <small>puede tardar hasta un minuto</small></p>
              </div>
            ) : (
              <>
                {message.role === "ai" ? (
                  <div className="chat-rich">{message.id === fresh.current ? <Typed text={message.text} animate /> : <Rich text={message.text} />}</div>
                ) : (
                  <p>{message.text}</p>
                )}
                {message.image && (
                  <figure className="chat-image">
                    <img src={message.image} alt={message.idea ? `Imagen creada: ${message.idea}` : "Imagen creada"} />
                    <figcaption>
                      <a href={message.image} download={`yui-imagen-${message.id}.png`}>DESCARGAR ↓</a>
                      <button type="button" onClick={() => message.idea && !busy && void send(message.idea, true)}>OTRA VEZ ↻</button>
                    </figcaption>
                  </figure>
                )}
                {!message.image && message.hadImage && (
                  <div className="chat-imgnote">
                    <small>La imagen no se guardó al cerrar la página.</small>
                    <button type="button" onClick={() => message.idea && !busy && void send(message.idea, true)}>CREARLA OTRA VEZ ↻</button>
                  </div>
                )}
                {message.role === "ai" && !message.error && message.text && message.id !== 0 && (
                  <div className="chat-meta">
                    <CopyButton text={message.text} label="COPIAR RESPUESTA" className="chat-copy-whole" />
                    {canSpeak && (
                      <button type="button" className={`chat-icon ${speakingId === message.id ? "is-on" : ""}`} aria-label={speakingId === message.id ? "Parar lectura" : "Leer en voz alta"} onClick={() => speak(message)}>
                        {speakingId === message.id ? "⏹" : "🔊"}
                      </button>
                    )}
                    {index === lastIndex && !busy && (
                      <button type="button" className="chat-icon" aria-label="Responder de nuevo" onClick={() => void regenerate()}>↻ REGENERAR</button>
                    )}
                    {message.engine && <small>vía {message.engine}</small>}
                  </div>
                )}
                {message.error && index === lastIndex && !busy && lastUserIndex >= 0 && (
                  <div className="chat-meta">
                    <button type="button" className="chat-icon" onClick={() => void regenerate()}>↻ REINTENTAR</button>
                  </div>
                )}
                {message.role === "user" && index === lastUserIndex && !busy && (
                  <div className="chat-meta chat-meta-user">
                    <button type="button" className="chat-icon" aria-label="Editar mi mensaje" onClick={editLast}>✎ EDITAR</button>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
        {busy && !messages.some((m) => m.pending) && (
          <div className="chat-msg chat-ai chat-typing" aria-label="Escribiendo"><i /><i /><i /></div>
        )}
        {chips.length > 0 && (
          <div className="chat-followups">
            {chips.map((item, index) => (
              <button key={item} type="button" style={{ "--i": index } as CSSProperties} onClick={() => void send(item)}>{item}</button>
            ))}
          </div>
        )}
        {messages.length <= 1 && !busy && (
          <div className="chat-suggestions">
            {SUGGESTIONS.map((item, index) => (
              <button key={item} type="button" style={{ "--i": index } as CSSProperties} onClick={() => void send(item)}>{item}</button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chat-modes" role="radiogroup" aria-label="Personalidad de Yui">
        {MODES.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={mode === item.id} className={mode === item.id ? "is-on" : ""} onClick={() => setMode(item.id)}>
            <span aria-hidden="true">{item.icon}</span> {item.label}
          </button>
        ))}
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <button type="button" className={`chat-mode ${imageMode ? "is-on" : ""}`} aria-pressed={imageMode} aria-label="Crear imágenes" title="Modo imagen" onClick={() => setImageMode((value) => !value)}>🎨</button>
        {canListen && (
          <button type="button" className={`chat-mic ${listening ? "is-listening" : ""}`} aria-pressed={listening} aria-label={listening ? "Dejar de escuchar" : "Hablar"} title="Hablar" onClick={toggleMic}>🎤</button>
        )}
        <input
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={MAX_INPUT}
          placeholder={listening ? "Te escucho…" : imageMode ? "Describe la imagen que quieres…" : "Escribe tu mensaje…"}
          aria-label="Mensaje"
          autoComplete="off"
          enterKeyHint="send"
        />
        {busy ? (
          <button type="button" className="chat-stop" aria-label="Detener" onClick={() => abortRef.current?.abort()}>■</button>
        ) : (
          <button type="submit" className="chat-send" disabled={!input.trim()} aria-label="Enviar">➤</button>
        )}
      </form>
      <p className="chat-note">Tu mensaje pasa por un servicio de terceros. No escribas contraseñas ni datos personales. La IA puede equivocarse. La conversación se guarda solo en este teléfono.</p>
    </div>
  );
}
