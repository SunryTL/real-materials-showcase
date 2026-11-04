import rules from '../content/material-taxonomy-rules.json' with { type: 'json' };
const order=rules.groups.flatMap(g=>g.families);
export function compareFamilies(a,b) {
  const rank=name=>{const i=order.indexOf(name);return i<0?order.length:i;};
  return rank(a)-rank(b)||a.localeCompare(b);
}
