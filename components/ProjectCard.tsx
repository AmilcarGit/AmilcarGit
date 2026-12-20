"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { statusLabels, type Project } from "@/data/projects";

type Props = { project: Project; video: string; onOpen?: () => void };

const stagger = (index: number) => ({ "--i": index }) as CSSProperties;

// Tarjeta de proyecto con video de fondo. Aparece al llegar a ella con scroll, el nombre se forma letra por letra,
// el video solo se reproduce mientras se ve (ahorra batería y datos) y en pantallas con mouse se inclina al mover el cursor.
export default function ProjectCard({ project, video, onOpen }: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
        const player = videoRef.current;
        if (!player) return;
        if (entry.isIntersecting) player.play().catch(() => {});
        else player.pause();
      },
      { threshold: 0.2 },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const tilt = tiltRef.current;
    if (!tilt || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    tilt.style.setProperty("--rx", `${((0.5 - y) * 9).toFixed(2)}deg`);
    tilt.style.setProperty("--ry", `${((x - 0.5) * 11).toFixed(2)}deg`);
    tilt.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    tilt.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };

  const onPointerLeave = () => {
    const tilt = tiltRef.current;
    if (!tilt) return;
    ["--rx", "--ry", "--gx", "--gy"].forEach((name) => tilt.style.removeProperty(name));
  };

  return (
    <article
      ref={cardRef}
      className={`project-card project-card-${project.tone} ${visible ? "is-visible" : ""}`}
      aria-labelledby={`project-${project.slug}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div ref={tiltRef} className="project-card-tilt">
        <span className="project-card-ring" aria-hidden="true" />
        <div className="project-card-frame" aria-hidden="true">
          <video ref={videoRef} className="project-card-video" muted loop playsInline preload="metadata">
            <source src={video} type="video/mp4" />
          </video>
          <span className="project-card-shade" />
          <span className="project-card-glare" />
        </div>

        <div className="project-card-body">
          <header className="project-card-head">
            <span className="project-card-number">{project.number}</span>
            <span className="project-card-category">{project.category}</span>
            <span className={`project-card-status project-card-status-${project.status}`}>
              <i aria-hidden="true" />
              {statusLabels[project.status]}
            </span>
          </header>

          <h3 id={`project-${project.slug}`} className="project-card-name" aria-label={project.name}>
            {Array.from(project.name).map((letter, index) => (
              <span key={index} style={stagger(index)} aria-hidden="true">{letter}</span>
            ))}
          </h3>
          <p className="project-card-description">{project.description}</p>


          <ul className="project-card-tags" aria-label="Tecnologías">
            {project.tags.map((tag, index) => (
              <li key={tag} style={stagger(index)}>{tag}</li>
            ))}
          </ul>

          <div className="project-card-actions">
            {onOpen && (
              <button type="button" className="project-card-button project-card-button-main" onClick={onOpen}>
                VER · INSTALAR Y COMANDOS <b aria-hidden="true">→</b>
              </button>
            )}
            <a className="project-card-button" href={project.repo} target="_blank" rel="noopener noreferrer">
              GITHUB <b aria-hidden="true">↗</b>
            </a>
            {project.demo && (
              <a className="project-card-button project-card-button-ghost" href={project.demo} target="_blank" rel="noopener noreferrer">
                DEMO <b aria-hidden="true">↗</b>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
