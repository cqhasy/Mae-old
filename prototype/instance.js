window.Instances = (() => {
  'use strict';

  const containers = { api: 'api', web: 'web', worker: 'worker', db: 'mysql', cache: 'redis' };
  const controller = { uid: 'sts-41bc', generation: 6 };
  const originalVolumes = Array.from({ length: 5 }, (slot, ordinal) => ({
    ordinal, uid: `c8a2-0${ordinal}`, pv: `pv-db-0${ordinal}`, identity: `vol-7f0${ordinal}`
  }));
  const changedVolumes = originalVolumes.map(volume => volume.ordinal === 2
    ? { ...volume, uid: 'd371-92', pv: 'pv-db-92', identity: 'vol-9b42' } : volume);
  const sampleKey = `mae-sample:maintenance:v1:${window.location.pathname}`;
  const phaseSeconds = { stopping: 2, stopped: 4, starting: 6, complete: 8 };
  const phaseLabels = { stopping: '停用中', stopped: '已停止', starting: '恢复中', complete: '已恢复运行' };
  const transitionDelay = 1600;
  let maintenanceTimer;
  let record = null;
  let plan = null;
  let sequence = 0;
  let expanded = null;

  const styles = `<style>
    .ins-page {min-width:0;container-type:inline-size;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    .ins-page :is(summary,#ins-result):focus-visible {outline-offset:-2px}
    .ins-page h2 {font-size:14px;line-height:1.5}
    .ins-page .row,.ins-confirm .row {flex-wrap:wrap;min-width:0}
    .ins-page .mono,.ins-confirm .mono {overflow-wrap:anywhere}
    .ins-page .small,.ins-confirm .small {color:var(--muted)}
    .ins-page .link,.ins-confirm .link {min-height:24px}
    .ins-page .table {table-layout:fixed}
    .ins-page .table th:first-child {width:42%}
    .ins-page .table th:nth-child(2) {width:16%}
    .ins-page .table th:nth-child(3) {width:24%}
    .ins-block {padding:14px 16px}
    .ins-rule,.ins-relation+.ins-relation {border-top:1px solid var(--line)}
    .ins-page .ins-meta {gap:4px 16px;margin-top:6px}
    .ins-page .ins-title {gap:5px 12px}
    .ins-page .ins-meta .mono {color:var(--ink)}
    .ins-digest {display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;align-items:baseline}
    .ins-digest code {user-select:all}
    .ins-alert {display:flex;align-items:flex-start;gap:10px}
    .ins-alert>svg {flex:none;margin-top:2px}
    .ins-alert>div {min-width:0;overflow-wrap:anywhere}
    .ins-risk>svg,.ins-risk strong,.ins-failed {color:var(--red)}
    .ins-page summary,.ins-confirm summary {padding:10px 16px;cursor:pointer;color:var(--blue);width:fit-content}
    .ins-list {display:grid;grid-template-columns:minmax(0,1fr);gap:5px}
    .ins-page .ins-runtime {gap:10px 26px}
    .ins-replicas {display:flex;gap:4px;flex-wrap:wrap}
    .ins-replica {display:grid;place-items:center;width:27px;height:26px;border:1px solid var(--line);border-radius:4px;background:var(--soft);color:var(--green)}
    .ins-replica.ins-wait {color:var(--amber)}
    .ins-replica.ins-failed {color:var(--red);border-color:currentColor;background:white}
    .ins-replica:is(:hover,[aria-pressed=true]) {border-color:var(--blue);background:var(--tint)}
    .ins-replica[aria-pressed=true] {box-shadow:inset 0 -3px var(--blue)}
    .ins-page .table tbody tr.ins-selected {box-shadow:inset 3px 0 var(--blue);background:var(--tint);outline-offset:-2px}
    .ins-selected td:first-child {font-weight:600}
    .ins-relation {display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:4px 14px}
    .ins-relation .link {white-space:normal;text-align:left}
    .ins-relation .ins-revision {white-space:nowrap}
    .ins-page .ins-stop {color:var(--red)}
    .ins-page .ins-stop:not(:disabled):hover {color:var(--red);border-color:currentColor;background:white}
    dialog[open]:has(.ins-confirm) {display:flex;flex-direction:column}
    dialog:has(.ins-confirm) .dialog-content {overflow-y:auto}
    .ins-confirm {display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
    .ins-confirm .ins-scope {gap:2px 12px}
    .ins-facts {display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 16px;margin:0}
    .ins-facts dt {color:var(--muted)}
    .ins-facts dd {margin:0}
    .ins-confirm summary {padding:8px 0;outline-offset:1px}
    .ins-confirm details {border-block:1px solid var(--line)}
    .ins-confirm details[open] {padding-bottom:8px}
    .ins-choice {display:flex;align-items:center;gap:8px;cursor:pointer;width:fit-content;min-height:26px}
    .ins-choice input {width:16px;height:16px;flex:none;margin:0}
    #ins-submit:disabled {color:var(--muted);background:var(--soft);border-color:var(--line);opacity:1}
    .ins-volumes {padding:0;list-style:none;margin:0}
    .ins-volumes li {padding:8px 0;border-top:1px solid var(--line)}
    .ins-volumes li:last-child {padding-bottom:0}
    .ins-volumes .row {gap:3px 12px}
    @container (max-width:850px) {
      .ins-relation {grid-template-columns:56px minmax(0,1fr)}
      .ins-revision-info {grid-column:2}
    }
    @container (max-width:660px) {
      .ins-block {padding:12px}
      .ins-page .ins-digest {grid-template-columns:minmax(0,1fr)}
      .ins-page .ins-summary {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
      .ins-page .ins-runtime {display:contents}
      .ins-runtime>.row:first-child {grid-column:1/-1}
      .ins-page .ins-toggle {margin-left:auto}
      .ins-relation {align-items:baseline;column-gap:8px}
      .ins-relation .row {gap:2px 6px}
      .ins-page #ins-pods :is(table,tbody) {display:block}
      .ins-page #ins-pods thead {position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden}
      .ins-page #ins-pods tr {display:grid;grid-template-columns:max-content minmax(0,1fr) minmax(54px,.55fr);align-items:center;gap:4px 10px;padding:10px 12px;border-top:1px solid var(--line)}
      .ins-page #ins-pods td {padding:0;border:0;min-width:0}
      .ins-page #ins-pods td:first-child {grid-column:1/-1}
    }
    @container (max-width:310px) {
      .ins-replica:focus-visible {outline-offset:-3px}
      @media (pointer:coarse) {
        .ins-replicas:has(:nth-child(6)) {display:grid;grid-template-columns:repeat(3,44px)}
      }
    }
    @media (pointer:coarse) {
      .ins-page :is(.btn,.link,.ins-replica,summary),.ins-confirm :is(summary,label),dialog:has(.ins-confirm) :is(.btn,.icon-button) {min-height:44px;min-width:44px}
    }
  </style>`;

  const database = () => model.apps.find(app => app.id === 'db');
  const time = stage => new Date((14 * 3600 + 32 * 60 + 8 + record.cycle * phaseSeconds.complete + phaseSeconds[stage]) * 1000).toISOString().slice(11, 19);
  const revision = value => value ? esc(String(value).startsWith('R') ? value : `R${value}`) : '待核实';
  const phase = () => record?.phase || 'running';
  const busy = () => ['stopping', 'starting'].includes(phase());
  const isStateful = app => app.id === 'db' || app.id === 'cache';
  const canPublish = id => id === 'api' || id === 'web';
  const savedSize = app => app.id === 'db' && app.saved === 'R7' && app.verified === 'R6' ? 8 : null;
  const workload = app => isStateful(app) ? 'StatefulSet' : 'Deployment';
  const sample = app => app.id === 'db' && record ? time(record.phase) : app.observedAt || '14:32:08';

  function observation(app) {
    const stage = app.id === 'db' ? phase() : 'running';
    const known = knownRuntime(app);
    const stopped = known && stage === 'stopped';
    const hasImage = known && app.ready > 0;
    const absent = stopped ? '暂无运行镜像' : '镜像待核实';
    const state = !known ? '待核实' : stage === 'complete' ? app.status : phaseLabels[stage] || app.status;
    let replicas = '副本待核实';
    if (known && app.total) replicas = `${app.ready}/${app.total} 就绪`;
    if (known && stage === 'stopping') replicas = '等待最后 1 个 Pod 退出';
    if (stopped) replicas = '无运行副本';
    return {
      state, replicas, time: sample(app),
      recoveryBlock: stopped && mismatches(record.baseline, record.observed).length ? '恢复已阻断 · 请存储负责人核查' : '',
      image: hasImage ? app.version || '未取得' : absent,
      digest: hasImage ? app.digest || '未取得' : absent
    };
  }

  function baselineFor(app) {
    return {
      ...controller, instance: app.instance, ns: app.ns, count: app.total, verified: app.verified,
      version: app.version, digest: app.digest, volumes: originalVolumes
    };
  }

  function saveSample() {
    const { phase, stopPlan, startPlan, cycle, until } = record;
    try {
      sessionStorage.setItem(sampleKey, JSON.stringify({
        phase, stopPlan, startPlan, cycle, until, sequence, swapped: Number(record.observed === changedVolumes)
      }));
    } catch {
      window.warnVolatileSample?.();
    }
  }

  function restoreSample() {
    const app = database();
    if (record || !canMaintain(app, false)) return;
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(sampleKey));
    } catch {
      window.warnVolatileSample?.();
      return;
    }
    if (!saved) return;
    const { phase: stage, stopPlan, startPlan, cycle, until, sequence: last, swapped } = saved;
    const restoring = stage === 'starting' || stage === 'complete';
    const pending = stage === 'stopping' || stage === 'starting';
    if (typeof stage !== 'string' || !Object.hasOwn(phaseSeconds, stage)
      || ![stopPlan, startPlan, cycle, last, until].every(Number.isSafeInteger)
      || cycle < 0 || stopPlan <= cycle * 2 || last < stopPlan || last > 1000000
      || (restoring ? startPlan <= stopPlan || startPlan > last : startPlan !== 0)
      || (pending ? until <= 0 : until !== 0)
      || (swapped !== 0 && !(swapped === 1 && stage === 'stopped'))) return;
    sequence = last;
    record = {
      id: `M-${stopPlan}`, phase: stage, stopPlan, startPlan, cycle, until,
      baseline: baselineFor(app), observed: swapped ? changedVolumes : originalVolumes
    };
    updateRuntime(app);
    if (pending) continueMaintenance(app);
  }

  function clearSample() {
    clearTimeout(maintenanceTimer);
    const app = database();
    if (record && app) Object.assign(app, { status: '正常', ready: record.baseline.count, total: record.baseline.count });
    record = null;
    plan = null;
    expanded = null;
    sequence = 0;
    try {
      sessionStorage.removeItem(sampleKey);
    } catch {
      window.warnVolatileSample?.();
    }
  }

  function knownRuntime(app) {
    return Number.isInteger(app.total) && Number.isInteger(app.ready) && app.ready >= 0 && app.ready <= app.total
      && ['正常', '异常', '维护中'].includes(app.status) && (app.status !== '正常' || app.ready === app.total);
  }

  function redraw(focusId) {
    const showEvidence = document.getElementById('ins-evidence')?.open;
    render();
    const evidence = document.getElementById('ins-evidence');
    if (showEvidence && evidence) evidence.open = true;
    if (focusId) document.getElementById(focusId)?.focus();
  }

  function heading(app, orderId = model.activeRelease) {
    const isDatabase = app.id === 'db';
    const status = knownRuntime(app) ? app.status : '待核实';
    const locked = model.readonly
      ? `<span class="row small">${icon('lock', 14)}${Releases.pauseNotice(app.id) || '只读'}${isDatabase ? ' · 启停请联系实例运维' : ''}</span>` : '';
    const restoring = phase() === 'stopped';
    let action = '';
    if (isDatabase && !busy() && !model.readonly && !canMaintain(app, restoring)) {
      action = '<span class="small">启停受阻 · 请实例运维核实目标、修订和运行状态</span>';
    } else if (isDatabase && !busy() && !model.readonly) {
      action = `<button type="button" id="ins-preview" class="btn ${restoring ? 'primary' : 'ins-stop'}" onclick="Instances.preview()">
        ${icon(restoring ? 'play' : 'pause')}${restoring ? '恢复' : '停用'}</button>`;
    } else if (canPublish(app.id)) {
      if (!model.readonly && !model.activeRelease) {
        action = `<button type="button" id="ins-release" class="btn primary" onclick="Instances.release('${app.id}')">${icon('rocket')}发布</button>`;
      }
      if (orderId) {
        action += `<button type="button" id="ins-progress" class="btn${model.activeRelease ? ' primary' : ''}" onclick="go('release','${orderId}')">
          ${model.activeRelease ? icon('activity') + '查看进度' : icon('history') + '查看结果'}</button>`;
      }
    }
    return `<div class="row between">
        <button type="button" id="ins-back" class="link" onclick="Instances.back()">${icon('arrow-left', 15)}订单服务</button>
        <span class="row small">${icon('clock', 14)}离线观测 ${sample(app)}</span>
      </div>
      <header>
        <div class="page-head">
          <div class="row ins-title"><h1>${esc(app.label)}</h1>
            ${statusDot(status, status === '正常' ? 'good' : status === '异常' ? 'bad' : 'warn')}
          </div>
          ${locked || action ? `<div class="row">${locked}${action}</div>` : ''}
        </div>
        <div class="row small ins-meta">
          <span class="mono">${esc(app.instance)}</span>
          <span>交易平台 / mae-prod-01 / ${esc(app.ns)}</span>
        </div>
      </header>`;
  }

  function release(id) {
    if (!canPublish(id) || !model.apps.some(app => app.id === id)) return;
    if (model.activeRelease) go('release', 'current');
    else if (!model.readonly) go('release', id);
  }

  function podName(app, index) {
    const suffix = isStateful(app) ? index : `76f4bd5c8-${['w2m7q', 'jh4xz', 'rc9np', 'kl3bc', 'bt8hx', 's5nqd'][index]}`;
    return `${esc(app.instance)}-${suffix}`;
  }

  function replica(app, index) {
    const ready = index < app.ready;
    const failed = !ready && app.id === 'worker';
    const state = ready ? 'Running' : failed ? 'ImagePullBackOff' : 'ContainerCreating';
    return { index, name: podName(app, index), ready, failed, state, selected: expanded?.index === index };
  }

  function mark(app, pod) {
    const label = `${pod.name} · ${pod.ready ? '已就绪' : pod.failed ? '拉取失败' : '启动中'}`;
    return `<button type="button" id="ins-replica-${pod.index}" class="ins-replica${pod.failed ? ' ins-failed' : pod.ready ? '' : ' ins-wait'}"
      title="${label}" aria-label="定位 ${label}" aria-pressed="${pod.selected}" aria-controls="ins-pods"
      onclick="Instances.togglePods('${app.id}',${pod.index})">${icon(pod.ready ? 'check' : pod.failed ? 'alert' : 'clock', 16)}</button>`;
  }

  function pods(app, replicas) {
    const rows = replicas.map(pod => `<tr id="ins-pod-${pod.index}" tabindex="-1"${pod.selected ? ' class="ins-selected" aria-current="true"' : ''}>
      <td class="mono">${pod.name}</td>
      <td>${statusDot(pod.ready ? '已就绪' : '未就绪', pod.ready ? 'good' : pod.failed ? 'bad' : 'warn')}</td>
      <td class="mono">${pod.state}</td><td class="mono">${pod.ready ? esc(app.version) : '未运行'}</td>
    </tr>`);
    return `<div id="ins-pods" class="ins-rule">
      <table class="table" aria-label="Pod 明细 · 容器 ${containers[app.id]}">
        <thead><tr><th scope="col">Pod</th><th scope="col">就绪条件</th><th scope="col">容器状态</th><th scope="col">实际版本</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
      <div class="ins-block ins-rule ins-list">
        <div class="row small"><span>${workload(app)} / ${esc(app.instance)}</span><span>业务容器 ${containers[app.id]}</span>
          <span>集群已连接 · 部署目标准备就绪</span></div>
        <div class="ins-digest"><span class="small">实际 Digest · ${app.ready} 个就绪容器</span>
          <code class="mono">${esc(observation(app).digest)}</code></div>
      </div>
    </div>`;
  }

  function runtime(app) {
    if (!knownRuntime(app)) {
      return `<div class="row">${statusDot('副本状态待核实', 'warn')}<span class="small">暂无可靠观测，请联系实例运维。</span></div>`;
    }
    if (!app.total) return app.id === 'db' && record ? '' : '<div class="small">期望 0 副本 · 运行状态待核实</div>';
    const replicas = Array.from({ length: app.total }, (slot, index) => replica(app, index));
    const failed = replicas.filter(pod => pod.failed);
    const open = expanded?.id === app.id;
    return `<section class="panel" aria-label="运行与镜像">
      ${failed.length ? `<div class="ins-block ins-alert ins-risk">
        ${icon('alert', 18)}<div class="ins-list">
          <div class="row"><strong>镜像拉取失败</strong><span class="mono">${failed[0].state}</span></div>
          <div>${failed.length} 个副本未启动，${containers[app.id]} 正在重试拉取 ${esc(app.version)}。请镜像负责人核对仓库和拉取权限。</div>
        </div>
      </div>` : ''}
      <div class="row between ins-block ins-summary${failed.length ? ' ins-rule' : ''}">
        <div class="row ins-runtime">
          <div class="row"><h2>就绪副本</h2><strong>${app.ready} / ${app.total}</strong>
            <div class="ins-replicas" role="group" aria-label="按副本定位 Pod">${replicas.map(pod => mark(app, pod)).join('')}</div>
          </div>
          <div class="row"><span class="small">运行镜像</span>
            <span class="mono">${containers[app.id]}</span><strong>${esc(observation(app).image)}</strong></div>
        </div>
        <button type="button" class="link ins-toggle" id="ins-toggle" aria-controls="ins-pods" aria-expanded="${open}" onclick="Instances.togglePods('${app.id}')">
          ${open ? '收起' : failed.length ? '定位异常' : 'Pod 明细'}${icon(open ? 'x' : 'chevron-down', 14)}
        </button>
      </div>
      ${open ? pods(app, replicas) : '<div hidden id="ins-pods"></div>'}
    </section>`;
  }

  function collections(app) {
    const dependent = app.id === 'api' || app.id === 'worker';
    const comparable = app.saved && app.verified;
    const changed = comparable && app.saved !== app.verified;
    const versions = !comparable ? '核实修订' : changed ? `${revision(app.verified)} → ${revision(app.saved)}` : revision(app.verified);
    return `<section class="panel" aria-label="集合与修订">
      <div class="ins-relation ins-block">
        <h2>主集合</h2>
        <div class="row"><span class="mono">${esc(app.instance)}</span>
          <span class="small">${workload(app)} · 直接管理${dependent ? '' : ' · 无依赖集合'}</span></div>
        <div class="row ins-revision-info">
          <span class="small">${!comparable ? `已验证 ${revision(app.verified)} · 已保存 ${revision(app.saved)}` : changed ? '已验证' : '已验证并保存'}</span>
          <button type="button" id="ins-revision" class="link mono ins-revision" aria-label="查看主集合，已验证 ${revision(app.verified)}，已保存 ${revision(app.saved)}" onclick="go('set','${app.id}')">${versions}${icon('chevron-right', 14)}</button>
          ${changed ? statusDot('待部署', 'warn') : ''}
          ${app.id === 'db' && comparable ? `<span class="small">手动副本 ${originalVolumes.length}${savedSize(app) ? ` → ${savedSize(app)}` : ''}</span>` : ''}
        </div>
      </div>
      ${dependent ? `<div class="ins-relation ins-block">
        <h2>依赖</h2>
        <div class="row"><button type="button" class="link mono" onclick="go('set','net')">order-ingress${icon('chevron-right', 14)}</button>
          <span class="small">网络策略 · trade-api</span></div>
        <span class="small ins-revision-info">仅引用，不随主集合变更</span>
      </div>` : ''}
    </section>`;
  }

  function sameVolume(original, current) {
    return current && original.ordinal === current.ordinal && original.uid === current.uid
      && original.pv === current.pv && original.identity === current.identity;
  }

  function mismatches(baseline, observed) {
    return baseline.volumes.filter((original, index) => !sameVolume(original, observed[index]));
  }

  function volumes(baseline, observed, mounts) {
    const identity = volume => volume
      ? `UID ${esc(volume.uid)} · PV ${esc(volume.pv)} · 标识 ${esc(volume.identity)}` : '未找到原卷';
    const items = baseline.volumes.map((original, index) => {
      const current = observed[index];
      const matches = sameVolume(original, current);
      const result = !matches ? statusDot('身份不符', 'bad')
        : sameVolume(original, mounts[index]) ? '原卷已挂载' : '原卷已保留';
      return `<li><div class="row between">
        <span>序号 ${original.ordinal} · <span class="mono">data-${esc(baseline.instance)}-${original.ordinal}</span></span>
        <span>${result}</span></div>
        <div class="small">${matches ? '' : '停前 '}${identity(original)}</div>
        ${matches ? '' : `<div class="ins-failed">当前 ${identity(current)}</div>`}</li>`;
    });
    return `<ul class="ins-volumes" aria-label="逐序号核对 PVC 与原卷">${items.join('')}</ul>`;
  }

  function maintenance() {
    const { baseline, id, observed, phase: stage } = record;
    const complete = stage === 'complete';
    const [mismatch] = mismatches(baseline, observed);
    const result = phaseLabels[stage];
    const detail = {
      stopping: `已保存停前依据。控制器期望 0 副本，${observation(database()).replicas}。`,
      stopped: `当前 0 副本，全部 Pod 已退出，暂无运行镜像。保留控制器、服务、路由和配置${mismatch ? '' : `及 ${baseline.count} 个原卷`}。`,
      starting: `按停前记录启动，${record.mounts.length} / ${baseline.count} 已挂载原卷，等待最后 1 个 Pod。`,
      complete: `${baseline.count} / ${baseline.count} 就绪，已逐一核实原卷挂载。数据一致性仍需业务负责人验证。`
    }[stage];
    return `<section class="panel" id="ins-maintenance" aria-label="维护记录">
      <div class="ins-block ins-list" role="status" id="ins-result" tabindex="-1">
        <div class="row between"><div class="row"><h2>维护记录 ${id}</h2>${statusDot(result, complete ? 'good' : 'warn')}</div>
          <span class="small">${time(stage)} · 全部目标 · ${complete ? '记录已关闭 · 灰度需另行核验' : '维护中不可参与灰度'}</span>
        </div>
        <div>${detail}</div>
        ${mismatch ? `<div class="ins-failed">恢复已阻断 · 序号 ${mismatch.ordinal} 同名换卷，未补建卷。请存储负责人核查。</div>` : ''}
        ${complete ? '' : '<div class="small">维护期间禁止发布、回滚、应用配置、重启和永久伸缩。</div>'}
      </div>
      <details class="ins-rule" id="ins-evidence">
        <summary id="ins-summary">停前记录 · ${revision(baseline.verified)} · 手动 ${baseline.count} 副本与原卷</summary>
        <div class="ins-block ins-list">
          <span>${time('stopping')} · P-${record.stopPlan} 停用${stage !== 'stopping' ? `　${time('stopped')} · 全部 Pod 已退出` : ''}${record.startPlan ? `　${time('starting')} · P-${record.startPlan} 恢复` : ''}</span>
          <span>StatefulSet / ${esc(baseline.instance)} · UID ${baseline.uid} · 管理代次 ${baseline.generation}</span>
          <div class="ins-digest"><span>停前 ${esc(baseline.version)}</span><code class="mono">${esc(baseline.digest)}</code></div>
          ${volumes(baseline, observed, record.mounts)}
        </div>
      </details>
    </section>`;
  }

  function confirmMaintenance(app) {
    const { baseline, restoring, number } = plan;
    const action = restoring ? '恢复' : '停用';
    const target = restoring ? baseline.count : 0;
    const observed = restoring ? record.observed : originalVolumes;
    const conflicts = mismatches(baseline, observed);
    const blocked = conflicts.length > 0;
    const matched = baseline.count - conflicts.length;
    const body = `<div class="ins-confirm" id="ins-confirm" data-plan="${number}">
      <div class="row ins-scope"><strong class="mono">${esc(app.instance)}</strong><span class="small">mae-prod-01 / ${esc(app.ns)}</span></div>
      <dl class="ins-facts">
        <dt>全部目标</dt><dd><strong>${app.total} → ${target} 副本</strong> · 手动伸缩</dd>
        <dt>恢复依据</dt><dd>${restoring ? `${record.id} · ` : ''}停前 ${revision(baseline.verified)} · ${baseline.count} 副本
          ${app.saved !== baseline.verified ? `<div class="small">不部署已保存的 ${revision(app.saved)}${savedSize(app) ? `（${savedSize(app)} 副本）` : ''}</div>` : ''}</dd>
        <dt>原卷</dt><dd>${restoring ? `${matched} / ${baseline.count} 身份一致` : `${matched} 个挂载已核对，缩容保留`}</dd>
      </dl>
      ${blocked ? `<div class="ins-alert ins-risk" role="alert">${icon('alert')}
        <div><strong>恢复已阻断 · 序号 ${conflicts[0].ordinal} 同名换卷</strong>
          <div>PVC UID、绑定 PV 和卷标识不符。仍为 0 副本，未补建卷。保留 ${record.id}，请存储负责人核查。</div></div></div>`
        : restoring ? `<div class="ins-alert">${icon('info')}<div>仅核实副本就绪与原卷挂载，数据一致性仍需业务负责人验证。</div></div>`
        : `<div class="ins-alert ins-risk">${icon('alert')}<div><strong>订单读写中断，入口可能返回 503。</strong>
          <div>保留控制器、路由、服务和配置。临时数据可能丢失。</div></div></div>`}
      ${restoring ? `<label class="ins-choice"><input id="ins-simulate" type="checkbox" ${blocked ? 'checked' : ''} onchange="Instances.simulate(this.checked)">演示：序号 2 同名换卷</label>` : ''}
      <details id="ins-checks">
        <summary>目标与逐卷核对</summary>
        <div class="ins-list">
          <div>P-${number} · StatefulSet · UID ${baseline.uid} · 管理代次 ${baseline.generation}</div>
          <div class="small">mysql ${esc(baseline.version)} · 镜像摘要和配置引用未变</div>
          <div class="small">无 HPA、依赖集合或未结束的 Job，无调度和补跑风险。</div>
          <div class="small">严格保护 · 缩容保留（Retain）</div>
          ${volumes(baseline, observed, restoring ? [] : originalVolumes)}
        </div>
      </details>
      ${restoring ? '' : `<label class="ins-choice"><input type="checkbox" id="ins-ack" onchange="Instances.acknowledge(this.checked)">已与负责人确认停写、备份及中断窗口</label>`}
    </div>`;
    modal(`${action}${app.label}？`, body, `
      <button type="button" class="btn sm" onclick="closeModal()">取消</button>
      <button type="button" class="btn ${restoring ? 'primary' : 'danger'}" id="ins-submit" onclick="Instances.submit(${number})"
        ${blocked || !plan.acknowledged ? 'disabled' : ''}>确认${action}</button>`);
  }

  function instanceBody(app, orderId) {
    return `${heading(app, orderId)}${app.id === 'db' && record ? maintenance() : ''}${runtime(app)}${collections(app)}`;
  }

  function view(id, orderId) {
    const app = model.apps.find(item => item.id === id);
    if (id !== 'db' || model.readonly || !app) plan = null;
    if (expanded?.id !== id) expanded = null;
    if (!app || !Object.hasOwn(containers, id)) {
      return '<div class="stack"><span>实例不存在或没有读取权限。</span><button type="button" class="link" onclick="go(\'service\')">返回服务清单</button></div>';
    }
    return `${styles}<div class="ins-page stack">${instanceBody(app, orderId)}</div>`;
  }

  function back() {
    plan = null;
    expanded = null;
    go('service');
  }

  function togglePods(id, index) {
    const app = model.apps.find(item => item.id === id);
    if (!app?.total || !Object.hasOwn(containers, id)) return;
    if (index === undefined && expanded?.id === id) {
      expanded = null;
      redraw('ins-toggle');
      return;
    }
    const selected = index ?? (app.ready < app.total ? app.ready : 0);
    if (!Number.isInteger(selected) || selected < 0 || selected >= app.total) return;
    expanded = { id, index: selected };
    redraw(`ins-pod-${selected}`);
  }

  function preview() {
    const app = database();
    if (model.readonly || !app || busy() || !document.getElementById('ins-preview') || document.querySelector('dialog[open]')) return;
    const restoring = phase() === 'stopped';
    const baseline = restoring ? record.baseline : baselineFor(app);
    if (!matchesTarget(app, baseline, restoring)) {
      toast('目标或原卷范围有变化，请联系实例运维核实');
      return;
    }
    plan = {
      number: ++sequence, baseline, restoring, saved: app.saved, ready: app.ready, acknowledged: restoring
    };
    confirmMaintenance(app);
    const pending = plan;
    document.getElementById('ins-confirm').closest('dialog').addEventListener('close', event => {
      if (!event.currentTarget.open && plan === pending) plan = null;
    }, { once: true });
  }

  function canMaintain(app, restoring) {
    return app && knownRuntime(app) && app.status === (restoring ? '维护中' : '正常')
      && app.total === (restoring ? 0 : originalVolumes.length)
      && app.instance && app.ns && app.digest && app.version && app.verified && app.saved;
  }

  function matchesTarget(app, baseline, restoring) {
    return canMaintain(app, restoring) && baseline.count === originalVolumes.length
      && app.instance === baseline.instance && app.ns === baseline.ns && app.digest === baseline.digest
      && app.version === baseline.version && app.verified === baseline.verified;
  }

  function checkedTarget() {
    const app = database();
    if (matchesTarget(app, plan.baseline, plan.restoring) && app.saved === plan.saved && app.ready === plan.ready) return app;
    plan = null;
    closeModal();
    redraw('ins-preview');
    toast('目标、修订或镜像已变化，请重新核对');
    return null;
  }

  function confirming() {
    return !model.readonly && plan && !busy()
      && document.querySelector('dialog[open] #ins-confirm')?.dataset.plan === String(plan.number);
  }

  function acknowledge(checked) {
    if (!confirming() || plan.restoring) return;
    plan.acknowledged = checked && document.getElementById('ins-ack').checked;
    document.getElementById('ins-submit').disabled = !plan.acknowledged;
  }

  function simulate(changed) {
    if (!confirming() || !plan.restoring) return;
    const app = checkedTarget();
    if (!app) return;
    const open = document.getElementById('ins-checks').open;
    const showEvidence = document.getElementById('ins-evidence').open;
    plan.number = ++sequence;
    record.observed = changed ? changedVolumes : originalVolumes;
    saveSample();
    document.getElementById('ins-maintenance').outerHTML = maintenance();
    document.getElementById('ins-evidence').open = showEvidence;
    confirmMaintenance(app);
    document.getElementById('ins-checks').open = open;
    document.getElementById('ins-simulate').focus();
  }

  function refreshMaintenance(app) {
    const root = document.getElementById('ins-maintenance')?.closest('.ins-page');
    if (!root) return;
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      const pending = record;
      dialog.addEventListener('close', () => {
        if (root.isConnected && record === pending && database() === app && window.Instances?.view === view) refreshMaintenance(app);
      }, { once: true });
      return;
    }
    const focusId = root.contains(document.activeElement) && document.activeElement.id;
    const showEvidence = document.getElementById('ins-evidence').open;
    root.innerHTML = instanceBody(app);
    document.getElementById('ins-evidence').open = showEvidence;
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  }

  function submit(number) {
    if (!confirming() || number !== plan.number || !plan.acknowledged) return;
    const app = checkedTarget();
    if (!app) return;
    const { baseline, restoring } = plan;
    const observed = restoring ? record.observed : originalVolumes;
    if (mismatches(baseline, observed).length) return;
    plan = null;
    closeModal();
    expanded = null;
    if (restoring) {
      record.phase = 'starting';
      record.startPlan = number;
    } else {
      record = {
        id: `M-${number}`, phase: 'stopping', baseline, observed, stopPlan: number, startPlan: 0,
        cycle: record ? record.cycle + 1 : 0
      };
    }
    record.until = Date.now() + transitionDelay;
    updateRuntime(app);
    saveSample();
    continueMaintenance(app);
    redraw('ins-result');
  }

  function updateRuntime(app) {
    const complete = phase() === 'complete';
    const starting = phase() === 'starting';
    record.mounts = complete ? record.observed : starting ? record.observed.slice(0, -1) : [];
    Object.assign(app, {
      status: complete ? '正常' : '维护中', total: complete || starting ? record.baseline.count : 0, ready: record.mounts.length
    });
  }

  function continueMaintenance(app) {
    const pending = record;
    const restoring = phase() === 'starting';
    const remaining = Math.min(transitionDelay, record.until - Date.now());
    function finish() {
      if (window.Instances?.view !== view || database() !== app || record !== pending) return;
      record.phase = restoring ? 'complete' : 'stopped';
      record.until = 0;
      updateRuntime(app);
      saveSample();
      if (remaining <= 0) return;
      if (typeof refreshService === 'function' && refreshService()) return;
      Resources.refreshObservation(app);
      refreshMaintenance(app);
    }
    if (remaining <= 0) finish();
    else maintenanceTimer = setTimeout(finish, remaining);
  }

  return { view, back, togglePods, release, preview, acknowledge, simulate, submit, sample, observation, restoreSample, clearSample };
})();
