# Raíz · Estudio bíblico

PWA para leer la Biblia en contexto, recorrer una guía de estudio y guardar notas personales.

## Empezar

Requiere Node.js 20.19+ o 22.12+.

```bash
npm install
npm run dev
```

Para validar la compilación de producción:

```bash
npm run lint
npm run build
npm run preview
```

En desarrollo la app se sirve en `http://localhost:5173`. Para probar la instalación y el uso sin conexión, usa la compilación de producción con `npm run preview` o un hosting HTTPS. La primera instalación guarda la aplicación y el corpus RVR1909 en la caché PWA.

## Contenido

- Inicio con una lectura destacada en contexto.
- Biblia Reina-Valera 1909 completa: 66 libros, 1.189 capítulos y 31.102 versículos.
- Navegación por libro y capítulo, con anterior/siguiente y acceso offline.
- Guía de estudio en cuatro pasos: observación, contexto, interpretación y aplicación.
- Ficha contextual inicial para Salmo 1; las demás fichas exegéticas se añadirán con fuentes comprobables.
- Notas privadas por capítulo, guardadas en `localStorage` en el dispositivo.
- Cuaderno con resumen de pasajes y notas guardados, con acceso para volver a editar cada estudio.
- Prompts copiables para analizar exegéticamente el capítulo o contrastar las notas del lector. La app no envía el texto ni las notas a servicios de IA.

El corpus procede del paquete RVR09 v2.0 de [nehemiaharchives/bbl](https://github.com/nehemiaharchives/bbl/releases/tag/v2.0). Su manifiesto identifica la edición de 1909 como **Public Domain**. Se incluye el texto, no el código de esa aplicación; verifica las condiciones aplicables en tu país antes de redistribuir la app.

## Regenerar el corpus

El archivo preparado para la app está en `public/data/rvr1909.json`. Para regenerarlo desde el paquete original:

1. Descarga `rvr09.zip` desde el release v2.0 y extrae sus archivos.
2. Ejecuta:

```bash
npm run import:rvr1909 -- "C:\ruta\a\la\carpeta\extraida"
```

El importador comprueba el manifiesto, la numeración y los 1.189 capítulos; une las líneas continuadas de cada versículo y escribe el JSON que usa el lector.

## Siguientes etapas recomendadas

1. Añadir búsqueda, marcadores, historial y progreso de lectura.
2. Crear un plan diario de pasajes en contexto, evitando citas aisladas.
3. Crear contexto y exégesis para cada pasaje, con bibliografía, autoría y referencias verificables; distinguir los puntos discutidos de los consensos.
4. Incorporar textos hebreos, arameos y griegos, y después traducciones en inglés, francés, italiano, alemán y portugués, únicamente cuando la edición concreta permita redistribución local y uso sin conexión.
5. Añadir sincronización de notas solo con una decisión explícita de privacidad y cuentas.
6. Crear pruebas automatizadas de navegación, persistencia y funcionamiento offline.

El material contextual actual es introductorio: no sustituye comentarios académicos ni presenta como indiscutida una interpretación particular.

## Prompts de análisis

Los botones de análisis preparan un prompt con el texto RVR1909 del capítulo; el botón de revisión añade las notas de observación, contexto, interpretación y aplicación. El usuario copia el prompt y decide si lo pega en un servicio externo. La respuesta de un modelo debe verificarse con fuentes primarias y bibliografía; el prompt le exige declarar límites y no inventar análisis de lenguas originales ni datos textuales.

Después de copiar, Raíz ofrece accesos a ChatGPT, Gemini y Claude. Por privacidad, esos accesos solo abren los sitios; el usuario debe pegar allí el prompt manualmente.

## Criterio para añadir ediciones

La biblioteca actual contiene únicamente RVR1909. Cada nueva Biblia debe registrarse y verificarse por edición, no solo por idioma: titular o fuente, licencia del texto y de cualquier dato lingüístico, permiso de redistribución offline, atribución requerida y fecha de revisión. La licencia del código o del repositorio que distribuye un archivo no necesariamente cubre los derechos de la traducción bíblica que contiene.

Como fuentes iniciales para evaluar los originales, [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb) indica que el texto Westminster Leningrad Codex es de dominio público y que sus datos de lemas y morfología usan CC BY 4.0; [SBL Greek New Testament](https://github.com/Faithlife/SBLGNT) indica licencia CC BY 4.0. Aún no están incorporados en la app: antes hay que preparar su formato, atribución y cobertura de versificación. El repositorio [thiagobodruk/bible](https://github.com/thiagobodruk/bible) advierte que las traducciones listadas son propiedad de sus respectivos titulares; su licencia de software no se toma como autorización general para redistribuir esos textos.
