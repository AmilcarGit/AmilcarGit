"use client";

export default function Home() {
  return (
    <main className="welcome-page">
      <video
        className="welcome-video"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="https://files.catbox.moe/kfdaqd.jpg"
        aria-hidden="true"
      >
        <source src="https://files.catbox.moe/ghwouv.mp4" type="video/mp4" />
      </video>
      <div className="welcome-shade" aria-hidden="true" />
      <div className="welcome-grain" aria-hidden="true" />

      <header className="welcome-top">
        <a className="welcome-brand" href="https://github.com/AmilcarGit" aria-label="AMILCARGIT en GitHub">
          <span className="welcome-brand-mark">A<span>.</span></span>
          <span>AMILCARGIT</span>
        </a>
        <span className="welcome-location"><i /> INDEPENDENT DIGITAL CREATOR</span>
      </header>

      <section className="welcome-content" aria-labelledby="welcome-title">
        <div className="welcome-photo-wrap">
          <span className="photo-orbit photo-orbit-one" />
          <span className="photo-orbit photo-orbit-two" />
          <div className="welcome-photo-frame">
            <img
              className="welcome-photo"
              src="https://files.catbox.moe/kfdaqd.jpg"
              alt="Imagen de portada de AmilcarGit"
              fetchPriority="high"
            />
          </div>
          <span className="photo-spark spark-one">✳</span>
          <span className="photo-spark spark-two">✦</span>
        </div>

        <div className="welcome-copy">
          <p className="welcome-eyebrow"><span /> UN NUEVO ESPACIO DIGITAL</p>
          <h1 id="welcome-title">Bienvenido a<br /><span>AmilcarGit</span><b>.</b></h1>
          <p className="welcome-description">
            Ideas, creatividad y tecnología en un solo lugar.
          </p>
          <a className="welcome-cta" href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer">
            <span>VISITAR GITHUB</span><b>↗</b>
          </a>
        </div>
      </section>

      <footer className="welcome-footer">
        <span>AMILCARGIT <i>©</i> 2026</span>
        <span className="welcome-footer-center">CREADO CON CURIOSIDAD <b>✳</b></span>
        <span>PERÚ · <a href="https://github.com/AmilcarGit" target="_blank" rel="noreferrer">GITHUB ↗</a></span>
      </footer>
    </main>
  );
}
