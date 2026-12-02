// OCR is a suggestion, never an authentication check. Only labelled numbers are extracted.
const first=(s,re)=>s.match(re)?.[1]?.trim()||'';
export function parseReceipt(text){
 const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),s=lines.join('\n');
 const totals=lines.filter(l=>!/(sub\s*total|iva|neto|descuento|vuelto|propina)/i.test(l)).map(l=>l.match(/(?:^|\b)(?:TOTAL(?:\s+(?:VENTA|A PAGAR|PAGADO))?|MONTO\s+(?:TOTAL|VENTA))\s*[:=$ ]*([\d. ,]+)\s*$/i)).filter(Boolean);
 let amount='';for(const m of totals){const a=m[1].replace(/\s/g,'');if(/^\d{1,3}(?:[.,]\d{3})+$|^\d+$/.test(a)){const n=Number(a.replace(/[.,]/g,''));if(Number.isSafeInteger(n)&&n>0&&n<=1e9)amount=n;}}
 const d=s.match(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})\b/);let date='';if(d){const candidate=`${d[3].length===2?'20'+d[3]:d[3]}-${d[2].padStart(2,'0')}-${d[1].padStart(2,'0')}`;const x=new Date(candidate+'T00:00:00Z');if(Number.isFinite(+x)&&x.toISOString().slice(0,10)===candidate)date=candidate;}
 const t=s.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/);
 const merchant=lines.find(l=>/[A-Za-zÁÉÍÓÚÑáéíóúñ]{3}/.test(l)&&!/(boleta|voucher|transbank|rut|comprobante|copia|venta|factura|total|fecha|tarjeta)/i.test(l)&&l.length<=100)||'';
 return {merchant,rut:first(s,/\bR\.?\s*U\.?\s*T\.?\s*[: ]*([\d.]+\s*-\s*[\dKk])/i).replace(/\s/g,''),folio:first(s,/(?:\bFOLIO|BOLETA(?:\s+ELECTR[ÓO]NICA)?\s+(?:N[°ºO.]*)|FACTURA(?:\s+ELECTR[ÓO]NICA)?\s+(?:N[°ºO.]*))\s*[:# .]*([\d-]+)/i),operation:first(s,/(?:N(?:[°º.]|RO)*\s*(?:DE\s*)?)?OPERACI[ÓO]N\s*[:# .]*([\dA-Z-]{3,})/i),authorization:first(s,/(?:C[ÓO]D(?:IGO)?\.?\s*(?:DE\s*)?)?AUTORIZACI[ÓO]N\s*[:# .]*([\dA-Z-]{3,})/i),purchase_date:date,purchase_time:t?`${t[1]}:${t[2]}`:'',amount,document_type:/factura/i.test(s)?'factura':/boleta/i.test(s)?'boleta':/transbank|voucher|getnet|redcompra/i.test(s)?'voucher':'other',payment:/\bd[ée]bito\b/i.test(s)?'Débito':/\bcr[ée]dito\b/i.test(s)?'Crédito':/\befectivo\b/i.test(s)?'Efectivo':''};
}
let loader;
export async function recognizeReceipt(file,onProgress=()=>{}){
 if(!globalThis.Tesseract){loader??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/ocr/tesseract.min.js';script.onload=resolve;script.onerror=()=>{loader=null;script.remove();reject(new Error('OCR no disponible. Puedes registrar los datos manualmente.'));};document.head.append(script);});await loader;}
 let worker,timer,expired=false;
 const work=async()=>{worker=await globalThis.Tesseract.createWorker('spa',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false,logger:m=>{if(!expired)onProgress(m.status,m.progress);}});if(expired){await worker.terminate();return;}const r=await worker.recognize(file);return parseReceipt(r.data.text);};
 try{return await Promise.race([work(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('La lectura demoró demasiado. Introduce los datos manualmente o intenta otra foto.'));},120000);})]);}finally{clearTimeout(timer);if(worker)await worker.terminate();}
}
