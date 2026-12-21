import lighting from '../../content/lighting-check.json';
import pair from '../../content/atmosphere-check.json';
import ld from '../../content/ld-calibration.json';
import anchor from '../../content/anchor-check.json';
import cycle from '../../content/cycle-check.json';
import audit from '../../content/lab-audit.json';
import './lab-audit.css';

export function LabAudit({model = false}: {model?: boolean}) {
  const [pairs, series, devices] = audit.coverage;
  return <details className="lab-audit">
    <summary>{model ? '组内光谱回测 · 发射重心与六温点配光' : '组内实验资料 · 独立于文献统计'}<span>{audit.auditDate}</span></summary>
    {model ? <>
      <p>以同一组 LuAG 陶瓷的出光谱为参照，比较不同输入对 480–750 nm 光谱重心的预测误差。按整档浓度或整档退火温度留出，数值越低越好。</p>
      <table><caption>重心平均绝对误差（nm）</caption><thead><tr><th>留出条件</th><th>工艺与浓度</th><th>加入 PHJL 中间量</th><th>非线性浓度与工艺</th></tr></thead>
        <tbody>{audit.validation.map(([n,...values],i)=><tr key={i}><th>{i ? '温度' : '浓度'} · {n} 条</th>{values.map((v,j)=><td key={j}>{v.toFixed(2)}</td>)}</tr>)}</tbody></table>
      <p>加入中间量后优于线性工艺基线，尚未超过非线性浓度对照。两行来自同一批样品，不能相加。此处评价光谱重心，不能与文献集的发射峰误差直接比较。</p>
      <table><caption>150 °C 出口谱回测 · {anchor.conditions} 个有日期的工况 · {anchor.date}</caption>
        <thead><tr><th>实测温度 °C</th><th>谱形 TV %</th><th>对照 TV %</th><th>质心 nm</th><th>功率 mW</th></tr></thead>
        <tbody>{anchor.metrics.map(([t,tv,mu,power,ctrl])=><tr key={t}><th>{t===25 ? '25' : '25 / '+t}</th>
          {[tv,ctrl,mu,power].map((v,j)=><td key={j}>{v.toFixed(3)}</td>)}</tr>)}</tbody>
      </table>
      <p>训练时同步排除同浓度、同热处理编号和同测量日期的记录。所有行都使用 25 °C 出口谱，双温行再按温差比例外推第二次测量的光谱残差。各行复用同组陶瓷，未做跨炉验证。</p>
      <p>表中 TV 为 480–780 nm 归一化谱形的平均总变差距离。对照用非线性浓度与工艺特征替换 PHJL 先验，效果接近。质心和功率列给出加入先验后的平均绝对误差。功率仅指该波段的出口读数。</p>
      <table><caption>150 °C 下空气与还原退火的出光差 · {pair.pairs} 对</caption>
        <thead><tr><th>同浓度、同退火温度</th><th>平均绝对误差 mW</th><th>方向正确</th></tr></thead>
        <tbody>{pair.results.map(([error,correct],i)=><tr key={i}><th>{['浓度与温度交互','另加 PHJL 峰位先验','另加浓度二次项'][i]}</th><td>{error.toFixed(2)}</td><td>{correct} / {pair.pairs}</td></tr>)}</tbody>
      </table>
      <p>比较 480–780 nm 出口辐射功率差。每折排除目标浓度及其测量日期。只有 {pair.sameDate} 对在同一天测量。未测入射光功率，差值不能解释为转换效率。PHJL 先验尚未优于非线性对照。</p>
      <table><caption>低功率光谱能否预测工作档表现 · {ld.auditDate}</caption>
        <thead><tr><th>方法</th><th>转换效率误差（百分点）</th><th>谱形 TV %</th><th>模拟通过数</th></tr></thead>
        <tbody>{ld.results.map(([err,tv,pass],i)=><tr key={i}><th>{['直接沿用低功率谱','平均光谱变化','分波段校准','谱形与效率分别校准'][i]}</th><td>{err.toFixed(3)}</td><td>{tv.toFixed(3)}</td><td>{pass} / {ld.n}</td></tr>)}</tbody>
      </table>
      <p>同一组 {ld.n} 个 LuAG 样号按名义退火温度整组留出，未退火样单列。用 {ld.low} W 实测谱预报 {ld.high} W。转换效率为 475–750 nm 出光功率与名义入射功率之比，表中报告平均绝对误差。谱形 TV 也在该波段计算。</p>
      <p>每个样号按预测谱各选一套三路配光，给白点、Ra 和 R9 留出余量，再换入工作档实测谱复算。要求 Ra ≥ 90、R9 ≥ 50、距 5000 K 黑体点的 uv 距离 ≤ 0.003，三路增益各允许 ±1%。末行方案把扰动放宽到 ±2%、±3%、±5% 后，通过数依次为 {ld.stress.slice(1).join('、')}。这些是同系列回测，尚无跨炉或整灯实测验证。</p>
      <p><strong>功率校正</strong> 每条相对光谱按当次 350–1000 nm 辐射通量恢复功率尺度。{cycle.scaleN} 条记录中有 {cycle.scaleCheck} 条可用仪器报告刻度交叉核验。此前直接比较归一化谱的跨温结果已撤回。输出功率不能替代泵浦吸收率或光转换效率。</p>
      <table><caption>光路损耗会改变选样吗 · {lighting.lumens} lm 三通道配光模拟</caption>
        <thead><tr><th>光路透过率</th><th>给出方案</th><th>细网格达标</th><th>粗网格达标</th><th>泵浦档位 W</th></tr></thead>
        <tbody>{lighting.results.map(([pct,issued,ok,coarse,lo,hi])=><tr key={pct}><th>{pct}%</th><td>{issued}</td><td>{ok}</td><td>{coarse}</td><td>{lo===null?'无方案':lo===hi?lo:lo+'–'+hi}</td></tr>)}</tbody>
      </table>
      <p>同一组 {lighting.samples} 片陶瓷用 {lighting.panels} 种标定组合反复选样。固定两条存档补光谱，以它们的记录功率为上限，优先选满足白点、Ra ≥ 90、R9 ≥ 50 和亮度要求的低泵浦档。光路损耗假设不随波长变化。表内均为光谱计算，未做整灯实测。</p>
      <p>计算采用 5000 K 黑体白点，色度网格间距分别为 0.00025 和 0.0005。选样时假定通道增益变化 ±1%，并给陶瓷路额外留出 ±2% 的功率误差。95% 透过率下，平均谱差校正在细网格也通过全部组合。未给出方案仅表示当前搜索条件下未找到可行解。</p>
      <table><caption>室温与高温同时达标的模拟组合数（共 180 组）</caption><thead><tr><th>模型输入</th><th>按室温配光</th><th>兼顾两温点</th></tr></thead>
        <tbody>{audit.dual.map(([cold,dual],i)=><tr key={i}><th>{['线性浓度与工艺','工艺与 PHJL 中间量','非线性浓度与工艺','非线性输入与组内谱形','上一行再加入 PHJL'][i]}</th><td>{cold}</td><td>{dual}</td></tr>)}</tbody></table>
      <p>按浓度留出。36 份陶瓷记录与同一系列的 5 条暖光参考谱组合，每种组合固定一套出光比例。仅改变陶瓷通道，检验 25 和 150 °C 时 Ra ≥ 90、R9 ≥ 50、与 5000 K 黑体的 uv 距离 ≤ 0.003。组合之间共享数据，结果仅用于筛选，尚未验证器件效率。</p>
      <p><strong>六温点复核 · {cycle.date}</strong> 从 25 到 150 °C 每隔 25 °C 检查一次。对每条暖光参考谱分别定好比例，组内谱形模型仅按室温配光时有 {cycle.room}/{cycle.n} 组全程达标，兼顾两个端点时有 {cycle.dual}/{cycle.n} 组。再要求三路增益各自 ±1% 的八个角点均达标，剩 {cycle.drift} 组。</p>
      <p>同时排除待测浓度及其名义热处理条件后，普通非线性模型与组内谱形模型各有 {cycle.crossed[0]} 和 {cycle.crossed[1]} 组达标。加入上述增益扰动后为 {cycle.driftCrossed[0]} 和 {cycle.driftCrossed[1]} 组。两种模型差距较小，仍需另炉实测。</p>
      <p><strong>换源检查</strong> 逐条改用 {cycle.archive} 条存档器件谱作辅助通道，沿用相同配光规则。{cycle.success} 个六温达标组合仅涉及同一目录的 {cycle.spectra} 条高显色辅助谱。陶瓷的作用限于这类组合中的白点和光谱调节，不能据此宣称单片实现高显色。</p>
      <table><caption>文献辅助任务 · 整篇论文留出并排除同组成</caption><thead><tr><th>预测量</th><th>记录 / 论文</th><th>逐条平均误差</th><th>逐篇平均误差</th></tr></thead>
        <tbody>{audit.labels.map(([n,k,m,a],i)=><tr key={i}><th>{i ? '报告量子产率（百分点）' : '半高宽（nm）'}</th><td>{n} / {k}</td><td>{m.toFixed(2)}</td><td>{a.toFixed(2)}</td></tr>)}</tbody></table>
      <p>两项均使用组成与工艺的岭回归，报告平均绝对误差。量子产率的测量定义不统一，暂不用于判定光转换效率。</p>
    </> : <>
      <p><strong>温点核对</strong> 已按温度列名修正旧库相对谱的错位，逐条复核 {pair.spectra} 条组内积分球光谱。跨温功率采用独立读取并按总辐射通量恢复的绝对谱。</p>
      <p><strong>激光功率配对</strong> 已有器件档案中，{ld.n} 个 LuAG 样号共有 {ld.matched} 条光谱可逐档核对功率表和仪器光通量。多档扫描共用样品，未增加独立样品计数。</p>
      <dl>{[[pairs,'同编号激发与发射谱对'],[series,'十二温点发射序列'],[devices,'已配对的器件光谱']].map(([n,label])=><div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      <p>这些记录用于核对测试条件、研究温度响应和验证光谱设计。同一器件可有多个测试条件，数量不代表独立样品数。此处仅展示汇总，不随文献筛选变化，未并入正式样品和 DOI 统计。</p>
    </>}
  </details>;
}
