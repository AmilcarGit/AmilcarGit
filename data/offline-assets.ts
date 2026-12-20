// Recursos externos que el service worker guarda para que la página funcione sin internet.
// Si agregas un video, audio o imagen de catbox / image2url en el código, agrégalo aquí
// (tests/offline.test.mjs avisa si falta alguno).

export const OFFLINE_IMAGES: string[] = [
  "https://files.catbox.moe/kfdaqd.jpg",
  "https://files.catbox.moe/01uks6.png",
];

export const OFFLINE_MEDIA: string[] = [
  "https://files.catbox.moe/ghwouv.mp4",
  "https://files.catbox.moe/11d4v6.mp4",
  "https://files.catbox.moe/mdihqa.mp4",
  "https://files.catbox.moe/9v4129.mp4",
  "https://files.catbox.moe/drfqkj.mp4",
  "https://files.catbox.moe/yhj8g7.mp4",
  "https://files.catbox.moe/8mkz9x.mp4",
  "https://files.catbox.moe/68qtbw.mp4",
  "https://files.catbox.moe/njy2zl.mp4",
  "https://www.image2url.com/r2/default/audio/1797692498517-13a7ddad-04dd-49de-87bc-779bedf828b0.mp3",
  "https://www.image2url.com/r2/default/audio/1797692745287-5e1da890-42e5-441f-86cd-470c428841f6.mp3",
];
