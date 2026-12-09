/* IronLog · puente de guardado nativo (Capacitor Filesystem)
 * - Copia automática de los datos en Documentos/IronLog/ironlog_data.json (con las fotos incluidas)
 * - Si la app se reinstala o se borran sus datos, restaura desde ese archivo
 * En navegador normal no hace nada (la app sigue usando localStorage). */
(function () {
  var cap = window.Capacitor;
  var isNative = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var STORAGE_KEY = 'ironlog_gym_tracker_v9';
  var DIR = 'IronLog';
  var DATA_FILE = DIR + '/ironlog_data.json';
  var restored = false;
  var saveTimer = null;
  var pending = null;
  var warned = false;

  var api = { isNative: isNative };
  window.IronLogNative = api;
  if (!isNative) return;

  function fs() { return cap.Plugins && cap.Plugins.Filesystem; }
  function toast(msg, type) {
    try { if (typeof window.showToast === 'function') return window.showToast(msg, type || 'info'); } catch (e) {}
    console.log('[IronLog]', msg);
  }

  async function ensurePermission() {
    try {
      var st = await fs().checkPermissions();
      if (st && st.publicStorage && st.publicStorage !== 'granted') st = await fs().requestPermissions();
      return !st || !st.publicStorage || st.publicStorage === 'granted';
    } catch (e) { return true; }
  }

  async function writeText(path, text) {
    if (!(await ensurePermission())) throw new Error('permiso denegado');
    await fs().writeFile({ path: path, data: text, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
  }

  async function flush() {
    saveTimer = null;
    if (pending === null) return;
    var src = pending; pending = null;
    var data;
    try { data = typeof src === 'string' ? src : JSON.stringify(src); } catch (e) { return; }
    // Si aún hay referencias "idb:" (fotos sin cargar), no sobrescribimos la copia buena
    if (data.indexOf('"idb:') !== -1) return;
    try {
      await writeText(DATA_FILE, data);
    } catch (e) {
      console.warn('IronLog: no se pudo escribir la copia', e);
      if (!warned) { warned = true; toast('No se pudo guardar la copia en Documentos/IronLog', 'warning'); }
    }
  }

  // Acepta el objeto de datos (se serializa al guardar) o un string JSON
  api.scheduleSave = function (obj) {
    pending = obj;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 1500);
  };

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && pending !== null) {
      if (saveTimer) clearTimeout(saveTimer);
      flush();
    }
  });

  // Antes de arrancar: si no hay datos locales, restaura desde el archivo
  api.restoreIfNeeded = async function () {
    try { if (window.localStorage.getItem(STORAGE_KEY)) return; } catch (e) { return; }
    try {
      if (!(await ensurePermission())) return;
      var res = await fs().readFile({ path: DATA_FILE, directory: 'DOCUMENTS', encoding: 'utf8' });
      var text = typeof res.data === 'string' ? res.data : '';
      var parsed = JSON.parse(text);
      if (parsed && Array.isArray(parsed.exercises)) {
        window.localStorage.setItem(STORAGE_KEY, text);
        restored = true;
      }
    } catch (e) { /* primera instalación o sin permiso: arranque normal */ }
  };

  api.afterStart = function () {
    if (restored) toast('Datos restaurados desde Documentos/IronLog', 'success');
  };

  api.exportFile = async function (filename, text) {
    try { await writeText(DIR + '/' + filename, text); toast('Guardado en Documentos/IronLog/' + filename, 'success'); }
    catch (e) { toast('No se pudo guardar el archivo', 'error'); }
  };
})();
