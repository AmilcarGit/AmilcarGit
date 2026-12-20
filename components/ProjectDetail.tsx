"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Project } from "@/data/projects";
import { commandGroups, envVars, folders, installMethods, linkSteps } from "@/data/yuibot-guide";

type Props = { project: Project; video: string; onClose: () => void };
type Tab = "instalar" | "vincular" | "comandos" | "config";

const tabs: { id: Tab; label: string }[] = [
  { id: "instalar", label: "INSTALAR" },
  { id: "vincular", label: "VINCULAR" },
  { id: "comandos", label: "COMANDOS" },
  { id: "config", label: "AJUSTES" },
];

const stagger = (index: number) => ({ "--i": index }) as CSSProperties;
const SCRAMBLE = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

// Bloque de terminal: las líneas se "escriben" una tras otra al aparecer y se pueden copiar con un toque.
function Terminal({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* sin permiso del portapapeles: no pasa nada */
    }
  };
  return (
    <div className="yd-term">
      <div className="yd-term-bar">
        <i /><i /><i />
        <button type="button" className={copied ? "is-copied" : ""} onClick={copy}>{copied ? "COPIADO ✓" : "COPIAR"}</button>
      </div>
      <pre>
        {lines.map((line, index) => (
          <code key={line} style={stagger(index)}>
            <span aria-hidden="true">$ </span>{line}
          </code>
        ))}
      </pre>
    </div>
  );
}

// Código de vinculación de ejemplo que se "descifra" letra por letra (solo decorativo).
function PairingCode() {
  const target = "YUI1-BOT7";
  const [text, setText] = useState("????-????");
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(target);
      return;
    }
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor(frame / 4);
      setText(
        Array.from(target)
          .map((char, index) => (char === "-" || index < revealed ? char : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]))
          .join(""),
      );
      if (revealed >= target.length) window.clearInterval(timer);
    }, 55);
    return () => window.clearInterval(timer);
  }, [run]);
  return (
    <button type="button" className="yd-code" onClick={() => setRun((n) => n + 1)} aria-label="Código de ejemplo. Toca para repetir la animación">
      <small>CÓDIGO DE EJEMPLO · TOCA PARA REPETIR</small>
      <strong>{text}</strong>
    </button>
  );
}

// Vista de detalle del proyecto: ocupa toda la pantalla por encima de /inicio pero por debajo del círculo de música,
// y no toca el <audio> global, así que la música sigue sonando.
export default function ProjectDetail({ project, video, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>("instalar");
  const [method, setMethod] = useState(installMethods[0].id);
  const [group, setGroup] = useState(commandGroups[0].id);
  const [query, setQuery] = useState("");
  const [copiedCmd, setCopiedCmd] = useState("");

  // Cierra con el botón "atrás" del celular, con Escape y bloquea el scroll de la página de abajo.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    history.pushState({ yuiDetail: true }, "");
    const onPop = () => closeRef.current();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") history.back();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    rootRef.current?.focus();
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, []);

  const close = useCallback(() => {
    if (history.state?.yuiDetail) history.back();
    else onClose();
  }, [onClose]);

  const activeMethod = installMethods.find((item) => item.id === method) ?? installMethods[0];
  const activeGroup = commandGroups.find((item) => item.id === group) ?? commandGroups[0];
  const total = useMemo(() => commandGroups.reduce((sum, item) => sum + item.commands.length, 0), []);
  const search = query.trim().toLowerCase().replace(/^[.,!#/]/, "");
  const results = useMemo(
    () => (search ? commandGroups.flatMap((item) => item.commands.filter((name) => name.includes(search)).map((name) => ({ name, group: item.label }))) : []),
    [search],
  );

  const copyCommand = async (name: string) => {
    try {
      await navigator.clipboard.writeText(`.${name}`);
      setCopiedCmd(name);
      window.setTimeout(() => setCopiedCmd(""), 1200);
    } catch {
      /* sin portapapeles */
    }
  };

  const chip = (name: string, index: number) => (
    <button key={name} type="button" className={`yd-chip ${copiedCmd === name ? "is-copied" : ""}`} style={stagger(index)} onClick={() => copyCommand(name)}>
      <b>.</b>{name}
      <em aria-hidden="true">{copiedCmd === name ? "✓" : ""}</em>
    </button>
  );

  return (
    <div ref={rootRef} className={`yd yd-${project.tone}`} role="dialog" aria-modal="true" aria-label={`${project.name}: instalación y comandos`} tabIndex={-1}>
      <video className="yd-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
        <source src={video} type="video/mp4" />
      </video>
      <span className="yd-shade" aria-hidden="true" />
      <span className="yd-scan" aria-hidden="true" />

      <div className="yd-scroll">
        <header className="yd-top">
          <button type="button" className="yd-back" onClick={close}>← VOLVER</button>
          <a className="yd-gh" href={project.repo} target="_blank" rel="noopener noreferrer">GITHUB ↗</a>
        </header>

        <div className="yd-hero">
          <span className="yd-kicker">{project.number} · GUÍA DE USO</span>
          <h2 className="yd-title" data-text={project.name}>{project.name}</h2>
          <p>Instálalo en minutos y descubre sus {total}+ comandos. Requiere Node.js 20 o superior y un número de WhatsApp para el bot.</p>
        </div>

        <nav className="yd-tabs" role="tablist" aria-label="Secciones">
          {tabs.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? "is-active" : ""} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="yd-panel" key={tab} role="tabpanel">
          {tab === "instalar" && (
            <>
              <div className="yd-seg" role="tablist" aria-label="Dónde instalarlo">
                {installMethods.map((item) => (
                  <button key={item.id} type="button" role="tab" aria-selected={method === item.id} className={method === item.id ? "is-active" : ""} onClick={() => setMethod(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="yd-note">{activeMethod.note}</p>
              <ol className="yd-steps" key={activeMethod.id}>
                {activeMethod.steps.map((step, index) => (
                  <li key={step.title} style={stagger(index)}>
                    <span className="yd-step-n">{index + 1}</span>
                    <div>
                      <h4>{step.title}</h4>
                      {step.text && <p>{step.text}</p>}
                      {step.code && <Terminal lines={step.code} />}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}

          {tab === "vincular" && (
            <>
              <p className="yd-note">Se vincula con un código (no necesitas escanear QR). Si prefieres QR, usa LOGIN=qr en el .env.</p>
              <PairingCode />
              <ol className="yd-steps">
                {linkSteps.map((text, index) => (
                  <li key={text} style={stagger(index)}>
                    <span className="yd-step-n">{index + 1}</span>
                    <div><p>{text}</p></div>
                  </li>
                ))}
              </ol>
            </>
          )}

          {tab === "comandos" && (
            <>
              <p className="yd-note">Prefijos por defecto: <b>. , ! # /</b> · Escribe <b>.menu</b> en el chat para ver la lista. Toca un comando para copiarlo.</p>
              <label className="yd-search">
                <span aria-hidden="true">⌕</span>
                <input type="search" inputMode="search" placeholder={`Buscar entre ${total} comandos…`} value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              {search ? (
                <div className="yd-chips" key={`s-${search}`}>
                  {results.length ? results.map((item, index) => chip(item.name, index)) : <p className="yd-empty">Ningún comando se llama así.</p>}
                </div>
              ) : (
                <>
                  <div className="yd-seg yd-seg-scroll" role="tablist" aria-label="Categorías">
                    {commandGroups.map((item) => (
                      <button key={item.id} type="button" role="tab" aria-selected={group === item.id} className={group === item.id ? "is-active" : ""} onClick={() => setGroup(item.id)}>
                        <span aria-hidden="true">{item.icon}</span> {item.label}<em>{item.commands.length}</em>
                      </button>
                    ))}
                  </div>
                  {activeGroup.hint && <p className="yd-hint">{activeGroup.hint}</p>}
                  <div className="yd-chips" key={activeGroup.id}>
                    {activeGroup.commands.map((name, index) => chip(name, index))}
                  </div>
                </>
              )}
            </>
          )}

          {tab === "config" && (
            <>
              <p className="yd-note">Todo se configura en el archivo <b>.env</b> (copia de .env.example). Las más usadas:</p>
              <ul className="yd-env">
                {envVars.map((item, index) => (
                  <li key={item.name} style={stagger(index)}><code>{item.name}</code><span>{item.text}</span></li>
                ))}
              </ul>
              <p className="yd-note">Carpetas del proyecto:</p>
              <ul className="yd-env">
                {folders.map((item, index) => (
                  <li key={item.name} style={stagger(index)}><code>{item.name}</code><span>{item.text}</span></li>
                ))}
              </ul>
            </>
          )}
        </div>

        <footer className="yd-foot">Licencia MIT · hecho por AmilcarGit</footer>
      </div>
    </div>
  );
}
