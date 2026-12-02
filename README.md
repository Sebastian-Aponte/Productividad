# Cota

PWA estática de organización personal. No requiere dependencias ni un proceso de compilación.

## Publicar en GitHub Pages

1. Sube estos archivos a la raíz de un repositorio de GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, selecciona `main` y la carpeta `/ (root)`.
3. Abre la URL que GitHub Pages muestra. La instalación y el modo sin conexión requieren HTTPS; GitHub Pages lo proporciona.

Los recursos usan rutas relativas, así que también funcionan cuando el sitio se publica en una ruta como `usuario.github.io/nombre-del-repositorio/`.

El icono de pestaña está en `favicon.svg`. El manifiesto y el service worker permiten instalar la PWA y cargar la aplicación sin conexión después de la primera visita. Los datos se guardan en el almacenamiento local de cada navegador y no se sincronizan entre dispositivos.

## Privacidad de respaldos

Los respaldos `cota-respaldo-*.json` se excluyen mediante `.gitignore`. No publiques esos archivos: pueden contener tus tareas, proyectos y notas personales.
