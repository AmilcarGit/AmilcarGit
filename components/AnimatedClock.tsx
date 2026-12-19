"use client";

import { useEffect, useState } from "react";

export default function AnimatedClock() {
  const [time, setTime] = useState<string>("--:--:--");
  const [date, setDate] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
      }).format(now));
      setDate(new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima", weekday: "short", day: "2-digit", month: "short",
      }).format(now).replace(/\\.$/, ""));
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="welcome-clock" aria-label={`Hora de Perú: ${time}`}>
      <span className="welcome-clock-face" aria-hidden="true">
        <span className="welcome-clock-hand welcome-clock-hour" />
        <span className="welcome-clock-hand welcome-clock-minute" />
        <span className="welcome-clock-hand welcome-clock-second" />
        <span className="welcome-clock-pin" />
      </span>
      <span className="welcome-clock-info">
        <strong>{time}</strong>
        <small>{date || "HORA DE PERÚ"}</small>
      </span>
      <style>{`
        .welcome-top-tools{display:flex;align-items:center;gap:clamp(12px,2vw,24px)}
        .welcome-clock{display:flex;align-items:center;gap:9px;color:#eafaff;padding:7px 10px;border:1px solid #8be8ed45;border-radius:12px;background:rgba(7,17,29,.24);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 0 22px #8be8ed12}
        .welcome-clock-face{position:relative;display:block;width:27px;height:27px;flex:none;border:1.5px solid #8be8edc9;border-radius:50%;box-shadow:0 0 12px #8be8ed45,inset 0 0 8px #8be8ed18}
        .welcome-clock-face:before,.welcome-clock-face:after{content:"";position:absolute;background:#8be8ed80;border-radius:2px}
        .welcome-clock-face:before{width:1px;height:3px;left:12px;top:2px}.welcome-clock-face:after{width:3px;height:1px;right:2px;top:12px}
        .welcome-clock-hand{position:absolute;left:50%;bottom:50%;display:block;width:1.5px;border-radius:2px;background:#dffcff;transform-origin:50% 100%}
        .welcome-clock-hour{height:7px;transform:translateX(-50%) rotate(35deg)}
        .welcome-clock-minute{height:9px;transform:translateX(-50%) rotate(145deg);background:#8be8ed}
        .welcome-clock-second{height:10px;transform:translateX(-50%) rotate(0);background:#b8a6ff;animation:welcome-clock-tick 60s steps(60,end) infinite}
        .welcome-clock-pin{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 0 6px #8be8ed}
        .welcome-clock-info{display:flex;flex-direction:column;gap:2px;min-width:62px}
        .welcome-clock-info strong{font:600 11px 'DM Mono',monospace;letter-spacing:.08em;color:#f3fdff;font-variant-numeric:tabular-nums}
        .welcome-clock-info small{font:8px 'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#9eb4c5;white-space:nowrap}
        @keyframes welcome-clock-tick{from{transform:translateX(-50%) rotate(0)}to{transform:translateX(-50%) rotate(360deg)}}
        @media(max-width:760px){.welcome-top-tools{gap:7px}.welcome-clock{gap:6px;padding:5px 7px}.welcome-clock-face{width:23px;height:23px}.welcome-clock-info{min-width:55px}.welcome-clock-info strong{font-size:10px}.welcome-clock-info small{font-size:7px}}
        @media(max-width:390px){.welcome-clock-info small{display:none}.welcome-clock{padding:5px}.welcome-top-tools{gap:6px}}
        @media(prefers-reduced-motion:reduce){.welcome-clock-second{animation:none}}
      `}</style>
    </div>
  );
}
