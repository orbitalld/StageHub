# StageHub 0.5.9 — Monitor de despliegues

Base: 0.5.8 (hotfix PostgreSQL). No se alteran esquema, migraciones, inventarios ni finanzas. No hay dependencias adicionales.

## Uso

Master global → Administración del sistema → Monitor de despliegues. El monitor sigue el último despliegue activo (o el último del historial). Pasa el cursor, enfoca con Tab o toca un segmento. Ver detalle y registros en el historial selecciona un despliegue anterior; Seguir último despliegue vuelve al seguimiento automático. La vista consulta el estado cada 15 segundos mientras está visible y limita las consultas de detalle a una por despliegue cada 10 segundos en el servidor.

La API oficial de Render informa estados generales, no porcentajes ni subetapas exactas. La preparación previa es opcional. Los detalles internos de Git, npm, arranque y comprobación de salud solo pueden inferirse de los registros disponibles. El monitor muestra el último registro recibido del intervalo y no afirma que ese sea el proceso actual exacto. Se muestran indicios de diagnóstico para PostgreSQL, Node.js, DNS, memoria y health checks. Los logs se filtran por severidad o texto; el informe completo puede copiarse o descargarse en TXT.

## Configuración y límites

Se conservan `RENDER_API_KEY`, `RENDER_SERVICE_ID` y `GITHUB_READ_TOKEN`. No se requiere otra variable; se descubre el workspace con GET /v1/services/{serviceId}. La clave debe permitir consultar el servicio, los despliegues y los logs; si Render devuelve 403 o no retiene registros, se conserva el estado general. El enlace al Dashboard permite consulta directa.

Los logs se consultan con GET /v1/logs filtrados al servicio configurado, intervalo del despliegue, tipos build/app, hasta 100 registros por consulta. Pueden pertenecer a otras instancias durante ese intervalo: el diagnóstico basado en logs es un indicio, no prueba de causalidad. Si hay más registros se indica expresamente. No se usa streaming; el seguimiento es por consultas periódicas. Las líneas se redactan en el backend antes de enviarlas, ocultando credenciales conocidas y patrones frecuentes. Revisa los informes antes de compartirlos; no se garantiza anonimización completa. Solo el Master global puede leerlos. Si la aplicación no responde, usa Render Dashboard directamente.

Referencias: https://api-docs.render.com/reference/retrieve-deploy ; https://api-docs.render.com/reference/list-logs ; https://api-docs.render.com/reference/retrieve-service

## Validación

Pruebas locales Node.js 22.16.0: acceso Master, consultas acotadas, enmascaramiento, caché, fallos de permisos, mapeo de etapas, interacción DOM simulada y regresiones. API Render simulada, sin credenciales reales. Pendiente verificar registros y apariencia desde Render/Safari real. No es una prueba de rendimiento de producción.
