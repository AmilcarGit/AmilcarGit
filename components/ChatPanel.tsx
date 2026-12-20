"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { MAX_INPUT, type ChatTurn } from "@/lib/ai-chat";

type Message = ChatTurn & { id: number; engine?: string; error?: boolean };

const SUGGESTIONS = ["¿Qué es YuiBot-MD?", "¿Cómo instalo YuiBot en Termux?", "Cuéntame un chiste de programadores", "Dame una idea para un bot"];
const WELCOME: Message = { id: 0, role: "ai", text: "¡Hola! Soy Yui ✦ Pregúntame lo que quieras sobre los proyectos de AmilcarGit o lo que se te ocurra." };

// La conversación se guarda mientras la pestaña esté abierta (al cerrar y abrir el chat no se pierde).
let saved: Message[] = [WELCOME];
let counter = 1;

// Efecto de escritura para la última respuesta.
function Typed({ text, animate }: { text: string; animate: boolean }) {
  const [shown, setShown] = useState(animate ? "" : text);
  useEffect(() => {
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    let length = 0;
    const step = Math.max(1, Math.ceil(text.length / 160));
    const timer = window.setInterval(() => {
      length = Math.min(text.length, length + step);
      setShown(text.slice(0, length));
      if (length >= text.length) window.clearInterval(timer);
    }, 24);
    return () => window.clearInterval(timer);
  }, [text, animate]);
  return <>{shown}</>;
}

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>(saved);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fresh = useRef<number>(-1);

  useEffect(() => {
    saved = messages;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const history = messages.filter((m) => !m.error && m.id !== 0).map(({ role, text: t }) => ({ role, text: t }));
    const mine: Message = { id: counter++, role: "user", text };
    setMessages((list) => [...list, mine]);
    setInput("");

    if (!navigator.onLine) {
      setMessages((list) => [...list, { id: counter++, role: "ai", text: "Sin internet no puedo responder. Vuelve a intentarlo cuando tengas conexión.", error: true }]);
      return;
    }
    setBusy(true);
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
      setMessages((list) => [...list, { id, role: "ai", text: data.reply as string, engine: data.engine }]);
    } catch (error) {
      const text = error instanceof Error && error.message !== "error" ? error.message : "No pude responder ahora. Inténtalo de nuevo.";
      setMessages((list) => [...list, { id: counter++, role: "ai", text, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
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
            <p>{message.role === "ai" && message.id === fresh.current ? <Typed text={message.text} animate /> : message.text}</p>
            {message.engine && <small>vía {message.engine}</small>}
          </div>
        ))}
        {busy && (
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
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={MAX_INPUT}
          placeholder="Escribe tu mensaje…"
          aria-label="Mensaje"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar">➤</button>
      </form>
      <p className="chat-note">Tu mensaje pasa por un servicio de terceros. No escribas contraseñas ni datos personales. Las respuestas de la IA pueden fallar.</p>
    </div>
  );
}
