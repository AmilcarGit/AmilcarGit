// Fondos animados para descargar. Para agregar uno nuevo, añade una línea aquí con el enlace del video (mp4).
// "shape": "vertical" para videos de celular, "horizontal" para PC.
export type Wallpaper = { id: string; name: string; src: string; shape: "vertical" | "horizontal" };

export const wallpapers: Wallpaper[] = [
  { id: "inicio-celular", name: "Fondo de inicio · celular", src: "https://files.catbox.moe/yhj8g7.mp4", shape: "vertical" },
  { id: "inicio-pc", name: "Fondo de inicio · PC", src: "https://files.catbox.moe/drfqkj.mp4", shape: "horizontal" },
  { id: "proyecto", name: "Fondo del proyecto", src: "https://files.catbox.moe/68qtbw.mp4", shape: "horizontal" },
  { id: "guia", name: "Fondo de la guía de YuiBot", src: "https://files.catbox.moe/njy2zl.mp4", shape: "horizontal" },
];
