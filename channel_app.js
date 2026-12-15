(() => {
  const data = window.CHANNEL_DATA;
  const rows = data?.rows || [];
  const $ = id => document.getElementById(id);
  if (!$('channel-viz')) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct = value => typeof value === 'number' ? `${value.toFixed(2)}%` : '待核验';
  const bestRank = (row, month) => month === '2026-10' ? row.octRank : month === '2026-11' ? row.novRank : Math.min(row.octRank ?? 999, row.novRank ?? 999);
  const statusLabel = status => ({'占比缺失':'占比缺失','未找到同名商品':'未找到同名商品','页面处理未完成':'页面验证中','抓取失败':'页面读取失败'})[status] || status || '待核验';

  const pageSize = 5;
  let page = 0;
  $('channel-viz').insertAdjacentHTML('afterend', '<div class="table-footer" id="channel-viz-pager"><button type="button" data-step="-1">上一页</button><span aria-live="polite"></span><button type="button" data-step="1">下一页</button></div>');
  const pager = $('channel-viz-pager');

  function render() {
    const month = $('channel-month').value;
    const status = $('channel-status').value;
    const sort = $('channel-sort').value;
    const query = $('channel-search').value.trim().toLocaleLowerCase('zh-CN');
    const selected = rows.filter(row =>
      (month === 'all' || row.months.includes(month)) &&
      (status === 'all' || (status === 'verified') === (row.status === '已核验')) &&
      (!query || row.brand.toLocaleLowerCase('zh-CN').includes(query))
    );
    selected.sort((a,b) => {
      if (sort === 'rank') return bestRank(a,month)-bestRank(b,month) || a.brand.localeCompare(b.brand,'zh-CN');
      const av = a.status === '已核验' ? a[sort] : null;
      const bv = b.status === '已核验' ? b[sort] : null;
      if (av == null) return bv == null ? bestRank(a,month)-bestRank(b,month) : 1;
      if (bv == null) return -1;
      return bv-av || bestRank(a,month)-bestRank(b,month);
    });
    const pageCount = Math.max(1, Math.ceil(selected.length / pageSize));
    page = Math.min(page, pageCount - 1);
    const first = page * pageSize;
    const shown = selected.slice(first, first + pageSize);
    const verified = selected.filter(row => row.status === '已核验').length;
    $('channel-summary').innerHTML = [
      ['罗盘去重品牌',data.total,'10—11 月洗发水 Top 80'],
      ['蝉妈妈已核验',data.verified,'近 365 天销售额占比'],
      ['仍待核验',data.total-data.verified,'缺口在图中逐行标记'],
      ['当前筛选',selected.length,`${verified} 个已核验`]
    ].map(([label,value,note]) => `<div><span>${esc(label)}</span><strong>${value} 个</strong><small>${esc(note)}</small></div>`).join('');
    $('channel-viz-status').textContent = `共 ${selected.length} 个品牌 · ${verified} 个可绘制占比 · ${selected.length-verified} 个待核验`;
    pager.querySelector('span').textContent = `第 ${page + 1} / ${pageCount} 页 · ${shown.length ? first + 1 : 0}–${first + shown.length} / ${selected.length} 条`;
    pager.querySelector('[data-step="-1"]').disabled = page === 0;
    pager.querySelector('[data-step="1"]').disabled = page >= pageCount - 1;
    $('channel-viz').innerHTML = shown.map(row => {
      const rank = bestRank(row,month);
      const rankText = rank === 999 ? '—' : `#${rank}`;
      const productUrl = `https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=${encodeURIComponent(row.productId)}`;
      const links = `<a href="${esc(productUrl)}" target="_blank" rel="noopener noreferrer">罗盘商品</a>${row.chanmamaUrl ? ` · <a href="${esc(row.chanmamaUrl)}" target="_blank" rel="noopener noreferrer">蝉妈妈</a>` : ''}`;
      const label = `<div class="channel-viz-identity"><strong title="${esc(row.brand)}">${esc(row.brand)}</strong><span>${rankText} · ${row.months.map(m => m.slice(5)+'月').join('、')}</span><small title="${esc(row.product)}">${esc(row.product)}</small><small>${links}</small></div>`;
      if (row.status !== '已核验') return `<div class="channel-viz-row missing" role="listitem">${label}<div class="channel-viz-missing"><b>${esc(statusLabel(row.status))}</b><span>占比待核验，未绘图</span></div></div>`;
      const selfWidth = Math.max(0,Math.min(100,row.self));
      const creatorWidth = Math.max(0,Math.min(100-selfWidth,row.creator));
      const videoWidth = Math.max(0,Math.min(100,row.video));
      return `<div class="channel-viz-row" role="listitem">${label}<div class="channel-viz-metrics"><div class="channel-viz-values"><span>自营 <b>${pct(row.self)}</b></span><span>达人 <b>${pct(row.creator)}</b></span><span>视频 <b>${pct(row.video)}</b></span></div><div class="channel-viz-track" role="img" aria-label="${esc(row.brand)}自营${pct(row.self)}，达人${pct(row.creator)}"><i class="self" style="width:${selfWidth}%"></i><i class="creator" style="width:${creatorWidth}%"></i></div><div class="channel-video-line"><span>视频销售额</span><div class="channel-video-track" role="img" aria-label="${esc(row.brand)}视频销售额占比${pct(row.video)}"><i style="width:${videoWidth}%"></i></div><strong>${pct(row.video)}</strong></div></div></div>`;
    }).join('') || '<p class="channel-viz-empty">当前筛选没有品牌。</p>';
  }
  const resetPage = () => { page = 0; render(); };
  ['channel-month','channel-status','channel-sort'].forEach(id => $(id).addEventListener('change',resetPage));
  $('channel-search').addEventListener('input',resetPage);
  pager.addEventListener('click', event => { const button = event.target.closest('button[data-step]'); if (!button) return; page += Number(button.dataset.step); render(); });
  render();
})();

(() => {
  const tabs = document.getElementById('channel-category-filters');
  const shampoo = document.getElementById('channel-shampoo-view');
  const soap = document.getElementById('channel-soap-view');
  if (!tabs || !shampoo || !soap) return;
  const rows = window.CREATOR_MIX_SOAP?.rows || [];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const percent = value => (value * 100).toFixed(2) + '%';
  soap.innerHTML = '<div class="scope-banner channel-soap-note"><span class="scope-icon">i</span><span>洗发皂沿用用户补充的 9 个品牌成交占比。原表没有注明统计期间和数据平台，不能与洗发水近 365 天商品数据直接比较。</span></div>' +
    '<article class="panel channel-viz-panel channel-category-panel"><div class="panel-head"><div><h3>洗发皂 · 9 个品牌成交渠道结构</h3><p>原表自营、达人、商品卡三项占比；按自营占比排列</p></div></div>' +
    '<div class="channel-viz-legend"><span><i class="channel-key self"></i>自营</span><span><i class="channel-key creator"></i>达人</span><span><i class="channel-key card"></i>商品卡</span></div>' +
    '<div class="channel-viz" role="list">' + [...rows].sort((a,b)=>b.selfShare-a.selfShare).map(row =>
      '<div class="channel-viz-row" role="listitem"><div class="channel-viz-identity"><strong>'+esc(row.brand)+'</strong></div><div class="channel-viz-metrics"><div class="channel-viz-values"><span>自营 <b>'+percent(row.selfShare)+'</b></span><span>达人 <b>'+percent(row.creatorShare)+'</b></span><span>商品卡 <b>'+percent(row.cardShare)+'</b></span></div><div class="channel-viz-track channel-soap-track" role="img" aria-label="'+esc(row.brand)+'自营'+percent(row.selfShare)+'，达人'+percent(row.creatorShare)+'，商品卡'+percent(row.cardShare)+'"><i class="self" style="width:'+percent(row.selfShare)+'"></i><i class="creator" style="width:'+percent(row.creatorShare)+'"></i><i class="card" style="width:'+percent(row.cardShare)+'"></i></div></div></div>'
    ).join('') + '</div><div class="panel-foot">来源：用户补充表；平台和统计期间未注明。该类目的三项占比与洗发水视图的数据来源和口径不同。</div></article>';
  let soapPage = 0;
  const soapItems = [...soap.querySelectorAll('.channel-viz-row')];
  soap.querySelector('.channel-viz').insertAdjacentHTML('afterend', '<div class="table-footer" id="channel-soap-pager"><button type="button" data-step="-1">上一页</button><span aria-live="polite"></span><button type="button" data-step="1">下一页</button></div>');
  const soapPager = document.getElementById('channel-soap-pager');
  function renderSoapPage() {
    const pages = Math.max(1, Math.ceil(soapItems.length / 5));
    soapPage = Math.max(0, Math.min(soapPage, pages - 1));
    soapItems.forEach((item, index) => { item.hidden = Math.floor(index / 5) !== soapPage; });
    const first = soapPage * 5;
    soapPager.querySelector('span').textContent = `第 ${soapPage + 1} / ${pages} 页 · ${soapItems.length ? first + 1 : 0}–${Math.min(first + 5, soapItems.length)} / ${soapItems.length} 条`;
    soapPager.querySelector('[data-step="-1"]').disabled = soapPage === 0;
    soapPager.querySelector('[data-step="1"]').disabled = soapPage >= pages - 1;
  }
  soapPager.addEventListener('click', event => { const button = event.target.closest('button[data-step]'); if (!button) return; soapPage += Number(button.dataset.step); renderSoapPage(); });
  renderSoapPage();
  function show(category) {
    shampoo.hidden = category !== 'shampoo';
    soap.hidden = category !== 'soap';
    tabs.innerHTML = [['shampoo','洗发水'],['soap','洗发皂']].map(([key,label]) =>
      '<button type="button" data-category="'+key+'" aria-pressed="'+(key===category)+'">'+label+'</button>').join('');
    tabs.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>show(button.dataset.category)));
  }
  show('shampoo');
})();
