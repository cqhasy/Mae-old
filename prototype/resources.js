window.Resources = (() => {
  const cluster = 'mae-prod-01';
  const sample = '14:32:08';
  const locationUid = 'b921…4a80';
  const consumers = ['api', 'worker'];
  const source = 'trade-web / app=order-web';
  const storageKey = `mae:resources:s4:${location.pathname}`;
  const validName = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
  const preparationDelay = 2000;
  const timers = new Map();
  const initialPolicy = () => ({
    id: 'net', name: 'order-ingress', ns: 'trade-api', owner: '平台网络组', scope: '平台范围',
    binding: 'B-031', uid: '78db…921e', verified: 3, saved: 4, ready: true,
    revisions: [{ number: 3, ports: [8080], verified: true }, { number: 4, ports: [8080, 8443] }]
  });
  let policies = [initialPolicy()];
  let storage = 'initial';
  const custom = {
    id: 'archive-cr', name: 'order-archive', ns: 'trade-data', scope: '交易平台', owner: '订单服务组',
    kind: 'ArchivePolicy', saved: 1
  };
  let filter = 'all';
  let stateFilter = 'all';
  let query = '';
  let current = null;
  let plan = null;
  let sequence = 320;
  let registration = null;

  const styles = `<style>
    .res-page{container:resources / inline-size;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0;font-size:13px;font-variant-numeric:tabular-nums}
    @supports(anchor-name:--res-start){
      .res-page{anchor-name:--res-start}
      #workspace:has(.res-page)~#toast{position:absolute;top:anchor(--res-start top);left:anchor(--res-start center);bottom:auto;transform:translate(-50%,-100%);font-size:12px;line-height:18px;padding:0 6px;color:var(--ink);background:var(--soft);box-shadow:none}
    }
    .res-page .page-head{align-items:flex-start;gap:10px}
    .res-page h1{margin-bottom:4px;font-size:22px;overflow-wrap:anywhere}
    .res-page h2{font-size:14px}
    .res-page :is(.mono,.muted),.res-dialog .muted{font-size:12px;overflow-wrap:anywhere}
    .res-page .link{min-width:26px;min-height:26px;white-space:normal;overflow-wrap:anywhere;text-align:left}
    .res-page .btn.sm,.res-action.btn.sm{padding:2px 9px;min-height:26px;gap:5px}
    .res-page :is(summary,.tabs button,.res-switch button):focus-visible{outline-offset:-2px}
    .res-page .table :is(th,td){padding:9px 14px;overflow-wrap:anywhere}
    .res-page .table th{white-space:nowrap}
    .res-index td:first-child{width:24%}
    .res-index td:nth-child(4){width:23%}
    .res-index .res-change{gap:0 8px}
    .res-index .muted{display:block;line-height:18px}
    .res-index .res-empty{text-align:center;padding:32px 10px}
    .res-tools,.res-band,.res-foot,.res-meta,.res-actions,.res-users,.res-change,.res-flow{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px}
    .res-tools,.res-band{justify-content:space-between;border-bottom:1px solid var(--line)}
    .res-tools{padding:0 14px;gap:8px}
    .res-tools .tabs{border:0;gap:18px}
    .res-tools .tabs button{padding-block:12px}
    .res-tools .tabs span{margin-left:4px;font-size:12px}
    .res-tools select,.res-search{display:flex;align-items:center;gap:7px;border:1px solid #8592a4;border-radius:5px;background:white;height:30px;padding:0 8px}
    .res-search{max-width:100%;width:210px;color:var(--muted)}
    .res-search:focus-within{outline:2px solid var(--blue);outline-offset:1px}
    .res-search input[type=search]{font:inherit;color:var(--ink);outline:none;min-width:0;width:100%;border:0;padding:0;background:transparent}
    .res-search input::placeholder,.res-control input::placeholder{color:var(--muted)}
    .res-meta,.res-foot,.res-copy{color:var(--muted);font-size:12px}
    .res-meta>span,.res-inline{display:inline-flex;align-items:center;gap:5px}
    .res-actions{gap:7px}
    .res-band,.res-foot,.res-flow{padding:10px 14px}
    .res-foot,.res-flow,.res-more details+details{border-top:1px solid var(--line)}
    .res-flow{display:grid;grid-template-columns:auto auto auto minmax(0,1fr);gap:10px}
    .res-flow .res-users{gap:0 10px}
    .res-next>div{display:grid;gap:3px;flex:1 1 360px;overflow-wrap:anywhere}
    .res-next strong{color:var(--ink);font-weight:500}
    .res-next>.res-actions,.res-next>.res-action{margin-left:auto}
    .res-next>div.res-actions{display:flex;flex:0 1 auto;gap:7px}
    .res-risk>span{display:block;overflow-wrap:anywhere}
    .res-page summary{padding:10px 14px;font-weight:500}
    :is(.res-page,.res-dialog) summary::marker{color:var(--muted)}
    :is(.res-page,.res-dialog) summary:hover{color:var(--blue)}
    .res-definition{display:grid;grid-template-columns:92px minmax(0,1fr);margin:0;padding:6px 14px 14px;gap:7px 12px}
    .res-definition dt{color:var(--muted)}
    .res-definition dd{margin:0;overflow-wrap:anywhere}
    .res-copy,.res-message{display:flex;align-items:flex-start;gap:7px}
    .res-copy>svg,.res-message>svg{margin-top:2px}
    .res-message{padding:9px 12px;background:var(--soft);border-left:3px solid var(--line)}
    .res-message.res-attention{border-left-color:var(--amber)}
    .res-change{gap:3px 12px}
    .res-change .res-add,.res-change .res-remove{font-weight:600}
    .res-source{background:var(--soft);padding-block:6px}
    .res-switch{display:inline-flex;border:1px solid var(--line);border-radius:5px;background:white}
    .res-switch button{font-size:12px;padding:3px 9px;min-height:26px;border-radius:4px}
    .res-switch button[aria-pressed=true]{color:var(--blue);background:#edf3ff;box-shadow:inset 0 0 0 1px currentColor;font-weight:600}
    .res-switch button:hover{color:var(--blue)}
    .res-line{display:grid;grid-template-columns:38px 38px 26px minmax(0,1fr);line-height:24px}
    .res-line code{font-size:13px;line-height:inherit;padding-right:10px;white-space:pre-wrap;overflow-wrap:anywhere}
    .res-line .res-num{text-align:right;padding-right:9px;border-right:1px solid var(--line);color:#526177;user-select:none}
    .res-line .res-sign{text-align:center;font-weight:600;user-select:none}
    .res-add{color:#10623d}
    .res-remove{color:#a22232}
    .res-line.res-add{background:#e6f7ed}
    .res-line.res-remove{background:#ffebed}
    .res-diff[data-mode=changes] .res-context{display:none}
    .res-dialog{display:grid;gap:12px;line-height:1.6;min-width:0;color:var(--ink)}
    .res-dialog .res-definition{padding:0;grid-template-columns:68px minmax(0,1fr)}
    .res-dialog label{display:flex;gap:7px;align-items:center;cursor:pointer;min-height:24px}
    .res-dialog input[type=checkbox]{margin:0;accent-color:var(--blue);width:15px;height:15px;flex:none}
    .res-dialog .res-control{display:grid;gap:6px}
    .res-control :is(input[type=text],select){min-width:0;width:100%;height:32px;padding:0 8px;border:1px solid #8592a4;background:white;border-radius:5px}
    .res-dialog fieldset{border:none;padding:0;margin:0;min-width:0}
    .res-dialog legend{padding:0;margin-bottom:9px}
    .res-dialog summary{line-height:24px}
    .res-dialog details{font-size:12px}
    .res-dialog [role=alert]{color:var(--red);font-size:12px}
    .res-dialog [role=alert]:empty{display:none}
    @container resources (max-width:820px){
      .res-page .table :is(th,td){padding:9px}
      .res-index td:first-child{width:25%}
      .res-tools .tabs{gap:12px}
      .res-search{width:176px}
    }
    @container resources (max-width:660px){
      .res-tools{padding:0 10px 10px}
      .res-tools .res-actions{width:100%;flex-wrap:nowrap}
      .res-search{width:auto;min-width:0;flex:1}
      .res-tools .tabs{gap:14px}
      .res-tools .tabs button{padding-block:9px}
      .res-page .table,.res-page .table tbody{display:block}
      .res-page .table thead{display:none}
      .res-page .table tr{display:grid;padding:10px 12px;gap:5px 10px;border-bottom:1px solid var(--line)}
      .res-page .table tr:last-child{border:0}
      .res-page .table tr td{padding:0;width:auto;border:0;min-width:0}
      .res-index tr{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
      .res-index td:nth-child(4){grid-area:1/2}
      .res-index td:nth-child(5){grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 10px}
      .res-index td:nth-child(3) .muted{display:inline;margin-left:6px}
      .res-index .res-empty{grid-column:1/-1}
      .res-detail td{display:grid;grid-template-columns:72px minmax(0,1fr);column-gap:8px}
      .res-detail td::before{content:attr(data-label);color:var(--muted);font-size:12px}
      .res-detail td>*{grid-column:2}
      .res-definition{grid-template-columns:74px minmax(0,1fr);gap:6px}
    }
    @container resources (max-width:490px){
      .res-band.res-source{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;padding-block:6px}
      .res-flow{gap:7px}
      .res-flow .res-inline{display:grid;gap:0}
      .res-flow .mono{flex-basis:100%}
    }
    @container resources (max-width:420px){
      .res-tools .tabs{justify-content:space-between;gap:4px;width:100%;font-size:12px}
      .res-tools select{max-width:44%;padding:0 3px}
      .res-band,.res-foot,.res-flow,.res-page summary{padding:9px 10px}
      .res-change,.res-meta{gap:4px 8px}
      .res-line{grid-template-columns:24px 24px 18px minmax(0,1fr)}
      .res-line .res-num{padding-right:5px}
      .res-line code{font-size:12px}
    }
    @media(pointer:coarse){
      .res-page .link{min-width:44px}
      .res-page :is(.btn.sm,.link,.res-switch button),.res-action.btn.sm,.res-dialog label,.res-dialog summary,
      .res-tools select,.res-control :is(input[type=text],select),.res-search input[type=search]{min-height:44px}
      .res-dialog summary{line-height:44px}
      .res-search{height:auto}
      .res-search input[type=search]{font-size:16px}
    }
    @media(max-width:420px){
      dialog:has(.res-dialog) :is(.dialog-title,.dialog-actions){padding:6px 12px}
      dialog:has(.res-dialog) .dialog-content{padding:10px 12px}
      .res-dialog{gap:6px;line-height:1.5}
      .res-dialog .res-definition{grid-template-columns:60px minmax(0,1fr);gap:4px 6px}
    }
  </style>`;

  const text = value => esc(String(value ?? ''));
  const attr = value => text(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const appById = id => model.apps.find(app => app.id === id);
  const hasImages = id => id === 'api' || id === 'web';
  const canRelease = id => !model.readonly && hasImages(id) && !!appById(id);
  const policyById = id => policies.find(policy => policy.id === id);
  const revisionNumber = value => Number(String(value ?? '').replace(/^R/, '')) || null;
  const revision = value => revisionNumber(value) ? `R${revisionNumber(value)}` : '—';
  const savedRule = policy => policy.revisions.at(-1);
  const baseline = policy => policy.revisions.find(rule => rule.number === policy.verified);
  const unresolved = policy => !!savedRule(policy)?.unknown;
  const overlaps = policy => policies.filter(item => item !== policy && (item.verified || unresolved(item)));
  const samePorts = (first = [], second = []) => first.length === second.length && first.every((port, index) => port === second[index]);
  const availablePorts = policy => policy.id === 'net' ? [8080, 8443] : [9090, 9443];
  const ports = rule => rule ? `TCP ${rule.ports.join('、')}` : '—';
  const targets = policy => policy.id === 'net' ? consumers : ['api'];
  const selector = policy => policy.id === 'net' ? 'app in (order-api, order-worker)' : 'app=order-api';
  const readOnly = owner => model.readonly ? `<div class="res-copy">${icon('lock', 14)}<span>只读 · 变更请联系${text(owner)}</span></div>` : '';
  const page = content => `${styles}<div class="res-page">${storage === 'invalid'
    ? '<div class="notice bad" role="alert">资源会话校验失败，已停用策略操作。请重置样例。</div>' : ''}${content}</div>`;
  const definitions = rows => `<dl class="res-definition">${rows.map(([title, value]) => `<dt>${title}</dt><dd>${value}</dd>`).join('')}</dl>`;

  function newPolicy(serial, name, platform, until, fail) {
    return {
      serial, id: `policy-${serial}`, name, ns: 'trade-api', binding: `B-${serial}`, preparation: `PRE-${serial}`,
      scope: platform ? '平台范围' : '交易平台', owner: platform ? '平台网络组' : '订单服务组',
      until, fail, ready: !until && !fail, saved: 0, verified: 0, revisions: []
    };
  }

  function remember() {
    if (storage !== 'session' || window.Resources !== api) return false;
    const sets = policies.map(policy => ({
      serial: policy.serial || 0, name: policy.name, platform: policy.scope === '平台范围',
      until: policy.until || 0, fail: !!policy.fail,
      rules: policy.revisions.slice(policy.serial ? 0 : 1).map(rule => ({
        ports: rule.ports, plan: rule.plan || '', operation: rule.operation || '',
        result: rule.unknown ? 'unknown' : rule.reconciled ? 'reconciled' : rule.verified ? 'verified' : 'saved'
      }))
    }));
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ sequence, sets }));
      return true;
    } catch {
      storage = 'memory';
      window.warnVolatileSample?.();
      return false;
    }
  }

  function readSample(data) {
    const check = valid => { if (!valid) throw new Error('资源会话无效'); };
    const fields = (record, keys) => check(Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key)));
    fields(data, ['sequence', 'sets']);
    check(Number.isSafeInteger(data.sequence) && data.sequence >= 320 && data.sequence < 1e9);
    check(Array.isArray(data.sets) && data.sets.length);
    const names = new Set([custom.name, ...model.apps.map(app => app.instance)]);
    const used = new Set();
    const reserve = serial => {
      check(Number.isSafeInteger(serial) && serial > 320 && serial <= data.sequence && !used.has(serial));
      used.add(serial);
    };
    let previous = data.sequence + 1;
    return data.sets.map((item, index) => {
      fields(item, ['serial', 'name', 'platform', 'until', 'fail', 'rules']);
      const { serial, name, platform, until, fail, rules } = item;
      check(typeof name === 'string' && validName.test(name) && !names.has(name));
      names.add(name);
      check(typeof platform === 'boolean' && typeof fail === 'boolean' && Array.isArray(rules));
      check(Number.isSafeInteger(until) && until >= 0 && until <= Date.now() + preparationDelay);
      const original = index === data.sets.length - 1;
      if (original) {
        check(serial === 0 && name === 'order-ingress' && platform && !until && !fail && rules.length);
      } else {
        reserve(serial);
        check(serial < previous && (!(until || fail) || !rules.length));
        previous = serial;
      }
      const policy = original ? initialPolicy() : newPolicy(serial, name, platform, until, fail);
      let last = serial;
      for (const [position, record] of rules.entries()) {
        fields(record, ['ports', 'plan', 'operation', 'result']);
        const { ports, plan, operation, result } = record;
        check(Array.isArray(ports) && ports.length && samePorts(ports, availablePorts(policy).filter(port => ports.includes(port))));
        const first = original && position === 0;
        check(first === samePorts(ports, savedRule(policy)?.ports));
        const rule = first ? savedRule(policy) : { number: ++policy.saved, ports };
        if (!first) policy.revisions.push(rule);
        if (result === 'saved') {
          check(plan === '' && operation === '');
          continue;
        }
        check(['unknown', 'verified', 'reconciled'].includes(result) && !samePorts(ports, baseline(policy)?.ports));
        check(typeof plan === 'string' && /^PL-\d+$/.test(plan));
        const number = Number(plan.slice(3));
        check(plan === `PL-${number}` && operation === `OP-${number + 1}` && number > last);
        reserve(number);
        reserve(number + 1);
        last = number + 1;
        rule.plan = plan;
        rule.operation = operation;
        if (result === 'unknown') {
          check(position === rules.length - 1);
          rule.unknown = true;
        } else {
          rule.reconciled = result === 'reconciled';
          verifyRule(policy, rule);
        }
      }
      return policy;
    });
  }

  function restore() {
    if (storage !== 'initial') return;
    let raw;
    try {
      raw = sessionStorage.getItem(storageKey);
      storage = 'session';
    } catch {
      storage = 'memory';
      return;
    }
    if (raw === null) return;
    try {
      const data = JSON.parse(raw);
      policies = readSample(data);
      sequence = data.sequence;
      policies.filter(policy => policy.until).forEach(schedulePreparation);
    } catch {
      storage = 'invalid';
      policies = [];
    }
  }

  function clearSample() {
    if (window.Resources !== api) return;
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    if (activeControl('res-error')) closeModal();
    policies = [initialPolicy()];
    sequence = 320;
    plan = current = registration = null;
    filter = stateFilter = 'all';
    query = '';
    try {
      sessionStorage.removeItem(storageKey);
      storage = 'session';
    } catch {
      storage = 'memory';
    }
  }

  function revisionInfo(item) {
    const verified = revisionNumber(item.verified);
    const saved = revisionNumber(item.saved);
    const unknown = !!item.revisions && unresolved(item);
    const matched = !!(verified && saved && !unknown && (verified === saved ||
      (item.revisions && samePorts(savedRule(item)?.ports, baseline(item)?.ports))));
    const pending = item.id !== custom.id && !unknown && !matched && saved > (verified ?? 0);
    return { verified, saved, pending, unknown, matched };
  }

  function searchEntries() {
    restore();
    return [...policies, custom, ...model.apps].map(item => ({
      id: item.id, name: item.instance || item.name, ns: item.ns, ...revisionInfo(item)
    }));
  }

  function name(id) {
    restore();
    return appById(id)?.instance ?? policyById(id)?.name ?? (id === custom.id ? custom.name : '资源集合');
  }

  function link(route, id, label, style = 'link') {
    return `<button type="button" class="${style}" data-res-id="${attr(id)}" onclick="Resources.open('${route}',this.dataset.resId)">${text(label)}</button>`;
  }

  function open(route, id) {
    if (route === 'release' && !canRelease(id)) return;
    plan = null;
    go(route, id);
  }

  function action(label, handler, glyph, tone = 'primary') {
    return `<button type="button" class="btn sm res-action${tone ? ` ${tone}` : ''}" onclick="Resources.${handler}">${glyph ? icon(glyph, 14) : ''}${label}</button>`;
  }

  function table(title, headings, rows) {
    return `<table class="table res-detail" aria-label="${attr(title)}">
      <thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(cells => `<tr>${cells.map((cell, index) => `<td data-label="${headings[index]}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function heading(title, meta, buttons = '') {
    return `<div class="page-head"><div><h1>${text(title)}</h1><div class="res-meta">${meta}</div></div>
      ${buttons ? `<div class="res-actions">${buttons}</div>` : ''}</div>`;
  }

  function identity(item, main = false) {
    return `<span>${icon(main ? 'layers' : 'box', 14)}${main ? '主集合' : '独立集合'}</span>
      <span>${main ? '交易平台 / 订单服务' : `${text(item.scope)} / ${text(item.owner)}`}</span>
      <span>${icon('server', 14)}${cluster} / ${text(item.ns)}</span>`;
  }

  function health(observed) {
    const tone = observed.state === '正常' ? 'good' : observed.state === '异常' ? 'bad' : 'warn';
    const label = observed.state === '已停止' ? '维护中' : observed.state;
    const block = observed.recoveryBlock ? `<span class="muted">${text(observed.recoveryBlock)}</span>` : '';
    return statusDot(`${label} · ${observed.replicas}`, tone) + block;
  }

  function observationTime(app, observed) {
    const notice = Releases.pauseNotice(app.id);
    return observed.time + (notice ? ` · ${notice}` : '');
  }

  function runtimeCell(app) {
    const observed = Instances.observation(app);
    const failed = app.id === 'worker' && app.status === '异常';
    const note = failed ? '镜像拉取失败' : observed.image;
    return `${health(observed)}<span class="muted">${text(note)} · ${observationTime(app, observed)}</span>`;
  }

  function observation(policy) {
    if (!policy.ready && !policy.until) return statusDot('位置准备失败', 'bad');
    if (!policy.ready) return statusDot('位置准备中', 'blue');
    if (unresolved(policy)) return statusDot('写入结果未知', 'warn');
    if (!policy.verified) return statusDot(policy.saved ? '尚未执行' : '空集合', 'muted');
    return statusDot(`规则匹配 ${revision(policy.verified)}`, 'good');
  }

  function portChanges(policy, selected = savedRule(policy)?.ports || []) {
    const before = baseline(policy)?.ports || [];
    return availablePorts(policy).filter(port => before.includes(port) || selected.includes(port)).map(port => {
      if (!before.includes(port)) return { port, type: 'add', label: `新增 TCP ${port}` };
      if (!selected.includes(port)) return { port, type: 'remove', label: `移除 TCP ${port}` };
      return { port, type: 'context', label: `TCP ${port} 不变` };
    });
  }

  function changeSummary(changes) {
    return changes.filter(change => change.type !== 'context').map(change => change.label).join('、');
  }

  function mainChange(app) {
    const { verified, saved } = revisionInfo(app);
    if (app.id === 'db' && verified === 6 && saved === 7) {
      return {
        label: '副本 5 → 8', path: 'StatefulSet · spec.replicas',
        context: ['spec:'], before: '  replicas: 5', after: '  replicas: 8',
        impact: '订单数据库已验证 5 副本，已保存 8 副本。维护恢复仍按停前记录。'
      };
    }
    if (app.id === 'api' && verified === 17 && saved === 18) {
      return {
        label: 'LOG_LEVEL info → warn', path: 'Deployment · env', note: 'api 容器 · 合成示例',
        context: ['env:', '  - name: LOG_LEVEL'], before: '    value: info', after: '    value: warn',
        impact: '仅订单 API。部署后不再记录 info 日志；镜像发布沿用 R17，不带入 R18。'
      };
    }
    return null;
  }

  function entries() {
    return searchEntries().map(item => {
      const app = appById(item.id);
      if (app) {
        const change = mainChange(app);
        return {
          ...item, type: 'main', kind: app.label, scope: '交易平台', owner: '订单服务组',
          app, abnormal: app.status === '异常', change: change?.note ? `${change.label}（合成示例）` : change?.label
        };
      }
      const policy = policyById(item.id);
      if (!policy) return { ...custom, ...item, type: 'independent', state: statusDot('未核实', 'muted'), note: '仅可查看' };
      return {
        ...item, type: 'independent', kind: 'NetworkPolicy', scope: policy.scope, owner: policy.owner,
        state: `<span data-res-state="${attr(policy.id)}">${observation(policy)}</span>`,
        note: item.unknown ? (model.readonly ? '请联系有核实权的维护人' : '仅可核实原单') : item.verified ? '网络效果未验证' : '无部署基线',
        change: changeSummary(portChanges(policy))
      };
    });
  }

  const states = [
    ['all', '全部状态', () => true],
    ['pending', '待部署/应用', item => item.pending],
    ['unknown', '结果未知', item => item.unknown],
    ['abnormal', '运行异常', item => item.abnormal],
    ['matched', '与基线一致', item => item.matched],
    ['empty', '无基线', item => !item.verified]
  ];

  function stateLabel(key, label) {
    if (key !== 'pending' || filter === 'all') return label;
    return filter === 'main' ? '待部署' : '待应用';
  }

  function revisionLink(item) {
    if (!item.saved) return '<span class="muted">暂无修订</span>';
    const changed = item.pending || item.unknown;
    const restored = item.matched && item.verified !== item.saved;
    const pair = changed || restored ? `${item.verified ? revision(item.verified) : '新建'} → ${revision(item.saved)}` : revision(item.saved);
    const hint = changed ? item.change || '修订内容未提供' : restored ? '仅保存 · 规则与基线一致' : item.verified ? '无差异' : '仅保存';
    return `<div class="res-change">${link('set', item.id, pair, 'link mono res-revision')}
      ${item.pending ? statusDot(item.type === 'main' ? '待部署' : '待应用', 'warn') : ''}</div>
      <span class="muted">${item.unknown ? '目标：' : ''}${text(hint)}</span>`;
  }

  function rows() {
    const keyword = query.trim().toLowerCase();
    const matchesState = states.find(([key]) => key === stateFilter)[2];
    const scope = entries().filter(item => filter === 'all' || filter === item.type);
    const matched = scope.filter(item => matchesState(item) &&
      [item.name, item.kind, item.ns, item.owner, item.scope, revision(item.saved), revision(item.verified), item.change || '']
        .some(value => value.toLowerCase().includes(keyword)));
    const summary = [`共 ${scope.length} 个集合`];
    if (keyword || stateFilter !== 'all') summary.unshift(`匹配 ${matched.length} 个`);
    for (const [key, label, matches] of states.slice(1, 4)) {
      const count = matched.filter(matches).length;
      if (count) summary.push(`${stateLabel(key, label)} ${count}`);
    }
    const html = matched.map(item => `<tr>
      <td>${link('set', item.id, item.name)}<span class="muted">${item.type === 'main' ? '主集合' : '独立'} · ${text(item.kind)}</span></td>
      <td class="mono">${text(item.ns)}</td>
      <td>${text(item.owner)}<span class="muted">${text(item.scope)}</span></td>
      <td>${revisionLink(item)}</td>
      ${item.app ? `<td data-res-runtime="${attr(item.id)}">${runtimeCell(item.app)}</td>`
        : `<td>${item.state}<span class="muted">${text(item.note)}</span></td>`}
    </tr>`).join('');
    return { summary: summary.join(' · '), html: html || `<tr><td colspan="5" class="res-empty">没有匹配的集合　<button class="link" onclick="Resources.reset()">清除筛选</button></td></tr>` };
  }

  function list() {
    restore();
    current = plan = registration = null;
    const independent = policies.length + 1;
    const tabs = [['all', '全部', independent + model.apps.length], ['independent', '独立集合', independent], ['main', '主集合', model.apps.length]];
    const result = rows();
    return page(`${heading('资源集合', `<span>${cluster}</span><span id="res-count" aria-live="polite">${result.summary}</span>`,
      model.readonly || storage === 'invalid' ? '' : action('新建独立集合', 'create()', 'plus'))}
      ${readOnly('集合负责人')}
      <section class="panel">
        <div class="res-tools">
          <div class="tabs" role="group" aria-label="按集合关系筛选">${tabs.map(([key, label, count]) =>
            `<button class="${filter === key ? 'active' : ''}" aria-pressed="${filter === key}" onclick="Resources.choose('${key}')">${label}<span>${count}</span></button>`).join('')}</div>
          <div class="res-actions">
            <select id="res-state" aria-label="筛选集合状态" onchange="Resources.chooseState(this.value)">
              ${states.map(([key, label]) => `<option value="${key}" ${stateFilter === key ? 'selected' : ''}>${stateLabel(key, label)}</option>`).join('')}
            </select>
            <label class="res-search">${icon('search', 14)}<input type="search" value="${attr(query)}" placeholder="搜索集合" aria-label="搜索名称、类型、命名空间或修订" oninput="Resources.search(this.value)"></label>
          </div>
        </div>
        <table class="table res-index" aria-label="资源集合列表"><thead><tr>${['集合 / 类型', '命名空间', '责任方 / 范围', '基线 → 已保存', '状态与观测'].map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
          <tbody id="res-rows">${result.html}</tbody></table>
        <div class="res-foot">主集合按实例标注观测时间 · 基线为最近整体验证的修订</div>
      </section>`);
  }

  function choose(key) {
    filter = key;
    render();
    document.querySelector('.res-tools [aria-pressed=true]')?.focus();
  }

  function search(value) {
    query = value;
    const result = rows();
    document.getElementById('res-rows').innerHTML = result.html;
    document.getElementById('res-count').textContent = result.summary;
  }

  function chooseState(value) {
    if (!states.some(([key]) => key === value)) return;
    stateFilter = value;
    search(query);
  }

  function reset() {
    query = '';
    stateFilter = 'all';
    choose('all');
  }

  function diffLines(lines) {
    let oldLine = 0;
    let newLine = 0;
    return lines.map(([type, code]) => {
      const oldNumber = type === 'add' ? '' : ++oldLine;
      const newNumber = type === 'remove' ? '' : ++newLine;
      const sign = type === 'add' ? '+' : type === 'remove' ? '−' : '';
      const label = type === 'add' ? '新增' : type === 'remove' ? '删除' : '不变';
      return `<div class="res-line res-${type}">
        <span class="res-num" aria-label="基线行 ${oldNumber || '无'}">${oldNumber}</span>
        <span class="res-num" aria-label="已保存行 ${newNumber || '无'}">${newNumber}</span>
        <span class="res-sign" aria-label="${label}">${sign}</span><code>${text(code)}</code></div>`;
    }).join('');
  }

  function diffPanel(item, path, summary, lines, impact, note = '') {
    const { verified, saved, unknown } = revisionInfo(item);
    const status = unknown ? '结果未知' : appById(item.id) ? '待部署' : '待应用';
    const modes = [['context', '上下文'], ['changes', '仅变更']];
    const toggle = lines.some(([type]) => type === 'context') ? `<div class="res-switch" role="group" aria-label="差异显示">
      ${modes.map(([key, label]) => `<button type="button" data-mode="${key}" aria-pressed="${key === 'context'}" aria-controls="res-lines" onclick="Resources.diffMode(this)">${label}</button>`).join('')}</div>` : '';
    return `<section class="panel res-diff" aria-label="修订差异，已保存 ${revision(saved)}，${status}" data-mode="context" tabindex="-1">
      <div class="res-band">
        <div class="res-change"><h2>${verified ? `基线 ${revision(verified)}` : '无基线'} → 已保存 ${revision(saved)}</h2>
          ${statusDot(status, 'warn')}</div>
        <div class="res-change">${unknown ? '<span class="muted">目标</span>' : ''}${summary}</div>
      </div>
      <div class="res-band res-source"><span class="small"><span class="mono">${text(path)}</span>${note ? ` · ${text(note)}` : ''}</span>${toggle}</div>
      <div class="mono" id="res-lines" role="group" aria-label="字段片段，左列为基线行号，右列为已保存行号">${diffLines(lines)}</div>
      ${impact}
    </section>`;
  }

  function diffMode(button) {
    const panel = button.closest('.res-diff');
    panel.dataset.mode = button.dataset.mode;
    for (const option of panel.querySelectorAll('.res-switch button')) {
      option.setAttribute('aria-pressed', String(button === option));
    }
  }

  function mainRevision(app) {
    const change = mainChange(app);
    if (change) {
      const lines = [...change.context.map(code => ['context', code]), ['remove', change.before], ['add', change.after]];
      return diffPanel(app, change.path, `<strong>${change.label}</strong>`, lines,
        `<div class="res-foot"><span>${change.impact}</span></div>`, change.note);
    }
    const { verified, saved, pending } = revisionInfo(app);
    return `<div class="res-change"><strong>基线 ${revision(verified)} · 已保存 ${revision(saved)}</strong>
      ${pending ? statusDot('待部署', 'warn') : ''}
      ${verified && saved === verified ? '无修订差异' : '无可比的修订内容'}</div>`;
  }

  function runtimeFields(app) {
    const observed = Instances.observation(app);
    const failed = app.id === 'worker' && app.status === '异常';
    return {
      time: observationTime(app, observed),
      image: text(observed.image),
      pods: health(observed) + (failed ? '<span class="muted">镜像拉取失败</span>' : ''),
      digest: text(observed.digest)
    };
  }

  function refreshObservation(app) {
    const cell = document.querySelector(`td[data-res-runtime="${app.id}"]`);
    if (cell) cell.innerHTML = runtimeCell(app);
    const panel = document.querySelector(`section[data-res-runtime="${app.id}"]`);
    if (!panel) return;
    const fields = runtimeFields(app);
    for (const node of panel.querySelectorAll('[data-res-field]')) {
      node.innerHTML = fields[node.dataset.resField];
    }
  }

  function mainView(app) {
    const dependency = consumers.includes(app.id) ? policyById('net') : null;
    const kind = ['db', 'cache'].includes(app.id) ? 'StatefulSet' : 'Deployment';
    const publish = canRelease(app.id);
    const fields = runtimeFields(app);
    const field = key => `<span data-res-field="${key}">${fields[key]}</span>`;
    const resources = [
      ['直接管理', `<span>${kind} · ${text(app.instance)}</span>`, field('image'), '镜像仅通过服务发布变更'],
      ['控制器派生', 'Pod', field('pods'), '仅观察，不单独写入或清理']
    ];
    if (dependency) resources.push(['依赖引用', link('set', 'net', dependency.name),
      `<span>${observation(dependency)}<div class="muted">网络效果未验证</div></span>`, '不随主集合变更']);
    return page(`${heading(app.instance, identity(app, true),
      (publish ? link('release', app.id, '镜像发布', 'btn sm') : '') + link('instance', app.id, '查看实例', 'btn sm primary'))}
      ${readOnly('订单服务负责人')}
      ${mainRevision(app)}
      <section class="panel" data-res-runtime="${attr(app.id)}">
        <div class="res-band"><h2>${text(app.label)} · 资源与依赖</h2><span class="muted">实例观测于 ${field('time')}</span></div>
        ${table('主集合资源与依赖', ['关系', '资源', '当前观测', '操作边界'], resources)}
        <details><summary>实际镜像 Digest</summary>
          ${definitions([['摘要', `<span class="mono">${field('digest')}</span>`]])}
        </details>
      </section>`);
  }

  function customView() {
    return page(`${heading(custom.name, identity(custom))}
      <div class="res-change"><strong>无基线 · 已保存 ${revision(custom.saved)}</strong>
        ${statusDot('未核实', 'muted')}<span class="muted">${sample} · 无就绪证据</span></div>
      <section class="panel">
        <div class="res-band"><h2>${custom.kind}</h2><span class="res-inline muted">${icon('lock', 14)}仅可查看</span></div>
        ${definitions([['动作限制', '缺少写入与核实能力档案，请联系平台管理员。'],
          ['发现结果', '已发现类型，尚未核实对象归属和受管字段。'],
          ['API 版本', 'archive.example.com/v1alpha1'], ['作用域', `Namespace / ${custom.ns}`]])}
      </section>`);
  }

  function policyActions(policy) {
    if (model.readonly) return '';
    if (unresolved(policy)) return action('核实原单', 'reconcile()', 'refresh');
    if (!policy.ready) return policy.until ? '' : action('重新准备', 'prepare()', 'refresh');
    if (revisionInfo(policy).pending) return `<div class="res-actions">${action('编辑规则', 'edit()', '', '')}${action('应用变更', 'confirmPlan()')}</div>`;
    return action(policy.saved ? '编辑规则' : '添加规则', 'edit()');
  }

  function preparation(policy) {
    const status = policy.ready ? statusDot('准备就绪', 'good') : observation(policy);
    const next = policy.ready ? '空集合 · 添加并保存规则后才能应用。' : policy.until
      ? '正在核实绑定与隔离，完成后自动更新。' : '绑定核实未通过，未接管对象。请维护人重新准备。';
    return `<div class="res-band"><h2>位置准备</h2><span class="mono muted">${policy.preparation}</span></div>
      ${definitions([['现有位置', `${cluster} / ${policy.ns} · UID ${locationUid}`],
        ['位置核验', statusDot('已核对 Namespace 身份', 'good')],
        ['空集合建档', `${statusDot('已登记', 'good')}　绑定 ${policy.binding}`],
        ['访问与隔离', status]])}
      <div class="res-foot res-next"><div>${next}</div>${policyActions(policy)}</div>`;
  }

  function outcome(policy) {
    const saved = savedRule(policy);
    if (!saved?.operation) return '';
    return saved.unknown
      ? `<div class="res-message res-attention" role="status" tabindex="-1">${icon('alert')}<div><strong>写入结果未知 · ${saved.operation}</strong>
          <div>回执丢失，保留原基线和占用。${model.readonly ? '请联系有核实权的维护人核实原单。' : '仅核实原请求，不重复写入。'}</div></div></div>`
      : `<div class="res-message" role="status" tabindex="-1">${icon('check')}<span>${saved.operation} · 1/1 项${saved.reconciled ? '已核实原单，未重发' : '已核实'} · 占用已释放</span></div>`;
  }

  function risk(policy, includeContext = false) {
    const changes = portChanges(policy);
    const removing = changes.some(change => change.type === 'remove');
    const effects = [];
    for (const { type, label } of changes) {
      if (type === 'add') effects.push(`${label}：${policy.verified ? '扩大入站范围' : '允许入站'}。`);
      if (type === 'remove') effects.push(`${label}：可能中断访问。`);
      if (type === 'context' && includeContext) effects.push(label);
    }
    if (!policy.verified) effects.push('新策略可能阻断其他入站流量。');
    if (overlaps(policy).length || removing) {
      effects.push(`策略许可可能叠加${removing ? '，移除不保证阻断' : ''}。`);
    }
    return `<span class="res-risk">${effects.map(effect => `<span>${effect}</span>`).join('')}</span>`;
  }

  function impact(policy) {
    const apps = targets(policy).map(appById).filter(Boolean);
    const observationText = unresolved(policy) ? '当前规则待核实' : policy.verified
      ? `当前 ${revision(policy.verified)} · ${ports(baseline(policy))}` : '当前无部署基线';
    return `<div class="res-flow" aria-label="入站范围">
      <span class="muted">入站</span>
      <span class="res-inline">${link('instance', 'web', '订单前端')}<span class="mono muted">trade-web</span></span>
      <span aria-label="访问">→</span>
      <div class="res-users">${apps.map(app => link('instance', app.id, app.label)).join('')}<span class="mono muted">${text(policy.ns)}</span></div>
    </div>
    <div class="res-foot res-next">
      <div>${revisionInfo(policy).pending || unresolved(policy) ? `<strong>${risk(policy)}</strong>` : ''}
        <span>${sample} · ${observationText} · 网络效果未验证</span></div>
      ${policyActions(policy)}
    </div>`;
  }

  function rulePanel(policy) {
    if (!revisionInfo(policy).pending && !unresolved(policy)) {
      const restored = policy.saved !== policy.verified;
      return `<section class="panel res-unchanged" tabindex="-1">
        <div class="res-band"><h2>基线 ${revision(policy.verified)}${restored ? ` → 已保存 ${revision(policy.saved)}` : ' · 无待应用差异'}</h2>
          ${restored ? statusDot('仅保存 · 规则与基线一致，无需应用', 'muted') : statusDot('规则已核实', 'good')}</div>${impact(policy)}</section>`;
    }
    const changes = portChanges(policy);
    const lines = [[policy.verified ? 'context' : 'add', 'ports:']];
    for (const { port, type } of changes) {
      lines.push([type, '  - protocol: TCP'], [type, `    port: ${port}`]);
    }
    const summary = changes.map(({ type, label }) => `<span class="res-${type}">${label}</span>`).join('');
    return diffPanel(policy, 'NetworkPolicy · spec.ingress[0].ports', summary, lines, impact(policy));
  }

  function policyDetails(policy) {
    const apps = targets(policy).map(appById).filter(Boolean);
    const references = policy.id === 'net' ? consumers.map(appById).filter(Boolean) : [];
    const links = references.length ? `<div class="res-users">${references.map(app => link('set', app.id, app.instance)).join('')}</div>` : '无';
    const same = apps.length && apps.length === references.length && apps.every(app => references.includes(app));
    const relations = same ? [['选中并引用此策略', links]] : [
      ['选中实例', apps.map(app => text(app.instance)).join('、') || '无'],
      ['引用此策略', links]
    ];
    const related = overlaps(policy);
    return `<details><summary>对象与引用</summary>${definitions([
      ['直接管理', `NetworkPolicy / ${text(policy.name)} · ${policy.uid ? `UID ${policy.uid}` : '尚无已核实 UID'}`],
      ['位置与绑定', `${cluster} / ${policy.ns} · UID ${locationUid} · ${policy.binding}`],
      ['入站来源', source], ['目标 Pod', selector(policy)],
      ...relations,
      ['API 叠加策略', related.length ? `<div class="res-users">${related.map(item =>
        link('set', item.id, item.name + (unresolved(item) ? '（待核实）' : ''))).join('')}</div>` : '未发现其他策略'],
      ['核实依据', '对象 UID、管理代次和受管字段，不探测网络连通性。'],
      ['变更边界', '不改出站或工作负载。恢复旧规则须另存并应用。']
    ])}</details>`;
  }

  function history(policy) {
    return `<details><summary>修订与操作记录 · ${policy.revisions.length}</summary>
      ${table('修订与操作记录', ['修订', '允许端口', '操作', '核实结果'], policy.revisions.slice().reverse().map(rule => [
        revision(rule.number), `<span class="mono">${ports(rule)}</span>`,
        rule.operation ? `<span class="mono">${rule.operation} · ${rule.plan}</span>` : '—',
        rule.unknown ? '写入结果未知' : rule.verified ? `${rule.reconciled ? '原单未重发 · ' : ''}规则已核实` : '仅保存'
      ]))}
      ${policy.preparation ? `<div class="res-foot">位置准备 ${policy.preparation} · ${policy.binding} · 已就绪</div>` : ''}
    </details>`;
  }

  function policyView(policy) {
    return page(`${heading(policy.name, identity(policy))}
      ${readOnly(policy.owner)}
      ${!policy.saved ? `<section class="panel" data-res-preparation="${policy.id}" aria-live="polite" tabindex="-1">${preparation(policy)}</section>` : `${outcome(policy)}${rulePanel(policy)}
        <div class="panel res-more">${policyDetails(policy)}${history(policy)}</div>`}`);
  }

  function view(id) {
    restore();
    plan = registration = null;
    current = policyById(id);
    const app = appById(id);
    if (app) return mainView(app);
    if (current) return policyView(current);
    if (id === custom.id) return customView();
    return page(heading('集合不可用', '请从已授权的集合列表重新选择。', action('返回集合列表', 'open(\'resources\')', 'arrow-left', false)));
  }

  function dialog(title, content, footer) {
    modal(title, `<div class="res-dialog">${content}<div role="alert" id="res-error"></div></div>`,
      `<button class="btn sm res-action" onclick="Resources.back()">取消</button>${footer}`);
  }

  function error(message) {
    document.getElementById('res-error').textContent = message;
  }

  function activeControl(id) {
    const control = document.getElementById(id);
    return control?.closest('dialog')?.open ? control : null;
  }

  function create() {
    if (model.readonly || storage === 'invalid' || !document.getElementById('res-rows') || document.querySelector('dialog[open]')) return;
    registrationForm();
  }

  function registrationForm(draft) {
    registration = null;
    dialog('新建独立集合', `
      <label class="res-control">集合名称 · 1–40 位<input id="res-name" type="text" autocomplete="off" aria-describedby="res-error" placeholder="例如 order-metrics"></label>
      <label class="res-control">授权范围 / 责任方<select id="res-scope"><option value="platform">平台范围 / 平台网络组</option><option value="project">交易平台 / 订单服务组</option></select></label>
      ${definitions([['现有位置', `${cluster} / trade-api`], ['建档用途', '独立维护 NetworkPolicy 入站规则']])}
      <div class="res-copy">${icon('info')}只核验已有位置，不创建应用、镜像或 Namespace。</div>`,
    action('核验位置', 'verifyLocation()', 'shield'));
    const input = document.getElementById('res-name');
    if (draft) {
      input.value = draft.name;
      document.getElementById('res-scope').value = draft.platform ? 'platform' : 'project';
    }
    input.focus();
  }

  function reviseRegistration() {
    if (model.readonly || !registration || !activeControl('res-registration')) return;
    registrationForm(registration);
  }

  function verifyLocation() {
    const input = activeControl('res-name');
    if (model.readonly || !input) return;
    const value = input.value;
    if (!validName.test(value)) {
      input.focus();
      if (value.length > 40) return error(`名称共 ${value.length} 位，超过 40 位。请缩短后再核验。`);
      return error('请输入 1–40 位小写字母、数字或连字符，首尾不能为连字符。');
    }
    if (searchEntries().some(item => item.name === value)) {
      input.focus();
      return error('集合名称已存在，请换一个名称。');
    }
    const platform = document.getElementById('res-scope').value === 'platform';
    registration = { name: value, platform };
    dialog('确认建档', `<span id="res-registration" tabindex="-1" autofocus>${statusDot('已有位置核验通过', 'good')}</span>
      ${definitions([['集合名称', text(value)], ['授权与责任', platform ? '平台范围 / 平台网络组' : '交易平台 / 订单服务组'],
        ['位置', `${cluster} / trade-api`], ['位置 UID', locationUid], ['建档用途', '独立维护入站策略']])}
      <div class="res-copy">${icon('info')}仅登记空集合和独立绑定，就绪后再保存规则。</div>
      <label class="small"><input type="checkbox" id="res-fail">模拟位置准备失败</label>`,
    action('返回修改', 'reviseRegistration()', null, false) + action('确认建档', 'register()', 'check'));
  }

  function register() {
    if (model.readonly || !registration || !activeControl('res-registration') ||
      searchEntries().some(item => item.name === registration.name)) return;
    const policy = newPolicy(++sequence, registration.name, registration.platform,
      Date.now() + preparationDelay, activeControl('res-fail').checked);
    policies.unshift(policy);
    remember();
    schedulePreparation(policy);
    registration = null;
    query = '';
    filter = stateFilter = 'all';
    closeModal();
    open('set', policy.id);
  }

  function schedulePreparation(policy) {
    const timer = setTimeout(() => {
      if (window.Resources !== api || policyById(policy.id) !== policy || timers.get(policy) !== timer) return;
      timers.delete(policy);
      policy.until = 0;
      policy.ready = !policy.fail;
      remember();
      const state = document.querySelector(`[data-res-state="${policy.id}"]`);
      if (state) state.innerHTML = observation(policy);
      const panel = document.querySelector(`[data-res-preparation="${policy.id}"]`);
      if (panel && current === policy) panel.innerHTML = preparation(policy);
    }, Math.max(0, policy.until - Date.now()));
    timers.set(policy, timer);
  }

  function prepare() {
    if (model.readonly || !current?.fail || current.until || document.querySelector('dialog[open]')) return;
    const panel = document.querySelector(`[data-res-preparation="${current.id}"]`);
    if (!panel) return;
    current.fail = false;
    current.until = Date.now() + preparationDelay;
    remember();
    schedulePreparation(current);
    panel.innerHTML = preparation(current);
    panel.focus({ preventScroll: true });
  }

  function editable() {
    return !model.readonly && current?.ready && !unresolved(current) && !activeControl('res-lost');
  }

  function edit() {
    if (!editable() || document.querySelector('dialog[open]')) return;
    plan = null;
    const available = availablePorts(current);
    const selected = savedRule(current)?.ports || [available[0]];
    const correcting = current.saved !== current.verified;
    dialog('编辑入站规则', `
      ${definitions([['策略', text(current.name)], ['入站范围', flowText(current)]])}
      <fieldset id="res-editor" data-policy="${current.id}" data-base="${current.verified}" data-saved="${current.saved}">
        <legend>允许的 TCP 端口</legend><div class="res-users">${available.map(port =>
          `<label><input name="res-port" type="checkbox" value="${port}" onchange="Resources.editChange()" ${selected.includes(port) ? 'checked' : ''}>${port}</label>`).join('')}</div>
      </fieldset>
      <div id="res-edit-change" aria-live="polite"></div>
      <div class="res-copy">${correcting ? `保留 ${revision(current.saved)}，另存` : '仅保存'}为 ${revision(current.saved + 1)}，不应用到集群。</div>`,
    action(correcting ? '另存修订' : '保存修订', 'save()'));
    editChange();
    document.querySelector('#res-editor input')?.focus();
  }

  function editChange() {
    const editor = activeControl('res-editor');
    if (!editable() || editor?.dataset.policy !== current.id || Number(editor.dataset.base) !== current.verified ||
        Number(editor.dataset.saved) !== current.saved) return;
    const selected = Array.from(editor.querySelectorAll('input[name=res-port]:checked'), input => Number(input.value));
    if (!samePorts(selected, availablePorts(current).filter(port => selected.includes(port)))) return error('端口不在授权范围。');
    error('');
    const unchanged = samePorts(selected, savedRule(current)?.ports);
    const base = current.verified ? `相对基线 ${revision(current.verified)}` : '新建规则';
    const changes = changeSummary(portChanges(current, selected));
    const summary = changes ? `${base}：${changes}` : `与基线 ${revision(current.verified)} 一致，无需应用`;
    document.getElementById('res-edit-change').textContent = !selected.length ? '请至少保留一个允许端口。'
      : unchanged ? `与已保存 ${revision(current.saved)} 相同。${summary}` : summary;
    editor.closest('dialog').querySelector('.dialog-actions .primary').disabled = !selected.length || unchanged;
    return selected;
  }

  function save() {
    const selected = editChange();
    if (!selected) return;
    if (!selected.length) return error('请至少保留一个允许端口。');
    if (samePorts(selected, savedRule(current)?.ports)) return error('规则没有变化，请调整端口后保存。');
    current.revisions.push({ number: ++current.saved, ports: selected });
    remember();
    closeModal();
    render();
    preview();
  }

  function preview() {
    const diff = document.querySelector('.res-diff, .res-unchanged');
    diff?.focus({ preventScroll: true });
    diff?.scrollIntoView({ block: 'nearest' });
  }

  function back() {
    plan = registration = null;
    closeModal();
  }

  function applicable() {
    return !model.readonly && current?.ready && revisionInfo(current).pending &&
      savedRule(current)?.number === current.saved && !savedRule(current).operation &&
      (!current.verified || baseline(current)?.verified);
  }

  function flowText(policy) {
    const labels = targets(policy).map(appById).filter(Boolean).map(app => text(app.label));
    return `订单前端（trade-web）→ ${labels.join('、')}（${policy.ns}）`;
  }

  function confirmPlan() {
    if (!applicable() || document.querySelector('dialog[open]')) return;
    plan = { id: `PL-${++sequence}`, policy: current, saved: current.saved, verified: current.verified };
    const canLoseReceipt = remember();
    const before = current.verified ? `基线 ${revision(current.verified)}` : '无基线';
    const dangerous = !current.verified || portChanges(current).some(change => change.type === 'remove');
    dialog(`应用变更 · ${revision(current.saved)}`, `
      <div class="res-change">${statusDot('核验通过', 'good')}<span class="muted">${plan.id} · ${before} → ${revision(current.saved)}</span></div>
      ${definitions([
        ['仅写入', `${current.verified ? '更新' : '新建'} 1 条 NetworkPolicy · <strong>${text(current.name)}</strong>`],
        ['位置', `${cluster} / ${current.ns}`],
        ['影响范围', flowText(current)],
        [dangerous ? '高风险' : '入站风险', risk(current, true)]
      ])}
      <div class="res-copy">不改出站或工作负载。只核实规则，不验证连通性。</div>
      <details><summary>核验依据</summary>已核对授权、位置 UID ${locationUid} 和绑定 ${current.binding}。
        ${current.verified ? `对象 UID ${current.uid}、管理代次和受管字段与基线一致。` : '同名对象不存在，不接管已有对象。'}</details>
      <label class="small"><input id="res-lost" data-plan="${plan.id}" type="checkbox" ${canLoseReceipt ? '' : 'disabled'}>模拟回执丢失${canLoseReceipt ? '' : '（需会话存储）'}</label>`,
    action('确认应用', `apply('${plan.id}')`, dangerous ? 'alert' : '', dangerous ? 'danger' : 'primary'));
  }

  function verifyRule(policy, rule) {
    if (!policy.uid) policy.uid = `a731…${policy.binding.slice(2)}`;
    rule.unknown = false;
    rule.verified = true;
    policy.verified = rule.number;
  }

  function apply(planId) {
    const lost = activeControl('res-lost');
    if (!lost) return;
    if (!applicable() || !plan || plan.id !== planId || lost.dataset.plan !== planId ||
        plan.policy !== current || plan.saved !== current.saved || plan.verified !== current.verified) {
      back();
      render();
      return toast('权限或计划已变化，请重新查看差异。');
    }
    if (lost.checked && (lost.disabled || storage !== 'session')) return error('无法保存原请求，未执行。');
    const rule = savedRule(current);
    rule.plan = plan.id;
    rule.operation = `OP-${++sequence}`;
    rule.unknown = lost.checked;
    if (!rule.unknown) verifyRule(current, rule);
    if (!remember() && rule.unknown) {
      delete rule.plan;
      delete rule.operation;
      delete rule.unknown;
      back();
      return toast('无法保存原请求，未执行。');
    }
    back();
    render();
    document.querySelector('.res-message')?.focus();
  }

  function reconcile() {
    if (model.readonly || !current || !unresolved(current)) return;
    const rule = savedRule(current);
    rule.reconciled = true;
    verifyRule(current, rule);
    remember();
    render();
    document.querySelector('.res-message')?.focus();
  }

  const api = { list, view, name, open, searchEntries, refreshObservation, clearSample, choose, chooseState, search, reset, diffMode, create,
    verifyLocation, reviseRegistration, register, prepare, edit, editChange, save, preview, back, confirmPlan, apply, reconcile };
  return api;
})();
