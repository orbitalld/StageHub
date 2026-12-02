import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {gunzipSync,brotliDecompressSync} from 'node:zlib';
import {createApp} from '../server/app.js';
import {buildConfig} from '../server/config.js';

test('compresión negociada, ETag por variante, caché pública versionada y API privada',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stagehub-perf-'));let app;
 try{
  app=await createApp(buildConfig({dataDir:dir,databaseUrl:'',port:0}));
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${app.server.address().port}`;
  const request=(url,headers={},method='GET')=>new Promise((resolve,reject)=>{const req=http.request(base+url,{headers,method},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));});req.on('error',reject);req.end();});
  const url='/css/app.css?v=0.5.7';
  const raw=await request(url,{'Accept-Encoding':'identity'});
  const gz=await request(url,{'Accept-Encoding':'gzip'});
  const br=await request(url,{'Accept-Encoding':'gzip;q=0.5, br;q=1'});
  assert.equal(raw.status,200);assert.equal(gz.headers['content-encoding'],'gzip');assert.equal(br.headers['content-encoding'],'br');
  assert.deepEqual(gunzipSync(gz.body),raw.body);assert.deepEqual(brotliDecompressSync(br.body),raw.body);
  assert.ok(gz.body.length<raw.body.length);assert.ok(br.body.length<raw.body.length);
  assert.equal(gz.headers.vary,'Accept-Encoding');assert.notEqual(gz.headers.etag,raw.headers.etag);
  assert.match(gz.headers['cache-control'],/public, max-age=/);
  assert.equal((await request(url,{'Accept-Encoding':'gzip','If-None-Match':gz.headers.etag})).status,304);
  assert.equal((await request(url,{'Accept-Encoding':'gzip;q=0, br;q=0'})).headers['content-encoding'],undefined);
  assert.equal((await request(url,{'Accept-Encoding':'gzip'},'HEAD')).body.length,0);
  assert.equal((await request('/')).headers['cache-control'],'no-cache');
  assert.equal((await request('/api/items',{'Accept-Encoding':'gzip'})).headers['cache-control'],'no-store');
  assert.equal((await request('/uploads/'+'a'.repeat(32)+'.jpg')).status,401);
 }finally{if(app)await app.close();fs.rmSync(dir,{recursive:true,force:true});}
});

test('la entrada inicial carga módulos de páginas bajo demanda',()=>{
 const source=fs.readFileSync(new URL('../public/js/main.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/^import .*from '\.\/pages\//m);
 assert.match(source,/lazy\(\(\) => import\('\.\/pages\/events\.js/);
 const members=fs.readFileSync(new URL('../public/js/pages/members.js',import.meta.url),'utf8');
 assert.doesNotMatch(members,/^import .*from '\.\/events\.js/m);
});
