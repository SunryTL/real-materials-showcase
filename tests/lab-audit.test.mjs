import assert from 'node:assert/strict';
import { readFileSync,existsSync } from 'node:fs';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
test('lab release is aggregate only and does not change public sample membership',()=>{
 const x=JSON.parse(readFileSync('content/lab-audit.json','utf8'));
 assert.deepEqual(Object.keys(x).sort(),['auditDate','coverage','dual','labels','validation']);
 assert.deepEqual(x.dual,[[59,80],[76,102],[76,108],[87,109],[83,107]]);
 assert.deepEqual(x.labels,[[40,10,8.54,7.05],[38,11,16.62,16.58]]);
 assert.deepEqual(x.coverage,[40,45,2282]);
 assert.ok(x.validation.length===2&&x.validation.flat().every(Number.isFinite));
 const base='public/workbench/public-data/';
 const meta=JSON.parse(readFileSync(base+'latest.json','utf8'));
 assert.equal(JSON.parse(readFileSync(base+meta.release,'utf8')).summary.samples,255);
});
const executablePath='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test('existing REAL routes expose separate experimental counts and validation scope',{skip:!existsSync(executablePath)},async()=>{
 const s=await preview({preview:{host:'127.0.0.1',port:0,open:false}});let b;
 try{
 b=await chromium.launch({executablePath,headless:true});
 for(const width of [390,1440]){

 for(const [route,label] of [['database','组内实验资料'],['models','组内光谱回测']]){
 const page=await b.newPage({viewport:{width,height:900}});await page.goto('http://127.0.0.1:'+s.httpServer.address().port+'/real-materials-showcase/#'+route);
 const card=page.locator('.lab-audit');await card.locator('summary').click({timeout:12000});
 assert.ok((await card.innerText()).includes(label));
 if(route==='database') assert.ok((await card.innerText()).includes('134 条光谱'));
 if(route==='models') {const text=await card.innerText();assert.ok(text.includes('辐射通量') && text.includes('35 个有日期的工况') && text.includes('0.561') && text.includes('低功率光谱能否') && text.includes('0.746') && text.includes('退火的出光差') && text.includes('7.95') && text.includes('900 lm 三通道配光模拟') && text.includes('未做整灯实测'));}
 if(route==='database') assert.ok((await card.innerText()).includes('432 条组内积分球光谱'));
 assert.ok(await card.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 await page.close();
 }
 }
 }finally{await b?.close();await new Promise(resolve=>s.httpServer.close(resolve));}
});
test('six-state design counts stay distinct from measured device data',()=>{
 const x=JSON.parse(readFileSync('content/cycle-check.json','utf8'));
 assert.deepEqual(x,{date:'2026-12-21',n:180,room:87,dual:109,drift:90,crossed:[106,110],driftCrossed:[80,83],scaleN:432,scaleCheck:420,archive:2282,spectra:6,batches:1,success:129});
});
test('hot-spectrum calibration reports grouped comparisons without sample identifiers',()=>{
 const x=JSON.parse(readFileSync('content/anchor-check.json','utf8'));
 assert.deepEqual(Object.keys(x).sort(),['conditions','date','metrics']);
 assert.equal(x.conditions,35);
 assert.deepEqual(x.metrics.map(r=>r[0]),[25,50,75,100,125]);
 assert.ok(x.metrics.every(row=>row.length===5 && row.every(Number.isFinite)));
 assert.deepEqual(x.metrics[3],[100,0.561,0.272,0.430,0.560]);
});
test('LD calibration exposes only grouped, matched and simulated summaries',()=>{
 const o=JSON.parse(readFileSync('content/ld-calibration.json','utf8'));
 assert.deepEqual(o,{auditDate:'2026-12-21',n:9,matched:134,low:.938,high:4.622,
  results:[[2.701,2.446,2],[.746,.642,9],[1.012,.603,9],[.746,.603,9]],stress:[9,7,3,0]});
});
test('atmosphere release is an aggregate of dated pairs, distinct from efficiency',()=>{
 const x=JSON.parse(readFileSync('content/atmosphere-check.json','utf8'));
 assert.deepEqual(x,{date:'2026-12-21',spectra:432,pairs:15,sameDate:5,results:[[10.43,12],[8.56,12],[7.95,13]]});
});
test('lighting constraints use alternative panels on the same four targets',()=>{
 const x=JSON.parse(readFileSync('content/lighting-check.json','utf8'));
 assert.deepEqual(x,{date:'2026-12-21',samples:4,panels:8,lumens:900,results:[[100,8,8,8,1.677,1.677],[95,8,8,6,2.017,2.698],[90,0,0,0,null,null]]});
});
