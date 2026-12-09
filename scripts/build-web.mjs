// Prepara la carpeta www/: HTML + Tailwind compilado + Chart.js + fuente Manrope (todo offline)
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

rmSync('www', { recursive: true, force: true });
mkdirSync('www/fonts', { recursive: true });

cpSync('src/index.html', 'www/index.html');
cpSync('src/native-storage.js', 'www/native-storage.js');
cpSync('node_modules/chart.js/dist/chart.umd.js', 'www/chart.umd.js');

// Tailwind (misma salida que el CDN, pero precompilada)
writeFileSync('tailwind-input.css', '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
execSync('npx tailwindcss -c tailwind.config.js -i tailwind-input.css -o www/tailwind.css --minify', { stdio: 'inherit' });

// Fuente Manrope (latin + latin-ext, pesos 400-800)
let css = '';
for (const w of [400, 500, 600, 700, 800]) {
  for (const sub of ['latin', 'latin-ext']) {
    const f = `manrope-${sub}-${w}-normal.woff2`;
    const src = `node_modules/@fontsource/manrope/files/${f}`;
    if (!existsSync(src)) continue;
    cpSync(src, `www/fonts/${f}`);
    const range = sub === 'latin'
      ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
      : 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF,U+2113,U+2C60-2C7F,U+A720-A7FF';
    css += `@font-face{font-family:'Manrope';font-style:normal;font-display:swap;font-weight:${w};src:url(fonts/${f}) format('woff2');unicode-range:${range};}\n`;
  }
}
writeFileSync('www/fonts.css', css);
console.log('www/ listo');
