// Guía corta para escuchar canciones completas en Spotify: el reproductor oficial las toca enteras
// solo si la persona tiene su sesión de Spotify abierta en ese mismo navegador.
export default function SpotifyHelp() {
  return (
    <details className="spotify-help">
      <summary>¿CÓMO ESCUCHARLA COMPLETA?</summary>
      <ol>
        <li>Abre <a href="https://open.spotify.com" target="_blank" rel="noopener noreferrer">open.spotify.com</a> en <b>este mismo navegador</b> (el mismo en el que ves esta página).</li>
        <li>Toca <b>Iniciar sesión</b> y entra con tu cuenta de Spotify. Si no tienes, puedes crear una gratis.</li>
        <li>Vuelve a esta página y toca otra vez la canción: ahora debería sonar completa.</li>
        <li>Si sigue sonando solo un fragmento: sal del modo incógnito, permite las cookies de terceros para esta página (en Safari desactiva “Impedir seguimiento entre sitios”) y recarga.</li>
      </ol>
      <p>Esto lo controla Spotify, no esta página. Tu sesión queda en tu navegador y aquí nunca se pide tu contraseña.</p>
    </details>
  );
}
