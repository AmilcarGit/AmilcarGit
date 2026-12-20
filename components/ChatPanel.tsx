"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { MAX_INPUT, detectImageRequest, type ChatTurn } from "@/lib/ai-chat";
import { parseBlocks, type Inline } from "@/lib/markdown-lite";

type Message = ChatTurn & {
  id: number;
  engine?: string;
  error?: boolean;
  image?: string; // dirección local (blob:) de la imagen creada
  idea?: string; // lo que se pidió, para "otra vez"
  pending?: "image";
};

const SUGGESTIONS = ["Escribe una función en JavaScript que ordene una lista de objetos por fecha", "Explícame qué es una API como si tuviera 10 años", "Crea una imagen de un dragón de neón", "Escríbeme una bio divertida para TikTok"];
const WELCOME: Message = { id: 0, role: "ai", text: "¡Hola! Soy **Yui** ✨ Puedo ayudarte a **programar**, estudiar, traducir, escribir textos, resolver dudas y darte código o textos para copiar, y también **crear imágenes** 🎨\n\nPrueba con: *crea una imagen de un gato astronauta*." };

// La conversación se guarda mientras la pestaña esté abierta (al cerrar y abrir el chat no se pierde).
let saved: Message[] = [WELCOME];
let counter = 1;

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
      {parts.map((part, index) =>
        part.kind === "bold" ? <strong key={index}>{part.text}</strong> : part.kind === "italic" ? <em key={index}>{part.text}</em> : part.kind === "code" ? <code key={index}>{part.text}</code> : <Fragment key={index}>{part.text}</Fragment>,
      )}
    </>
  );
}

// Dibuja la respuesta (texto con formato simple y bloques de código con su botón de copiar), sin insertar HTML.
function Rich({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "code") {
          return (
            <div className="chat-code" key={index}>
              <div className="chat-code-bar"><span>{block.lang || "texto"}</span><CopyButton text={block.text} /></div>
              <pre><code>{block.text}</code></pre>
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
  const [messages, setMessages] = useState<Message[]>(saved);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fresh = useRef<number>(-1);

  useEffect(() => {
    saved = messages;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const push = (message: Message) => setMessages((list) => [...list, message]);
  const replace = (id: number, message: Message) => setMessages((list) => list.map((item) => (item.id === id ? message : item)));

  const makeImage = async (idea: string) => {
    const id = counter++;
    push({ id, role: "ai", text: "", pending: "image", idea });
    try {
      const response = await fetch("/api/ai-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: idea }),
      });
      if (!response.ok || !(response.headers.get("content-type") || "").startsWith("image/")) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "No pude crear la imagen ahora. Inténtalo de nuevo.");
      }
      const url = URL.createObjectURL(await response.blob());
      replace(id, { id, role: "ai", text: `Aquí tienes: **${idea}** 🎨`, image: url, idea });
    } catch (error) {
      replace(id, { id, role: "ai", text: error instanceof Error ? error.message : "No pude crear la imagen.", error: true });
    }
  };

  const askText = async (text: string, history: ChatTurn[]) => {
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = (await response.json()) as { reply?: string; engine?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error || "error");
      const id = counter++;
      fresh.current = id;
      push({ id, role: "ai", text: data.reply, engine: data.engine });
    } catch (error) {
      const message = error instanceof Error && error.message !== "error" ? error.message : "No pude responder ahora. Inténtalo de nuevo.";
      push({ id: counter++, role: "ai", text: message, error: true });
    }
  };

  const send = async (raw: string, forceImage = false) => {
    const text = raw.trim();
    if (!text || busy) return;
    const history = messages.filter((m) => !m.error && !m.pending && m.id !== 0 && m.text).map(({ role, text: t }) => ({ role, text: t }));
    push({ id: counter++, role: "user", text });
    setInput("");

    if (!navigator.onLine) {
      push({ id: counter++, role: "ai", text: "Sin internet no puedo responder 📶 Vuelve a intentarlo cuando tengas conexión.", error: true });
      return;
    }
    setBusy(true);
    const idea = forceImage ? text : detectImageRequest(text);
    if (idea) await makeImage(idea);
    else await askText(text, history);
    setBusy(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input, imageMode);
  };

  return (
    <div className="chat-overlay" role="dialog" aria-modal="true" aria-label="Chat con IA">
      <header className="chat-top">
        <button type="button" className="wall-overlay-back" onClick={onClose}>← VOLVER</button>
        <div className="chat-title">
          <span className={`chat-orb ${busy ? "is-busy" : ""}`} aria-hidden="true" />
          <div><strong>YUI · IA</strong><small>{busy ? "pensando…" : "en línea"}</small></div>
        </div>
      </header>

      <div className="chat-log" aria-live="polite">
        {messages.map((message) => (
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
                {message.role === "ai" && !message.error && message.text && (
                  <div className="chat-meta">
                    <CopyButton text={message.text} label="COPIAR RESPUESTA" className="chat-copy-whole" />
                    {message.engine && <small>vía {message.engine}</small>}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
        {busy && !messages.some((m) => m.pending) && (
          <div className="chat-msg chat-ai chat-typing" aria-label="Escribiendo"><i /><i /><i /></div>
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

      <form className="chat-form" onSubmit={onSubmit}>
        <button type="button" className={`chat-mode ${imageMode ? "is-on" : ""}`} aria-pressed={imageMode} aria-label="Crear imágenes" title="Modo imagen" onClick={() => setImageMode((value) => !value)}>🎨</button>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={MAX_INPUT}
          placeholder={imageMode ? "Describe la imagen que quieres…" : "Escribe tu mensaje…"}
          aria-label="Mensaje"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" className="chat-send" disabled={busy || !input.trim()} aria-label="Enviar">➤</button>
      </form>
      <p className="chat-note">Tu mensaje pasa por un servicio de terceros. No escribas contraseñas ni datos personales. La IA puede equivocarse.</p>
    </div>
  );
}
