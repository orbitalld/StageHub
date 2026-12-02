# StageHub 0.4.7 — Identidad visual e icono de aplicación

Sustituye la S por el emblema de StageHub junto al wordmark original adaptado al tema oscuro (inicio de sesión, menú lateral y barra móvil). Añade manifest de aplicación web, favicon, apple-touch-icon y recursos de iconos Android de 192/512 px, incluido un icono maskable con margen de seguridad. Los PNG de marca son públicos y no contienen datos privados. No se almacena información de inventario sin conexión ni se añade una caché de sesiones. No cambia el backend, la base de datos, los permisos ni la configuración de Supabase.

Después de desplegar el proyecto, recarga StageHub. En Android/Chrome, abre el menú y elige Añadir a pantalla de inicio o Instalar aplicación, según la versión. En iPhone/Safari, abre Compartir y Añadir a pantalla de inicio. Si ya tenías el acceso directo, elimínalo y vuelve a crearlo para que el dispositivo recoja el icono nuevo. La disponibilidad del menú y el refresco del icono dependen del navegador. La aplicación necesita Internet y no ofrece modo offline.

# StageHub 0.4.6 — Copiar información de equipos

Sustituye el botón Duplicar por una ficha de texto copiable desde el inventario y el detalle, disponible para todos los usuarios con acceso de lectura. Consulta datos actuales, incluye notas por unidad o por cantidad y permite copiar manualmente si el navegador bloquea el portapapeles. No cambia datos, permisos ni configuración. El endpoint antiguo de duplicación se conserva para compatibilidad. Actualiza los archivos en GitHub y despliega en Render.

# StageHub 0.4.5 — Permisos y papelera de empresas

**Lee primero [ACTUALIZACION_045.md](docs/ACTUALIZACION_045.md)**. Cambios de rol sin cerrar sesiones activas, jerarquía de permisos por empresa y eliminación reversible de empresas. La migración es aditiva y automática.

# StageHub 0.4.4 — Corrección visual

Corrige los nodos opcionales nulos que se convertían en texto en el dashboard y Empresas. Oculta RUT, contacto y observaciones vacíos. No cambia la base de datos, el backend ni los permisos. Actualiza los archivos de GitHub y despliega en Render; se renovaron las versiones de los recursos del frontend.

# StageHub 0.4.3 — Accesos por empresa

**Lee primero [ACTUALIZACION_043.md](docs/ACTUALIZACION_043.md)**. Esta versión sustituye el acceso global de usuarios y administradores por membresías explícitas. Solo Master conserva acceso global. Las siguientes secciones describen versiones históricas.

# Actualización v0.3.0 — Empresas

Para actualizar un despliegue existente, sigue [la guía de empresas](docs/ACTUALIZACION_EMPRESAS.md). Conserva las variables de entorno. La migración de datos se aplica al iniciar el servidor.

# StageHub 0.2 — Supabase + Render

Migración de toda la aplicación **Fase 1** a PostgreSQL y Supabase Storage, con modo SQLite local conservado para desarrollo. La interfaz y los endpoints existentes se mantienen. Incluye autenticación propia (no Supabase Auth), sesiones persistentes, roles, categorías, inventario, numeración individual, stock por cantidad, fotos, historial y panel de control. La gestión de eventos/reservas de Fase 2 aún no existía en el código original; esta migración no la implementa.

## Despliegue en 3 partes

### 1. Supabase

1. Abre tu proyecto Supabase. En **Connect**, elige **Session pooler** (puerto 5432) y copia la URI PostgreSQL. Sustituye `[YOUR-PASSWORD]` por la contraseña de la base (no tu contraseña de inicio de sesión Supabase). Codifica los caracteres especiales de la contraseña para una URI, por ejemplo `@` → `%40`, `#` → `%23`, `%` → `%25`. No compartas esa URI.
2. En **Connect** o **Settings → API Keys**, copia la URL del proyecto (`https://...supabase.co`) y una **Secret key** `sb_secret_...`. El código acepta también la clave antigua service_role mediante `SUPABASE_SERVICE_ROLE_KEY`; se recomienda la nueva secret key. No uses la publishable/anon key. No subas estos secretos a GitHub.
3. En **Database Settings / SSL Configuration**, descarga el certificado CA. Abre el archivo con un editor de texto y copia el contenido PEM completo para `SUPABASE_DB_CA`. La conexión verifica TLS; no desactives la validación.
4. En **Storage**, crea un bucket `stagehub-photos`, **privado** (Public bucket desactivado). Puedes limitar a 6 MB y los tipos `image/jpeg`, `image/png`, `image/webp`. No crees políticas públicas. El backend comprueba el bucket al arrancar.
5. No hace falta crear tablas manualmente: el servidor ejecuta `supabase/migrations/202611250001_stagehub_schema.sql` al arrancar. Si quieres anticipar este paso, pega el contenido en SQL Editor y pulsa Run. Es idempotente y crea el esquema `stagehub`, separado de `public`. No expongas el esquema en Data API.

### 2. GitHub

Extrae el ZIP. Abre la carpeta `stagehub` y sube **su contenido** (no el ZIP ni la carpeta contenedora) a la raíz del repositorio privado. Deben verse `package.json`, `render.yaml`, `server/`, `public/`, `supabase/`, `scripts/` y `tests/`. No subas `.env`, `data`, ni credenciales. Incluye `.gitignore` y `.env.example` si puedes. Puedes usar GitHub Desktop o la opción Add file → Upload files. Confirma los cambios en la rama `main`.

### 3. Render

1. Crea un **Web Service** en https://dashboard.render.com/ y conecta tu repositorio GitHub privado. Autoriza Render solo para el repositorio que corresponda.
2. Nombre `stagehub`, rama `main`, runtime Node, Root Directory vacío, Build Command `npm install`, Start Command `npm start`, Instance Type Free. Si es posible elige la región más cercana al proyecto Supabase. Health Check Path `/healthz`.
3. Añade las variables de entorno **en Render** (no en GitHub):

| Variable | Valor |
|---|---|
| `NODE_VERSION` | `22.16.0` |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | URI Session pooler completa, puerto 5432 |
| `SUPABASE_URL` | URL HTTPS del proyecto |
| `SUPABASE_SECRET_KEY` | Clave `sb_secret_...` |
| `SUPABASE_DB_CA` | Certificado CA PEM completo |
| `SUPABASE_STORAGE_BUCKET` | `stagehub-photos` |
| `ADMIN_USERNAME` | `admin` o el usuario que elijas |
| `ADMIN_NAME` | `Administrador` |
| `ADMIN_PASSWORD` | Contraseña propia fuerte, mínimo 8 caracteres, preferiblemente 16 o más |
| `SECURE_COOKIES` | `1` |

No configures `PORT` (Render lo asigna). También se incluye `render.yaml` para desplegar como Blueprint; usa solo un método de despliegue, manual o Blueprint.

4. Pulsa Deploy Web Service. Revisa los logs. Si arranca, debe aparecer `Datos: Supabase PostgreSQL + Storage`. La primera ejecución crea el catálogo y la cuenta inicial desde las variables. No se habilita una creación pública de administrador. Los arranques posteriores no modifican la contraseña existente.
5. Entra a la URL `https://<tu-servicio>.onrender.com` y autentícate con el usuario/contraseña que configuraste. Comprueba que puedes agregar una referencia de inventario, unidades y una fotografía. En Supabase SQL Editor puedes ejecutar `SELECT id,name,internal_code FROM stagehub.items;`. La foto debe estar en Storage. Reinicia el servicio y comprueba que todo sigue allí.
6. Después del primer acceso y de confirmar que el usuario existe, puedes retirar `ADMIN_PASSWORD` de Render (no es necesaria para siguientes arranques) y cambiar tu contraseña desde la interfaz. Mantén el resto de variables.

## Si ya tienes datos en SQLite

El ZIP de código original no traía una base de datos real. Si tienes una base usada en tu PC, **no despliegues Render todavía**: importa antes en un esquema nuevo vacío. Haz una copia de tu carpeta `data` con `stagehub.db` y `uploads/` mientras el servidor original esté detenido. No ejecutes la importación contra una base que ya contiene registros.

En el PC con Node 22.13+ abre una terminal en esta carpeta, ejecuta `npm install`, copia `.env.example` a `.env` (solo local) y completa las variables de Supabase. Usa el certificado PEM entre comillas dobles y saltos `\n` si tu editor lo requiere. Ejecuta:

```powershell
npm run import-sqlite -- "C:\ruta\a\copia-de-data"
```

Importa categorías, usuarios (con hashes de contraseña), inventario, unidades, historial, contadores, snapshots y fotos referenciadas. No importa sesiones; se vuelve a iniciar sesión. El script se niega a sobrescribir tablas con datos. Si falla durante la subida de imágenes, revisa el bucket antes de repetir; algunas fotos pueden haber quedado subidas. Usa los usuarios anteriores al entrar a Render.

## Desarrollo local y administración

Instala Node.js 22.13+, abre una terminal en el proyecto y ejecuta `npm install` y `npm start`. Sin `DATABASE_URL` funciona con SQLite local (`http://localhost:3000`); con una `.env` configurada, usa Supabase. En Render el modo local está bloqueado para evitar perder información en un disco efímero.

Para crear otros usuarios ejecuta desde tu PC con `.env` configurada:

```powershell
npm run create-user -- bodega1 "Encargado de bodega" bodega
```

Roles efectivos desde v0.4: `master`, `admin`, `user`. La administración web está disponible para Master. Los aliases CLI históricos bodega, supervisor, tecnico y consulta siguen admitidos. No pases contraseñas en argumentos de terminal. El comando solicita la contraseña; no la guarda en código.

## Respaldos

- Local SQLite: conserva la copia diaria automática y `npm run backup`.
- Supabase: no se escribe un respaldo automático en el disco temporal de Render. Ejecuta `npm run backup` desde tu PC con `.env` configurada: exporta tablas a JSON y fotos referenciadas a `data/backups/supabase-...`. Guarda la carpeta fuera del repositorio: contiene hashes de contraseñas e información interna. El exportador no incluye sesiones ni objetos no asociados a equipos. El archivo `COMPLETO.txt` confirma que finalizó. Es un exportador lógico, no un restaurador automático. Para una restauración completa usa las herramientas PostgreSQL (por ejemplo `pg_dump`/`pg_restore` con esquema `stagehub`) y un respaldo separado de Storage. Revisa los límites/retención de tu plan de Supabase.

## Verificación y diagnóstico

- `npm test`: 22 pruebas de regresión de la aplicación en SQLite y 2 pruebas nuevas de traducción SQL/Storage simulado (24 aprobadas en el entorno de preparación). No prueban PostgreSQL remoto ni Storage real.
- `npm run smoke -- https://TU-SERVICIO.onrender.com`: prueba contra un despliegue real con `ADMIN_USERNAME` y `ADMIN_PASSWORD` en el entorno local. Crea y elimina un equipo de prueba, hace login, carga una foto, cambia estado de una unidad, consulta historial y panel. Quedará un registro de auditoría de la prueba. Si falla antes de asociar la foto, puede quedar un archivo sin referencia. No ejecutar contra un servidor que no administras.
- `28P01`: revisa usuario y contraseña de la URI. En Session pooler el usuario suele incluir la referencia del proyecto.
- `ENETUNREACH`: verifica Session pooler IPv4 (5432), no conexión directa IPv6 si tu host no la soporta.
- Error de certificado: revisa el PEM y la URL; no desactives TLS.
- Error de bucket: comprueba nombre, clave secreta, proyecto y que el bucket sea privado.
- Si el primer acceso demora, Render Free puede suspender servicios inactivos. No hay garantía de disponibilidad continua.

## Alcance y validación de esta entrega

Se convirtió la capa de datos a operaciones asíncronas, con transacciones, control de concurrencia, parámetros PostgreSQL, esquema privado, almacenamiento remoto y arranque seguro. Se conserva SQLite para pruebas y desarrollo. La aplicación usa una conexión de PostgreSQL a la vez y serializa operaciones de base de datos para preservar las garantías del sistema original; apropiado como punto de partida para un inventario pequeño, no como arquitectura de alta concurrencia.

No fue posible instalar `pg` ni conectar a PostgreSQL/Supabase real en el entorno de preparación (sin acceso a la red de paquetes ni credenciales). Render instalará `pg` durante la compilación; no se incluye `package-lock.json` generado. La validación contra el servicio real es necesaria antes de cargar datos productivos. El documento `docs/ARQUITECTURA.md` conserva el diseño original de fases futuras.

Documentación oficial:
- https://supabase.com/docs/guides/database/connecting-to-postgres
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/storage/quickstart
- https://render.com/docs/web-services
- https://render.com/docs/free


## v0.4 — Empresas en inicio, registro y administración

Consulta [la guía de actualización](docs/ACTUALIZACION_USUARIOS.md). Las cuentas anteriores mantienen sus contraseñas. El anterior administrador pasa a Master. El registro público crea solicitudes pendientes, nunca concede acceso por sí mismo. La verificación automática de correo es opcional mediante Resend; sin ella, el Master debe verificar el correo manualmente antes de aprobar.

## Actualización v0.4.1

Consulta [Administración de cuentas](docs/ACTUALIZACION_041.md): eliminación, revocación de sesiones y edición de nombres.

## Actualización v0.4.2 — Logos de empresas

- El Master puede agregar, reemplazar o quitar el logo desde las tarjetas del panel principal o de Empresas.
- Todos los usuarios autorizados pueden visualizar los logos; Usuario y Administrador no pueden modificarlos (validación también en el servidor).
- Formatos JPG, PNG y WebP, máximo 2 MiB. Las imágenes se guardan sin convertir para conservar la transparencia. Los logos se guardan en el bucket privado existente de Supabase, con nombres separados de las fotografías de inventario.
- La migración agrega la columna opcional `companies.logo` sin modificar los registros previos. Las empresas sin logo conservan el icono predeterminado. No se requieren nuevas variables de entorno.
- Antes de actualizar, respalda la base de datos y el almacenamiento. Sube los archivos del proyecto a GitHub y despliega en Render. El respaldo y la importación SQLite incluyen los logos.
- Validación: 34 pruebas locales aprobadas, incluida la migración y los permisos de logos. No se ha probado el despliegue en la instancia real de Supabase ni en un teléfono físico.

## v0.4.8 — Administración del sistema y actualizaciones

Instala esta versión una última vez desde GitHub/Render como las anteriores. El panel **Administración del sistema** es exclusivo del Master global (la API valida el rol actual en cada solicitud). No requiere migraciones nuevas ni modifica inventario, permisos o datos de Supabase.

### Configuración de Render (una sola vez)

1. En https://dashboard.render.com/ entra a Account Settings → API Keys. Crea una clave dedicada a StageHub. Si puedes seleccionar permisos, concede únicamente Deployment information / Run deployments (Run) y restringe el workspace al que pertenece StageHub; no concedas acceso a secretos, bases de datos u otros recursos. Consulta https://render.com/docs/api-keys.
2. En el servicio StageHub → Environment agrega `RENDER_API_KEY` con esa clave. Render ya proporciona `RENDER_SERVICE_ID`, `RENDER_GIT_REPO_SLUG`, `RENDER_GIT_BRANCH` y `RENDER_GIT_COMMIT`. Si ejecutas fuera de Render, configura explícitamente el ID del servicio, repositorio y rama; no confundas el ID `srv-...` con el ID de una instancia.
3. Si el repositorio GitHub es privado, crea un fine-grained personal access token en https://github.com/settings/personal-access-tokens/new. Selecciona solo `orbitalld/StageHub` y permiso Repository permissions → Contents → Read-only. Metadata de lectura es automático. Configura vencimiento y agrega el token a Render como `GITHUB_READ_TOKEN`. Para un repositorio público puede omitirse, sujeto a límites de GitHub. No concedas acceso de escritura.
4. Guarda los cambios y despliega la v0.4.8. No guardes las claves en GitHub ni en archivos del frontend. No necesitas Deploy Hook.
5. Para controlar todas las actualizaciones manualmente, desactiva Auto-Deploy en la configuración de Render si así lo deseas. El panel no cambia esa configuración por sí mismo.

### Uso

- El indicador en el menú de escritorio y encabezado móvil muestra la versión instalada (package.json del servidor) y la última versión publicada (package.json del commit de la rama GitHub). Compara números numéricamente; 0.4.10 es posterior a 0.4.8. Se consulta al abrir la app y cada 5 minutos mientras esté visible. Aumenta el campo `version` de package.json en cada nueva versión. Los commits diferentes con el mismo número se muestran en el panel Master.
- El panel Master muestra el commit instalado, el último de GitHub, estado real reportado por Render, últimos 20 despliegues y últimas 30 entradas de auditoría de despliegues desde StageHub. Actualiza el estado automáticamente mientras el panel esté abierto y visible, o con el botón manual (consulta de versión cacheada durante al menos 15 segundos y normalmente 5 minutos).
- Desplegar último commit, o limpiar caché y desplegar, solicita un nuevo deploy en la rama conectada al servicio Render. El servidor pide confirmación y rechaza solicitudes con un despliegue activo o una solicitud reciente (60 segundos). Los errores externos no muestran claves ni cuerpos privados de respuesta. La aceptación de la solicitud no significa que el deploy haya concluido.
- Rollback permite elegir un deploy anterior marcado `deactivated`. Render decide si conserva su artefacto de compilación. Un rollback puede recuperar variables de entorno anteriores, eliminar este panel si se vuelve a una versión vieja y no desactiva autodeploys cuando se ejecuta mediante API. No revierte la base de datos de Supabase, por lo que hay que respaldar y confirmar compatibilidad de esquema antes de ejecutarlo. Consulta https://render.com/docs/rollbacks. Si StageHub no arranca, utiliza el panel de Render como vía de emergencia.
- El registro de auditoría conserva el actor y la solicitud antes de contactar Render; si la respuesta no se confirma, consulta el estado antes de volver a ejecutar. No identifica quién realizó despliegues desde otras plataformas.
- Si las integraciones no están configuradas, se muestra un aviso, pero el inventario y los usuarios siguen funcionando. Las claves solo se usan desde el servidor, con destinos fijos y sin seguir redirecciones. Los usuarios normales solo reciben información mínima de versión, no historial ni detalles de integración.

Pruebas locales: `npm test`. La integración con GitHub/Render se prueba mediante respuestas HTTP simuladas; valida las claves, el estado y los despliegues reales en tu instancia. No se requiere prueba destructiva de rollback en producción para comprobar la configuración inicial.

## v0.5.0 — Gestión de eventos

Consulta [la guía completa de actualización y operación](docs/ACTUALIZACION-0.5.0.md). Incluye reservas por intervalo, stock disponible, calendario, solicitudes entre empresas, checklist, devolución y mantenimiento, exportación XLSX/texto/PDF por impresión, permisos delegados y papelera de eventos. Conserva el esquema existente y agrega tablas automáticamente. Lee las limitaciones y respalda antes de actualizar.

## v0.5.1 — Selección múltiple de equipos en eventos

Selector por empresa, categoría y tipo, con selección acumulada, cantidades editables y guardado general transaccional. Véase [actualización v0.5.1](docs/ACTUALIZACION-0.5.1.md). No requiere migración nueva.

## v0.5.2 — Estabilidad visual

Corrección centralizada de valores nulos y actualización de pantallas sin recarga completa al guardar. Conserva el desplazamiento y el contexto en Eventos, evita respuestas obsoletas y mantiene el contenido mientras se actualiza. Véase [actualización v0.5.2](docs/ACTUALIZACION-0.5.2.md). No requiere migración ni variables nuevas.

## v0.5.3 — Selector móvil y ficha técnica

Selector táctil ampliado y ficha técnica agrupada por categoría, con exportación Word, PDF mediante impresión y texto. Véase [guía v0.5.3](docs/ACTUALIZACION-0.5.3.md). Sin migraciones ni variables nuevas.

## v0.5.4 — Rendimiento

Compresión de estáticos GZIP/Brotli, caché versionada, carga modular, imágenes diferidas, menos consultas de empresas e índices aditivos. Véase [guía v0.5.4](docs/ACTUALIZACION-0.5.4.md). Sin variables nuevas. 67 pruebas locales aprobadas; producción PostgreSQL pendiente de validar.

## v0.5.6 — Gastos y boletas
Consulta [la guía del módulo financiero](docs/FINANCE-0.5.6.md) antes de desplegar.

### 0.5.7 — Rendiciones compartidas
Ver [guía de rendiciones](docs/RENDICIONES-0.5.7.md).

### 0.5.8 — Corrección de arranque PostgreSQL
Se protege el identificador reservado `"authorization"` en el esquema y en las consultas de boletas. El nombre del campo de la API se conserva. No es necesario reiniciar ni vaciar la base de datos. Ver [guía de actualización](docs/HOTFIX-0.5.8.md).
