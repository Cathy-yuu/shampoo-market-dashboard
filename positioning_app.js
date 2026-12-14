(() => {
  const data = window.POSITIONING_DATA;
  const map = document.getElementById('positioning-map');
  const kpis = document.getElementById('positioning-kpis');
  const dimensionSelect = document.getElementById('positioning-dimension');
  const categorySelect = document.getElementById('positioning-category');
  const status = document.getElementById('positioning-map-status');
  if (!map || !kpis || !dimensionSelect || !categorySelect || !status) return;
  if (!data || !Array.isArray(data.records) || !data.records.length) {
    map.textContent = '定位数据未加载。请重新生成竞品拆解数据。';
    return;
  }

  const esc = value => String(value == null || value === '' ? '—' : value)
    .replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const colors = ['#178b86', '#5276c6', '#d79a52', '#866bb5', '#67a48f', '#bf7590', '#6f98b2'];
  const dimensions = {
    position: '产品定位 / 研究分组',
    coreEfficacyGroups: '核心功效分组',
    sourceGroup: '原表板块',
    tag: '成分标签',
    sellingPointPosition: '直播间主讲卖点',
    endorsementType: '背书类型',
    channelTactic: '产品渠道打法',
  };

  function categoriesOf(record, dimension) {
    if (dimension === 'coreEfficacyGroups') return record.coreEfficacyGroups?.length
      ? record.coreEfficacyGroups : ['未填写'];
    return [record[dimension] || '未填写'];
  }

  function valuesForDimension(dimension) {
    const values = [...new Set(data.records.flatMap(record => categoriesOf(record, dimension)))];
    const prescribed = dimension === 'position' ? data.groups
      : dimension === 'coreEfficacyGroups' ? data.coreEfficacyGroupOrder
      : dimension === 'sourceGroup' ? data.sourceGroups
      : dimension === 'sellingPointPosition' ? data.sellingPointGroups : null;
    return prescribed
      ? prescribed.filter(value => values.includes(value))
      : values.sort((a, b) => data.records.filter(record => categoriesOf(record, dimension).includes(b)).length
        - data.records.filter(record => categoriesOf(record, dimension).includes(a)).length || a.localeCompare(b, 'zh-CN'));
  }

  function refreshCategories() {
    const dimension = dimensionSelect.value;
    const values = valuesForDimension(dimension);
    categorySelect.innerHTML = '<option value="">全部类别</option>'
      + values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');
    categorySelect.value = '';
  }

  function renderMap() {
    const dimension = dimensionSelect.value;
    const category = categorySelect.value;
    const groups = valuesForDimension(dimension)
      .filter(name => !category || name === category)
      .map((name, index) => ({name, color: colors[index % colors.length], records: data.records.filter(record => categoriesOf(record, dimension).includes(name))}));
    const max = Math.max(1, ...groups.map(group => group.records.length));
    const visibleRecords = [...new Set(groups.flatMap(group => group.records))];
    kpis.innerHTML = [
      ['资料行', visibleRecords.length, `全部 ${data.records.length} 条`],
      ['品牌', new Set(visibleRecords.map(record => record.brand)).size, '按品牌名称去重'],
      ['商品链接', visibleRecords.filter(record => record.productUrl).length, '其余原表未填写'],
    ].map(([name, value, note]) => `<div><span>${esc(name)}</span><strong>${value}</strong><small>${esc(note)}</small></div>`).join('');
    status.textContent = `${dimensions[dimension]} · ${category || '全部类别'} · ${visibleRecords.length} 条资料行${dimension === 'coreEfficacyGroups' ? '（商品可属于多个功效分组）' : ''}`;
    map.innerHTML = groups.map(group => `
      <div class="positioning-row">
        <div class="positioning-name"><i style="background:${group.color}"></i><strong>${esc(group.name)}</strong></div>
        <div class="positioning-content">
          <div class="positioning-track" aria-label="${esc(group.name)}：${group.records.length} 条资料行"><span style="width:${(group.records.length/max*100).toFixed(1)}%;background:${group.color}"></span></div>
          <div class="positioning-brands">${group.records.map(record => `<span>${esc(record.displayName || record.brand)}</span>`).join('')}</div>
        </div>
        <div class="positioning-count"><strong>${group.records.length}</strong><span>条</span></div>
      </div>`).join('');
  }

  dimensionSelect.addEventListener('change', () => { refreshCategories(); renderMap(); });
  categorySelect.addEventListener('change', renderMap);
  refreshCategories();
  renderMap();
})();
