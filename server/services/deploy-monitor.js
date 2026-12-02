// Logs del servicio dentro del intervalo de un deploy, no una atribución exacta al commit.
// Nunca devolver la respuesta cruda del proveedor ni credenciales de configuración.
export function logRedactor(cfg={}) {
  const values = Object.entries({...process.env, ...cfg}).filter(([k,v])=>/key|token|password|secret|databaseurl|database_url|databaseca|db_ca|credential/i.test(k)&&typeof v==='string'&&v.length>=4).flatMap(([,v])=>[v,encodeURIComponent(v)]);
  // La contraseña dentro de DATABASE_URL también puede aparecer separada en un log.
  for (const v of [cfg.databaseUrl,process.env.DATABASE_URL]) {try {const u=new URL(v);if(u.password)values.push(u.password,decodeURIComponent(u.password));}catch{}}
  const secrets=[...new Set(values)].filter(v=>v.length>=4).sort((a,b)=>b.length-a.length);
  return v=>{
    let s=typeof v==='string'?v:'';
    for(const secret of secrets)s=s.split(secret).join('[oculto]');
    return s.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').replace(/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|https?):\/\/[^\s/@]+:[^\s/@]+@/gi,'[URL con credenciales oculta]@')
      .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi,'Bearer [oculto]')
      .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|rnd_[A-Za-z0-9_]+|sb_secret_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/g,'[oculto]')
      .replace(/(["']?[\w.-]*(?:password|passwd|secret|token|api[_-]?key|authorization|credential|database_url)[\w.-]*["']?\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s,;}]+)/gi,'$1[oculto]')
      .replace(/-----BEGIN [^-]+-----[\s\S]*?-----END [^-]+-----/g,'[clave oculta]').slice(0,3000);
  };
}
const states={created:[0,'Solicitud creada'],queued:[0,'En cola'],build_in_progress:[1,'Compilando e instalando dependencias'],pre_deploy_in_progress:[2,'Preparación previa al despliegue'],update_in_progress:[3,'Actualizando servicio y verificando arranque'],live:[4,'Publicado y en línea'],deactivated:[4,'Despliegue anterior publicado'],build_failed:[1,'Falló la compilación'],pre_deploy_failed:[2,'Falló la preparación'],update_failed:[3,'Falló la actualización o el arranque'],canceled:[-1,'Cancelado'],cancelled:[-1,'Cancelado'],failed:[-1,'Falló el despliegue (etapa desconocida)']};
export function deployProgress(status){
  const [step,label]=Object.hasOwn(states,status)?states[status]:[-1,'Estado no reconocido'];
  const failed=String(status).includes('failed'), canceled=['canceled','cancelled'].includes(status), done=['live','deactivated'].includes(status);
  return {step,label,failed,canceled,done,stages:['Cola','Compilación','Preparación','Actualización y salud','Publicado'].map((name,i)=>({name,state:done?(i===2?'unconfirmed':'complete'):step<0?'unknown':i===step?(failed?'failed':'active'):i<step?(i===2?'unconfirmed':'complete'):'pending'}))};
}
export function normalizeLogs(payload,redact){
  if(!Array.isArray(payload?.logs))throw new Error('Formato de registros no reconocido');
  return payload.logs.slice(0,100).map(x=>{
    const labels=Array.isArray(x.labels)?Object.fromEntries(x.labels.map(l=>[l?.name,l?.value])):(x.labels||{});
    const message=redact(x.message??x.text??'');
    const level=String(labels.level??x.level??'').toLowerCase();
    const severity=/error|fatal|critical|panic/.test(level)||/\[inicio\]\s+[0-9A-Z]{5}\b|\b(?:error:|npm err!|npm error|exited with status [1-9]|exception|fatal)\b/i.test(message)?'error':/warn/.test(level)||/\bwarn(?:ing)?\b/i.test(message)?'warn':'info';
    return {timestamp:typeof x.timestamp==='string'&&Number.isFinite(Date.parse(x.timestamp))?x.timestamp:null,type:redact(labels.type??x.type??''),instance:redact(labels.instance??''),severity,message};
  }).filter(x=>x.message).sort((a,b)=>String(a.timestamp).localeCompare(String(b.timestamp)));
}
export function diagnose(status,logs=[],providerError=''){
  const p=deployProgress(status);
  // Las líneas corresponden al servicio y podrían pertenecer a otra instancia.
  if(!p.failed)return null;
  const text=[providerError,...logs.map(x=>x.message)].join('\n');
  const patterns=[[/\b42601\b/,'42601','Sintaxis SQL PostgreSQL','Revisa la consulta o migración SQL y las palabras reservadas.'],[/\b(42P01|42703)\b/i,'Esquema SQL','Tabla o columna inexistente','Revisa el orden de las migraciones y la compatibilidad del esquema.'],[/\b(28P01|28000)\b/i,'Autenticación SQL','Credenciales o acceso PostgreSQL','Comprueba la configuración de conexión, sin publicar las credenciales.'],[/\b(ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET)\b/i,'Conexión','Conexión o DNS','Comprueba el host, la red y la disponibilidad del servicio externo.'],[/\b(ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND)\b/,'Node.js','Módulo no encontrado','Comprueba dependencias, rutas y mayúsculas de nombres de archivo.'],[/\b(EADDRINUSE)\b/,'Puerto','Puerto ocupado','Comprueba el puerto y que solo se inicie un servidor.'],[/health check|healthcheck|no open ports/i,'Health check','Posible fallo de comprobación de salud','Comprueba PORT, escucha en 0.0.0.0 y la ruta de salud.'],[/heap out of memory|out of memory|oom killed/i,'Memoria','Posible falta de memoria','Revisa consumo de memoria y límites de la instancia.']];
  for(const [re,code,title,advice] of patterns)if(re.test(text))return {code,title,advice,source:re.test(providerError)?'mensaje de Render':'posible indicio en logs del servicio'};
  return {code:status,title:p.label,advice:'Consulta el mensaje de Render y los registros del intervalo. Si no están disponibles, abre el Dashboard de Render.',source:'estado confirmado por Render'};
}
