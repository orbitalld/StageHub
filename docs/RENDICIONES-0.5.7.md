# Rendiciones compartidas (0.5.7)

En Gastos y boletas, selecciona una empresa y pulsa Nueva rendición. Define nombre, tipo libre (viáticos, peajes u otro), monto CLP y evento opcional. El propietario, Master o gestor financiero puede crear y cerrar rendiciones. Los miembros con permiso financiero submit pueden abrirlas y adjuntar sus propias boletas; la identidad se obtiene de la sesión, no del formulario. El autor del registro y la fecha de carga no certifican quién tomó físicamente la foto.

El saldo descuenta gastos pendientes, aprobados y reembolsados, sin contar rechazados. Si se supera el monto, se registra el gasto y se muestra el exceso. Los gestores consultan el total y desglose por autor, revisan comprobantes y exportan Excel. El trabajador ve el total común y sus propios comprobantes, no los de otros. Para cerrar, no deben quedar gastos pendientes. Un gestor puede reabrir. Los gastos independientes anteriores siguen disponibles; la lista mensual incluye ambos tipos sin duplicarlos en la base de datos.

La migración 011 de SQLite y el esquema PostgreSQL crean la tabla finance_funds y agregan dos columnas opcionales a expenses, sin modificar los registros anteriores. No se requieren variables nuevas. Respaldar antes del despliegue. Los permisos financieros siguen siendo por empresa, no por rendición. La verificación externa de comprobantes sigue siendo asistida; no implica certificación automática del emisor.

Validación: npm test en Node 22.16.0: 72/72 aprobadas en SQLite, incluyendo pruebas HTTP de rendiciones compartidas y compilación SQL. No probado con PostgreSQL remoto, OCR real ni navegador móvil.
