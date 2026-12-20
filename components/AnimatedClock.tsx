"use client";

import { useEffect, useState } from "react";
import { greetingFor } from "@/data/phrases";

export default function AnimatedClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, []);

  const time = now
    ? new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now)
    : "--:--:--";

  const date = now
    ? new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima",
        weekday: "long",
        day: "2-digit",
        month: "long",
        timeZoneName: "short",
      }).format(now)
    : "HORA DE PERÚ";

  const seconds = now
    ? Number(new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Lima",
        second: "2-digit",
      }).format(now))
    : 0;

  const greeting = now ? greetingFor(now) : null;
  const milliseconds = now ? now.getMilliseconds() : 0;
  const progress = ((seconds + milliseconds / 1000) / 60) * 360;

  return (
    <div className="welcome-clock" aria-label={`Hora de Perú: ${time}`}>
      <div
        className="welcome-clock-core"
        style={{ "--clock-progress": `${progress}deg` } as React.CSSProperties}
        aria-hidden="true"
      >
        <span className="clock-orbit clock-orbit-outer" />
        <span className="clock-orbit clock-orbit-inner" />
        <span className="clock-energy-ring" />
        <span className="clock-energy-dot" />
        <span className="clock-center">
          <span className="clock-center-glow" />
          <span className="clock-time">{time}</span>
          <span className="clock-live-label"><i /> HORA LOCAL</span>
        </span>
      </div>
      <div className="welcome-clock-date">
        {greeting && <b className="clock-greeting" key={greeting.text}><i aria-hidden="true">{greeting.icon}</i> {greeting.text}</b>}
        <strong>{date}</strong>
        <span>TRUJILLO · PERÚ</span>
      </div>
      <style>{`
        .welcome-top-tools{display:flex;align-items:center;gap:clamp(12px,2vw,24px)}
        .welcome-clock{display:flex;align-items:center;gap:11px;color:#eafaff;padding:7px 11px;border:1px solid rgba(119,225,255,.25);border-radius:16px;background:linear-gradient(135deg,rgba(5,16,34,.48),rgba(17,10,39,.34));backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 0 24px rgba(47,197,255,.09),inset 0 0 18px rgba(134,111,255,.06)}
        .welcome-clock-core{--clock-progress:0deg;position:relative;width:54px;height:54px;flex:none;border-radius:50%;display:grid;place-items:center;isolation:isolate;filter:drop-shadow(0 0 8px rgba(65,210,255,.24))}
        .clock-orbit{position:absolute;inset:2px;border-radius:50%;pointer-events:none}
        .clock-orbit-outer{border:1px solid rgba(100,225,255,.48);box-shadow:0 0 9px rgba(73,208,255,.2),inset 0 0 8px rgba(73,208,255,.12);animation:clock-orbit-spin 18s linear infinite}
        .clock-orbit-outer:before,.clock-orbit-outer:after{content:"";position:absolute;width:4px;height:4px;border-radius:50%;background:#b9f8ff;box-shadow:0 0 8px #56dfff}
        .clock-orbit-outer:before{top:5px;left:8px}.clock-orbit-outer:after{right:5px;bottom:10px;background:#b9aaff;box-shadow:0 0 8px #9a7dff}
        .clock-orbit-inner{inset:7px;border:1px dashed rgba(160,143,255,.52);animation:clock-orbit-spin 12s linear infinite reverse}
        .clock-energy-ring{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from -90deg,#66efff 0deg,#8b7cff var(--clock-progress),rgba(91,210,255,.08) var(--clock-progress),rgba(91,210,255,.08) 360deg);mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2px));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2px));filter:drop-shadow(0 0 5px rgba(78,213,255,.7))}
        .clock-energy-dot{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from -90deg,transparent 0deg,transparent calc(var(--clock-progress) - 5deg),#e7fdff var(--clock-progress),transparent calc(var(--clock-progress) + 2deg),transparent 360deg);mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 2px));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 2px));filter:drop-shadow(0 0 5px #69eaff)}
        .clock-center{position:relative;width:37px;height:37px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:radial-gradient(circle at 35% 25%,rgba(52,108,148,.45),rgba(9,14,35,.94) 70%);border:1px solid rgba(137,222,255,.38);box-shadow:inset 0 0 10px rgba(85,193,255,.18),0 0 12px rgba(108,111,255,.16)}
        .clock-center-glow{position:absolute;inset:4px;border-radius:50%;border:1px solid rgba(147,129,255,.2);animation:clock-core-pulse 2.8s ease-in-out infinite}
        .clock-time{position:relative;font:700 7px 'DM Mono',monospace;letter-spacing:-.04em;color:#f1fdff;text-shadow:0 0 7px rgba(106,225,255,.8);font-variant-numeric:tabular-nums;white-space:nowrap}
        .clock-live-label{position:relative;display:flex;align-items:center;gap:2px;font:500 4px 'DM Mono',monospace;letter-spacing:.08em;color:#9ec6dc}
        .clock-live-label i{width:3px;height:3px;border-radius:50%;background:#65f5c5;box-shadow:0 0 5px #65f5c5}
        .welcome-clock-date{display:flex;flex-direction:column;gap:4px;min-width:92px}
        .welcome-clock-date strong{font:600 9px 'DM Mono',monospace;letter-spacing:.02em;text-transform:capitalize;color:#e8f8ff;white-space:nowrap}
        .welcome-clock-date span{font:500 7px 'DM Mono',monospace;letter-spacing:.14em;color:#9cb6cc}
        .clock-greeting{display:inline-flex;align-items:center;gap:5px;width:max-content;padding:2px 8px;border-radius:999px;background:linear-gradient(100deg,rgba(255,111,174,.22),rgba(139,232,237,.2));color:#fff;font:600 8px 'DM Mono',monospace;letter-spacing:.08em;animation:clock-greet-in .7s cubic-bezier(.2,1.4,.4,1) both}
        .clock-greeting i{font-style:normal;color:#ffd98a;display:inline-block;animation:clock-greet-icon 4s ease-in-out infinite}
        @keyframes clock-greet-in{from{opacity:0;transform:translateY(6px) scale(.8)}to{opacity:1;transform:none}}
        @keyframes clock-greet-icon{0%,100%{transform:rotate(0) scale(1)}50%{transform:rotate(18deg) scale(1.2)}}
        @keyframes clock-orbit-spin{to{transform:rotate(360deg)}}
        @keyframes clock-core-pulse{0%,100%{opacity:.35;transform:scale(.94)}50%{opacity:.9;transform:scale(1.04)}}
        @media(max-width:760px){.welcome-top-tools{gap:7px}.welcome-clock{gap:7px;padding:5px 7px;border-radius:13px}.welcome-clock-core{width:45px;height:45px}.clock-center{width:31px;height:31px}.clock-time{font-size:6px}.welcome-clock-date{min-width:76px}.welcome-clock-date strong{font-size:8px}.welcome-clock-date span{font-size:6px}}
        @media(max-width:390px){.welcome-clock-date span{display:none}.welcome-clock{gap:5px;padding:4px 6px}.welcome-clock-core{width:40px;height:40px}.clock-center{width:28px;height:28px}.welcome-clock-date{min-width:68px}}
        @media(prefers-reduced-motion:reduce){.clock-orbit-outer,.clock-orbit-inner,.clock-center-glow,.clock-greeting,.clock-greeting i{animation:none}}
      `}</style>
    </div>
  );
}
