# Cota

Centro de mando local para productividad, conocimiento, finanzas y vida espiritual. Las aplicaciones se publican como archivos estáticos; Raíz se compila desde su proyecto React/Vite.

## Organización

- `index.html`: panel principal.
- `apps/productividad/`: pilares, proyectos, tareas y revisión semanal.
- `apps/finanzas/`: cuentas, movimientos, presupuestos y compromisos.
- `apps/notas/`: captura, notas, lecturas, reuniones y recursos.
- `apps/raiz/`: Raíz compilada, Biblia RVR1909 y cuaderno de estudio.
- `apps/raiz-source/`: código fuente React/Vite de Raíz.
- `apps/selah/`: diario local de oración y aprendizajes.
- `apps/fichas-estudio/`: cuaderno anterior, conservado para consultar y editar fichas ya guardadas.
- `shared/cota-core.js`: almacenamiento local compartido entre las apps de Cota.
- `manifest.webmanifest`, `service-worker.js`, `favicon.svg`: recursos PWA del panel.

Las páginas de `apps/` usan `index.html`; las rutas de navegación son cortas y coherentes, por ejemplo `apps/finanzas/`. Las rutas antiguas con nombres de archivo `.html` ya no se mantienen.

El inicio reúne un radar de tareas, compromisos, notas por ordenar y estudios en curso, además de captura rápida hacia la bandeja de notas. Las etiquetas y vínculos de proyecto permiten conectar notas, estudios, tareas y finanzas. Cada proyecto se organiza por contexto, alineación y plazo, resultado esperado y seguimiento; sus hitos se pueden planificar desde las vistas de tareas. Selah mantiene su bitácora espiritual local y separada de las demás aplicaciones.

Selah importa los respaldos existentes `bitacora-biblia` v1. Los respaldos nuevos son v2 e incluyen el archivo histórico de lecturas, promesas, Rhema y sus etiquetas anteriores.
Selah guarda los datos solo en el navegador; sus bibliotecas de interfaz todavía se cargan desde CDN, por lo que su funcionamiento completo sin conexión no está garantizado.

## Compilar Raíz

Desde `apps/raiz-source/`, ejecuta `npm install` una vez y luego `npm run build`. El proceso sincroniza `shared/cota-core.js` y genera la aplicación en `apps/raiz/`, que es la ruta enlazada desde el panel. El build reemplaza esa carpeta; no guardes archivos propios dentro de ella. `node_modules/` y la compilación intermedia se excluyen de Git.

Las finanzas incluyen filtros de movimientos por período, tipo, cuenta, categoría, proyecto, etiqueta, texto y fechas. Los pagos parciales se reflejan en el saldo pendiente; al completar un compromiso recurrente se crea su siguiente ocurrencia. El presupuesto para “Todos los meses” compara el gasto con los topes mensuales acumulados del período.

## Publicar en GitHub Pages

1. Sube estos archivos a la raíz de un repositorio de GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, selecciona `main` y la carpeta `/ (root)`.
3. Abre la URL que GitHub Pages muestra. La instalación y el modo sin conexión requieren HTTPS; GitHub Pages lo proporciona.

Las rutas de las apps se resuelven desde la raíz del sitio, así que también funcionan cuando se publica en una ruta como `usuario.github.io/nombre-del-repositorio/`.

El icono de pestaña está en `favicon.svg`. El manifiesto y el service worker cargan el panel, las aplicaciones estáticas y la entrada de Raíz; el service worker propio de Raíz precarga también el corpus bíblico. Los datos se guardan en el almacenamiento local de este navegador y no se sincronizan entre dispositivos.

Para preparar el uso sin conexión, abre primero el panel desde HTTPS o `localhost` mientras tengas conexión. Abre también Raíz en línea al menos una vez para que su service worker instale y precargue la Biblia. Selah usa recursos externos y no garantiza todas sus funciones offline.

## Respaldo entre dispositivos

Desde el panel, **Descargar respaldo completo** genera un único JSON con las colecciones locales de Productividad, Finanzas, Notas y estudios, Raíz y Selah. Guarda el archivo en tu Drive privado; en otro dispositivo, descárgalo y usa **Importar respaldo JSON** desde el panel. La importación valida el formato y reemplaza los datos locales de Cota de ese navegador; no combina cambios hechos en dos dispositivos. Descarga un respaldo del dispositivo de destino antes de importar si quieres conservar sus datos. El JSON no está cifrado y puede contener información personal: no lo compartas y mantenlo en una carpeta privada.

## Planificación y revisión

En un proyecto, los **objetivos clave** son resultados medibles: al crearlo puedes escribir uno por línea como `Capítulos estudiados | 5`. En la ficha usa **+ Añadir objetivo**, registra el avance con **+1** y edita el nombre, avance o meta cuando cambien. Al alcanzar la meta, el contador se detiene. Los **hitos** son acciones concretas para lograr esos resultados; puedes programar cada uno para un día desde la ficha o enviarlo a Hoy/Mañana. Desde la ficha también puedes editar los datos del proyecto sin perder sus objetivos, avances ni hitos. En **Proyectos** puedes filtrar por pilar y etiqueta a la vez; desde cada pilar de la vista **Anual**, **Ver proyectos** abre directamente los proyectos vinculados.

Las tareas distinguen **fecha de ejecución** (cuándo planeas trabajar) y **fecha límite** (cuándo debe estar terminada); ambas se editan desde la ficha de la tarea. Las tareas programadas para una fecha futura aparecen en Pendientes hasta que llegue su día. Las tareas abiertas se trasladan automáticamente a Hoy al pasar su fecha planificada, y las fechas límite vencidas quedan señaladas. También admiten repetición diaria o semanal; al completar una tarea recurrente, Cota crea la siguiente ocurrencia.

Los compromisos financieros sin pagar también aparecen como recordatorios en Pendientes y, por su fecha de vencimiento, en Hoy, Mañana y Semana. Desde el recordatorio se abre el compromiso exacto en Finanzas para registrar un pago o abono; al quedar pagado desaparece de las tareas y, si es recurrente, aparece su siguiente vencimiento.

La sección **Horizonte → Revisión semanal** muestra las tareas abiertas, los vencimientos y los avances de la semana para mantenerlas, reprogramarlas o descartarlas. La revisión semanal registra cuándo se completaron las tareas y los hitos.

## Privacidad de respaldos

Los respaldos `cota-respaldo-*.json` y `bitacora-biblia-*.json` se excluyen mediante `.gitignore`. No publiques esos archivos: pueden contener tus tareas, proyectos, oraciones y notas personales.
