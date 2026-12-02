import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileSql } from '../server/postgres.js';
import { checkStorage, putPhoto, getPhoto, deletePhoto } from '../server/storage.js';
test('PostgreSQL traduce marcadores, fecha, SQL de búsqueda y RETURNING',()=>{
 assert.deepEqual(compileSql('INSERT INTO items(name, internal_code) VALUES (:name,:internal_code)',[{name:'Beam',internal_code:'ILU-01'}],'run'),{text:'INSERT INTO items(name, internal_code) VALUES ($1,$2) RETURNING id',values:['Beam','ILU-01']});
 assert.deepEqual(compileSql("SELECT * FROM items WHERE name LIKE ? ESCAPE '\\' AND internal_code = ?",['%beam%','X']),{text:"SELECT * FROM items WHERE name ILIKE $1 ESCAPE '\\' AND lower(internal_code) = lower($2)",values:['%beam%','X']});
 assert.equal(compileSql("UPDATE users SET last_login_at=datetime('now') WHERE id=?",[1]).text,'UPDATE users SET last_login_at=CURRENT_TIMESTAMP WHERE id=$1');
 assert.match(compileSql("SELECT * FROM audit_log WHERE json_extract(details, '$.item_id') = ?",[4]).text,/\(\(details->>'item_id'\)::bigint\) = \$1/);
 assert.match(compileSql('INSERT INTO counters(key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1',['x'],'run').text,/counters\.value \+ 1$/);
 assert.equal(compileSql('UPDATE categories SET name=?, color=? WHERE id=?',['Beam','#ffffff',1]).text,'UPDATE categories SET name=$1, color=$2 WHERE id=$3');
 assert.throws(()=>compileSql('SELECT ?',[]));
 assert.deepEqual(compileSql("SELECT '?' AS example, ? AS value",['hi']).values,['hi']);
});
test('Storage usa bucket privado, clave solo backend y operaciones correctas (HTTP simulado)',async()=>{
 const cfg={supabaseUrl:'https://example.supabase.co',supabaseKey:'sb_secret_test',storageBucket:'stagehub-photos'}; const original=globalThis.fetch,log=[];const img=Buffer.from('image-data');
 globalThis.fetch=async(url,opts)=>{log.push({url,...opts});if(url.includes('/bucket/'))return Response.json({public:false});if(url.includes('/authenticated/'))return new Response(img);return Response.json({ok:true});};
 try{await checkStorage(cfg);await putPhoto(cfg,'abc.png',img);assert.deepEqual(await getPhoto(cfg,'abc.png'),img);await deletePhoto(cfg,'abc.png');assert.equal(log[1].method,'POST');assert.equal(log[1].headers.apikey,'sb_secret_test');assert.equal(log[1].headers.Authorization,undefined);assert.equal(log[3].method,'DELETE');assert.deepEqual(JSON.parse(log[3].body),{prefixes:['abc.png']});}finally{globalThis.fetch=original;}
});

test('SQL de boletas protege AUTHORIZATION en esquema, INSERT y UPDATE', async()=>{
 const {readFileSync}=await import('node:fs');
 const {expenseInsertColumns,expenseUpdateColumns,expenseFields}=await import('../server/routes/finance.js');
 for(const schema of ['../supabase/migrations/202611250001_stagehub_schema.sql','../server/migrations/010_finance.sql']){
  const sql=readFileSync(new URL(schema,import.meta.url),'utf8');
  assert.match(sql,/\boperation TEXT, "authorization" TEXT, payment TEXT/);
  assert.doesNotMatch(sql,/,\s*authorization\s+TEXT/i);
 }
 const fields=expenseFields({merchant:'Test',document_type:'voucher',purchase_date:'2026-11-27',amount:1000,category:'Peajes',authorization:'000123'});
 const values=Object.values(fields);
 assert.deepEqual(expenseInsertColumns.split(',').map(x=>x.slice(1,-1)),Object.keys(fields));
 const insert=compileSql(`INSERT INTO expenses(${expenseInsertColumns}) VALUES (${values.map(()=>'?').join(',')})`,values,'run');
 assert.match(insert.text,/"authorization"/);assert.match(insert.text,/RETURNING id$/);assert.equal(insert.values[5],'000123');
 const update=compileSql(`UPDATE expenses SET ${expenseUpdateColumns} WHERE id=?`,[...values,1],'run');
 assert.match(update.text,/"authorization"=\$6/);assert.equal(update.values[5],'000123');
});
test('Migración PG informa línea y SQLSTATE sin publicar datos y solicita rollback',async()=>{
 const {migratePostgres}=await import('../server/postgres.js');
 const {readFileSync}=await import('node:fs');
 const file=new URL('../supabase/migrations/202611250001_stagehub_schema.sql',import.meta.url);
 const sql=readFileSync(file,'utf8');const before=sql.split('"authorization"')[0];const position=Array.from(before).length+1;
 const calls=[];const db={async exec(s){calls.push(s);if(s!=='ROLLBACK')throw Object.assign(new Error('secret-password'),{code:'42601',position});}};
 await assert.rejects(migratePostgres(db,{postgresSchema:file}),err=>{
  assert.equal(err.code,'42601');assert.equal(err.startupContext,`Migración PostgreSQL: 42601 (error de sintaxis), línea ${before.split('\n').length}`);assert.doesNotMatch(err.message,/secret-password/);return true;
 });assert.deepEqual(calls,[sql,'ROLLBACK']);
});
