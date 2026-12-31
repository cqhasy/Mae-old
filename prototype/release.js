window.Releases = (() => {
  const entry = 'orders.example.test'
  const cluster = 'mae-prod-01'
  const catalog = {
    api: [
      ['v2.8.4', 'a917aad6b2a190ff6e92d299e3b6e07e818daf0307a597aab24740a78698d68b'],
      ['v2.9.0', '936bbcfc93bec016457288d8141a6e1f9fb5aa500929069d43aac86278ce3f60'],
      ['v2.9.1', '7f4e1d5cc9635c334433fdf9e1d3bae6b4d8e1ae6e029535c2d17ad1c61b3991']
    ],
    web: [
      ['v3.4.2', 'dbcb49975dd4fd9bde61f96722d05f825df620d89b45bff1d859c166384d31bb'],
      ['v3.5.0', '6e66ec6de255d018242baec22e0738cd496fea93dcf7fcc482b792fd3e8624be'],
      ['v3.5.1', '2cd7898f514f86c75ae43f5a0f4d311a41241332335d1a953ec65f48a7878d50']
    ]
  }
  const sampleKey = `mae-sample:release:v1:${window.location.pathname}`
  const appIds = Object.keys(catalog)
  const abortReasons = ['业务验证异常', '变更窗口结束', '候选就绪异常']
  const records = []
  let session
  let timer
  let examples
  let draft
  let current
  const filters = { status: '', strategy: '' }
  let planNumber = 0
  let seconds

  function syncSession() {
    if (session !== window.model) resetSession()
  }

  function resetSession() {
    clearTimeout(timer)
    session = window.model
    records.length = 0
    examples = draft = current = undefined
    filters.status = filters.strategy = ''
    seconds = 14 * 3600 + 32 * 60 + 8
  }

  function saveSample() {
    const orders = records.slice().reverse().map(order => [
      order.canary, appIds.map(id => order.targets.find(app => app.id === id)?.next.digest ?? null), order.steps
    ])
    try {
      sessionStorage.setItem(sampleKey, JSON.stringify(orders))
    } catch {
      try { sessionStorage.removeItem(sampleKey) } catch {}
      window.warnVolatileSample?.()
      toast('发布记录未能保存，本页仍可继续，刷新后可能丢失。')
    }
  }

  function replayOrder(data) {
    if (model.activeRelease || !Array.isArray(data) || data.length !== 3) return false
    const [canary, locks, steps] = data
    if (typeof canary !== 'boolean' || !Array.isArray(locks) || locks.length !== appIds.length || !Array.isArray(steps)) return false
    const targets = []
    for (const [index, id] of appIds.entries()) {
      if (locks[index] === null) continue
      const app = appFor(id)
      const next = available(app).find(option => option.digest === locks[index])
      if (!next) return false
      targets.push({ ...app, next })
    }
    if (!targets.length || (canary && !targets.some(app => app.id === 'web'))) return false
    startOrder(targets, canary)
    return steps.every(step => Array.isArray(step) && step.length === 2 && applyStep(current, step[0], step[1]))
  }

  function restoreSample() {
    syncSession()
    if (current || model.activeRelease) return
    let saved
    try {
      saved = sessionStorage.getItem(sampleKey)
    } catch {
      window.warnVolatileSample?.()
      return
    }
    if (saved === null) return
    try {
      const orders = JSON.parse(saved)
      if (!Array.isArray(orders) || !orders.every(replayOrder)) throw new Error('Invalid release sample')
    } catch {
      clearSample()
      return toast('发布样例记录无效，未载入。')
    }
    if (current) schedule(current)
  }

  function clearSample() {
    syncSession()
    for (const order of records) {
      if (order.stage !== 'success') continue
      for (const target of order.targets) {
        const app = appFor(target.id)
        Object.assign(app, { version: target.version, digest: target.digest })
        delete app.observedAt
      }
    }
    model.activeRelease = ''
    resetSession()
    try {
      sessionStorage.removeItem(sampleKey)
    } catch {
      window.warnVolatileSample?.()
    }
  }

  const styles = `<style>
    .rel-root {container:release / inline-size;min-width:0;overflow-wrap:anywhere}
    .rel-root .row,.rel-modal .row {flex-wrap:wrap}
    .rel-root h1 {margin-bottom:3px}
    .rel-root .table :is(th,td) {vertical-align:middle}
    .rel-root .table th {white-space:nowrap}
    .rel-root .btn:disabled,.rel-root select:disabled {opacity:1;background:var(--soft);border-color:var(--line);color:var(--muted)}
    .rel-root .btn.rel-stop:not(:disabled) {color:var(--red);border-color:var(--red)}
    .rel-root .btn.rel-stop:not(:disabled):hover {background:#fff5f5}
    .rel-sub {display:block;font-size:12px;color:var(--muted);margin-top:2px}
    .rel-top,.rel-bottom,.rel-choice {display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:12px 14px}
    .rel-bottom {border-top:1px solid var(--line);font-size:12px;color:var(--muted)}
    .rel-note {flex:1 1 280px;font-size:13px;color:var(--ink)}
    .rel-note .status-dot {white-space:normal}
    .rel-note .status-dot::before {flex:none}
    .rel-choice {justify-content:flex-start;gap:10px 16px}
    .rel-pick,.rel-target {display:flex;align-items:center;gap:8px;min-height:30px}
    .rel-pick {cursor:pointer}
    .rel-pick:has(:disabled) {cursor:not-allowed;color:var(--muted)}
    .rel-pick input {margin:0;width:15px;height:15px;flex:none;accent-color:var(--blue)}
    .rel-switch {display:flex}
    .rel-switch .rel-pick {padding:0 10px;border:1px solid #79879a;border-radius:5px 0 0 5px}
    .rel-switch .rel-pick + .rel-pick {margin-left:-1px;border-radius:0 5px 5px 0}
    .rel-switch .rel-pick:has(:checked) {z-index:1;background:var(--tint);border-color:var(--blue);color:var(--blue);font-weight:600}
    .rel-root select,.rel-modal select {min-height:30px;border:1px solid #79879a;background:white;max-width:100%;padding:3px 7px;border-radius:5px}
    .rel-target svg {color:var(--muted)}
    .rel-target select {width:118px}
    .rel-root .mono,.rel-hash {overflow-wrap:anywhere;white-space:normal}
    .rel-hash {font:12px/1.55 ui-monospace,monospace;user-select:all}
    .rel-fold {padding:8px 14px;border-top:1px solid var(--line)}
    .rel-fold summary {color:var(--blue);font-size:12px;width:fit-content;line-height:26px}
    .rel-fold[open] summary {margin-bottom:6px}
    .rel-pair {display:grid;grid-template-columns:46px minmax(0,1fr);gap:4px 10px;margin:10px 0}
    .rel-pair strong {grid-column:1/-1}
    .rel-log {display:grid;grid-template-columns:70px 64px minmax(0,1fr);gap:8px;padding:9px 0;border-top:1px solid var(--line)}
    .rel-rail {display:flex;list-style:none;margin:0;padding:2px 14px 16px;font-size:12px;color:var(--muted);gap:8px}
    .rel-rail li {display:flex;align-items:center;gap:6px;white-space:nowrap}
    .rel-rail li:not(:last-child) {flex:1}
    .rel-rail li:not(:last-child)::after {content:"";flex:1;border-top:1px solid #79879a}
    .rel-rail [aria-current] {color:var(--blue);font-weight:600}
    .rel-index {width:20px;height:20px;border:1px solid currentColor;border-radius:50%;display:grid;place-items:center}
    .rel-done .rel-index {color:var(--green)}
    .rel-rail [aria-current] .rel-index {background:var(--blue);color:white;border-color:var(--blue)}
    .rel-bars {padding:0 14px 12px;display:grid;gap:8px}
    .rel-bar {display:grid;grid-template-columns:84px minmax(0,1fr) 122px;align-items:center;gap:12px}
    .rel-bar strong {text-align:right}
    .rel-meter {display:block;height:8px;background:var(--soft);outline:1px solid #79879a;outline-offset:-1px}
    .rel-meter span {display:block;height:100%;background:var(--blue);position:relative}
    .rel-meter.rel-empty {background:white;outline-style:dashed}
    .rel-runtime {display:grid;grid-template-columns:minmax(52px,1fr) 72px;align-items:center;gap:10px;text-align:right;white-space:nowrap}
    .rel-none {padding:24px 14px;color:var(--muted)}
    dialog[open]:has(.rel-modal) {overflow:auto;box-shadow:none}
    .rel-modal {display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
    .rel-modal .rel-line {padding-top:9px;border-top:1px solid var(--line)}
    .rel-modal .rel-fold {padding:6px 0;border-bottom:1px solid var(--line)}
    .rel-modal .rel-select {display:block;width:100%;margin-top:4px}
    @container release (max-width:820px) {
      .rel-root .table :is(th,td) {padding:10px}
      .rel-runtime {grid-template-columns:minmax(74px,1fr);gap:5px;text-align:left}
    }
    @container release (max-width:665px) {
      .rel-root .table,.rel-root .table tbody,.rel-root .table tr {display:block}
      .rel-root .table thead {position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
      .rel-root .table tr {padding:10px 14px;border-top:1px solid var(--line)}
      .rel-root .table tbody td {display:grid;grid-template-columns:88px minmax(0,1fr);padding:4px 0;border:0;gap:6px;align-items:center}
      .rel-root .rel-editor tbody tr:has(.rel-pick input:not(:checked)) td:not(:first-child) {display:none}
      .rel-root .table td::before {content:attr(data-label);font-size:12px;color:var(--muted)}
      .rel-root .rel-paths tr {padding-inline:0}
      .rel-rail {display:grid;grid-template-columns:repeat(3,1fr)}
      .rel-rail li:not(:last-child)::after {display:none}
      .rel-rail:has(li:nth-child(4):last-child) {grid-template-columns:repeat(2,1fr)}
      .rel-bar {grid-template-columns:auto 1fr;gap:4px}
      .rel-bar .rel-meter {grid-column:1/-1;grid-row:2}
      .rel-runtime {grid-template-columns:1fr 78px;text-align:right}
      .rel-log {grid-template-columns:68px 1fr;gap:4px}
      .rel-log span:last-child {grid-column:1/-1}
    }
    @container release (max-width:350px) {
      .rel-rail {grid-template-columns:repeat(2,1fr)}
      .rel-top {gap:4px}
      .rel-switch .rel-pick {padding:0 7px}
    }
    @media (pointer:coarse) {
      .rel-pick,.rel-root select,.rel-modal select {min-height:44px}
      .rel-fold summary {line-height:22px;padding-block:11px}
      .rel-fold {padding-block:2px}
    }
  </style>`

  const page = content => `${styles}<div class="rel-root"><div class="stack">${content}</div></div>`
  const sub = text => `<div class="rel-sub">${text}</div>`
  const mono = text => `<span class="mono">${esc(text)}</span>`
  const config = value => esc(`R${String(value).replace(/^R/, '')}`)
  const blocked = condition => condition ? ' disabled' : ''
  const appFor = id => model.apps.find(app => app.id === id)
  const short = digest => digest ? mono(`${digest.slice(7, 19)}…`) : '未核实'
  const strategyName = canary => canary ? '手动灰度' : '滚动更新'
  const readonly = () => model.readonly ? `<div class="notice">${icon('lock')} 当前为只读，发单与执行操作需联系发布负责人。</div>` : ''
  const title = (name, actions, meta = '') => `<div class="page-head">
    <div><h1 id="rel-heading" tabindex="-1">${name}</h1>
    <div class="muted small">${meta || `订单服务 · ${mono(cluster)}`}</div></div>
    <div class="row">${actions}</div></div>`
  const historyButton = () => `<button class="btn" id="rel-history" onclick="go('releases')">${icon('history', 15)}发布记录</button>`
  const backButton = id => `<button class="btn" id="rel-back" onclick="${id ? `go('instance','${id}')` : `go('service')`}">${icon('arrow-left', 14)}返回${id ? '实例' : '服务'}</button>`
  const table = (headers, rows, name = 'history') => `<div class="scroll"><table class="table rel-${name}"><thead><tr>
    ${headers.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row => `<tr>${row.map((cell, index) =>
      `<td data-label="${headers[index]}"><div>${cell}</div></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`
  const panel = (heading, note, content) => `<section class="panel"><div class="rel-top">
    <h2>${heading}</h2><div class="muted small">${note}</div></div>${content}</section>`
  const instance = app => `<button class="link" id="rel-instance-${app.id}" onclick="go('instance','${app.id}')">${esc(app.label)}</button>${sub(mono(app.instance))}`
  const location = app => `${mono(app.ns)}${sub(mono(`order-${app.id} / ${app.id}`))}`
  const image = (version, digest) => `${mono(version)}${sub(short(digest))}`

  function redraw(focusId, markup) {
    const previous = markup && focusId ? document.activeElement.getBoundingClientRect() : null
    const reveal = !previous || (previous.bottom > 0 && previous.top < innerHeight)
    const opened = [...document.querySelectorAll('.rel-root details[open]')].map(element => element.id)
    if (markup) document.getElementById('content').innerHTML = markup
    else render()
    for (const id of opened) {
      const fold = document.getElementById(id)
      if (fold) fold.open = true
    }
    if (focusId) {
      const target = document.getElementById(focusId) || document.getElementById('rel-filter-status') || document.getElementById('rel-heading')
      target?.focus({ preventScroll: true })
      const bounds = target?.getBoundingClientRect()
      if (reveal && bounds && (bounds.top < 0 || bounds.bottom > innerHeight)) target.scrollIntoView({ block: 'nearest' })
    }
  }

  function newDraft(source) {
    const items = appIds.map(id => ({ ...appFor(id), selected: !source || id === source }))
    return { source, items, canary: !source }
  }

  function selection() {
    return draft.items.filter(app => app.selected)
  }

  function available(app) {
    return catalog[app.id].map(([version, hash]) => ({ version, digest: `sha256:${hash}` }))
      .filter(option => option.version !== app.version && option.digest !== app.digest)
  }

  function checkScope(targets) {
    if (model.readonly) return '只读模式，不能发单。'
    if (model.activeRelease) return '有在途发布，请先核对原单。'
    if (!targets.length) return '请至少选择一个可发布实例。'
    if (baselineChanged({ targets })) return '稳定基线已变化，请重新核对。'
    for (const app of targets) {
      if (app.status !== '正常' || app.ready !== app.total || !app.total || !app.verified || !/^sha256:[a-f0-9]{64}$/.test(app.digest)) {
        return `${app.label}基线或副本异常，请应用负责人核实。`
      }
    }
    if (draft.canary && (!entry || !targets.some(app => app.id === 'web'))) return '灰度需要已验证分流和恢复能力的前端 HTTPS 入口。'
    const missing = targets.filter(app => !app.next).length
    return missing ? `还需选择 ${missing} 个目标镜像` : ''
  }

  function unchanged(targets) {
    const untouched = model.apps.filter(app => !targets.some(target => target.id === app.id))
    const saved = targets.filter(app => app.saved !== app.verified)
    return `${saved.map(app => `<strong>${esc(app.label)} 沿用 ${config(app.verified)}，已保存的 ${config(app.saved)} 不下发。</strong> `).join('')}
      不变：${untouched.map(app => esc(app.label)).join('、')}、伴随及初始化容器镜像、公共依赖。`
  }

  function editorRow(app) {
    const healthy = app.status === '正常' && app.ready === app.total && app.total > 0
    return [
      `<label class="rel-pick"><input type="checkbox" id="rel-selected-${app.id}" ${app.selected ? 'checked' : ''}${blocked(model.readonly)}
        onchange="Releases.pick('${app.id}',this.checked)"><span class="rel-order-name"><strong>${esc(app.label)}</strong>
        <span class="rel-sub">${mono(app.instance)}</span></span></label>`,
      location(app),
      `${mono(app.verified || '无基线')}${sub(statusDot(`${app.ready}/${app.total} ${healthy ? '就绪' : '异常'}`, healthy ? 'good' : 'bad'))}`,
      image(app.version, app.digest),
      `<div class="rel-target">${icon('arrow-right', 15)}<div><select id="rel-version-${app.id}" aria-label="${esc(app.label)}目标镜像"
        onchange="Releases.version('${app.id}',this.value)"${blocked(!app.selected || model.readonly)}>
        <option value="">${app.selected ? '选择版本' : '未选中'}</option>${available(app).map(option =>
          `<option${app.next?.digest === option.digest ? ' selected' : ''}>${option.version}</option>`).join('')}</select>
        ${app.next ? sub(short(app.next.digest)) : ''}</div></div>`
    ]
  }

  function digests(targets, id = 'rel-digests') {
    return `<details class="rel-fold" id="${id}"><summary id="${id}-toggle">完整 Digest 与镜像位置</summary>${targets.map(app => `
      <div class="rel-pair"><strong>${esc(app.instance)} · ${esc(app.ns)} · Deployment/order-${app.id} · 容器 ${app.id}</strong>
      <span class="muted">仓库</span>${mono(`trade/order-${app.id}`)}
      <span class="muted">原镜像</span><span class="rel-hash">${esc(app.digest)}</span>
      <span class="muted">已锁定</span><span class="rel-hash">${esc(app.next.digest)}</span></div>`).join('')}</details>`
  }

  function editor() {
    const targets = selection()
    const rows = [...draft.items].sort((first, second) => Number(second.id === draft.source) - Number(first.id === draft.source))
    const hasEntry = targets.some(item => item.id === 'web')
    const issue = checkScope(targets)
    const mode = canary => `<label class="rel-pick"><input type="radio" name="rel-strategy" id="rel-mode-${canary}"
      ${draft.canary === canary ? 'checked' : ''}${blocked(model.readonly || (canary && !hasEntry))}
      onchange="Releases.strategy(${canary})">${strategyName(canary)}</label>`
    const hint = draft.canary ? '前端 HTTPS · 0 → 10% → 100% 逐档确认，最后切内网。'
      : `逐批替换副本，不改入口权重。${hasEntry ? '' : '灰度需选有 HTTPS 入口的前端。'}`
    return page(title('发起发布', historyButton()) + readonly() +
      panel('镜像变更', `<span role="status">已选 ${targets.length} / ${draft.items.length} · 每行一个业务容器</span>`,
        table(['实例 / 主集合', '命名空间 / 容器', '已核基线', '当前镜像', '目标镜像'], rows.map(editorRow), 'editor') +
        `<div class="rel-bottom"><div>${unchanged(targets)}</div></div>`) +
      `<section class="panel rel-choice"><h2 id="rel-strategy">整单策略</h2>
        <div role="radiogroup" aria-labelledby="rel-strategy" class="rel-switch">${mode(false)}${mode(true)}</div>
        <span class="muted small">${hint}</span></section>
      <div class="row between">${backButton(draft.source)}<div class="row">
        <span class="muted small" role="status">${esc(issue || '核验后锁定 Digest，确认前不发单')}</span>
        <button class="btn primary" id="rel-preview" onclick="Releases.preview()"${blocked(issue)}>${icon('shield', 15)}核验变更</button>
      </div></div>`)
  }

  function pick(id, selected) {
    const item = draft?.items.find(app => app.id === id)
    if (!item || model.readonly || model.activeRelease) return
    draft.plan = null
    item.selected = selected
    if (!selected) item.next = null
    if (!selected && id === 'web') draft.canary = false
    redraw(`rel-selected-${id}`)
  }

  function strategy(canary) {
    if (!draft || model.readonly || model.activeRelease || (canary && !selection().some(app => app.id === 'web'))) return
    draft.plan = null
    draft.canary = canary
    redraw(`rel-mode-${canary}`)
  }

  function version(id, value) {
    const item = draft?.items.find(app => app.id === id)
    if (!item?.selected || model.readonly || model.activeRelease) return
    draft.plan = null
    item.next = available(item).find(option => option.version === value)
    redraw(`rel-version-${id}`)
  }

  function confirmDialog(heading, body, label, id, handler, action = 'submit') {
    modal(heading, `<div class="rel-modal">${body}</div>`,
      `<button class="btn" id="rel-cancel" onclick="closeModal()">取消</button>
      <button class="btn ${action === 'abort' ? 'danger' : 'primary'}" id="${id}" data-rel-action="${action}" onclick="${handler}">${label}</button>`)
    const cancel = document.getElementById('rel-cancel')
    const dialog = cancel.closest('dialog')
    if (dialog.scrollHeight <= dialog.clientHeight) cancel.focus({ preventScroll: true })
  }

  function preview() {
    if (!draft || document.querySelector('dialog[open]')) return
    const selected = selection()
    const issue = checkScope(selected)
    if (issue) return toast(issue)
    const targets = selected.map(app => ({ ...app, next: { ...app.next } }))
    const canary = draft.canary
    draft.plan = { number: ++planNumber, targets, canary }
    const changes = targets.map(app => `<div class="rel-line">
      <div class="row between"><strong>${esc(app.label)} · ${esc(app.verified)}</strong>
        <span class="row">${mono(app.version)} ${icon('arrow-right', 14)} ${mono(app.next.version)} ${short(app.next.digest)}</span></div>
      ${sub(`${esc(app.instance)} · ${esc(app.ns)} · order-${app.id} / ${app.id}`)}</div>`).join('')
    confirmDialog(`确认${strategyName(canary)} · ${targets.length} 个容器`,
      `<div class="row">${icon('lock', 15)}基线核验通过，已锁定 Digest，不跟随 Tag 变化。</div>${changes}
      ${digests(targets, 'rel-locked')}
      <div>${canary ? `HTTPS ${entry} 已验证可分流、可恢复。共同就绪后手动放量至 10%、100%，再切内网。`
        : '仅替换所选镜像，同一 Pod 的其他容器可能重启。不提供灰度中止。'}</div>
      <div class="muted small">${unchanged(targets)}</div>`, '确认发布', 'rel-submit', `Releases.submit(${planNumber})`)
  }

  const stages = {
    preparing: ['等待共同就绪', 'blue', 'abort'],
    waiting: ['等待人工确认', 'blue', 'advance', 'pause', 'abort'],
    paused: ['已暂停', 'warn', 'resume', 'abort'],
    unknown: ['入口结果未知', 'bad', 'reconcile'],
    observing: ['核实 10% 流量', 'blue'],
    verifying: ['核实 100% 流量', 'blue'],
    internal: ['内网切换中', 'blue', 'abort'],
    partial: ['内网切换受阻', 'bad', 'abort'],
    restoreEntry: ['中止中 · 核实入口', 'warn'],
    restoreInternal: ['中止中 · 核实内网', 'warn'],
    rolling: ['滚动更新中', 'blue'],
    checking: ['核实发布结果', 'blue'],
    success: ['发布成功', 'good'],
    aborted: ['已中止', 'muted']
  }
  const status = order => statusDot(...stages[order.stage].slice(0, 2))
  const actions = order => stages[order.stage].slice(2)
  const revision = order => `${order.id}:${order.events.length}`
  const clock = () => new Date(seconds * 1000).toISOString().slice(11, 19)
  const recovered = order => ['restoreInternal', 'aborted'].includes(order.stage)
  const pending = order => order.targets.find(app => app.id === 'api') || order.targets[0]
  const moving = order => order.targets.slice(0, order.switched)
  const connectionsVerified = order => order.targets.every(target =>
    target.connection?.version === (order.stage === 'aborted' ? target.version : target.next.version))

  function record(order, text, actor = '系统', elapsed = 8) {
    seconds += elapsed
    order.events.unshift({ time: clock(), actor, text })
  }

  function verifyConnection(order, target, version, action) {
    record(order, `${target.label}内网：${action}。消费方新连接已到 ${version}。`)
    target.connection = { version, time: clock() }
  }

  function baselineChanged(plan) {
    const fields = ['instance', 'ns', 'verified', 'digest', 'version', 'ready', 'total', 'status']
    return plan.targets.some(target => fields.some(key => appFor(target.id)?.[key] !== target[key]))
  }

  function submit(expected) {
    const plan = draft?.plan
    if (session !== window.model || !plan || plan.number !== expected || !document.querySelector('dialog[open] #rel-submit')) return
    draft.plan = null
    closeModal()
    const issue = checkScope(plan.targets)
    if (issue) {
      draft = null
      redraw('rel-heading')
      return toast(`${issue} 未提交。`)
    }
    startOrder(plan.targets, plan.canary)
    saveSample()
    go('release', current.id)
    schedule(current)
  }

  function startOrder(targets, canary) {
    history()
    current = {
      targets, canary, id: `REL-${1048 + records.length}`, actor: '我', created: clock(), events: [], steps: [],
      stage: canary ? 'preparing' : 'rolling', prepared: false, weight: 0, hits: 0, switched: 0
    }
    records.unshift(current)
    model.activeRelease = current.id
    draft = null
    record(current, `已受理 · ${strategyName(current.canary)}，锁定 ${current.targets.length} 个镜像目标。`, current.actor, 0)
    record(current, current.canary ? '候选已下发。原版容量正常，入口规则和内网选择器未改。' : '已开始替换所选镜像，等待工作负载核实。')
    current.sampled = clock()
  }

  function rail(order) {
    let steps = ['已受理', '共同就绪', '放量 10%', '放量 100%', '内网切换', '核实结果']
    let index = { preparing: 1, observing: 2, unknown: 2, verifying: 3, internal: 4, partial: 4, checking: 5 }[order.stage]
    if (['waiting', 'paused'].includes(order.stage)) index = order.weight ? 3 : 2
    if (!order.canary) {
      steps = ['已受理', '滚动更新', '核实结果']
      index = order.stage === 'rolling' ? 1 : 2
    } else if (order.stage === 'restoreEntry' || recovered(order)) {
      steps = ['中止受理', '核实入口', '核实内网', '中止完成']
      index = order.stage === 'restoreEntry' ? 1 : 2
    }
    if (finished(order)) index = steps.length
    return `<ol class="rel-rail" aria-label="发布阶段">${steps.map((label, step) =>
      `<li${step === index ? ' aria-current="step"' : step < index ? ' class="rel-done"' : ''}>
        <span class="rel-index"${step < index ? ' role="img" aria-label="已完成"' : ''}>${step < index ? icon('check', 13) : step + 1}</span>${label}</li>`).join('')}</ol>`
  }

  function progressNote(order) {
    if (order.canary && finished(order) && !connectionsVerified(order)) return '消费方新连接证据不完整，请逐项核实。'
    const count = order.targets.length
    const waitFor = esc(pending(order).label)
    const notes = {
      preparing: `${count - 1}/${count} 个候选就绪，仍在等待${waitFor}。原版正常不代表候选就绪。`,
      waiting: `全部候选就绪。${order.weight ? '10% 档已核实，HTTPS 新请求可达候选。' : '入口仍指向原版。'}未确认不会增流。`,
      paused: `入口保持候选 ${order.weight}%，实例仍被占用。继续后需另行确认下一档。`,
      unknown: `10% 调权回执丢失。上次核实 ${order.sampled}，候选权重 0%。${model.readonly ? '请联系有核实权的发布负责人核实原单。' : ''}排除迟到写入前禁止重发、增流或恢复。`,
      observing: '已下发 10% 规则，正在核实网关与新请求。内网选择器未改。',
      verifying: '已下发 100% 规则，正在核实网关与新请求。内网尚未切换。',
      internal: `HTTPS 新请求已到候选。内网选择器已切 ${order.switched}/${count}，消费方新连接待核实。保留两版容量。`,
      partial: `HTTPS 新请求已到候选。API 选择器已切，前端切换被拒、仍指向原版。内网新连接待核实。保留两版容量，${model.readonly ? '请联系发布负责人中止并恢复流量。' : '请中止并恢复流量。'}`,
      restoreEntry: '已停止放量。先核实 HTTPS 新请求是否回到原版，暂不改内网选择器。消费方新连接待核实。',
      restoreInternal: `HTTPS 新请求已回原版。${order.switched ? `${esc(order.targets[0].label)}选择器仍指向候选，待恢复。` : '内网选择器未改。'}消费方新连接待核实。`,
      aborted: `${order.weight ? '流量已恢复，已核实入口新请求与内网新连接。' : '流量未变，入口与内网均只核实、未改写。'}候选仍保留，中止不等于镜像回滚。旧连接需另行观察。`,
      rolling: '按已核实配置更新所选镜像。尚未确认实际版本与端点，不提供灰度中止。',
      checking: `${order.canary ? '内网选择器已切，消费方新连接待核实。' : ''}正在核实实际 Digest、就绪副本和端点，全部核实后才更新在服版本。`,
      success: `已核实 ${count} 个目标的实际 Digest、就绪副本和端点。${order.canary ? 'HTTPS 新请求与内网新连接均已到目标版本。旧槽退役需另行处理。' : ''}`
    }
    return notes[order.stage]
  }

  function controls(order) {
    const labels = {
      advance: `放量至 ${order.weight ? 100 : 10}%`, pause: '暂停', resume: '继续',
      abort: '中止并恢复', reconcile: '核实原单'
    }
    const conflict = !finished(order) && (baselineChanged(order) || model.activeRelease !== order.id)
    const notice = order.id === model.activeRelease && pauseNotice()
    const buttons = actions(order).reverse().map(action => {
      const style = action === 'abort' ? 'rel-stop' : action === 'pause' ? '' : 'primary'
      return `<button class="btn ${style}" id="rel-${action}" onclick="Releases.act('${revision(order)}','${action}')"
        ${blocked(model.readonly || conflict)}>${labels[action]}</button>`
    })
    return `<section class="panel" tabindex="-1" id="rel-progress" data-rel-order="${order.id}" data-stage="${order.stage}">
      <div class="rel-top"><div class="row">${status(order)}<span class="muted">${strategyName(order.canary)}</span></div>
        <div class="muted small">${order.targets.map(app => esc(app.label)).join('、')} · ${order.targets.length} 个容器</div>
      </div>${rail(order)}
      <div class="rel-bottom"><div class="rel-note" role="status">${conflict ? statusDot('基线或占用已变化，操作已阻断。请平台值守核实原单。', 'bad') : progressNote(order)}
        ${notice ? sub(notice) : ''}</div>
      ${buttons.length ? `<div class="row">${buttons.join('')}</div>` : ''}</div></section>`
  }

  function resultCell(order, app) {
    const replicas = `${app.total}/${app.total}`
    if (order.stage === 'success') return statusDot(`${replicas} 已核实`) + sub(`实际 ${esc(app.next.version)}`)
    if (order.stage === 'aborted') return statusDot('原版在服') + sub(`实际 ${esc(app.version)}`)
    if (!order.prepared && app === pending(order)) {
      return statusDot(`${Math.max(0, app.total - 1)}/${app.total} ${order.canary ? '启动中' : '更新中'}`, 'warn') +
        sub(order.canary ? `原版 ${replicas} 正常` : '等待副本就绪')
    }
    return statusDot(`${replicas} 就绪`) + sub(order.canary ? `原版 ${replicas} 正常` : '等待整单核实')
  }

  function targetResults(order) {
    return panel('镜像目标', `${order.targets.length} 个容器 · 仅变更镜像`,
      table(['实例 / 主集合', '位置 / 容器', '原镜像', '锁定镜像', order.canary ? '候选 / 结果' : '更新结果'],
        order.targets.map(app => [instance(app), location(app), image(app.version, app.digest),
          image(app.next.version, app.next.digest), resultCell(order, app)]), 'images') + digests(order.targets) +
        `<div class="rel-bottom">沿用已核实配置：${order.targets.map(app => `${esc(app.label)} ${config(app.verified)}`).join('、')}。保存稿未下发。</div>`)
  }

  function paths(order) {
    const rows = order.targets.map((app, index) => {
      const changed = index < order.switched
      const onNew = changed && order.stage !== 'aborted'
      const version = onNew ? app.next.version : app.version
      const outcome = order.stage === 'aborted' && changed ? '已恢复' : onNew ? '已切换' : '未切换'
      const restoring = order.stage === 'restoreEntry' || order.stage === 'restoreInternal'
      const rejected = order.stage === 'partial' && !changed
      const connection = app.connection
      const evidence = connection ? `已到 ${mono(connection.version)}${sub(`${connection.time} 核实`)}` : '待核实'
      return [`${esc(app.label)}${sub(mono(`order-${app.id}.${app.ns}.svc`))}`, mono(app.version),
        mono(version), evidence, restoring
          ? statusDot(onNew ? '待恢复' : '仅核实', 'warn') : rejected ? statusDot('切换被拒', 'bad') : statusDot(outcome, changed ? 'good' : 'muted')]
    })
    const show = ['internal', 'partial', 'checking', 'restoreEntry', 'restoreInternal', 'aborted'].includes(order.stage)
    const selectors = order.stage === 'aborted' ? `已恢复 ${order.switched} 项，未改 ${rows.length - order.switched} 项` : `已切 ${order.switched} / ${rows.length}`
    return `<details class="rel-fold" id="rel-paths"${show ? ' open' : ''}><summary id="rel-paths-toggle">内网选择器${selectors} · 新连接${connectionsVerified(order) ? '已核实' : '待核实'}</summary>
      ${table(['内网地址', '原指向', '选择器指向', '消费方新连接', '选择器状态'], rows, 'paths')}</details>`
  }

  function requestSample(order) {
    const total = 100
    const hits = order.hits
    const exceptions = '错误 0 · 未知 0'
    return { total, hits, exceptions, time: order.sampled }
  }

  function traffic(order) {
    const waiting = ['unknown', 'observing', 'verifying', 'restoreEntry'].includes(order.stage)
    const state = order.stage === 'unknown' ? '结果未知' : '待核实'
    const weight = waiting ? null : recovered(order) ? 0 : order.weight
    const { hits, total, exceptions, time } = requestSample(order)
    const share = waiting ? null : hits / total * 100
    const bar = (id, title, value, text) => `<div class="rel-bar" id="rel-${id}">
      <span>${title}</span>${meter(value)}<strong>${text}</strong></div>`
    return panel('前端 HTTPS · 候选流量', `${mono(entry)} · ${waiting ? '上次核实' : '模拟采样'} ${time}`,
      `<div class="rel-bars">
        ${bar('weight', '配置权重', weight, waiting ? state : `${weight}%`)}
        ${bar('requests', '实际新请求', share, waiting ? '暂无本档样本' : `${hits} / ${total} 次 · ${share}%`)}
      </div>
      <details class="rel-fold" id="rel-sample"><summary id="rel-sample-toggle">采样明细与归因</summary>
        ${sub(waiting ? '未取得本档有效样本，不能按 0 次计。' :
          `单窗 ${total} 个新请求，按后端运行 Digest 归因：原版 ${total - hits} · 候选 ${hits} · 其他 0 · ${exceptions}。`)}
      </details>${paths(order)}`)
  }

  function timeline(order) {
    return `<details class="panel rel-fold" id="rel-events"><summary id="rel-events-toggle">操作记录 · ${order.events.length} 条 · 模拟时间倒序</summary>
      ${order.events.map(event => `<div class="rel-log"><span class="muted">${event.time}</span><span>${esc(event.actor)}</span><span>${esc(event.text)}</span></div>`).join('')}</details>`
  }

  function detail(order) {
    const meta = `订单服务 · ${mono(cluster)} · ${esc(order.actor)} ${order.created} 发起`
    return page(title(`${finished(order) ? '历史记录' : '当前发布'} · ${order.id}`, historyButton() + backButton(), meta) +
      readonly() + controls(order) + (order.canary ? traffic(order) : '') + targetResults(order) + timeline(order))
  }

  function confirmation(order, action) {
    const abort = action === 'abort'
    const percent = order.weight ? 100 : 10
    const sample = requestSample(order)
    const heading = abort ? '中止发布并恢复流量' : `确认放量至 ${percent}%`
    const paths = [...order.targets].reverse().map(app => {
      const changed = moving(order).includes(app)
      return `<div class="rel-line">${mono(`order-${app.id}.${app.ns}.svc`)}${sub(
        `选择器原指向 ${esc(app.version)} · 现指向 ${esc(changed ? app.next.version : app.version)} · ${changed ? '恢复原选择器并核实' : '未切换，仅核实'}`)}</div>`
    }).join('')
    const scope = `${order.id} · ${order.targets.map(app => `${esc(app.label)} ${mono(app.next.version)}`).join('、')}`
    const body = abort ? `<p>停止后续放量，先恢复 HTTPS，再逆序核实内网。<strong>不回滚镜像。</strong></p>
      <div class="rel-line">HTTPS ${entry}${sub(`原版独占 · 现候选 ${order.weight}% · ${order.weight ? '恢复原规则' : '未切换，仅核实'}`)}</div>
      ${paths}<p class="rel-sub">已核对原稳定容量、端点和恢复权限。内网新连接待核实，旧连接可能仍使用候选。</p>
      <label>中止原因<select id="rel-reason" class="rel-select">${abortReasons.map(reason => `<option>${reason}</option>`).join('')}</select></label>`
      : `<p>HTTPS ${entry} · 候选权重 <strong>${order.weight}% → ${percent}%</strong></p>
      ${percent === 100 ? sub(`${sample.time} · 候选命中 ${sample.hits}/${sample.total} · ${sample.exceptions}`) : ''}
      <div>已复核 ${order.targets.length} 个候选的实际 Digest、就绪与端点。${percent === 10
        ? '内网选择器不变，下一档需重新确认。' : '核实入口新请求后再切内网选择器，消费方新连接另行核实。'}</div>
      ${percent === 10 ? `<label class="rel-pick"><input type="checkbox" id="rel-lost">演示异常：入口调权回执丢失</label>` :
        order.targets.length > 1 ? `<label class="rel-pick"><input type="checkbox" id="rel-partial">演示异常：API 选择器已切，前端内网切换受阻</label>` : ''}`
    confirmDialog(heading, `<div class="muted small">${scope}</div>${body}`, abort ? '确认中止并恢复' : '确认放量',
      'rel-confirm', `Releases.act('${revision(order)}','${action}',true)`, action)
  }

  function act(expected, action, confirmed = false) {
    const order = current
    if (session !== window.model || !order || expected !== revision(order) || !actions(order).includes(action) || model.activeRelease !== order.id ||
      document.getElementById('rel-progress')?.dataset.relOrder !== order.id) {
      return toast('本单状态已变化，请核对最新进度。')
    }
    if (model.readonly || baselineChanged(order)) return toast('权限或稳定基线已变化，操作未执行。')
    if (confirmed && document.querySelector('dialog[open] #rel-confirm')?.dataset.relAction !== action) return
    if (!confirmed && document.querySelector('dialog[open]')) return
    if (['advance', 'abort'].includes(action) && !confirmed) return confirmation(order, action)
    const option = action === 'abort' ? document.getElementById('rel-reason')?.selectedIndex
      : document.getElementById('rel-lost')?.checked ? 'lost' : document.getElementById('rel-partial')?.checked ? 'partial' : null
    if (confirmed) closeModal()
    if (!applyStep(order, action, option)) return toast('操作选项已变化，请重新核对。')
    saveSample()
    if (action === 'reconcile') toast('原单已核实：10% 已生效，未重发。')
    redraw(action === 'pause' ? 'rel-resume' : 'rel-progress')
    schedule(order)
  }

  function applyStep(order, action, option = null) {
    if (action === 'tick' ? !delays[order.stage] : !actions(order).includes(action)) return false
    if (action === 'abort') {
      if (!Number.isInteger(option) || option < 0 || option >= abortReasons.length) return false
    } else if (action === 'advance' && option !== null) {
      if (!order.weight ? option !== 'lost' : option !== 'partial' || order.targets.length !== 2) return false
    } else if (option !== null) return false
    order.steps.push([action, option])
    switch (action) {
      case 'tick':
        progress(order)
        break
      case 'advance':
        record(order, `共同就绪复核通过，确认将前端候选权重调至 ${order.weight ? 100 : 10}%。`, '我')
        if (order.weight) {
          order.stage = 'verifying'
          order.partial = option === 'partial'
        } else if (option === 'lost') {
          order.stage = 'unknown'
          record(order, '网关写入回执丢失，实际权重未知。保留占用，冻结派发。')
        } else {
          order.stage = 'observing'
        }
        break
      case 'reconcile':
        order.weight = 10
        order.hits = 11
        order.stage = 'waiting'
        record(order, '只读对账：原路由身份与代次一致，排除迟到写。10% 已生效，候选命中 11/100，未重发。', '平台值守', 100)
        order.sampled = clock()
        break
      case 'pause':
        order.stage = 'paused'
        record(order, `暂停，候选权重保持 ${order.weight}%。`, '我')
        break
      case 'resume':
        order.stage = 'waiting'
        record(order, '解除暂停，仍等待人工确认，不自动放量。', '我')
        break
      case 'abort':
        order.stage = 'restoreEntry'
        record(order, `中止：${abortReasons[option]}。封闭放量分支，${order.weight ? '按原计划恢复入口' : '入口未变，仅核实'}。`, '我')
        break
    }
    return true
  }

  const delays = { preparing: 2000, observing: 1400, verifying: 1600, internal: 4000, rolling: 1800,
    checking: 1400, restoreEntry: 1800, restoreInternal: 2400 }

  function automatic(appId) {
    return Boolean(current && model.activeRelease === current.id && delays[current.stage] &&
      (!appId || current.targets.some(target => target.id === appId)))
  }

  function pauseNotice(appId) {
    return model.readonly && automatic(appId) ? '只读演示暂停，切回项目维护人后继续' : ''
  }

  function schedule(order) {
    clearTimeout(timer)
    const delay = delays[order.stage]
    if (!delay) return
    const owner = session
    const expected = revision(order)
    timer = setTimeout(() => {
      if (window.model !== owner || window.Releases?.view !== view) return
      if (current !== order || expected !== revision(order) || model.activeRelease !== order.id) return
      if (model.readonly || document.querySelector('dialog[open]')) return schedule(order)
      if (!baselineChanged(order) && applyStep(order, 'tick')) {
        saveSample()
        schedule(order)
      }
      refreshProgress(order)
    }, delay)
  }

  function refreshProgress(order) {
    if (typeof refreshService === 'function' && refreshService()) return
    if (order.stage === 'success') {
      for (const target of order.targets) Resources.refreshObservation(appFor(target.id))
    }
    const focus = document.activeElement
    const focusId = focus?.closest('.rel-root, .ins-page') ? focus.id : null
    if (document.querySelector(`[data-rel-order="${order.id}"]`)) redraw(focusId, detail(order))
    else if (document.getElementById('rel-records')) {
      const inspect = focusId === 'rel-current' && finished(order)
      redraw(inspect ? `rel-inspect-${order.id}` : focusId, list())
    }
    else if (finished(order) && document.getElementById('rel-inflight')) redraw(focusId, view(subject))
    else if (finished(order) && document.getElementById('ins-progress')) redraw(focusId, Instances.view(subject, order.id))
  }

  function progress(order) {
    switch (order.stage) {
      case 'preparing':
        order.prepared = true
        order.stage = 'waiting'
        record(order, '全部候选的实际 Digest、就绪副本及隔离端点已核实，等待人工确认。')
        break
      case 'observing':
        order.weight = 10
        order.hits = 11
        order.stage = 'waiting'
        record(order, '10% 档已核实，100 个新请求中 11 个命中候选，错误与未知均为 0。', '系统', 100)
        order.sampled = clock()
        break
      case 'verifying':
        order.weight = 100
        order.hits = 100
        order.switched = order.targets.length - 1
        order.stage = order.partial ? 'partial' : 'internal'
        record(order, '入口已核实，100/100 新请求到候选。', '系统', 100)
        order.sampled = clock()
        if (order.switched) record(order, `订单 API 选择器已切换。${order.partial ? '前端切换被拒，保留原选择器。' : '前端选择器待切。'}消费方新连接待核实。`)
        break
      case 'restoreEntry':
        order.stage = 'restoreInternal'
        record(order, '原规则、网关和后端已核实，100/100 新请求到原版。内网待逐项核实。', '系统', 100)
        order.hits = 0
        order.sampled = clock()
        break
      case 'restoreInternal':
        for (const app of [...order.targets].reverse()) {
          verifyConnection(order, app, app.version, moving(order).includes(app) ? '仅恢复原选择器' : '未切换，未改写')
        }
        order.stage = 'aborted'
        record(order, '入口及全部内网已核实，中止完成。未执行镜像回滚。')
        model.activeRelease = ''
        break
      case 'internal':
      case 'rolling':
        order.prepared = true
        if (order.canary) order.switched = order.targets.length
        order.stage = 'checking'
        record(order, order.canary ? '全部内网选择器已切换，正在核实消费方新连接。' : '副本已就绪，正在核实实际版本及端点。')
        break
      case 'checking':
        if (order.canary) {
          for (const target of order.targets) verifyConnection(order, target, target.next.version, '选择器已指向候选')
        }
        order.stage = 'success'
        record(order, '实际 Digest、工作负载和端点均已核实，整单成功。')
        for (const target of order.targets) {
          Object.assign(appFor(target.id), target.next, { ready: target.total, status: '正常', observedAt: clock() })
        }
        model.activeRelease = ''
        break
    }
  }

  function history() {
    if (examples) return examples
    const api = appFor('api')
    const web = appFor('web')
    const prior = (app, version, hash) => ({
      ...app, version, digest: `sha256:${hash}`, next: { version: app.version, digest: app.digest }
    })
    const priorWeb = prior(web, 'v3.4.0', 'be7d04841c1eb00f87ab9a1b900edca72c3fb7f2d4b44fb948789b0072ab507c')
    priorWeb.connection = { version: priorWeb.next.version, time: '10:18:36' }
    examples = [
      {
        id: 'REL-1047', actor: '陈宁', created: '13:16:20', sampled: '13:21:40', stage: 'success',
        canary: false, targets: [prior(api, 'v2.8.2', 'd4265b2f9747d8dcb42b960ea0be6138faa0d806ca2b882e6585d95c4481a98c')],
        events: [
          { time: '13:21:40', actor: '系统', text: '副本、端点与实际 Digest 均已核实。' },
          { time: '13:16:20', actor: '陈宁', text: '仅滚动更新订单 API 的 api 容器。' }
        ]
      },
      {
        id: 'REL-1046', actor: '林越', created: '10:02:18', sampled: '10:18:36', stage: 'success',
        canary: true, weight: 100, hits: 100, switched: 1, targets: [priorWeb],
        events: [
          { time: '10:18:36', actor: '系统', text: '入口与内网新连接已到目标版本，镜像与实例就绪已核实。' },
          { time: '10:15:08', actor: '林越', text: '确认放量至 100%。' },
          { time: '10:08:21', actor: '林越', text: '候选就绪，确认放量至 10%。' },
          { time: '10:02:18', actor: '林越', text: '发起订单前端灰度发布。' }
        ]
      }
    ]
    return examples
  }

  function summary() {
    syncSession()
    return [...records, ...history()].map(({ id, stage, created, targets, canary }) =>
      ({ id, stage, label: stages[stage][0], created, targets: targets.map(app => app.id), canary }))
  }

  function view(id = '') {
    syncSession()
    const order = id === 'current' ? current : [...records, ...history()].find(item => item.id === id)
    if (order) return detail(order)
    if (id && !Object.hasOwn(catalog, id)) {
      const app = appFor(id)
      return page(title(app ? '发起发布' : '发布详情', historyButton()) + `<div class="notice">${icon('info')}${app
        ? `${esc(app.label)}没有获准的可选镜像，未替换为其他目标。` : '找不到该发布单，请从发布记录重新选择。'}</div>
        <div><button class="btn" onclick="go('service')">返回服务</button></div>`)
    }
    if (model.activeRelease) {
      return page(title('发起发布', historyButton()) + panel('订单服务有在途发布', statusDot('执行占用中', 'warn'),
        `<div class="rel-bottom">${esc(model.activeRelease)} 尚未结束，无法重复发单。
          <button class="btn" id="rel-inflight" onclick="go('release','current')">查看在途发布 ${icon('arrow-right', 14)}</button></div>`))
    }
    if (!draft || draft.source !== id) draft = newDraft(id)
    return editor()
  }

  function filter(key, value) {
    if (!Object.hasOwn(filters, key)) return
    filters[key] = value
    redraw(`rel-filter-${key}`)
  }

  function clearFilters() {
    filters.status = filters.strategy = ''
    redraw('rel-filter-status')
  }

  const finished = order => ['success', 'aborted'].includes(order.stage)

  function duration(order) {
    const toSeconds = time => time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)
    return finished(order) ? (toSeconds(order.events[0].time) - toSeconds(order.created) + 86400) % 86400 : null
  }

  function meter(value) {
    return value == null ? '<span aria-hidden="true" class="rel-meter rel-empty"></span>'
      : `<span aria-hidden="true" class="rel-meter"><span style="width:${value}%"></span></span>`
  }

  function list() {
    syncSession()
    const orders = [...records, ...history()]
    const matches = orders.filter(order => (!filters.status || (filters.status === 'active' ? !finished(order) : order.stage === filters.status))
      && (!filters.strategy || String(order.canary) === filters.strategy))
    const longest = Math.max(...orders.map(duration))
    const rows = matches.map(order => {
      const elapsed = duration(order)
      const notice = order.id === model.activeRelease && pauseNotice()
      return [
        `<button class="link mono" id="rel-inspect-${order.id}" onclick="go('release','${order.id}')">${order.id}${icon('chevron-right', 13)}</button>
          ${sub(finished(order) ? '历史记录' : '当前发布')}`,
        order.targets.map(app => `${esc(app.label)} ${mono(app.next.version)}`).join('<br>'),
        strategyName(order.canary), status(order) + (notice ? sub(notice) : ''), `${esc(order.actor)}${sub(mono(order.created))}`,
        elapsed === null ? '<span class="muted small">未结束</span>' : `<div class="rel-runtime">${meter(elapsed / longest * 100)}
          <span>${Math.floor(elapsed / 60)} 分 ${elapsed % 60} 秒</span></div>`
      ]
    })
    const select = (key, label, options) => `<select aria-label="${label}" id="rel-filter-${key}" onchange="Releases.filter('${key}',this.value)">
      <option value="">全部${label}</option>${options.map(([value, name]) =>
        `<option value="${value}"${filters[key] === value ? ' selected' : ''}>${name}</option>`).join('')}</select>`
    const action = model.activeRelease
      ? `<button class="btn primary" id="rel-current" onclick="go('release','current')">查看当前发布</button>`
      : model.readonly ? '' : `<button class="btn primary" id="rel-new" onclick="go('release')">${icon('plus', 15)}发起发布</button>`
    return page(title('发布记录', action) + readonly() + `<section class="panel" id="rel-records">
      <div class="section-head"><div class="row">
        ${select('status', '状态', [['active', '进行中'], ['success', '发布成功'], ['aborted', '已中止'], ['paused', '已暂停'], ['unknown', '入口结果未知'], ['partial', '内网切换受阻']])}
        ${select('strategy', '策略', [['false', '滚动更新'], ['true', '手动灰度']])}
        ${filters.status || filters.strategy ? '<button class="btn sm" id="rel-clear" onclick="Releases.clearFilters()">清空筛选</button>' : ''}
      </div><span class="muted small" role="status">显示 ${matches.length} / ${orders.length} 单 · 本次会话 ${records.length} 单</span></div>
      ${rows.length ? table(['发布单', '应用与目标版本', '策略', '状态', '发起人 / 时间', '耗时'], rows)
        : '<div class="rel-none">没有匹配的发布单，请调整或清空筛选。</div>'}
      <div class="rel-bottom">按发起时间倒序 · 耗时从受理到结束，条长相对全部记录中耗时最长的一单。</div></section>`)
  }

  return { view, list, summary, automatic, pauseNotice, pick, strategy, version, preview, submit, act, filter, clearFilters, restoreSample, clearSample }
})()
