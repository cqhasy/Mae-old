'use strict';

const roleKey = `mae-sample:role:v1:${location.pathname}`;

function warnVolatileSample() {
  if (document.getElementById('sample-warning')) return;
  const notice = document.createElement('div');
  notice.id = 'sample-warning';
  notice.className = 'notice warn';
  notice.setAttribute('role', 'status');
  notice.textContent = '浏览器无法保存本次演示。刷新后可能丢失身份和操作记录。';
  document.getElementById('content').before(notice);
}

function savedRole() {
  let readonly = false;
  try {
    readonly = sessionStorage.getItem(roleKey) === 'readonly';
    sessionStorage.setItem(roleKey, readonly ? 'readonly' : 'maintainer');
  } catch {
    warnVolatileSample();
  }
  return readonly;
}

window.model = {
  readonly: savedRole(),
  activeRelease: '',
  apps: [
    ['api', '订单 API', 'trade-api', 'v2.8.3', 6, 6, 'R17', 'R18', 'server', 'a10dc853f93b02c6'],
    ['web', '订单前端', 'trade-web', 'v3.4.1', 3, 3, 'R12', 'R12', 'window', '831ebe96456af310'],
    ['worker', '异步任务', 'trade-api', 'v2.8.3', 2, 3, 'R9', 'R9', 'layers', '59fce208add44f66'],
    ['db', '订单数据库', 'trade-data', 'v8.0.36', 5, 5, 'R6', 'R7', 'database', 'bb8a609c3fd34ebe'],
    ['cache', '订单缓存', 'trade-data', 'v7.2.4', 3, 3, 'R4', 'R4', 'box', 'c21af0e4202d47ed']
  ].map(([id, label, ns, version, ready, total, verified, saved, glyph, hash]) => ({
    id, label, instance: `order-${id}-prod`, ns, version, ready, total,
    status: ready === total ? '正常' : '异常', verified, saved, glyph, digest: `sha256:${hash.repeat(4)}`
  }))
};

const glyphs = {
  layers: 'M3 7 12 2l9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  box: 'M3 7 12 2l9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  window: 'M3 4h18v16H3zM3 9h18M6 6.5h.2M9 6.5h.2',
  database: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM6.5 7h.5M6.5 17h.5M16 7h2M16 17h2',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 16v-5M12 7.5v.3',
  check: 'M4 12l5 5L20 6',
  alert: 'M10.3 4.5a2 2 0 0 1 3.4 0L22 19q.5 2-2 2H4q-2.5 0-2-2zM12 10v4m0 3v.3',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 7v5l3 2',
  refresh: 'M20 4v5h-5M4 20v-5h5M20 9A8.5 8.5 0 0 0 4 8M4 15a8.5 8.5 0 0 0 16 1',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l14 8-14 8z',
  shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 11.5l2.5 2.5 5-5',
  link: 'M10 14l4-4M9 8l3-3a5 5 0 0 1 7 7l-3 3M15 16l-3 3a5 5 0 0 1-7-7l3-3',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  plus: 'M12 5v14M5 12h14',
  rocket: 'M8 12Q12 3 21 3q0 9-9 13zM8 12H3l4-5h4M12 16v5l5-4v-4M7 16q-3 0-4 5 5-1 5-4M15 9a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  network: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  eye: 'M2 12q10-16 20 0-10 16-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6',
  history: 'M3 4v6h6M3.5 10a9 9 0 1 1 .5 6M12 7v5l3 2',
  search: 'M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0M16 16l5 5',
  x: 'M6 6l12 12M6 18 18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  'arrow-left': 'M20 12H4m7-7-7 7 7 7',
  'arrow-right': 'M4 12h16m-7-7 7 7-7 7',
  'chevron-right': 'M9 5l7 7-7 7',
  'chevron-down': 'M5 9l7 7 7-7'
};

function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name] || glyphs.box}"/></svg>`;
}

function esc(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function statusDot(label, tone = 'good') {
  return `<span class="status-dot ${esc(tone)}">${esc(label)}</span>`;
}

const dialog = document.getElementById('dialog');
const content = document.getElementById('content');
let toastTimeout;

function toast(text) {
  const region = document.getElementById('toast');
  region.textContent = text;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { region.textContent = ''; }, 3200);
}

function modal(title, body, footer = '') {
  const replacing = dialog.open;
  const paused = !model.readonly && Releases.automatic()
    ? '<div class="muted small" role="status">发布演示暂停，关闭窗口后继续。</div>' : '';
  dialog.innerHTML = `<header class="dialog-title row between"><h2 id="dialog-title">${esc(title)}</h2>
    <button class="icon-button" aria-label="关闭对话框" onclick="closeModal()">${icon('x', 18)}</button></header>
    <div class="dialog-content">${paused}${body}</div>${footer ? `<footer class="dialog-actions row">${footer}</footer>` : ''}`;
  if (!replacing) dialog.showModal();
  dialog.scrollTop = 0;
  const target = dialog.querySelector('[autofocus]') || (replacing && dialog.querySelector('.dialog-title button'));
  if (target) target.focus({ preventScroll: true });
}

function closeModal() {
  dialog.close();
  dialog.replaceChildren();
}

const pages = ['service', 'instance', 'set', 'resources', 'release', 'releases'];
const serviceTabs = [['', '应用实例', model.apps.length], ['references', '公共引用', 1], ['snapshots', '组成快照', 1]];
const savedComposition = model.apps.map(app => ({ ...app }));
const filters = { query: '', status: '', ns: '' };
let page = 'service';
let subject = '';
let serviceOrigin = '';

function route() {
  const [destination, id = ''] = location.hash.slice(1).split('/');
  if (page === 'service' && ['instance', 'set'].includes(destination)) {
    serviceOrigin = document.activeElement.closest('.service-page') ? document.activeElement.id : '';
  } else if (destination && destination !== 'service') {
    serviceOrigin = '';
  }
  page = pages.includes(destination) ? destination : 'service';
  subject = /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : '';
  if (page === 'service' && !serviceTabs.some(([tab]) => tab === subject)) subject = '';
  closeModal();
  render();
  content.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (page === 'service' && serviceOrigin) {
    const origin = document.getElementById(serviceOrigin);
    if (origin?.getClientRects().length) origin.focus();
    else content.querySelector('#clear-filters:not([hidden])')?.focus();
    serviceOrigin = '';
  }
}

function go(destination, id = '') {
  const hash = `#${destination}${id ? `/${id}` : ''}`;
  if (hash !== location.hash) history.pushState(null, '', hash);
  route();
}

function navItem(target, iconName, label, id = '', active = false) {
  return `<button class="nav-item${active ? ' current' : ''}" ${active ? 'aria-current="page"' : ''}
    onclick="go('${target}','${id}')">${icon(iconName, 17)}${esc(label)}</button>`;
}

function navigation() {
  const shortcuts = model.apps.filter(app => ['api', 'db'].includes(app.id));
  return `<button class="find" onclick="showSearch()">${icon('search')}快速查找<kbd>⌘ K</kbd></button>
    <nav aria-label="产品入口"><span class="nav-label">工作区</span>
    ${navItem('service', 'grid', '应用管理', '', ['service', 'instance'].includes(page))}
    ${navItem('resources', 'layers', '资源管理', '', ['resources', 'set'].includes(page))}
    ${navItem('releases', 'history', '发布记录', '', ['release', 'releases'].includes(page))}
    <span class="nav-label">快捷访问</span>
    ${shortcuts.map(app => navItem('instance', app.glyph, app.label, app.id)).join('')}
    ${navItem('set', 'shield', 'order-ingress', 'net')}</nav>
    <div class="rail-footer">
      <button class="nav-item" onclick="resetSample()">${icon('refresh', 16)}重置样例</button>
      <button class="profile" onclick="switchRole()" aria-label="切换演示身份">
        <span class="avatar">林</span><span>林晓<span class="muted small" style="display:block">${model.readonly ? '只读成员' : '项目维护人'}</span></span>
        ${icon('chevron-down', 15)}
      </button>
    </div>`;
}

function showSearch() {
  modal('快速查找', `<input type="search" autofocus id="lookup" placeholder="服务、实例、命名空间或集合" aria-label="快速查找" oninput="lookup(this.value)">
    <div id="matches" aria-label="查找结果"></div>`);
  lookup('');
}

function lookup(query) {
  const entries = [
    ['service', '', 'grid', '订单服务', '交易平台'],
    ...model.apps.map(app => ['instance', app.id, app.glyph, app.label, `实例 · ${app.instance} · ${app.ns}`]),
    ...Resources.searchEntries().map(item => ['set', item.id, 'layers', item.name, `集合 · ${item.ns}`]),
    ['resources', '', 'layers', '资源管理', '全部集合'],
    ['releases', '', 'history', '发布记录', '订单服务']
  ];
  const results = entries.filter(item => item.slice(3).join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  document.getElementById('matches').innerHTML = results.map(([target, id, glyph, name, detail]) =>
    `<button class="lookup-item" data-subject="${esc(id)}" onclick="go('${target}',this.dataset.subject)">${icon(glyph)}<span>${esc(name)}</span><span class="small muted">${esc(detail)}</span></button>`
  ).join('') || '<p class="muted pad">没有匹配项</p>';
}

function switchRole() {
  modal('切换演示身份', `<div class="stack">${[false, true].map(readonly =>
    `<button class="lookup-item" onclick="setRole(${readonly})">${icon(readonly ? 'eye' : 'shield', 18)}
    <span>${readonly ? '只读成员' : '项目维护人'}<span class="small muted" style="display:block">
    ${readonly ? '查看运行状态、修订差异与发布记录' : '发布、维护实例与管理资源'}</span></span>
    ${model.readonly === readonly ? icon('check') : '<span></span>'}</button>`).join('')}</div>`);
}

function setRole(readonly) {
  model.readonly = readonly;
  try {
    sessionStorage.setItem(roleKey, readonly ? 'readonly' : 'maintainer');
  } catch {
    warnVolatileSample();
  }
  closeModal();
  render();
  document.querySelector('#topbar .cluster button').focus({ preventScroll: true });
  toast(readonly ? '已切换至只读成员' : '已切换至项目维护人');
}

function resetSample() {
  modal('重置演示数据？', '清除本标签页的操作记录、待核实请求、草稿和新增集合，以维护人身份返回订单服务。', `
    <button class="btn" onclick="closeModal()">取消</button>
    <button class="btn primary danger" onclick="restartSample()">重置样例</button>`);
}

function restartSample() {
  Resources.clearSample();
  Instances.clearSample();
  Releases.clearSample();
  try {
    sessionStorage.removeItem(roleKey);
  } catch {
    warnVolatileSample();
  }
  location.replace(location.pathname + '#service'); location.reload();
}

function chromeFor(title) {
  const resources = ['set', 'resources'].includes(page);
  const trail = resources
    ? [page === 'set' ? '<button onclick="go(\'resources\')">资源管理</button>' : '']
    : ['<span>应用管理</span>', '<span>交易平台</span>', page === 'service' ? '' : '<button onclick="go(\'service\')">订单服务</button>',
      page === 'release' && title === '发布详情' ? '<button onclick="go(\'releases\')">发布记录</button>' : ''];
  const brand = `<div class="brand"><svg width="29" height="28" viewBox="0 0 30 28" aria-hidden="true">
    <path fill="currentColor" d="M1 23V7l6-3 8 10 8-10 6 3v16l-6 3V13l-8 10-8-10v13z"/>
    <path fill="#74a6ff" d="m10 5 5-3 5 3-5 6z"/></svg>MAE</div>`;
  document.getElementById('rail').innerHTML = brand + navigation();
  document.getElementById('topbar').innerHTML = `<nav class="crumbs" aria-label="当前位置">
    <button class="mobile-menu icon-button" aria-label="展开导航" onclick="modal('MAE', navigation())">${icon('menu', 19)}</button>
    ${[...trail, `<span>${esc(title)}</span>`].filter(Boolean).join(icon('chevron-right', 13))}</nav>
    <div class="cluster">${icon('network', 15)}<span class="mono">mae-prod-01</span>
    <span class="divider"></span><button class="row" aria-label="切换演示身份" onclick="switchRole()">${model.readonly ? icon('lock', 14) + '只读' : '离线样例'}${icon('chevron-down', 13)}</button></div>`;
  document.title = `${title} · MAE`;
}

function render() {
  const app = model.apps.find(item => item.id === subject);
  const views = {
    service: ['订单服务', service],
    resources: ['资源管理', () => Resources.list()],
    set: [page === 'set' ? Resources.name(subject) : '', () => Resources.view(subject)],
    instance: [app?.label || '实例详情', () => Instances.view(subject)],
    release: [subject === 'current' || subject.startsWith('REL-') ? '发布详情' : '发起发布', () => Releases.view(subject)],
    releases: ['发布记录', () => Releases.list()]
  };
  const [title, view] = views[page];
  content.innerHTML = view();
  chromeFor(title);
}

function releaseButton() {
  if (model.activeRelease) return `<button id="service-progress" class="btn primary" onclick="go('release','current')">${icon('activity')}发布进度</button>`;
  if (model.readonly) return '';
  return `<button id="service-release" class="btn primary" onclick="go('release')">${icon('rocket', 15)}发布</button>`;
}

function service() {
  return `<div class="stack service-page">
    <div class="page-head"><div class="row service-title"><span class="service-symbol">${icon('network', 25)}</span>
      <div><h1>订单服务</h1><span class="muted mono">order-service</span></div>
    </div><div class="row"><button id="service-history" class="btn" onclick="go('releases')">${icon('history', 15)}发布记录</button>${releaseButton()}</div></div>
    <nav class="tabs" aria-label="服务内容">${serviceTabs.map(([tab, label, count]) =>
      `<button onclick="go('service','${tab}')" ${subject === tab ? 'class="active" aria-current="page"' : ''}>${label}<span class="count">${count}</span></button>`
    ).join('')}</nav>
    ${subject === 'references' ? references() : subject === 'snapshots' ? snapshots() : instances()}
  </div>`;
}

function refreshService() {
  const current = content.querySelector('.service-page');
  if (!current) return false;
  const next = document.createElement('template');
  next.innerHTML = service();
  const focus = document.activeElement;
  for (const selector of ['.page-head', '.service-overview', '.sample-time', '#instance-table', '.composition tbody']) {
    const previous = current.querySelector(selector);
    if (!previous) continue;
    const replacement = next.content.querySelector(selector);
    if (!previous.isEqualNode(replacement)) previous.replaceWith(replacement);
  }
  if (focus && !focus.isConnected) {
    const equivalent = document.getElementById(focus.id);
    if (equivalent) equivalent.focus({ preventScroll: true });
    else (current.querySelector('#clear-filters:not([hidden])') || current.querySelector('.tabs .active')).focus();
  }
  return true;
}

function references() {
  return `<section class="panel"><div class="section-head"><h2>公共消息队列</h2>${statusDot('引用可用')}</div>
    <div class="scroll"><table class="table"><thead><tr><th>提供方</th><th>引用实例</th><th>授权范围</th></tr></thead>
    <tbody><tr><td>基础服务组</td><td class="mono">mq-shared-prod</td><td>仅使用</td></tr></tbody></table></div>
    <div class="table-note">提供方独立维护，不随订单服务发布或回滚。</div></section>`;
}

function snapshots() {
  const active = model.activeRelease && Releases.summary().find(order => order.id === model.activeRelease);
  const rows = savedComposition.map(entry => {
    const app = model.apps.find(item => item.id === entry.id);
    const uncertain = app.status !== '正常' || active && active.targets.includes(app.id);
    const changed = app.digest !== entry.digest || app.verified !== entry.verified;
    return `<tr><td><button id="snapshot-${entry.id}" class="link" onclick="go('instance','${entry.id}')">${entry.label}</button></td>
      <td class="mono">${entry.verified}</td><td class="mono">${entry.version}</td><td>
      ${uncertain ? statusDot('待核实', 'warn') : changed ? statusDot('有变化', 'blue') : statusDot('一致')}</td></tr>`;
  }).join('');
  return `<section class="panel composition"><div class="section-head"><h2>订单服务 · 版本 23</h2>
    <span class="muted small">已核实组成 · 样例时间 13:25:00</span></div>
    <div class="scroll"><table class="table"><thead><tr><th>应用</th><th>主集合修订</th><th>当时镜像</th><th>对比当前</th></tr></thead>
    <tbody>${rows}</tbody></table></div><div class="table-note">公共引用：mq-shared-prod · 仅记录引用关系，不包含提供方版本。</div></section>`;
}

function healthChart() {
  const groups = [['正常', 'green'], ['异常', 'red'], ['维护中', 'amber']].map(([name, color]) =>
    ({ name, color, count: model.apps.filter(app => app.status === name).length }));
  const visibleGroups = groups.filter(group => group.count).length;
  const gap = visibleGroups > 1 ? 1.2 : 0;
  let offset = 0;
  const arcs = groups.map(({ count, color }) => {
    if (!count) return '';
    const length = (100 - visibleGroups * gap) * count / model.apps.length;
    const arc = `<circle cx="40" cy="40" r="34" fill="none" stroke="var(--${color})" stroke-width="7"
      pathLength="100" stroke-dasharray="${length} 100" stroke-dashoffset="${-offset}"
      onclick="document.getElementById('health-${color}').click()" />`;
    offset += length + gap;
    return arc;
  }).join('');
  return `<section><h2>实例健康</h2><div class="health-chart">
    <div class="health-ring" aria-hidden="true"><svg viewBox="0 0 80 80">${arcs}</svg>
      <span><strong>${groups[0].count}</strong>/${model.apps.length}</span></div>
    <div class="health-key">${groups.filter(group => group.count).map(({ name, color, count }) =>
      `<button id="health-${color}" data-filter="status" data-value="${name}" aria-pressed="${filters.status === name}" onclick="drillInto(this)">
        <span class="row"><i style="background:var(--${color})"></i>${name}</span><strong>${count}</strong></button>`).join('')}</div>
    </div></section>`;
}

function replicaChart() {
  const byNamespace = new Map();
  let ready = 0;
  let total = 0;
  for (const app of model.apps) {
    const group = byNamespace.get(app.ns) || { ready: 0, total: 0 };
    group.ready += app.ready;
    group.total += app.total;
    byNamespace.set(app.ns, group);
    ready += app.ready;
    total += app.total;
  }
  return `<section><h2>副本 · 就绪 / 期望 <span>${ready} / ${total}</span></h2>
    ${Array.from(byNamespace, ([ns, group]) => `<button id="scope-${esc(ns)}" class="ns-bar" data-filter="ns" data-value="${esc(ns)}"
      aria-pressed="${filters.ns === ns}" onclick="drillInto(this)">
      <span class="mono">${esc(ns)}</span>
      <span class="ns-track" aria-hidden="true"><i style="width:${group.total ? group.ready / group.total * 100 : 0}%"></i></span>
      <span class="${group.ready < group.total ? 'shortfall' : ''}">${group.total ? `${group.ready}/${group.total}` : '—'}</span>
    </button>`).join('')}</section>`;
}

function attention() {
  const pending = model.apps.filter(app => app.saved !== app.verified);
  const policy = Resources.searchEntries().find(item => item.id === 'net');
  const active = model.activeRelease && Releases.summary().find(order => order.id === model.activeRelease);
  const issues = model.apps.filter(app => app.status !== '正常').map(app => {
    const observed = Instances.observation(app);
    const reason = app.status === '异常' && app.id === 'worker' ? '镜像拉取失败' : observed.state;
    const block = observed.recoveryBlock ? `<span class="recovery-block">${esc(observed.recoveryBlock)}</span>` : '';
    return `<button id="issue-${app.id}" class="attention-item" onclick="go('instance','${app.id}')">
      ${icon('alert', 14)}${esc(app.label)}<span class="${app.status === '异常' ? 'shortfall' : ''}">${esc(reason)}</span>${icon('chevron-right', 13)}${block}</button>`;
  });
  if (active) {
    const notice = Releases.pauseNotice();
    issues.unshift(`<button id="issue-release" class="attention-item" onclick="go('release','current')">
      ${icon('activity', 14)}${esc(active.id)}<span class="${['unknown', 'partial'].includes(active.stage) ? 'shortfall' : ''}">${esc(active.label || '发布中')}</span>${icon('chevron-right', 13)}
      ${notice ? `<span class="pause-note muted">${esc(notice)}</span>` : ''}</button>`);
  }
  if (pending.length) issues.push(`<button id="issue-saved" class="attention-item" data-filter="status" data-value="saved" aria-pressed="${filters.status === 'saved'}" onclick="drillInto(this)">
    ${icon('file', 14)}主集合待部署<span>${pending.length} 个实例</span>${icon('chevron-right', 13)}</button>`);
  if (policy) issues.push(`<button id="issue-net" class="attention-item" onclick="go('set','net')">
    ${icon('shield', 14)}${esc(policy.name)}<span>${policy.unknown ? '待核实' : policy.pending ? `R${policy.verified} → R${policy.saved}` : `R${policy.verified} 已验证`}</span>${icon('chevron-right', 13)}</button>`);
  return `<section class="attention"><h2>运行与变更</h2>${issues.join('')}</section>`;
}

function instances() {
  const statuses = [['', '全部状态'], ['异常', '异常'], ['正常', '正常'], ['维护中', '维护中'], ['saved', '待部署']];
  const matches = matchingInstances();
  const times = model.apps.map(Instances.sample).sort();
  const observation = times[0] === times.at(-1) ? times[0] : `${times[0]}–${times.at(-1)}`;
  return `<div class="service-overview panel">${healthChart()}${replicaChart()}${attention()}</div>
    <div class="service-tools row between"><div class="row">
    <label class="search-box">${icon('search')}<input type="search" aria-label="筛选实例" value="${esc(filters.query)}"
      placeholder="应用、实例或命名空间" oninput="filterInstances('query',this.value)"></label>
    <select aria-label="按状态筛选" onchange="filterInstances('status',this.value)">
      ${statuses.map(([value, label]) => `<option value="${value}" ${filters.status === value ? 'selected' : ''}>${label}</option>`).join('')}
    </select><button id="ns-tag" class="pill row" onclick="filterInstances('ns','')" ${filters.ns ? '' : 'hidden'} aria-label="清除命名空间筛选"><span>${esc(filters.ns)}</span>${icon('x', 13)}</button>
    <button class="link small" id="clear-filters" onclick="clearFilters()" ${Object.values(filters).some(Boolean) ? '' : 'hidden'}>清除筛选</button>
    </div><span class="row muted small sample-time">${icon('clock', 14)}全服务副本观测 ${observation}</span></div>
    <div id="instance-table" class="panel"><table class="table service-table" aria-label="应用实例"><thead><tr>
      <th>应用 / 实例</th><th>命名空间</th><th>运行镜像</th><th>运行状态</th><th>就绪 / 期望</th><th>主集合修订</th><th aria-label="查看"></th>
    </tr></thead><tbody>${instanceRows(matches)}</tbody></table>
    <div class="table-note"><span id="instance-count" role="status">共 ${matches.length} 个实例</span>
      <span>${model.activeRelease ? '发布中显示最近核实的稳定版本 · ' : ''}主集合：已验证 → 已保存</span></div></div>`;
}

function refreshTable() {
  if (!Object.values(filters).some(Boolean)) content.querySelector('.service-page').style.minHeight = '';
  for (const button of content.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', filters[button.dataset.filter] === button.dataset.value);
  }
  const tag = document.getElementById('ns-tag');
  tag.hidden = !filters.ns;
  tag.querySelector('span').textContent = filters.ns;
  document.getElementById('clear-filters').hidden = !Object.values(filters).some(Boolean);
  document.querySelector('.service-tools select').value = filters.status;
  const search = document.querySelector('.service-tools input');
  if (search.value !== filters.query) search.value = filters.query;
  const matches = matchingInstances();
  document.querySelector('.service-table tbody').innerHTML = instanceRows(matches);
  document.getElementById('instance-count').textContent = `共 ${matches.length} 个实例`;
}

function filterInstances(field, value) {
  filters[field] = value;
  refreshTable();
  if (field === 'ns' && !value) document.querySelector('.service-tools input').focus();
}

function clearFilters() {
  Object.assign(filters, { status: '', ns: '', query: '' });
  refreshTable();
  document.querySelector('.service-tools input').focus();
}

function drillInto(button) {
  const { filter, value } = button.dataset;
  const selected = filters[filter] === value;
  const service = content.querySelector('.service-page');
  const bounds = button.getBoundingClientRect();
  if (window.scrollY && bounds.bottom > 0 && bounds.top < window.innerHeight) {
    const bottom = parseFloat(getComputedStyle(content).paddingBottom);
    service.style.minHeight = `${Math.ceil(window.innerHeight - service.getBoundingClientRect().top - bottom)}px`;
  }
  filterInstances(filter, selected ? '' : value);
  if (document.querySelector('.service-tools').getBoundingClientRect().bottom > window.innerHeight) {
    document.querySelector('.service-tools').scrollIntoView({ block: 'start' });
  }
}

function matchingInstances() {
  return model.apps.filter(app => {
    const matching = [app.label, app.instance, app.ns].some(value => value.toLowerCase().includes(filters.query.trim().toLowerCase()));
    return matching && (!filters.ns || app.ns === filters.ns) &&
      (!filters.status || (filters.status === 'saved' ? app.saved !== app.verified : app.status === filters.status));
  });
}

function instanceRows(matches) {
  if (!matches.length) return '<tr><td colspan="7" class="muted">没有符合条件的实例</td></tr>';
  return matches.map(app => {
    const open = `go('instance','${app.id}')`;
    const failed = app.status === '异常';
    const pending = app.saved !== app.verified;
    const observed = Instances.observation(app);
    return `<tr>
      <td><button id="instance-${app.id}" class="cell-name" onclick="${open}"><span class="type-icon">${icon(app.glyph, 18)}</span>
        <span><strong>${esc(app.label)}</strong><span class="mono muted">${esc(app.instance)}</span></span></button></td>
      <td class="mono" data-label="命名空间">${esc(app.ns)}</td>
      <td class="mono" data-label="镜像">${esc(observed.image)}</td>
      <td>${failed ? `<button id="diagnose-${app.id}" class="row diagnose" onclick="${open}">${statusDot(app.id === 'worker' ? '拉取失败' : '异常', 'bad')}${icon('chevron-right', 13)}</button>`
        : statusDot(observed.state, observed.state === '正常' ? 'good' : 'warn')}</td>
      <td data-label="就绪 / 期望"><span class="${failed ? 'shortfall' : ''}">${app.ready}/${app.total}</span></td>
      <td data-label="主集合"><button id="revision-${app.id}" class="rev" onclick="go('set','${app.id}')" aria-label="${esc(app.label)}主集合，已验证 ${esc(app.verified)}，已保存 ${esc(app.saved)}${pending ? '，查看差异' : ''}">
        <span class="mono">${esc(app.verified)}${pending ? ` → ${esc(app.saved)}` : ''}</span>${pending ? '<span class="saved-flag">待部署</span>' : ''}</button></td>
      <td><button id="view-${app.id}" class="action-arrow" aria-label="查看${esc(app.label)}" onclick="${open}">${icon('chevron-right', 16)}</button></td>
    </tr>`;
  }).join('');
}

window.addEventListener('popstate', route);
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!dialog.open) showSearch();
  }
  if (event.isComposing || !dialog.open || !dialog.querySelector('#lookup')) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeModal();
    return;
  }
  const results = Array.from(dialog.querySelectorAll('#matches button'));
  if (event.key === 'Enter' && event.target.id === 'lookup') results[0]?.click();
  if (['ArrowDown', 'ArrowUp'].includes(event.key) && results.length) {
    event.preventDefault();
    const items = [dialog.querySelector('#lookup'), ...results];
    const next = items.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
    items[(next + items.length) % items.length].focus();
  }
});
Instances.restoreSample();
Releases.restoreSample();
route();
