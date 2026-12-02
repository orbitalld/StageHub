# StageHub 0.5.8 — Hotfix PostgreSQL

El esquema anterior declaraba `authorization TEXT` sin comillas. PostgreSQL reserva esa palabra, por lo que la migración de Finance podía fallar con SQLSTATE 42601 al arrancar. SQLite no detectaba el error.

- Se declara `"authorization" TEXT` en ambos esquemas y se citan los identificadores de INSERT y UPDATE de gastos y de la herramienta de importación. No se cambia el nombre lógico del campo ni se borra información.
- La migración PostgreSQL sigue siendo aditiva, idempotente y transaccional; si falla, solicita rollback y muestra SQLSTATE y línea del archivo cuando el motor entrega la posición, sin incluir la consulta ni valores.
- Actualizar el repositorio con este ZIP, preservar `.git` y las variables de entorno, y desplegar el último commit en Render. No ejecutar DROP, TRUNCATE ni SQL manual. Se recomienda contar con respaldo.
- Mantener los comandos `npm install --omit=dev` y `npm start`.
- Verificar que se inicie la versión 0.5.8 y responda `/healthz`. Probar crear una rendición, registrar y editar una boleta con código de autorización.

Validación: 74 pruebas locales (SQLite, SQL generado y simulación de errores de migración). No se ha ejecutado contra una instancia PostgreSQL real ni se ha probado el OCR en un teléfono. La corrección resuelve la incompatibilidad concreta localizada en el SQL; confirmar el arranque real en Render. Si falla, enviar el nuevo mensaje de inicio sin credenciales.
