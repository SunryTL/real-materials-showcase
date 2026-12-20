import audit from '../../content/lab-audit.json';
import './lab-audit.css';

export function LabAudit({model = false}: {model?: boolean}) {
  const [pairs, series, devices] = audit.coverage;
  return <details className="lab-audit">
    <summary>{model ? '组内光谱回测 · 预测发射重心' : '组内实验资料 · 独立于文献统计'}<span>{audit.auditDate}</span></summary>
    {model ? <>
      <p>以同一组 LuAG 陶瓷的出光谱为参照，比较不同输入对 480–750 nm 光谱重心的预测误差。按整档浓度或整档退火温度留出，数值越低越好。</p>
      <table><caption>重心平均绝对误差（nm）</caption><thead><tr><th>留出条件</th><th>工艺与浓度</th><th>加入 PHJL 中间量</th><th>非线性浓度与工艺</th></tr></thead>
        <tbody>{audit.validation.map(([n,...values],i)=><tr key={i}><th>{i ? '温度' : '浓度'} · {n} 条</th>{values.map((v,j)=><td key={j}>{v.toFixed(2)}</td>)}</tr>)}</tbody></table>
      <p>加入中间量后优于线性工艺基线，尚未超过非线性浓度对照。两行来自同一批样品，不能相加。此处评价光谱重心，不能与文献集的发射峰误差直接比较。</p>
    </> : <>
      <dl>{[[pairs,'同编号激发与发射谱对'],[series,'十二温点发射序列'],[devices,'已配对的器件光谱']].map(([n,label])=><div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      <p>这些记录用于核对测试条件、研究温度响应和验证光谱设计。同一器件可有多个测试条件，数量不代表独立样品数。此处仅展示汇总，不随文献筛选变化，未并入正式样品和 DOI 统计。</p>
    </>}
  </details>;
}
