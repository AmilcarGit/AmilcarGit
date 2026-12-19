"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function WelcomeNews() {
  const [visible, setVisible] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <aside className="welcome-news" aria-label="Novedades de AmilcarGit">
      <style>{`
        .welcome-news{position:fixed;z-index:20;left:clamp(14px,3vw,34px);bottom:clamp(64px,10vh,92px);width:min(310px,calc(100vw - 28px));padding:14px 15px 13px;border:1px solid rgba(130,225,245,.42);border-radius:15px;background:rgba(8,18,32,.76);color:#f2fbff;backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);box-shadow:0 12px 38px rgba(0,0,0,.2),0 0 24px rgba(91,216,239,.1);animation:welcome-news-in .55s cubic-bezier(.2,.8,.2,1) both}
        .welcome-news-head{display:flex;align-items:center;gap:7px;margin-bottom:7px;color:#9deeff;font:600 9px 'DM Mono',monospace;letter-spacing:.16em;text-transform:uppercase}
        .welcome-news-dot{width:6px;height:6px;border-radius:50%;background:#75f1c2;box-shadow:0 0 9px #75f1c2;animation:welcome-news-pulse 1.8s ease-in-out infinite}
        .welcome-news-close{margin-left:auto;width:25px;height:25px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#d9edf5;font-size:17px;line-height:1;cursor:pointer}
        .welcome-news h2{margin:0 0 5px;font-size:14px;font-weight:650;letter-spacing:.01em}
        .welcome-news p{margin:0;color:#b9cad7;font-size:11px;line-height:1.5}
        .welcome-news-action{display:inline-flex;align-items:center;gap:8px;margin-top:11px;padding:7px 11px;border:1px solid rgba(126,226,244,.45);border-radius:8px;background:rgba(93,207,232,.12);color:#c9f8ff;font-size:10px;font-weight:650;letter-spacing:.07em;cursor:pointer;transition:background .2s,transform .2s}
        .welcome-news-action:hover{background:rgba(93,207,232,.22);transform:translateY(-1px)}
        @keyframes welcome-news-in{from{opacity:0;transform:translateY(13px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes welcome-news-pulse{50%{opacity:.45;box-shadow:0 0 3px #75f1c2}}
        @media(max-width:760px){.welcome-news{bottom:66px;padding:11px 12px;width:min(270px,calc(100vw - 28px))}.welcome-news h2{font-size:13px}.welcome-news p{font-size:10px}}
        @media(prefers-reduced-motion:reduce){.welcome-news,.welcome-news-dot{animation:none}}
      `}</style>
      <div className="welcome-news-head">
        <span className="welcome-news-dot" />
        NOVEDADES
        <button className="welcome-news-close" type="button" aria-label="Cerrar novedades" onClick={() => setVisible(false)}>×</button>
      </div>
      <h2>Descubre lo nuevo</h2>
      <p>Explora los proyectos, herramientas y experiencias digitales de AMILCARGIT.</p>
      <button className="welcome-news-action" type="button" onClick={() => router.push("/inicio")}>
        EXPLORAR <span aria-hidden="true">↗</span>
      </button>
    </aside>
  );
}
