/** Poster-only typography — loaded inside the SVG, never the app shell. */
export const POSTER_FONT_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Bungee&family=Dela+Gothic+One&family=Monoton&family=Orbitron:wght@500;700&display=swap');

.poster-type-title {
  font-family: 'Dela Gothic One', sans-serif;
  font-weight: 400;
  text-transform: lowercase;
}

.poster-type-vibe {
  font-family: 'Monoton', cursive;
  font-weight: 400;
  letter-spacing: 0.06em;
}

.poster-type-meta {
  font-family: 'Orbitron', sans-serif;
  font-weight: 700;
}

.poster-type-pop {
  font-family: 'Bungee', cursive;
  font-weight: 400;
}
`.trim();
