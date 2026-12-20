"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { about, skillGroups } from "@/data/about";

export type SocialLink = { id: string; href: string; label: string; title: string; icon: string };
type Props = { links: SocialLink[]; projectCount: number; commandCount: number };

const stagger = (index: number) => ({ "--i": index }) as CSSProperties;

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, seen] as const;
}

// Número que sube de 0 al valor cuando la sección aparece.
function Counter({ to, run }: { to: number; run: boolean }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(to);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / 1400, 1);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return <>{value}</>;
}

// Frase que se escribe y se borra sola, una tras otra.
function Typewriter({ phrases }: { phrases: string[] }) {
  const [text, setText] = useState(phrases[0]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let index = 0;
    let length = 0;
    let deleting = false;
    let timer = 0;
    const step = () => {
      const phrase = phrases[index];
      length += deleting ? -1 : 1;
      setText(phrase.slice(0, length));
      let delay = deleting ? 38 : 85;
      if (!deleting && length === phrase.length) {
        deleting = true;
        delay = 1500;
      } else if (deleting && length === 0) {
        deleting = false;
        index = (index + 1) % phrases.length;
        delay = 350;
      }
      timer = window.setTimeout(step, delay);
    };
    timer = window.setTimeout(step, 1200);
    return () => window.clearTimeout(timer);
  }, [phrases]);
  return <span className="about-type">{text || "\u00a0"}<i aria-hidden="true" /></span>;
}

export default function AboutSection({ links, projectCount, commandCount }: Props) {
  const [ref, seen] = useReveal<HTMLElement>();
  const [group, setGroup] = useState(skillGroups[0].id);
  const active = skillGroups.find((item) => item.id === group) ?? skillGroups[0];

  return (
    <section ref={ref} className={`about-section ${seen ? "is-visible" : ""}`} id="sobre-mi" aria-labelledby="about-title">
      <div className="projects-head">
        <span>SOBRE MÍ</span>
        <h2 id="about-title">Quién está detrás</h2>
      </div>

      <div className="about-card">
        <div className="about-top">
          <div className="about-avatar" aria-hidden="true">
            <span className="about-orbit about-orbit-a" />
            <span className="about-orbit about-orbit-b" />
            <b>A</b>
          </div>
          <div className="about-id">
            <strong>{about.name}</strong>
            <small>{about.role}</small>
            <span className="about-place">◉ {about.place}</span>
          </div>
        </div>

        <p className="about-bio">{about.bio}</p>
        <p className="about-line">Hago: <Typewriter phrases={about.phrases} /></p>

        <ul className="about-stats" aria-label="Datos">
          <li style={stagger(0)}><strong><Counter to={projectCount} run={seen} /></strong><span>proyectos</span></li>
          <li style={stagger(1)}><strong><Counter to={commandCount} run={seen} />+</strong><span>comandos en YuiBot</span></li>
          <li style={stagger(2)}><strong><Counter to={links.length} run={seen} /></strong><span>redes</span></li>
        </ul>
      </div>

      <div className="about-card">
        <h3 className="about-sub">Lo que sé hacer</h3>
        <div className="about-tabs" role="tablist" aria-label="Áreas">
          {skillGroups.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={group === item.id} className={group === item.id ? "is-active" : ""} onClick={() => setGroup(item.id)}>
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </button>
          ))}
        </div>
        <ul className="about-skills" key={active.id}>
          {active.skills.map((skill, index) => (
            <li key={skill} style={stagger(index)}>{skill}</li>
          ))}
        </ul>
      </div>

      <div className="about-card">
        <h3 className="about-sub">Mis redes</h3>
        <ul className="about-social">
          {links.map((link, index) => (
            <li key={link.id} style={stagger(index)}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={`about-social-${link.id}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={link.icon} fill="currentColor" /></svg>
                <span><strong>{link.label}</strong><small>{link.title}</small></span>
                <b aria-hidden="true">↗</b>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
