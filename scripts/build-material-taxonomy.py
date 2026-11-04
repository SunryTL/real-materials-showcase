"""Build a versioned display taxonomy from verified composition evidence.
Does not modify source workbooks, snapshots, training labels, measurements or PCA coordinates.
Run with scientific Python: --authority-workbook FILE --research-root REPO --mapping-reference CSV.
"""
from pathlib import Path
import argparse,copy,csv,hashlib,json,re,sys
import numpy as np
import pandas as pd
from scipy.stats import gaussian_kde

WEB=Path(__file__).resolve().parents[1];ROOT=WEB/'public/workbench/public-data'
RULES=json.loads((WEB/'content/material-taxonomy-rules.json').read_text());VERSION=RULES['version']
ORDER=[f for g in RULES['groups'] for f in g['families']]+['分类待核验']
SYSTEM={f:g['name'] for g in RULES['groups'] for f in g['families']}

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
def write(p,value):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(',',':')))
def number(v):
 try:n=float(v);return n if np.isfinite(n) else None
 except (ValueError,TypeError):return None
def text(v):return '' if pd.isna(v) else str(v)
def composition(formula):
 """Parse an explicit fixed formula, not a family name or textual annotation."""
 formula=str(formula).strip();parts=re.findall(r'([A-Z][a-z]?)(\d*\.?\d*)',formula)
 if ''.join(a+b for a,b in parts)!=formula:raise ValueError('Unresolved host formula: '+formula)
 values={}
 for element,n in parts:values[element]=values.get(element,0.)+float(n or 1)
 if any(n<0 for n in values.values()) or values.get('O',0)<=0:raise ValueError('Invalid host stoichiometry')
 return {e:n*12/values['O'] for e,n in values.items() if n>0}
def classify(e):
 core=frozenset(e)-{'Ce','O','Cr'}
 known={frozenset(k.split()):v for k,v in [
 ('Y Al','YAG'),('Lu Al','LuAG'),('Y Lu Al','(Y,Lu)AG'),('Y Gd Al','(Y,Gd)AG'),('Lu Gd Al','(Lu,Gd)AG'),
 ('Y Al Ga','YAGG'),('Lu Al Ga','LuAGG'),('Gd Al Ga','GAGG'),('Y Ga','YGG'),
 ('Y Al Sc','YSAG'),('Lu Al Sc','LuSAG'),('Gd Al Sc','GSAG'),('Y Lu Al Sc','(Y,Lu)SAG'),('Y Gd Al Sc','(Y,Gd)SAG'),('Y Sc Ga','YSGG'),
 ('Y Al Mg Si','YAMSG'),('Lu Gd Al Mg Si','GLMS'),('Lu Al Mg Si','LMAS'),('Ca Sc Si','CSS')]}
 return known.get(core,'分类待核验')

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--authority-workbook',type=Path,required=True);parser.add_argument('--research-root',type=Path,required=True);parser.add_argument('--mapping-reference',type=Path,required=True);args=parser.parse_args()
 assert sha(args.authority_workbook)=='4e943dbed899f242bd71d0323f9569098b3de5dd3f20daa81d542ca6686b407f','Authority workbook differs from verified source'
 sys.path.insert(0,str(args.research_root))
 from research.code.reporting.database_atlas import load_atlas_data,_core_analysis_frame,_correlation_table
 from research.code.reporting.master_style import axis_bandwidth,density
 data=load_atlas_data(args.research_root/'research/data_snapshot',args.authority_workbook)
 master=data.master.set_index('sample_id');occupancy=data.occupancy;process=data.process;training=data.training.set_index('sample_id')
 series=training.group_series.dropna().to_dict();mapping={};sort_keys={}
 process_fields=['sample_thickness_mm','sintering_temperature_c','sintering_time_h','annealing_temperature_c','annealing_time_h']
 for sid,row in master.iterrows():
  host=text(row.host_formula);source=text(row.host_family);basis=[]
  full_formula=text(row.normalized_formula).split(':')[0]
  try:
   e=composition(full_formula);family=classify(e);basis.append('依据已展开的样品组成；按O12等比例比较，Ce/Cr与零系数不参与基质类别判定')
   classification_formula=full_formula
   try:
    eh=composition(host)
    if (set(e)-{'Ce','O','Cr'})!=(set(eh)-{'Ce','O','Cr'}):basis.append('原host_formula元素集合与样品展开组成不一致，采用展开组成；已与位点及既有映射交叉核对')
   except ValueError:basis.append('原host_formula为通式，采用样品展开组成确定替代元素')
  except ValueError:
   classification_formula=host
   try:e=composition(host);family=classify(e);basis.append('样品式含文字注释，依据已登记host_formula确定基质；未知激活浓度保持缺失')
   except ValueError as ex:e={};family='分类待核验';basis.append(str(ex))
  if family=='分类待核验':basis.append('保留原分类，等待组成证据核验')
  occ=occupancy[occupancy.sample_id.eq(sid)];occ_sources=[]
  for _,o in occ.iterrows():
   item=dict(element=text(o.element),site=text(o.site_label),source=text(o.occupancy_source),confidence=text(o.occupancy_confidence))
   if item not in occ_sources:occ_sources.append(item)
  tags=[];phase=text(row.phase_status)
  if phase in ['multiphase','multi_phase']:tags.append('多相')
  elif phase=='single-phase dominant':tags.append('单相为主')
  elif phase=='single_phase':tags.append('单相记录')
  else:tags.append('相组成未确认')
  if 'composite' in text(row.full_formula).lower():tags.append('复合陶瓷')
  raw_codopants=text(row.codopant_elements);codopants=[]
  if 'Cr' in raw_codopants:codopants=['Cr'];tags.append('Cr共掺杂')
  proc=process[process.sample_id.eq(sid)]
  additives=sorted(set(text(v) for v in proc.sintering_additives if text(v)))
  if additives:tags.append('含烧结添加剂记录')
  if source!=family:basis.append('原分类 '+source+' → 按基质组成归为 '+family)
  if 'solid solution' in source:basis.append('依据Ga与Sc的非零组成拆分原固溶体统称')
  # Every original matrix/occupancy/source label remains inspectable; no atom-site evidence is upgraded.
  ce=None
  try:
   c=composition(text(row.full_formula).split(':')[0]);ce=c.get('Ce')
  except ValueError:pass
  if ce is None:
   ce_rows=occ[occ.element.eq('Ce')]
   ce_values=[number(v) for v in ce_rows.stoichiometric_amount];ce=next((v for v in ce_values if v is not None),None)
  conditions=[]
  for f in process_fields:
   vals=[number(v) for v in proc[f]];conditions.append(next((v for v in vals if v is not None),None))
  sort_keys[sid]=[ORDER.index(family),*[e.get(k,0.) for k in RULES['substitution_axes'].get(family,[])],ce if ce is not None else 1e30,*[v if v is not None else 1e30 for v in conditions],sid]
  mapping[sid]=dict(family=family,material_system=SYSTEM.get(family,'分类待核验'),canonical_host=RULES['hosts'].get(family,host),host_formula=host,classification_formula=classification_formula,source_family=source,series_label=series.get(sid),series_basis='m0_v1/training.csv:group_series' if sid in series else None,phase_status=phase,material_tags=tags,activator='Ce³⁺',codopants=codopants,source_codopant_elements=raw_codopants,additives=additives,occupancy_evidence=occ_sources,classification_basis='；'.join(basis),source_ref='sample_master:'+sid+';site_occupancy:'+sid,classification_version=VERSION)
 for rank,sid in enumerate(sorted(mapping,key=lambda sid:sort_keys[sid])):mapping[sid]['sort_order']=rank
 # Explicitly compare the previously prepared 92-row display mapping; never silently override a disagreement.
 reference=pd.read_csv(args.mapping_reference);conflicts=[]
 for _,row in reference.iterrows():
  if row.sample_id in mapping and mapping[row.sample_id]['family']!=row.display_family:conflicts.append((row.sample_id,row.display_family,mapping[row.sample_id]['family']))
 assert not conflicts,conflicts
 print('REFERENCE mapping checked:',len(reference),'rows; all agree')
 source_hashes=dict(authority_workbook=sha(args.authority_workbook),rules=sha(WEB/'content/material-taxonomy-rules.json'),mapping_reference=sha(args.mapping_reference))
 write(ROOT/'taxonomy'/f'{VERSION}.json',dict(version=VERSION,date=RULES['date'],groups=RULES['groups'],source_hashes=source_hashes,by_sample_id=mapping))
 audit=ROOT/'taxonomy'/f'{VERSION}_audit.csv';audit.parent.mkdir(parents=True,exist_ok=True)
 fields=['sample_id','source_family','family','material_system','host_formula','classification_formula','canonical_host','series_label','phase_status','material_tags','source_codopant_elements','codopants','classification_basis','source_ref','sort_order']
 with audit.open('w',newline='') as f:
  writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader()
  for sid in sorted(mapping,key=lambda sid:mapping[sid]['sort_order']):writer.writerow(dict(sample_id=sid,**{k:json.dumps(mapping[sid][k],ensure_ascii=False) if isinstance(mapping[sid][k],list) else mapping[sid][k] for k in fields[1:]}))
 def load_release(version):
  m=read(ROOT/'releases'/version/'manifest.json');return read(ROOT/'releases'/version/m['scopes']['formal||'])
 def enrich(r):return {**r,**mapping[r['sample_id']],'source_family':r['family']}
 full=load_release('v1.3_20260725');reviewed=load_release('pl92_20261026_v1')
 assert set(mapping)=={r['sample_id'] for r in full['records']}
 full_analysis=_core_analysis_frame(data);corr_table=_correlation_table(full_analysis)
 full_columns=dict(zip(corr_table.variable_a,corr_table.column_a))
 review_path=args.research_root/'research/models/emission_feature_engineering/within_family_v2/structure_quality_20261014/reviewed92_hierarchy_algorithms_20261029_v1/samples92_reviewed.csv'
 review_analysis=pd.read_csv(review_path);review_columns={v:v for v in reviewed['charts']['correlation']['labels']}
 for _,row in review_analysis.iterrows():
  try:review_comp=composition(row.normalized_formula.split(':')[0])
  except ValueError:review_comp=composition(row.host_formula)
  assert classify(review_comp)==mapping[row.sample_id]['family'],row.sample_id

 def derive(base,source_version,analysis,columns,review=False,family='',form=''):
  version=source_version+'_taxonomy_v1';records=[enrich(r) for r in base['records'] if (not family or mapping[r['sample_id']]['family']==family) and (not form or r['material_form']==form)]
  records.sort(key=lambda r:r['sort_order']);ids={r['sample_id'] for r in records};families=[f for f in ORDER if any(r['family']==f for r in records)]
  charts=copy.deepcopy(base['charts']);em=charts['emission'];grid=np.array(em['grid']);vals=[r['emission_nm'] for r in records if r['emission_nm'] is not None];bw=axis_bandwidth(np.array(vals))
  def kde(v,g):
   v=np.array(v,dtype=float);g=np.array(g,dtype=float)
   if len(v)<2 or np.ptp(v)==0:return [0.]*len(g)
   return gaussian_kde(v)(g).tolist() if review else density(v,g,bw).tolist()
  em['groups']=[]
  for f in families:
   rr=[r for r in records if r['family']==f and r['emission_nm'] is not None];vv=[r['emission_nm'] for r in rr]
   if vv:em['groups'].append(dict(name=f,color=RULES['colors'][f],n=len(vv),median=float(np.median(vv)),min=min(vv),max=max(vv),density=kde(vv,grid),points=[dict(sample_id=r['sample_id'],x=r['emission_nm']) for r in rr]))
  counts,edges=np.histogram(vals,bins=min(22,max(5,int(np.sqrt(len(vals)))))) if vals else ([],[])
  em['histogram']=[dict(left=float(a),right=float(b),count=int(n)) for a,b,n in zip(edges[:-1],edges[1:],counts)];em['ecdf']=[dict(x=x,y=(i+1)/len(vals)) for i,x in enumerate(sorted(vals))]
  rel=charts['relationship'];rel['points']=[dict(p,family=mapping[p['sample_id']]['family'],color=RULES['colors'][mapping[p['sample_id']]['family']]) for p in rel['points'] if p['sample_id'] in ids];rel['groups']=[]
  for f in families:
   ps=[p for p in rel['points'] if p['family']==f]
   if ps:
    xs=[p['x'] for p in ps];ys=[p['y'] for p in ps]
    # Each marginal keeps its own axis bandwidth; do not reuse emission bandwidth for radii.
    def marginal(v,g):
     a=np.array(v,dtype=float)
     if review:return kde(v,g)
     return density(a,np.array(g),axis_bandwidth(np.array([p['x'] for p in rel['points']]) if v is xs else np.array([p['y'] for p in rel['points']]))).tolist()
    rel['groups'].append(dict(family=f,color=RULES['colors'][f],density_x=marginal(xs,rel['x_grid']),density_y=marginal(ys,rel['y_grid'])))
  q=charts['quality'];q['rows']=[dict(r,family=mapping[r['sample_id']]['family']) for r in q['rows'] if r['sample_id'] in ids];q['rows'].sort(key=lambda r:mapping[r['sample_id']]['sort_order'])
  q['coverage']=[dict(field=f,count=sum(r['available'][i] for r in q['rows']),total=len(q['rows'])) for i,f in enumerate(q['fields'])]
  ss=data.sources[data.sources.sample_id.isin(ids)]
  q['sources']=[dict(source=str(k),count=int(v)) for k,v in ss.groupby('extraction_method').sample_id.nunique().items()] if not review else [dict(source='经核验的文献记录',count=len(ids))]
  charts['evidence']=dict(families=[dict(family=f,samples=sum(r['family']==f for r in records),doi=len({r['doi'].lower() for r in records if r['family']==f and r['doi']}),series=len({r['series_label'] for r in records if r['family']==f and r['series_label']})) for f in families],papers=[dict(doi=doi,samples=sum(r['doi']==doi for r in records)) for doi in sorted({r['doi'] for r in records if r['doi']})])
  matrix=analysis[analysis.sample_id.isin(ids)].copy();cv=[];labels=list(columns)
  for i,a in enumerate(labels):
   for j,b in enumerate(labels):
    x=pd.to_numeric(matrix[columns[a]],errors='coerce');y=pd.to_numeric(matrix[columns[b]],errors='coerce');pair=pd.concat([x.rename('a'),y.rename('b')],axis=1).dropna();n=len(pair);value=None
    if n>= (15 if review else 2) and pair.a.nunique()>1 and pair.b.nunique()>1:value=float(pair.a.corr(pair.b,method='spearman'))
    cv.append(dict(i=i,j=j,n=n,r=value if value is not None and np.isfinite(value) else None))
  charts['correlation']=dict(labels=labels,values=cv)
  if review:charts['readiness']=[dict(model='PL',ready=len(ids),total=len(ids)),dict(model='PL / PLE',ready=int(matrix.excitation_5d1_ev.notna().sum()),total=len(ids))]
  else:
   core=data.core[data.core.sample_id.isin(ids)];cov=data.coverage[data.coverage.sample_id.isin(ids)]
   charts['readiness']=[dict(model=name,ready=int(core[col].astype(str).str.lower().isin(['true','1']).sum()),total=len(core)) for name,col in [('M0','M0_eligible'),('M1','M1_structure_eligible'),('M2','physics_pair_eligible'),('M3','physics_pair_eligible')]]+[dict(model='M5',ready=int((cov['RT PL']&cov['Process']&cov['Thickness']).sum()),total=len(cov))]
  pp=[dict(p,family=mapping[p['sample_id']]['family'],plot_family=mapping[p['sample_id']]['family']) for p in base['points'] if p['sample_id'] in ids]
  return dict(base,version=version,source_data_version=source_version,classification_version=VERSION,source_hash=base.get('source_hash',source_hashes['authority_workbook']),scope=dict(family=family,material_form=form,status='formal'),options=dict(families=[f for f in ORDER if any(mapping[r['sample_id']]['family']==f for r in base['records'])],material_forms=base['options']['material_forms'],versions=['v1.3_20260725_taxonomy_v1','pl92_20261026_v1_taxonomy_v1']),summary=dict(samples=len(records),doi=len({r['doi'].lower() for r in records if r['doi']}),families=len(families),projected=len(pp)),records=records,points=pp,axes=base['axes'],family_colors={f:RULES['colors'][f] for f in families},charts=charts)

 for base,source,analysis,cols,is_review in [(full,'v1.3_20260725',full_analysis,full_columns,False),(reviewed,'pl92_20261026_v1',review_analysis,review_columns,True)]:
  version=source+'_taxonomy_v1';scopes={};full_payload=derive(base,source,analysis,cols,is_review)
  for family in ['',*full_payload['options']['families']]:
   for form in ['',*base['options']['material_forms']]:
    payload=derive(base,source,analysis,cols,is_review,family,form)
    if not payload['records']:continue
    key=f'formal|{family}|{form}';name=hashlib.sha256(key.encode()).hexdigest()[:16]+'.json';scopes[key]='explorer/'+name;write(ROOT/'releases'/version/'explorer'/name,payload)
  write(ROOT/'releases'/version/'manifest.json',dict(database_version=version,source_data_version=source,classification_version=VERSION,mode='public-read-only',summary=full_payload['summary'],scopes=scopes,source_hashes=source_hashes,privacy=dict(contains_raw_pdf=False,contains_authority_workbook=False,contains_api_key=False,contains_local_paths=False)))
  print(source,full_payload['summary'],[(f,sum(r['family']==f for r in full_payload['records'])) for f in full_payload['options']['families']])
 write(ROOT/'latest.json',dict(schema_version=1,database_version='v1.3_20260725_taxonomy_v1',release='releases/v1.3_20260725_taxonomy_v1/manifest.json'))
 write(ROOT/'versions.json',dict(versions=[dict(version='v1.3_20260725_taxonomy_v1',label='完整文献库 · 统一分类 v1'),dict(version='pl92_20261026_v1_taxonomy_v1',label='模型核验子集 · PL92 / 配对30 · 统一分类 v1')]))
 write(ROOT/'taxonomy'/f'{VERSION}_summary.json',dict(version=VERSION,source_hashes=source_hashes,total_samples=len(mapping),pending=sum(r['family']=='分类待核验' for r in mapping.values()),changed=sum(r['family']!=r['source_family'] for r in mapping.values()),reference_rows_checked=len(reference),classification_basis=RULES['basis']))
 print('Read-only inputs verified; wrote independent display releases and audit.')
if __name__=='__main__':main()
