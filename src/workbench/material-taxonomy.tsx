import rules from '../../content/material-taxonomy-rules.json';
import { compareFamilies } from '../../lib/material-order.mjs';
import type { ExplorerRecord } from './explorer-data';
const order: string[] = rules.groups.flatMap(g=>g.families);
export function MaterialFamilyOptions({families}:{families:string[]}) {
  const present=new Set(families),known=new Set(order);
  return <>{rules.groups.map(group=>{const fs=group.families.filter(f=>present.has(f));return fs.length?<optgroup key={group.name} label={group.name}>{fs.map(f=><option key={f} value={f}>{f} · {rules.hosts[f as keyof typeof rules.hosts]}</option>)}</optgroup>:null;})}{families.filter(f=>!known.has(f)).sort(compareFamilies).length>0&&<optgroup label="其他／待核验">{families.filter(f=>!known.has(f)).sort(compareFamilies).map(f=><option key={f} value={f}>{f}</option>)}</optgroup>}</>;
}
export function ClassificationDetails({record}:{record:ExplorerRecord}) {
  if (!record.classification_version) return null;
  const occupancy=record.occupancy_evidence?.map(o=>`${o.element}(${o.site})：${o.source} / ${o.confidence}`).join('；');
  return <>
    <div><dt>规范基质</dt><dd>{record.canonical_host} · {record.material_system}</dd></div>
    <div><dt>原始分类</dt><dd>{record.source_family}</dd></div>
    <div><dt>原始基质式</dt><dd>{record.host_formula}</dd></div>
    {record.classification_formula&&record.classification_formula!==record.host_formula&&<div><dt>归类组成依据</dt><dd>{record.classification_formula}</dd></div>}
    <div><dt>已登记连续系列</dt><dd>{record.series_label||'未登记'}</dd></div>
    <div><dt>相组成与材料属性</dt><dd>{record.material_tags?.join(' · ')||'未确认'}</dd></div>
    <div><dt>激活／共掺杂</dt><dd>{record.activator}{record.codopants?.length?` · ${record.codopants.join('、')}共掺杂`:''}</dd></div>
    {record.source_codopant_elements&&<div><dt>原表掺杂标记</dt><dd>{record.source_codopant_elements}（基质取代与添加剂角色依组成、位点证据区分）</dd></div>}
    {Boolean(record.additives?.length)&&<div><dt>烧结添加剂记录</dt><dd>{record.additives?.join('；')}</dd></div>}
    {occupancy&&<div><dt>位点证据</dt><dd>{occupancy}</dd></div>}
    <div><dt>分类依据</dt><dd>{record.classification_basis}</dd></div>
    <div><dt>分类版本</dt><dd>{record.classification_version}</dd></div>
  </>;
}
