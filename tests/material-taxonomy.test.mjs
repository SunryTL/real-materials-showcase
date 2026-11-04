import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const root=new URL('../public/workbench/public-data/',import.meta.url);
const read=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
function release(){const l=read('latest.json');const m=read(l.release);return {l,m,d:read(l.release.replace('manifest.json',m.scopes['formal||']))};}
test('canonical taxonomy assigns one evidenced host per sample and preserves original measurements',()=>{
 const {d,m}=release();assert.equal(m.classification_version,'material-taxonomy-v1');
 assert.equal(d.summary.samples,255);assert.deepEqual(d.options.families.slice(0,2),['YAG','LuAG']);
 const by=Object.fromEntries(d.records.map(r=>[r.sample_id,r]));assert.equal(Object.keys(by).length,255);
 for(const [id,f] of Object.entries({NIS11_T01:'YAG',LIU14_LUAG:'LuAG',LIU19_GDYAG_GD00:'YAG',LING24_LUGDAG_CE005_GD00:'LuAG',DU18_YAMSG_X00:'YAG',MENG20_GLMS_Z00:'(Lu,Gd)AG',ZHO22_GA_X050:'LuAGG',ZHO22_SC_X050:'LuSAG',MA20_SCLU30Y00:'LuSAG',MA20_SCLU00Y30:'YSAG',HOS19_M2_1550:'GAGG'}))assert.equal(by[id].family,f,id);
 assert.ok(by.ZHU21_PRE1650.material_tags.includes('复合陶瓷'));assert.ok(by.MA20_SCLU30Y00.material_tags.includes('多相'));
 assert.ok(by.ZHO22_SC_X050.occupancy_evidence.some(x=>x.source==='assumed'));
 const old=read('releases/v1.3_20260725/explorer/6e340b9cffb37a98.json');
 for(const r of old.records){assert.equal(by[r.sample_id].emission_nm,r.emission_nm);assert.equal(by[r.sample_id].formula,r.formula);assert.equal(by[r.sample_id].doi,r.doi);}
 const points=Object.fromEntries(d.points.map(p=>[p.sample_id,p]));for(const p of old.points)for(const key of ['PC1','PC2','PC3'])assert.equal(points[p.sample_id][key],p[key]);
 assert.equal(d.charts.evidence.families.reduce((n,g)=>n+g.samples,0),255);
 assert.ok(d.records.every(r=>r.classification_basis && r.host_formula && r.source_family));
});
test('all family scopes partition the library and rebuild distributions from individual samples',()=>{
 const {m,d}=release();let count=0;
 for(const f of d.options.families){const path=m.scopes[`formal|${f}|`];assert.ok(path);const q=read('releases/'+m.database_version+'/'+path);assert.ok(q.records.every(r=>r.family===f));assert.equal(q.charts.evidence.families.length,1);count+=q.records.length;const groups=q.charts.emission.groups;for(const g of groups)assert.equal(g.n,g.points.length);assert.equal(groups.reduce((n,g)=>n+g.n,0),q.records.filter(r=>r.emission_nm!==null).length);}
 assert.equal(count,255);
});
