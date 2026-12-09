// Convierte tu HTML autónomo (IronLog-vX.html) en src/index.html listo para el APK.
// Uso: node scripts/convert-html.mjs IronLog.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const input = process.argv[2] || 'IronLog.html';
let h = readFileSync(input, 'utf8');
const fail = (m) => { console.error('ERROR convert-html: ' + m); process.exit(1); };

// Corta el bloque <tag ...>…</tag> que contiene `marker` y lo sustituye por `replacement`
function replaceBlock(openTag, closeTag, marker, replacement, label) {
  const m = h.indexOf(marker);
  if (m < 0) { console.log('· (omitido, no encontrado) ' + label); return; }
  const s = h.lastIndexOf(openTag, m);
  const e = h.indexOf(closeTag, m);
  if (s < 0 || e < 0) fail('no se pudo delimitar ' + label);
  h = h.slice(0, s) + replacement + h.slice(e + closeTag.length);
  console.log('✓ ' + label);
}

// 1) Fuente Manrope incrustada -> fonts.css local
replaceBlock('<style>', '</style>', "@font-face{font-family:'Manrope'", '<link rel="stylesheet" href="fonts.css" />', 'Fuente → fonts.css');
// 2) Chart.js incrustado -> chart.umd.js local
replaceBlock('<script>', '</script>', '/*! Chart.js', '<script src="chart.umd.js"></script>', 'Chart.js → chart.umd.js');
// 3) Tailwind compilado incrustado -> tailwind.css (se recompila en el build)
replaceBlock('<style>', '</style>', '/*! tailwindcss v', '<link rel="stylesheet" href="tailwind.css" />', 'Tailwind → tailwind.css');

// 4) Script principal: se guarda como texto y lo arranca el cargador (tras restaurar datos)
const key = h.indexOf('const STORAGE_KEY');
if (key < 0) fail('no se encontró el script principal (const STORAGE_KEY)');
const sStart = h.lastIndexOf('<script>', key);
const sEnd = h.lastIndexOf('</script>');
if (sStart < 0 || sEnd < sStart) fail('no se pudo delimitar el script principal');
let main = h.slice(sStart + '<script>'.length, sEnd);
if (main.includes('</script>')) fail('el script principal contiene "</script>" en su interior');

// 5) Gancho de copia automática a Documentos/IronLog
const hook = 'function safeSaveStorage(obj) {';
if (!main.includes(hook)) fail('no se encontró safeSaveStorage');
main = main.replace(hook, hook + '\n      try { if (window.IronLogNative) window.IronLogNative.scheduleSave(obj); } catch (e) {}');

const loader = `
  <script>
    // Arranque: en el APK primero restaura datos desde Documentos/IronLog (si hace falta) y luego inicia la app.
    (async function () {
      try { if (window.IronLogNative) await window.IronLogNative.restoreIfNeeded(); } catch (e) { console.warn('restore', e); }
      const el = document.getElementById('ironlog-main');
      const sc = document.createElement('script');
      sc.text = el.textContent;
      document.body.appendChild(sc);
      try { if (window.IronLogNative) window.IronLogNative.afterStart(); } catch (e) {}
    })();
  </script>`;

h = h.slice(0, sStart)
  + '<script src="native-storage.js"></script>\n  <script type="text/plain" id="ironlog-main">'
  + main
  + '</script>' + loader
  + h.slice(sEnd + '</script>'.length);

mkdirSync('src', { recursive: true });
writeFileSync('src/index.html', h);
console.log('✓ src/index.html generado (' + Math.round(h.length / 1024) + ' KB)');
