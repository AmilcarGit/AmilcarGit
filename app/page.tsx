"use client";

import { useState, type FormEvent } from "react";
import { projects, statusLabels } from "@/data/projects";

type Message = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || pending) return;
    const history = messages.filter((item) => item.role === "user").slice(-4).map((item) => ({ role: "user", content: item.content }));
    setMessages((current) => [...current, { role: "user", content: message }]);
    setInput("");
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, mode: "general" }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply?.trim()) throw new Error(data.error || "No se pudo obtener una respuesta.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply!.trim() }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Error de conexión. Inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main>
      <header className="topbar wrap">
        <a className="wordmark" href="#inicio" aria-label="AMILCARGIT, inicio"><span className="wordmark-symbol">A<span>.</span></span><span>AMILCARGIT</span></a>
        <nav aria-label="Navegación principal">
          <a href="#proyectos">Proyectos</a><a href="#sobre-mi">Sobre mí</a><a href="#asistente">Asistente</a>
          <a className="nav-github" href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer">GitHub <span>↗</span></a>
        </nav>
      </header>

      <section className="hero wrap" id="inicio">
        <div className="hero-content">
          <p className="kicker"><span className="pulse" /> DESARROLLADOR INDEPENDIENTE · PERÚ</p>
          <h1>Ideas que se<br /><em>convierten</em> en código.</h1>
          <p className="hero-lead">Creo bots, herramientas digitales y experimentos de inteligencia artificial. Este es el espacio donde comparto lo que construyo.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#proyectos">Explorar proyectos <span>↘</span></a>
            <a className="button button-ghost" href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer">Ver GitHub ↗</a>
          </div>
          <div className="hero-meta"><span>01 — PORTAFOLIO</span><span>CONSTRUIDO CON CURIOSIDAD</span></div>
        </div>
        <div className="hero-art" aria-label="Gráfico abstracto de órbitas digitales">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <div className="planet"><span>A</span><i /></div>
          <span className="orbit-label label-top">CREAR</span><span className="orbit-label label-side">EXPLORAR</span><span className="orbit-label label-bottom">MEJORAR</span>
          <div className="art-coordinate">08° · 2026<br />DIGITAL SPACE</div>
        </div>
      </section>

      <section className="ticker" aria-label="Áreas de desarrollo"><div className="ticker-track"><span>SOFTWARE</span><b>✳</b><span>WHATSAPP BOTS</span><b>✳</b><span>INTELIGENCIA ARTIFICIAL</span><b>✳</b><span>HERRAMIENTAS WEB</span><b>✳</b><span>SOFTWARE</span><b>✳</b><span>WHATSAPP BOTS</span><b>✳</b><span>INTELIGENCIA ARTIFICIAL</span><b>✳</b><span>HERRAMIENTAS WEB</span><b>✳</b></div></section>

      <section className="projects-section wrap" id="proyectos">
        <div className="section-top"><div><p className="kicker">01 / SELECCIÓN DE TRABAJO</p><h2>Proyectos <em>destacados.</em></h2></div><p className="section-description">Una selección de herramientas, bots y experimentos en desarrollo. Cada proyecto enlaza a su código fuente.</p></div>
        <div className="project-grid">
          {projects.map((project) => (
            <article className={`project-card tone-${project.tone}`} key={project.slug}>
              <div className="project-card-top"><span className="project-number">{project.number}</span><span className={`project-status status-${project.status}`}>{statusLabels[project.status]}</span></div>
              <div className="project-glyph" aria-hidden="true">{project.slug === "amilcar-ai" ? "✳" : project.slug === "amilcartools" ? "⌘" : project.slug === "yuibot-md" ? "◈" : project.slug === "s7-bot-ofc" ? "⬡" : project.slug === "yuiboost" ? "↗" : "✦"}</div>
              <p className="project-category">{project.category}</p><h3>{project.name}</h3><p className="project-description">{project.description}</p>
              <div className="project-tags">{project.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div>
              <a className="project-link" href={project.repo} target="_blank" rel="noreferrer">Explorar repositorio <span>↗</span></a>
              {project.demo && <a className="project-demo" href={project.demo} target="_blank" rel="noreferrer">Abrir demo ↗</a>}
            </article>
          ))}
        </div>
        <div className="all-projects"><a href="https://github.com/AmilcarGit?tab=repositories" target="_blank" rel="noreferrer">Ver todos los repositorios <span>↗</span></a></div>
      </section>

      <section className="about-section" id="sobre-mi"><div className="wrap about-inner">
        <div><p className="kicker">02 / QUIÉN ESTÁ DETRÁS</p><h2>Construir.<br /><em>Aprender.</em><br />Compartir.</h2></div>
        <div className="about-copy"><p className="about-lead">Soy AmilcarGit, desarrollador independiente enfocado en crear proyectos útiles y experimentar con nuevas ideas.</p><p>Trabajo principalmente con JavaScript, Node.js y tecnologías web. Me interesa la automatización, los bots, las herramientas para Android y la inteligencia artificial local.</p><p>Los proyectos evolucionan continuamente. Aquí encontrarás su código, documentación y estado real, sin promesas de funciones que todavía no existen.</p><a href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer" className="text-link">Conocer mi GitHub ↗</a></div>
      </div></section>

      <section className="assistant-section wrap" id="asistente">
        <div className="assistant-copy"><p className="kicker">03 / EXPERIMENTO INTERACTIVO</p><h2>Pregunta al<br /><em>asistente.</em></h2><p>Un chat conectado al motor AMILCAR-AI del proyecto. Su respuesta depende de las capacidades experimentales disponibles en el servidor.</p><div className="engine-note"><span className="pulse" /> MOTOR LOCAL · SIN API EXTERNA</div></div>
        <div className="chat-card"><div className="chat-head"><div className="chat-avatar">A.</div><div><strong>AMILCAR-AI</strong><small>Asistente experimental</small></div><span className="chat-badge">LOCAL</span></div>
          <div className="chat-log" aria-live="polite">{messages.length === 0 && <div className="chat-placeholder"><span>✳</span><p>La conversación comienza aquí.</p><small>Escribe una pregunta para probar el motor.</small></div>}
            {messages.map((item, index) => <div className={`chat-message ${item.role}`} key={index}><span>{item.role === "user" ? "TÚ" : "AMILCAR-AI"}</span><p>{item.content}</p></div>)}
            {pending && <div className="chat-message assistant"><span>AMILCAR-AI</span><p className="typing">Procesando…</p></div>}
          </div>
          {error && <p className="chat-error" role="alert">{error}</p>}
          <form className="chat-form" onSubmit={sendMessage}><input value={input} onChange={(event) => setInput(event.target.value)} maxLength={2000} placeholder="Escribe tu pregunta…" aria-label="Escribe tu pregunta" disabled={pending} /><button type="submit" disabled={pending || !input.trim()} aria-label="Enviar mensaje">↑</button></form>
          <p className="chat-disclaimer">Motor experimental. No envíes contraseñas ni información privada.</p>
        </div>
      </section>

      <footer className="footer"><div className="wrap footer-inner"><a className="wordmark" href="#inicio"><span className="wordmark-symbol">A<span>.</span></span><span>AMILCARGIT</span></a><span>Hecho desde Perú · 2026</span><div><a href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer">GitHub ↗</a><a href="#inicio">Volver arriba ↑</a></div></div></footer>
    </main>
  );
}
