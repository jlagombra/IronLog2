# IronLog APK

## Actualizar la app (cada vez que cambies algo)
1. Sube tu HTML nuevo al repositorio **con el nombre `IronLog.html`** (reemplaza el anterior).
2. GitHub → Actions → *Compilar APK* se lanza solo (o *Run workflow*).
3. Descarga el artefacto **IronLog-apk** → `app-debug.apk` e instala encima (no pierdes datos).

`scripts/convert-html.mjs` convierte tu HTML en `src/index.html` automáticamente: no tocas nada más.

Datos: copia automática en **Documentos/IronLog/ironlog_data.json** (con fotos). Exportar JSON/CSV abre el menú Compartir.
