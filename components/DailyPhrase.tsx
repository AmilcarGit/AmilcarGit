"use client";

import { useEffect, useState } from "react";
import { phraseOfTheDay } from "@/data/phrases";

// Frase del día: se escribe letra por letra al cargar. Con "reducir movimiento" aparece completa.
export default function DailyPhrase() {
  const [phrase, setPhrase] = useState("");
  const [shown, setShown] = useState("");

  useEffect(() => {
    setPhrase(phraseOfTheDay(new Date()));
  }, []);

  useEffect(() => {
    if (!phrase) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(phrase);
      return;
    }
    let length = 0;
    const timer = window.setInterval(() => {
      length += 1;
      setShown(phrase.slice(0, length));
      if (length >= phrase.length) window.clearInterval(timer);
    }, 38);
    return () => window.clearInterval(timer);
  }, [phrase]);

  const done = phrase !== "" && shown.length === phrase.length;
  return (
    <figure className={`daily-phrase ${done ? "is-done" : ""}`} aria-label="Frase del día">
      <figcaption><i aria-hidden="true">✦</i> FRASE DEL DÍA</figcaption>
      <blockquote aria-live="off">
        <span className="daily-phrase-ghost" aria-hidden="true">{phrase || "\u00a0"}</span>
        <span className="daily-phrase-text">{shown}<em aria-hidden="true" /></span>
      </blockquote>
    </figure>
  );
}
