/* 淘宝用户行为 4 页看板 —— 数据来自 data.js(window.DASH) */
(function () {
  const D = window.DASH;
  const fmt = (n, d = 0) => Number(n).toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d = 1) => (Number(n) * 100).toFixed(d) + '%';
  const el = (id) => document.getElementById(id);
  const charts = [];
  const inited = {};

  const C = {
    blue: '#2563eb', blue2: '#60a5fa', red: '#ef4444', amber: '#f59e0b',
    green: '#10b981', slate: '#94a3b8', violet: '#8b5cf6', ink: '#1e293b'
  };
  const axisStyle = {
    axisLine: { lineStyle: { color: '#cbd5e1' } },
    axisLabel: { color: '#475569', fontSize: 11 },
    splitLine: { lineStyle: { color: '#eef2f7' } }
  };
  const baseGrid = { left: 56, right: 40, top: 42, bottom: 34 };

  function mk(id, opt) {
    const node = el(id);
    if (!node) return null;
    const c = echarts.init(node, null, { renderer: 'canvas' });
    c.setOption(opt);
    charts.push(c);
    return c;
  }
  const title = (text, sub) => ({
    text, subtext: sub || '', left: 4, top: 2,
    textStyle: { fontSize: 13, fontWeight: 600, color: C.ink },
    subtextStyle: { fontSize: 10.5, color: '#94a3b8' }
  });

  /* ---------------- Page 1 ---------------- */
  function page1() {
    const o = D.overview, daily = D.daily;
    const dates = daily.map(r => r.dt.slice(5));
    const pv = daily.map(r => r.PV), uv = daily.map(r => r.Active_UV);
    const pay = daily.map(r => +(r.Daily_Pay_Rate * 100).toFixed(2));

    mk('c1_pv', {
      title: title('每日 PV 与活跃 UV', '柱=PV（浅蓝普通周末 / 蓝工作日 / 橙大促周末），线=Active_UV（右轴）'),
      grid: { ...baseGrid, top: 56, bottom: 30, right: 64, left: 64 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 6, right: 8, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11 } },
      xAxis: { type: 'category', data: dates, ...axisStyle, axisTick: { show: false } },
      yAxis: [
        { type: 'value', name: 'PV', nameTextStyle: { fontSize: 10 }, ...axisStyle, axisLabel: { formatter: (v) => (v / 10000) + '万', color: '#475569', fontSize: 11 }, splitLine: { lineStyle: { color: '#eef2f7' } } },
        { type: 'value', name: 'UV', nameTextStyle: { fontSize: 10 }, ...axisStyle, axisLabel: { formatter: (v) => (v / 10000) + '万', color: '#475569', fontSize: 11 }, splitLine: { show: false } }
      ],
      series: [
        {
          name: 'PV', type: 'bar', barWidth: '45%',
          data: pv.map((v, i) => ({
            value: v,
            itemStyle: { color: i >= 7 ? '#fbbf24' : i < 2 ? '#93c5fd' : '#60a5fa', borderRadius: [3, 3, 0, 0] }
          }))
        },
        { name: 'Active_UV', type: 'line', yAxisIndex: 1, data: uv, smooth: true, symbolSize: 6, lineStyle: { width: 2.4, color: C.blue }, itemStyle: { color: C.blue } }
      ]
    });

    mk('c1_rate', {
      title: title('每日购买率', 'Buy_UV / Active_UV'),
      grid: { ...baseGrid, top: 50, right: 20 },
      tooltip: { trigger: 'axis', valueFormatter: (v) => v + '%' },
      xAxis: { type: 'category', data: dates, ...axisStyle, axisTick: { show: false } },
      yAxis: { type: 'value', min: 17.5, max: 21.2, ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: [{
        type: 'line', data: pay, smooth: true, symbolSize: 7,
        lineStyle: { width: 2.6, color: C.red }, itemStyle: { color: C.red },
        areaStyle: { color: 'rgba(239,68,68,.08)' }
      }]
    });

    // 7x24 热力图
    const wdOrder = [2, 3, 4, 5, 6, 7, 1];
    const wdName = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const idx = {}; wdOrder.forEach((w, k) => (idx[w] = k));
    const heat = D.hourly.map(r => [r.hour, idx[r.weekday], r.PV]);
    const maxV = Math.max(...heat.map(x => x[2]));
    mk('c1_heat', {
      title: title('一周 × 小时 PV 热力', '颜色越深 PV 越高；21:00 为全天峰值'),
      grid: { left: 46, right: 18, top: 54, bottom: 56 },
      tooltip: { formatter: (p) => `${wdName[p.value[1]]} ${p.value[0]}:00<br/>PV ${fmt(p.value[2])}` },
      xAxis: { type: 'category', data: [...Array(24).keys()].map(h => h + '时'), splitArea: { show: true }, axisLabel: { fontSize: 9, color: '#64748b' }, axisLine: { show: false } },
      yAxis: { type: 'category', data: wdName, splitArea: { show: true }, axisLabel: { fontSize: 10, color: '#64748b' }, axisLine: { show: false } },
      visualMap: { min: 0, max: maxV, calculable: false, orient: 'horizontal', left: 'center', bottom: 2, itemHeight: 90, itemWidth: 10, textStyle: { fontSize: 10 }, inRange: { color: ['#e0ecff', '#93c5fd', '#3b82f6', '#1d4ed8', '#f59e0b'] } },
      series: [{ type: 'heatmap', data: heat, itemStyle: { borderColor: '#fff', borderWidth: 1 } }]
    });

    // 新老客结构
    const byDay = {};
    D.b2.daily.forEach(r => {
      byDay[r.dt] = byDay[r.dt] || { dt: r.dt, '窗口内新客': 0, '老客': 0 };
      byDay[r.dt][r.is_new ? '窗口内新客' : '老客'] += r.users;
    });
    const bd = Object.values(byDay).sort((a, b) => a.dt.localeCompare(b.dt));
    mk('c1_nv', {
      title: title('每日活跃用户：新客 vs 老客', '"窗口首现"=9 天内首次出现；末两日仅 10 人/天，体现窗口左截断特征'),
      grid: { ...baseGrid, top: 74, bottom: 30, left: 64 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 40, left: 4, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11 } },
      xAxis: { type: 'category', data: bd.map(r => r.dt.slice(5)), ...axisStyle, axisTick: { show: false } },
      yAxis: { type: 'value', ...axisStyle, axisLabel: { formatter: (v) => (v / 10000) + '万', color: '#475569', fontSize: 11 }, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: [
        { name: '老客', type: 'bar', stack: 'a', data: bd.map(r => r.老客), itemStyle: { color: C.blue }, barWidth: '48%' },
        { name: '窗口内新客', type: 'bar', stack: 'a', data: bd.map(r => r['窗口内新客']), itemStyle: { color: C.amber, borderRadius: [3, 3, 0, 0] } }
      ]
    });
  }

  /* ---------------- Page 2 ---------------- */
  function page2() {
    const ret = D.retention;
    const cohorts = ret.map(r => r.first_dt.slice(5));
    const s = (k) => ret.map(r => (r[k] == null ? null : +(r[k] * 100).toFixed(1)));
    const promoPts = [];
    [1, 2, 3].forEach(d => ret.forEach((r, i) => {
      const hit = r['D' + d + '_Hits_Promo'], val = r['D' + d + '_Retention'];
      if (hit && val != null) promoPts.push({ value: [i, +(val * 100).toFixed(1)], name: 'D' + d });
    }));
    mk('c2_ret', {
      title: title('活跃复访率（D1 / D2 / D3）', '红点=该目标日落在 12-02/03 大促日，会被显著抬高；断点=观察窗不足'),
      grid: { ...baseGrid, top: 78, bottom: 30, right: 24 },
      tooltip: { trigger: 'axis' },
      legend: { top: 44, left: 4, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11 }, data: ['D1', 'D2', 'D3', '命中大促日'] },
      xAxis: { type: 'category', data: cohorts, ...axisStyle, axisTick: { show: false } },
      yAxis: { type: 'value', name: '%', min: 40, max: 100, ...axisStyle, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: [
        { name: 'D1', type: 'line', data: s('D1_Retention'), connectNulls: false, symbolSize: 6, lineStyle: { width: 2.4, color: C.blue }, itemStyle: { color: C.blue } },
        { name: 'D2', type: 'line', data: s('D2_Retention'), connectNulls: false, symbolSize: 6, lineStyle: { width: 2.4, color: C.green }, itemStyle: { color: C.green } },
        { name: 'D3', type: 'line', data: s('D3_Retention'), connectNulls: false, symbolSize: 6, lineStyle: { width: 2.4, color: C.violet }, itemStyle: { color: C.violet } },
        { name: '命中大促日', type: 'scatter', data: promoPts, symbolSize: 11, itemStyle: { color: C.red, borderColor: '#fff', borderWidth: 1.5 }, z: 10 },
        {
          name: '观察窗', type: 'line', data: [], silent: true,
          markArea: {
            silent: true,
            itemStyle: { color: 'rgba(148,163,184,.12)' },
            label: { show: true, position: 'insideTop', color: '#94a3b8', fontSize: 10, formatter: '观察窗不足' },
            data: [[{ xAxis: '12-01' }, { xAxis: '12-03' }]]
          }
        }
      ]
    });

    const f = D.funnel.find(x => String(x.Caliber).startsWith('1_'));
    mk('c2_funnel', {
      title: title('浏览 → 加购 → 购买（商品对级）', '对数轴；加购% 占浏览、成交% 占加购'),
      grid: { left: 96, right: 130, top: 52, bottom: 26 },
      tooltip: { formatter: (p) => `${p.name}<br/>${fmt(p.value)} 对` },
      xAxis: { type: 'log', min: 10000, ...axisStyle, splitLine: { lineStyle: { color: '#eef2f7' } } },
      yAxis: { type: 'category', data: ['加购后成交', '加购', '浏览'], ...axisStyle, axisTick: { show: false } },
      series: [{
        type: 'bar', barWidth: '52%',
        data: [
          { value: f.pv_cart_buy, itemStyle: { color: C.green }, pct: f.pv_cart_buy / f.pv_cart },
          { value: f.pv_cart, itemStyle: { color: C.amber }, pct: f.pv_cart / f.pv_pairs },
          { value: f.pv_pairs, itemStyle: { color: C.blue }, pct: null }
        ],
        label: {
          show: true, position: 'right', fontSize: 10, color: '#475569',
          formatter: (p) => (p.data.pct == null ? fmt(p.value) : `${fmt(p.value)}  ${(p.data.pct * 100).toFixed(2)}%`)
        }
      }]
    });

    // 路径构成
    mk('c2_path', {
      title: title('购买对的路径归因', `覆盖 ${fmt(f.pv_buy_covered)} / ${fmt(f.pv_buy)}（${pct(f.pv_buy_covered / f.pv_buy)}）`),
      grid: { left: 60, right: 30, top: 56, bottom: 30 },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['直购', '加购成交', '收藏成交', '其他路径'], ...axisStyle, axisTick: { show: false }, axisLabel: { fontSize: 11, color: '#475569' } },
      yAxis: { type: 'value', ...axisStyle, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: [{
        type: 'bar', barWidth: '46%',
        data: [
          { value: f.pv_direct_buy, itemStyle: { color: C.blue } },
          { value: f.pv_cart_buy, itemStyle: { color: C.amber } },
          { value: f.pv_fav_buy, itemStyle: { color: C.violet } },
          { value: f.pv_buy_other, itemStyle: { color: C.slate } }
        ],
        label: { show: true, position: 'top', formatter: (p) => fmt(p.value), fontSize: 10, color: '#475569' }
      }]
    });

    // 加购→购买 时延
    const b3 = D.b3[1];
    const order = ['0_同时', '1_<1h', '1-6h', '6-24h', '1-3d', '3-9d', '7_>=9d'];
    const names = { '0_同时': '同时', '1_<1h': '<1h', '1-6h': '1–6h', '6-24h': '6–24h', '1-3d': '1–3d', '3-9d': '3–9d', '7_>=9d': '≥9d' };
    const bk = order.filter(k => b3.buckets_nonneg[k] != null);
    mk('c2_lat', {
      title: title('加购 → 购买 的时延分布', `中位 ${b3.median_h}h；样本 ${fmt(b3.pairs)} 对`),
      grid: { ...baseGrid, top: 54, bottom: 30 },
      tooltip: { formatter: (p) => `${p.name}<br/>${pct(p.value / 100, 1)}` },
      xAxis: { type: 'category', data: bk.map(k => names[k]), ...axisStyle, axisTick: { show: false } },
      yAxis: { type: 'value', ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: [{
        type: 'bar', barWidth: '50%',
        data: bk.map((k, i) => ({
          value: +(b3.buckets_nonneg[k] * 100).toFixed(1),
          itemStyle: { color: i <= 2 ? '#34d399' : '#60a5fa', borderRadius: [3, 3, 0, 0] }
        })),
        label: { show: true, position: 'top', formatter: '{c}%', fontSize: 10, color: '#475569' }
      }]
    });
  }

  /* ---------------- Page 3 ---------------- */
  function page3() {
    const seg = D.segments;
    const names = seg.map(r => r.User_Segment.replace(/^\d_/, ''));
    mk('c3_pie', {
      title: title('用户结构', '5 类客群的用户占比'),
      tooltip: { formatter: (p) => `${p.name}<br/>${fmt(p.value)} 人（${p.percent}%）` },
      legend: { orient: 'vertical', right: 4, top: 'center', itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11 } },
      series: [{
        type: 'pie', radius: ['42%', '66%'], center: ['38%', '54%'],
        data: seg.map((r, i) => ({ name: names[i], value: r.Users })),
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        color: [C.blue, C.violet, C.slate, C.amber, '#cbd5e1']
      }]
    });

    const totOrd = seg.reduce((a, r) => a + r.Approx_Orders, 0);
    const totUsr = seg.reduce((a, r) => a + r.Users, 0);
    const segRev = seg.slice().reverse();      // y 轴自下而上，反转后核心客在顶部
    mk('c3_bar', {
      title: title('用户占比 vs 订单贡献占比', '订单 = 同一用户同一秒提交的一批商品'),
      grid: { left: 104, right: 34, top: 76, bottom: 26 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v) => v + '%' },
      legend: { top: 40, left: 4, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11 } },
      xAxis: { type: 'value', ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
      yAxis: { type: 'category', data: segRev.map(r => r.User_Segment.replace(/^\d_/, '')), ...axisStyle, axisTick: { show: false }, axisLabel: { fontSize: 10.5, color: '#475569' } },
      series: [
        { name: '用户占比', type: 'bar', barWidth: '32%', data: segRev.map(r => +(r.Users / totUsr * 100).toFixed(1)), itemStyle: { color: '#cbd5e1', borderRadius: 3 } },
        { name: '订单占比', type: 'bar', barWidth: '32%', data: segRev.map(r => +(r.Approx_Orders / totOrd * 100).toFixed(1)), itemStyle: { color: C.blue, borderRadius: 3 } }
      ]
    });

    const tb = el('tb_seg');
    if (tb) {
      tb.innerHTML = '<thead><tr><th>客群</th><th>人数</th><th>用户占比</th><th>近似订单</th><th>订单占比</th><th>人均活跃天</th><th>人均购买品类</th></tr></thead><tbody>' +
        seg.map(r => `<tr><td>${r.User_Segment}</td><td>${fmt(r.Users)}</td><td>${(r.Users / totUsr * 100).toFixed(2)}%</td>` +
          `<td>${fmt(r.Approx_Orders)}</td><td>${(r.Approx_Orders / totOrd * 100).toFixed(2)}%</td>` +
          `<td>${r.Avg_Active_Days}</td><td>${r.Avg_Buy_Cats}</td></tr>`).join('') +
        `<tr class="sum"><td>合计</td><td>${fmt(totUsr)}</td><td>100%</td><td>${fmt(totOrd)}</td><td>100%</td><td>—</td><td>—</td></tr></tbody>`;
    }
  }

  /* ---------------- Page 4 ---------------- */
  function page4() {
    const cat = D.category;
    const qColor = {
      '1_明星爆款(高流量+高转化)': C.blue,
      '2_流量陷阱/待优化(高流量+低转化)': C.red,
      '3_潜力高转(低流量+高转化)': C.green,
      '4_长尾低效(低流量+低转化)': C.slate
    };
    const groups = {};
    cat.forEach(r => { (groups[r.Quadrant] = groups[r.Quadrant] || []).push([r.PV, +(r.Buy_Conv_Rate * 100).toFixed(3), r.item_category]); });
    const pvMed = cat[0] ? cat[0].PV_Median_Line : 22674;
    const convMed = cat[0] ? +(cat[0].Conv_Median_Line * 100).toFixed(3) : 2.63;
    const sumPV = cat.reduce((a, r) => a + r.PV, 0), sumBuy = cat.reduce((a, r) => a + r.Buy, 0);
    const trap = cat.filter(r => String(r.Quadrant).startsWith("2_"));
    const trapPv = trap.reduce((a, r) => a + r.PV, 0) / sumPV;
    const trapBuy = trap.reduce((a, r) => a + r.Buy, 0) / sumBuy;
    mk('c4_scatter', {
      title: title('品类四象限：流量 × 转化率', `横轴 PV（对数）；恒线=中位 PV ${fmt(pvMed)}、转化 ${convMed}%；陷阱象限占 ${pct(trapPv)} PV / ${pct(trapBuy)} 购买`),
      grid: { left: 60, right: 36, top: 72, bottom: 52 },
      tooltip: {
        formatter: (p) => `类目 ${p.value[2]}<br/>PV ${fmt(p.value[0])}<br/>转化率 ${p.value[1]}%`
      },
      legend: { bottom: 2, left: 'center', itemWidth: 9, itemHeight: 8, textStyle: { fontSize: 10.5 } },
      xAxis: { type: 'log', name: 'PV', nameTextStyle: { fontSize: 10 }, ...axisStyle, splitLine: { lineStyle: { color: '#eef2f7' } } },
      yAxis: { type: 'value', name: '转化率 %', nameGap: 12, nameTextStyle: { fontSize: 10 }, ...axisStyle, splitLine: { lineStyle: { color: '#eef2f7' } } },
      series: Object.keys(groups).map(q => ({
        name: { '1_明星爆款(高流量+高转化)': '明星(高流量高转化)', '2_流量陷阱/待优化(高流量+低转化)': '陷阱(高流量低转化)', '3_潜力高转(低流量+高转化)': '潜力(低流量高转化)', '4_长尾低效(低流量+低转化)': '长尾(低流量低转化)' }[q] || q,
        type: 'scatter', symbolSize: 6, data: groups[q],
        itemStyle: { color: qColor[q] || C.slate, opacity: 0.75 },
        markLine: q.startsWith('1_') ? {
          silent: true, symbol: 'none',
          lineStyle: { type: 'dashed', color: '#64748b', width: 1 },
          label: { fontSize: 9, color: '#64748b' },
          data: [
            { xAxis: pvMed, label: { formatter: 'PV 中位 ' + fmt(pvMed), position: 'insideEndTop' } },
            { yAxis: convMed, label: { formatter: '转化中位 ' + convMed + '%', position: 'insideEndTop' } }
          ]
        } : undefined
      }))
    });

    // 大促弹性：涨跌 Top（y 轴自下而上，故把最大涨幅放到数组末尾）
    const g = D.b1.top_gainers.slice(0, 8).map(x => ({ ...x, kind: '涨' }));
    const l = D.b1.top_losers.slice(0, 8).map(x => ({ ...x, kind: '跌' }));
    const rows = [...l.slice().reverse(), ...g.slice().reverse()];
    mk('c4_lift', {
      title: title('大促周末的品类转化弹性 Top/Bottom', '转化率 = 购买/浏览；仅取两期 PV≥5,000 的类目'),
      grid: { left: 92, right: 64, top: 56, bottom: 26 },
      tooltip: { formatter: (p) => `类目 ${rows[p.dataIndex].cat}<br/>弹性 ${(rows[p.dataIndex].lift * 100).toFixed(1)}%` },
      xAxis: { type: 'value', ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
      yAxis: {
        type: 'category', data: rows.map(r => `${r.kind === '涨' ? '▲' : '▼'} ${r.cat}`),
        ...axisStyle, axisTick: { show: false }, axisLabel: { fontSize: 10, color: '#475569' }
      },
      series: [{
        type: 'bar', barWidth: '55%',
        data: rows.map(r => ({
          value: +(r.lift * 100).toFixed(1),
          itemStyle: { color: r.lift >= 0 ? C.green : C.red, borderRadius: 2 }
        })),
        label: { show: true, position: 'right', formatter: (p) => p.value + '%', fontSize: 9, color: '#475569' }
      }]
    });

    const tb = el('tb_bucket');
    if (tb) {
      const b = D.b1.by_bucket;
      const keys = Object.keys(b).sort();
      const pct1 = (v) => (v < 0 ? '-' : '') + (Math.round(Math.abs(v) * 1000) / 10).toFixed(1) + '%';
      tb.innerHTML = '<thead><tr><th>曝光规模分层</th><th>类目数</th><th>大促转化弹性（中位）</th></tr></thead><tbody>' +
        keys.map(k => `<tr><td>${k.replace(/^\d_/, '')}</td><td>${b[k].n}</td><td>${pct1(b[k].median_lift)}</td></tr>`).join('') +
        `<tr class="sum"><td>全部合格类目</td><td>${D.b1.qualified_categories}</td><td>${pct1(D.b1.median_conv_lift)}</td></tr></tbody>`;
    }
  }

  const pages = { p0: function () {}, p1: page1, p2: page2, p3: page3, p4: page4 };
  function show(id) {
    document.querySelectorAll('.page').forEach(s => s.classList.toggle('active', s.id === id));
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.page === id));
    if (!inited[id]) { inited[id] = true; pages[id](); }
    requestAnimationFrame(() => charts.forEach(c => c.resize()));
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  }
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => show(b.dataset.page)));
  window.addEventListener('resize', () => charts.forEach(c => c.resize()));

  // KPI 卡片
  const o = D.overview;
  const set = (k, v) => { const n = el(k); if (n) n.textContent = v; };
  set('k1', pct(o.Period_Buy_Rate, 2));
  set('k1s', `${fmt(o.Total_Buyers)} / ${fmt(o.Total_Users)} 人`);
  set('k2', fmt(o.Peak_UV));
  set('k2s', o.Peak_UV_Dt + '（周六）');
  set('k3', '+' + pct(o.Promo_Weekend_UV_Lift, 1));
  set('k3s', `${fmt(o.Normal_Weekend_Avg_UV)} → ${fmt(o.Promo_Weekend_Avg_UV)}`);
  set('k4', pct(o.UV_Weighted_Daily_Buy_Rate, 2));
  set('k4s', '注意：不是周期整体购买率');

  const boot = (location.hash || '').replace('#', '');
  show(pages[boot] ? boot : 'p0');
})();
