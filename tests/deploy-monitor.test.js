import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deployProgress,logRedactor,normalizeLogs,diagnose} from '../server/services/deploy-monitor.js';
test('progreso usa estados confirmados y no inventa preparación opcional ni éxito de cancelación',()=>{
 assert.equal(deployProgress('queued').step,0);assert.equal(deployProgress('build_in_progress').stages[1].state,'active');assert.equal(deployProgress('pre_deploy_failed').stages[2].state,'failed');assert.equal(deployProgress('update_in_progress').stages[2].state,'unconfirmed');assert.equal(deployProgress('live').done,true);assert.equal(deployProgress('canceled').done,false);assert.equal(deployProgress('future_state').step,-1);assert.equal(deployProgress('update_failed').stages[4].state,'pending');
});
test('redacción, clasificación y diagnósticos sin confundir éxito con fallo',()=>{
 const redact=logRedactor({renderKey:'test-render-key',databaseUrl:'postgres://user:secretpass@localhost/db'});const message=redact('test-render-key postgres://user:secretpass@localhost/db secretpass TOKEN=private-value Bearer abcdefg');assert.doesNotMatch(message,/test-render-key|secretpass|private-value|abcdefg/);
 const logs=normalizeLogs({logs:[{message:'[inicio] 42601',labels:[{name:'type',value:'app'}]}]},redact);assert.equal(logs[0].severity,'error');assert.equal(diagnose('live',logs),null);assert.equal(diagnose('update_failed',logs).code,'42601');assert.match(diagnose('update_failed',logs).source,/indicio/);
});
