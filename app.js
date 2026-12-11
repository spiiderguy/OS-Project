/* =============================================
   OS Algorithm Simulator — app.js
   CPU Scheduling | Memory Allocation | Page Replacement
   ============================================= */

'use strict';

// ───────────────────────────────────────────
// NAVIGATION
// ───────────────────────────────────────────
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.section');

function showSection(id) {
  sections.forEach(s => s.classList.remove('active'));
  navItems.forEach(n => n.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.querySelector(`.nav-item[data-section="${id}"]`).classList.add('active');
}

navItems.forEach(item => {
  item.addEventListener('click', () => showSection(item.dataset.section));
});

document.querySelectorAll('.feature-card').forEach(card => {
  card.addEventListener('click', () => showSection(card.dataset.goto));
});

// Exit modal
const modal = document.getElementById('exit-modal');
document.getElementById('btn-exit').addEventListener('click', () => modal.classList.add('show'));
document.getElementById('btn-cancel-exit').addEventListener('click', () => modal.classList.remove('show'));
document.getElementById('btn-confirm-exit').addEventListener('click', () => window.close());

// ───────────────────────────────────────────
// HELPERS
// ───────────────────────────────────────────
const COLORS = [
  '#7c3aed','#3b82f6','#10b981','#f59e0b','#ef4444',
  '#ec4899','#06b6d4','#84cc16','#f97316','#8b5cf6'
];

function clr(i) { return COLORS[i % COLORS.length]; }

function avg(arr) {
  if (!arr.length) return 0;
  return (arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2);
}

// ═══════════════════════════════════════════════════════
//  SECTION 1 — CPU SCHEDULING
// ═══════════════════════════════════════════════════════

let cpuAlgo = 'fcfs';
let cpuProcesses = [];
let cpuPid = 1;

// Algorithm selector
document.querySelectorAll('#cpu .algo-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('#cpu .algo-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    cpuAlgo = pill.dataset.algo;
    const rr = document.getElementById('rr-quantum-row');
    rr.style.display = cpuAlgo === 'rr' ? 'flex' : 'none';
  });
});

// Add process row
document.getElementById('btn-add-process').addEventListener('click', addCpuProcess);

function addCpuProcess() {
  cpuPid++;
  const tbody = document.getElementById('cpu-process-tbody');
  const tr = document.createElement('tr');
  tr.dataset.pid = cpuPid;
  tr.innerHTML = `
    <td><span class="badge badge-purple">P${cpuPid}</span></td>
    <td><input type="number" value="${Math.floor(Math.random()*6)}" min="0" class="at-input"></td>
    <td><input type="number" value="${Math.floor(Math.random()*8)+1}" min="1" class="bt-input"></td>
    <td><button class="btn btn-danger btn-sm" onclick="removeCpuRow(this)">✕</button></td>
  `;
  tbody.appendChild(tr);
}

function removeCpuRow(btn) {
  btn.closest('tr').remove();
}
window.removeCpuRow = removeCpuRow;

function getCpuProcesses() {
  const rows = document.querySelectorAll('#cpu-process-tbody tr');
  return Array.from(rows).map((r, i) => ({
    pid: r.dataset.pid,
    name: `P${r.dataset.pid}`,
    at: parseInt(r.querySelector('.at-input').value) || 0,
    bt: parseInt(r.querySelector('.bt-input').value) || 1,
    color: clr(i)
  }));
}

document.getElementById('btn-run-cpu').addEventListener('click', runCpu);
document.getElementById('btn-reset-cpu').addEventListener('click', resetCpuOutput);

function runCpu() {
  const procs = getCpuProcesses();
  if (!procs.length) return;
  let result;
  switch (cpuAlgo) {
    case 'fcfs': result = fcfs(procs); break;
    case 'sjf':  result = sjf(procs, false); break;
    case 'srtf': result = sjf(procs, true); break;
    case 'rr':   result = rr(procs, parseInt(document.getElementById('quantum').value)||2); break;
  }
  renderCpuResult(result, procs);
}

// ── FCFS ──
function fcfs(procs) {
  const p = procs.map(x=>({...x, rem: x.bt})).sort((a,b)=>a.at-b.at);
  let t = 0, gantt = [], finished = [];
  p.forEach(proc => {
    if (t < proc.at) t = proc.at;
    gantt.push({ name: proc.name, color: proc.color, start: t, end: t + proc.bt });
    t += proc.bt;
    finished.push({ ...proc, ct: t, tat: t - proc.at, wt: t - proc.at - proc.bt });
  });
  return { gantt, finished };
}

// ── SJF / SRTF ──
function sjf(procs, preemptive) {
  const p = procs.map(x=>({...x, rem: x.bt, ct:0, done:false}));
  let t = 0, gantt = [], finished = [];
  const total = p.reduce((s,x)=>s+x.bt,0);
  let last = null;

  while (finished.length < p.length) {
    const avail = p.filter(x=>!x.done && x.at<=t);
    if (!avail.length) { t++; continue; }
    avail.sort((a,b)=>a.rem-b.rem || a.at-b.at);
    const cur = avail[0];
    if (!preemptive) {
      gantt.push({ name: cur.name, color: cur.color, start: t, end: t+cur.rem });
      t += cur.rem; cur.rem = 0; cur.done = true; cur.ct = t;
      finished.push({ ...cur, tat: cur.ct-cur.at, wt: cur.ct-cur.at-cur.bt });
    } else {
      if (last !== cur.name && gantt.length && gantt[gantt.length-1].end === t && gantt[gantt.length-1].name === cur.name) {
        gantt[gantt.length-1].end++;
      } else {
        gantt.push({ name: cur.name, color: cur.color, start: t, end: t+1 });
      }
      cur.rem--; t++;
      if (cur.rem === 0) { cur.done = true; cur.ct = t; finished.push({ ...cur, tat: cur.ct-cur.at, wt: cur.ct-cur.at-cur.bt }); }
      last = cur.name;
    }
  }
  // Merge consecutive same blocks for SRTF
  if (preemptive) {
    const merged = [gantt[0]];
    for (let i=1;i<gantt.length;i++) {
      if (gantt[i].name === merged[merged.length-1].name) merged[merged.length-1].end = gantt[i].end;
      else merged.push(gantt[i]);
    }
    return { gantt: merged, finished };
  }
  return { gantt, finished };
}

// ── Round Robin ──
function rr(procs, quantum) {
  const p = procs.map(x=>({...x, rem: x.bt, ct:0, done:false})).sort((a,b)=>a.at-b.at);
  let t = 0, gantt = [], queue = [], finished = [];
  let idx = 0;
  queue.push(p[idx++]);
  while (queue.length) {
    const cur = queue.shift();
    const exec = Math.min(quantum, cur.rem);
    gantt.push({ name: cur.name, color: cur.color, start: t, end: t+exec });
    t += exec; cur.rem -= exec;
    while (idx < p.length && p[idx].at <= t) queue.push(p[idx++]);
    if (cur.rem > 0) queue.push(cur);
    else { cur.ct = t; cur.done = true; finished.push({ ...cur, tat: cur.ct-cur.at, wt: cur.ct-cur.at-cur.bt }); }
  }
  return { gantt, finished };
}

// ── Render CPU Result ──
function renderCpuResult({ gantt, finished }, procs) {
  const out = document.getElementById('cpu-output');
  out.style.display = 'block';

  // Visual Gantt
  const totalTime = gantt[gantt.length-1].end;
  const scale = Math.max(1, Math.min(80, Math.floor(600 / totalTime)));
  let visual = gantt.map(b => `
    <div class="gantt-block" style="background:${b.color};width:${(b.end-b.start)*scale}px;min-width:${(b.end-b.start)*scale}px" title="${b.name}: ${b.start}→${b.end}">
      ${b.name}
      <span>${b.start}</span>
    </div>
  `).join('');
  visual += `<div class="gantt-block" style="background:transparent;color:var(--text-secondary);font-size:11px;width:20px;min-width:20px"><span>${totalTime}</span></div>`;
  document.getElementById('gantt-visual').innerHTML = visual;

  // Tabulated Gantt
  const tHead = gantt.map(b=>`<th>${b.name}</th>`).join('');
  const tStart = gantt.map(b=>`<td>${b.start}</td>`).join('');
  const tEnd   = gantt.map(b=>`<td>${b.end}</td>`).join('');
  document.getElementById('gantt-table').innerHTML = `
    <table class="process-table">
      <thead><tr><th>Block</th>${tHead}</tr></thead>
      <tbody>
        <tr><td class="text-muted">Start</td>${tStart}</tr>
        <tr><td class="text-muted">End</td>${tEnd}</tr>
      </tbody>
    </table>`;

  // Result table
  const tbody = finished.sort((a,b)=>a.pid-b.pid).map(f=>`
    <tr>
      <td><span class="badge badge-purple">${f.name}</span></td>
      <td>${f.at}</td>
      <td>${f.bt}</td>
      <td>${f.ct}</td>
      <td>${f.tat}</td>
      <td>${f.wt}</td>
    </tr>`).join('');
  document.getElementById('cpu-result-table').innerHTML = `
    <table class="process-table w-full">
      <thead><tr>
        <th>Process</th><th>Arrival</th><th>Burst</th>
        <th>Completion</th><th>Turnaround</th><th>Waiting</th>
      </tr></thead>
      <tbody>${tbody}</tbody>
    </table>`;

  // Metrics
  const wts = finished.map(f=>f.wt);
  const tats = finished.map(f=>f.tat);
  document.getElementById('avg-wt').textContent  = avg(wts);
  document.getElementById('avg-tat').textContent = avg(tats);
}

function resetCpuOutput() {
  document.getElementById('cpu-output').style.display = 'none';
}

// ═══════════════════════════════════════════════════════
//  SECTION 2 — MEMORY ALLOCATION
// ═══════════════════════════════════════════════════════

document.getElementById('btn-run-mem').addEventListener('click', runMemory);
document.getElementById('btn-reset-mem').addEventListener('click', () => {
  document.getElementById('mem-output').style.display = 'none';
});

function runMemory() {
  const algo = document.getElementById('mem-algo').value;
  const blockInput   = document.getElementById('mem-blocks').value;
  const processInput = document.getElementById('mem-processes').value;

  const blocks    = blockInput.split(',').map(x=>parseInt(x.trim())).filter(n=>!isNaN(n)&&n>0);
  const processes = processInput.split(',').map(x=>parseInt(x.trim())).filter(n=>!isNaN(n)&&n>0);

  if (!blocks.length || !processes.length) return;

  const result = allocate(algo, blocks, processes);
  renderMemory(result, blocks, algo);
}

function allocate(algo, blocks, processes) {
  const blk = blocks.map((size,i)=>({ id:i, size, free: size, allocated: null }));
  const result = [];

  processes.forEach((psize, pi) => {
    let chosen = -1;
    if (algo === 'first') {
      for (let i=0;i<blk.length;i++) { if (blk[i].free>=psize){ chosen=i; break; } }
    } else if (algo === 'best') {
      let best = Infinity;
      blk.forEach((b,i)=>{ if(b.free>=psize && b.free-psize<best){ best=b.free-psize; chosen=i; } });
    } else { // worst
      let worst = -1;
      blk.forEach((b,i)=>{ if(b.free>=psize && b.free-psize>worst){ worst=b.free-psize; chosen=i; } });
    }
    if (chosen !== -1) {
      result.push({ proc:`P${pi+1}`, size: psize, block: chosen, frag: blk[chosen].free - psize, status:'Allocated' });
      blk[chosen].free -= psize;
      blk[chosen].allocated = `P${pi+1}`;
    } else {
      result.push({ proc:`P${pi+1}`, size: psize, block: -1, frag: 0, status:'Not Allocated' });
    }
  });
  return { blk, result };
}

function renderMemory({ blk, result }, blocks, algo) {
  const out = document.getElementById('mem-output');
  out.style.display = 'block';

  // Visual blocks
  const visual = blk.map((b,i) => {
    const pct = Math.round((b.size-b.free)/b.size*100);
    const cls = b.allocated ? 'used' : 'free';
    return `
      <div class="mem-block ${cls}">
        <div class="mb-size">Block ${i+1}</div>
        <div class="mb-name">${b.allocated || '—'}</div>
        <div class="mb-size">${b.size} KB</div>
        ${b.allocated ? `<div class="mb-pct">${pct}% used</div>` : '<div class="mb-pct">Free</div>'}
      </div>`;
  }).join('');
  document.getElementById('mem-visual').innerHTML = visual;

  // Allocation table
  const rows = result.map(r => `
    <tr>
      <td><span class="badge badge-purple">${r.proc}</span></td>
      <td>${r.size} KB</td>
      <td>${r.block>=0?`Block ${r.block+1}`:'—'}</td>
      <td>${r.block>=0?`${blocks[r.block]} KB`:'—'}</td>
      <td>${r.frag} KB</td>
      <td><span class="badge ${r.status==='Allocated'?'badge-green':'badge-red'}">${r.status}</span></td>
    </tr>`).join('');
  document.getElementById('mem-table').innerHTML = `
    <table class="process-table w-full">
      <thead><tr>
        <th>Process</th><th>Size</th><th>Block</th>
        <th>Block Size</th><th>Internal Frag</th><th>Status</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  const totalFrag = result.filter(r=>r.block>=0).reduce((s,r)=>s+r.frag,0);
  const allocated = result.filter(r=>r.block>=0).length;
  document.getElementById('mem-stats').innerHTML = `
    <div class="metric-box"><div class="metric-label">Allocated</div><div class="metric-value text-success">${allocated}/${result.length}</div></div>
    <div class="metric-box"><div class="metric-label">Total Fragmentation</div><div class="metric-value">${totalFrag} KB</div></div>
    <div class="metric-box"><div class="metric-label">Algorithm</div><div class="metric-value" style="font-size:16px;text-transform:capitalize">${algo} Fit</div></div>
  `;
}

// ═══════════════════════════════════════════════════════
//  SECTION 3 — PAGE REPLACEMENT
// ═══════════════════════════════════════════════════════

let prAlgo = 'all';
let prCurrentTab = 'fifo';

document.querySelectorAll('#page .algo-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('#page .algo-pill').forEach(p=>p.classList.remove('active'));
    pill.classList.add('active');
    prAlgo = pill.dataset.algo;
  });
});

document.querySelectorAll('.pr-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.pr-tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    prCurrentTab = tab.dataset.tab;
    renderPrTab(prCurrentTab);
  });
});

let prResults = {};

document.getElementById('btn-run-pr').addEventListener('click', runPageReplacement);
document.getElementById('btn-reset-pr').addEventListener('click', () => {
  document.getElementById('pr-output').style.display = 'none';
});

function runPageReplacement() {
  const refStr = document.getElementById('pr-ref').value.split(/[\s,]+/).map(Number).filter(n=>!isNaN(n));
  const frames = parseInt(document.getElementById('pr-frames').value) || 3;
  if (!refStr.length) return;

  prResults = {
    fifo: fifoAlgo(refStr, frames),
    opt:  optAlgo(refStr, frames),
    lru:  lruAlgo(refStr, frames)
  };

  document.getElementById('pr-output').style.display = 'block';
  prCurrentTab = 'fifo';
  document.querySelectorAll('.pr-tab').forEach(t=> t.classList.toggle('active', t.dataset.tab==='fifo'));
  renderPrTab('fifo');
  renderPrSummary(refStr.length);
}

// ── FIFO ──
function fifoAlgo(ref, frames) {
  let queue = [], steps = [];
  ref.forEach(page => {
    let fault = false;
    if (!queue.includes(page)) {
      fault = true;
      if (queue.length >= frames) queue.shift();
      queue.push(page);
    }
    steps.push({ page, frames: [...queue], fault });
  });
  return steps;
}

// ── OPT ──
function optAlgo(ref, frames) {
  let mem = [], steps = [];
  ref.forEach((page, i) => {
    let fault = false;
    if (!mem.includes(page)) {
      fault = true;
      if (mem.length >= frames) {
        // find page used farthest in future
        let farthest = -1, replace = -1;
        mem.forEach((p, j) => {
          const next = ref.indexOf(p, i+1);
          const dist = next === -1 ? Infinity : next;
          if (dist > farthest) { farthest = dist; replace = j; }
        });
        mem.splice(replace, 1);
      }
      mem.push(page);
    }
    steps.push({ page, frames: [...mem], fault });
  });
  return steps;
}

// ── LRU ──
function lruAlgo(ref, frames) {
  let mem = [], steps = [];
  ref.forEach(page => {
    let fault = false;
    if (!mem.includes(page)) {
      fault = true;
      if (mem.length >= frames) mem.shift();
      mem.push(page);
    } else {
      mem.splice(mem.indexOf(page), 1);
      mem.push(page);
    }
    steps.push({ page, frames: [...mem], fault });
  });
  return steps;
}

function renderPrTab(algo) {
  const steps = prResults[algo];
  if (!steps) return;
  const frames = document.getElementById('pr-frames').value || 3;

  const headerCols = steps.map((_,i)=>`<th>Ref ${i+1}</th>`).join('');
  const refRow     = steps.map(s=>`<td><strong>${s.page}</strong></td>`).join('');

  let frameRows = '';
  for (let f=0; f<frames; f++) {
    const cells = steps.map(s=>`<td class="cell-frame">${s.frames[f]!==undefined?s.frames[f]:'—'}</td>`).join('');
    frameRows += `<tr><th>Frame ${f+1}</th>${cells}</tr>`;
  }
  const faultRow = steps.map(s=>`<td class="${s.fault?'cell-fault':'cell-hit'}">${s.fault?'F':'H'}</td>`).join('');

  document.getElementById('pr-frame-table').innerHTML = `
    <table class="pr-frame-table">
      <thead><tr><th>Step</th>${headerCols}</tr></thead>
      <tbody>
        <tr><th>Reference</th>${refRow}</tr>
        ${frameRows}
        <tr><th>F / H</th>${faultRow}</tr>
      </tbody>
    </table>`;
}

function renderPrSummary(total) {
  const algos = ['fifo','opt','lru'];
  const labels = { fifo:'FIFO', opt:'Optimal (OPT)', lru:'LRU' };
  const stats = algos.map(a => {
    const faults = prResults[a].filter(s=>s.fault).length;
    const hits   = total - faults;
    return { name: labels[a], faults, hits, miss: faults, hitR: (hits/total*100).toFixed(1), missR: (faults/total*100).toFixed(1) };
  });
  const minFaults = Math.min(...stats.map(s=>s.faults));

  const rows = stats.map(s=>`
    <tr>
      <td><strong>${s.name}</strong></td>
      <td class="${s.faults===minFaults?'best-cell':''}">${s.faults} ${s.faults===minFaults?'★':''}</td>
      <td>${s.hits}</td>
      <td>${s.miss}</td>
      <td>${s.hitR}%</td>
      <td>${s.missR}%</td>
    </tr>`).join('');

  document.getElementById('pr-summary').innerHTML = `
    <table class="compare-table w-full">
      <thead><tr>
        <th>Algorithm</th><th>Page Faults</th><th>Hits</th>
        <th>Misses</th><th>Hit Ratio</th><th>Miss Ratio</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="text-sm text-muted mt-4">★ Best (fewest page faults)</p>`;
}
