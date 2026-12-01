import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Status = 'passed' | 'failed' | 'skipped';

interface Scenario {
    id: string;
    name: string;
    screen: string;
    status: Status;
    retried: boolean;
    step?: string;
    error?: string;
    screenshot?: string;
    trace?: string;
}

interface ScreenResult {
    key: string;
    passed: number;
    failed: number;
    skipped: number;
    flaky: number;
    durationMs: number;
    report?: string;
    incomplete?: boolean;
}

interface Run {
    number: number;
    attempt: number;
    name: string;
    event: string;
    branch: string;
    sha: string;
    actor: string;
    url: string;
    startedAt: string;
    durationMs: number;
    status: 'passed' | 'failed' | 'incomplete';
    screens: ScreenResult[];
    problems: Scenario[];
    tracesRemoved?: boolean;
}

const screenTitles: Record<string, string> = {
    login: 'Login',
    'add-employee': 'Add Employee',
    'personal-details': 'Personal Details',
    'employee-list': 'Employee List'
};
const allScreens = Object.keys(screenTitles);

const env = process.env;
const artifactsDir = env.ARTIFACTS_DIR ?? 'artifacts';
const siteDir = env.SITE_DIR ?? 'site';
const maxRuns = Number(env.MAX_RUNS ?? 30);
const traceRuns = Number(env.TRACE_RUNS ?? 10);
const timeZone = 'Asia/Ho_Chi_Minh';

function readMessages(file: string): any[] {
    const html = readFileSync(file, 'utf8');
    const start = html.indexOf('window.CUCUMBER_MESSAGES = ') + 'window.CUCUMBER_MESSAGES = '.length;
    const end = html.indexOf('</script>', start);
    const json = html.slice(start, end < 0 ? undefined : end).trim().replace(/;$/, '').replace(/\\x([0-9A-Fa-f]{2})/g, '\\u00$1');
    try {
        return JSON.parse(json);
    } catch {
        return JSON.parse(json.slice(0, lastCompleteMessage(json) + 1) + ']');
    }
}

function lastCompleteMessage(json: string) {
    let depth = 0;
    let inString = false;
    let last = 0;
    for (let i = 0; i < json.length; i++) {
        const c = json[i];
        if (inString) {
            if (c === '\\') i++;
            else if (c === '"') inString = false;
        } else if (c === '"') inString = true;
        else if (c === '{' || c === '[') depth++;
        else if (c === '}' || c === ']') {
            depth--;
            if (depth === 1) last = i;
        }
    }
    return last;
}

function toMs(t: { seconds: number; nanos: number }) {
    return t.seconds * 1000 + Math.round(t.nanos / 1e6);
}

function safeName(name: string) {
    return name.replace(/[^\w-]+/g, '_').slice(0, 80);
}

function cleanError(message = '') {
    return message.replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter((line) => line.trim()).slice(0, 8).join('\n');
}

function readScreen(key: string, dir: string, runDir: string) {
    const messages = readMessages(join(dir, 'cucumber-report.html'));
    const pickles = new Map<string, any>();
    const testCases = new Map<string, any>();
    const steps = new Map<string, string>();
    const attempts = new Map<string, any>();
    let started = 0;
    let finished = 0;

    for (const m of messages) {
        if (m.pickle) {
            pickles.set(m.pickle.id, m.pickle);
            for (const s of m.pickle.steps) steps.set(s.id, s.text);
        }
        if (m.testCase) testCases.set(m.testCase.id, m.testCase);
        if (m.testRunStarted) started = toMs(m.testRunStarted.timestamp);
        if (m.testRunFinished) finished = toMs(m.testRunFinished.timestamp);
        if (m.testCaseStarted) attempts.set(m.testCaseStarted.id, { ...m.testCaseStarted, results: [], images: [] });
        if (m.testStepFinished) attempts.get(m.testStepFinished.testCaseStartedId)?.results.push(m.testStepFinished);
        if (m.attachment?.mediaType === 'image/png') attempts.get(m.attachment.testCaseStartedId)?.images.push(m.attachment.body);
        if (m.testCaseFinished) Object.assign(attempts.get(m.testCaseFinished.testCaseStartedId) ?? {}, { willBeRetried: m.testCaseFinished.willBeRetried });
    }

    const last = messages.at(-1);
    const lastTime = Object.values(last ?? {}).map((v: any) => v?.timestamp).find(Boolean);
    if (!finished && lastTime) finished = toMs(lastTime);
    const result: ScreenResult = { key, passed: 0, failed: 0, skipped: 0, flaky: 0, durationMs: Math.max(finished - started, 0) };
    if (!messages.some((m) => m.testRunFinished)) result.incomplete = true;
    const problems: Scenario[] = [];

    for (const attempt of attempts.values()) {
        if (attempt.willBeRetried !== false) continue;
        const testCase = testCases.get(attempt.testCaseId);
        const pickle = pickles.get(testCase.pickleId);
        const statuses = attempt.results.map((r: any) => r.testStepResult.status);
        const status: Status = statuses.some((s: string) => ['FAILED', 'UNDEFINED', 'AMBIGUOUS'].includes(s))
            ? 'failed'
            : statuses.every((s: string) => s === 'PASSED') ? 'passed' : 'skipped';
        result[status]++;
        const retried = attempt.attempt > 0;
        if (status === 'passed' && retried) result.flaky++;
        if (status === 'passed' && !retried) continue;
        if (status === 'skipped') continue;

        const scenario: Scenario = {
            id: pickle.name.match(/\b(?:AE|ED|EL)_[A-Z]?\d+\b/)?.[0] ?? '',
            name: pickle.name,
            screen: key,
            status,
            retried
        };
        if (status === 'failed') {
            const failedStep = attempt.results.find((r: any) => r.testStepResult.status !== 'PASSED');
            const testStep = testCase.testSteps.find((s: any) => s.id === failedStep?.testStepId);
            scenario.step = testStep?.pickleStepId ? steps.get(testStep.pickleStepId) : 'Hook';
            scenario.error = cleanError(failedStep?.testStepResult.message);
            const file = safeName(pickle.name);
            const image = attempt.images.at(-1);
            if (image) {
                mkdirSync(join(runDir, 'screenshots'), { recursive: true });
                writeFileSync(join(runDir, 'screenshots', `${key}-${file}.png`), Buffer.from(image, 'base64'));
                scenario.screenshot = `screenshots/${key}-${file}.png`;
            }
            const trace = join(dir, 'traces', `${file}.zip`);
            if (existsSync(trace)) {
                mkdirSync(join(runDir, 'traces', key), { recursive: true });
                copyFileSync(trace, join(runDir, 'traces', key, `${file}.zip`));
                scenario.trace = `traces/${key}/${file}.zip`;
            }
        }
        problems.push(scenario);
    }

    copyFileSync(join(dir, 'cucumber-report.html'), join(runDir, `${key}.html`));
    result.report = `${key}.html`;
    return { result, problems, started, finished };
}

function buildRun(): Run {
    const number = Number(env.RUN_NUMBER ?? 0);
    const runDir = join(siteDir, 'runs', String(number));
    rmSync(runDir, { recursive: true, force: true });
    mkdirSync(runDir, { recursive: true });

    const requested = (env.SCREENS || allScreens.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
    const screens: ScreenResult[] = [];
    const problems: Scenario[] = [];
    const starts: number[] = [];
    const ends: number[] = [];

    for (const key of requested) {
        const dir = join(artifactsDir, `cucumber-report-${key}`);
        if (!existsSync(join(dir, 'cucumber-report.html'))) {
            screens.push({ key, passed: 0, failed: 0, skipped: 0, flaky: 0, durationMs: 0 });
            continue;
        }
        const screen = readScreen(key, dir, runDir);
        screens.push(screen.result);
        problems.push(...screen.problems);
        if (screen.started) starts.push(screen.started);
        if (screen.finished) ends.push(screen.finished);
    }

    const incomplete = screens.some((s) => !s.report || s.incomplete);
    const failed = screens.some((s) => s.failed > 0);
    return {
        number,
        attempt: Number(env.RUN_ATTEMPT ?? 1),
        name: (env.RUN_NAME || 'Test run').split('\n')[0].trim(),
        event: env.RUN_EVENT ?? 'local',
        branch: env.RUN_BRANCH ?? '',
        sha: env.RUN_SHA ?? '',
        actor: env.RUN_ACTOR ?? '',
        url: env.RUN_URL ?? '',
        startedAt: new Date(starts.length ? Math.min(...starts) : Date.now()).toISOString(),
        durationMs: starts.length ? Math.max(...ends) - Math.min(...starts) : 0,
        status: failed ? 'failed' : incomplete ? 'incomplete' : 'passed',
        screens,
        problems
    };
}

function updateHistory(run: Run) {
    const file = join(siteDir, 'runs.json');
    const history: Run[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
    const runs = [run, ...history.filter((r) => r.number !== run.number)].sort((a, b) => b.number - a.number);

    for (const old of runs.slice(maxRuns)) rmSync(join(siteDir, 'runs', String(old.number)), { recursive: true, force: true });
    const kept = runs.slice(0, maxRuns);
    for (const old of kept.slice(traceRuns)) {
        if (old.tracesRemoved) continue;
        rmSync(join(siteDir, 'runs', String(old.number), 'traces'), { recursive: true, force: true });
        for (const p of old.problems) delete p.trace;
        old.tracesRemoved = true;
    }
    writeFileSync(file, JSON.stringify(kept, null, 2));
    return kept;
}

const esc = (value: unknown) =>
    String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function formatDate(iso: string) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
            .formatToParts(new Date(iso))
            .map((p) => [p.type, p.value])
    );
    return `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute}`;
}

function formatDuration(ms: number) {
    if (!ms) return '–';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.round((ms % 60000) / 1000);
    return minutes ? `${minutes}m ${String(seconds).padStart(2, '0')}s` : `${seconds}s`;
}

const totals = (run: Run) =>
    run.screens.reduce((t, s) => ({ passed: t.passed + s.passed, failed: t.failed + s.failed, skipped: t.skipped + s.skipped, flaky: t.flaky + s.flaky }), { passed: 0, failed: 0, skipped: 0, flaky: 0 });

const passRate = (t: { passed: number; failed: number; skipped: number }) => {
    const all = t.passed + t.failed + t.skipped;
    return all ? Math.round((t.passed / all) * 1000) / 10 : 0;
};

const statusLabel = { passed: 'Passed', failed: 'Failed', incomplete: 'Incomplete' };
const statusIcon = { passed: '✓', failed: '✕', incomplete: '!' };
const eventLabel = (event: string) => ({ push: 'Push', workflow_dispatch: 'Manual', pull_request: 'Pull request', local: 'Local' })[event] ?? event;

const styles = `
:root{--bg:#f6f7f9;--surface:#fff;--border:#e3e6ea;--text:#191919;--muted:#5f6670;--accent:#1b64be;--good:#0aac23;--good-text:#006c10;--bad:#dc3c3d;--bad-text:#b42324;--warn:#fbb315;--warn-text:#8a5a00;--skip:#b4b9c0;--good-bg:#e6f6e9;--bad-bg:#fdecec;--warn-bg:#fff5dc;--code:#f1f3f5}
@media (prefers-color-scheme:dark){:root{--bg:#121212;--surface:#191919;--border:#2e3034;--text:#efefef;--muted:#a3a8ae;--accent:#6aabf1;--good:#0aac23;--good-text:#5fd170;--bad:#dc3c3d;--bad-text:#f17b7c;--warn:#fbb315;--warn-text:#fbc54b;--skip:#5a5f66;--good-bg:#13301a;--bad-bg:#3a1819;--warn-bg:#382c0e;--code:#232528}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1120px;margin:0 auto;padding:24px 16px 48px}
header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:20px}
h1{font-size:22px;margin:0}h2{font-size:16px;margin:0 0 12px}
.sub{color:var(--muted);font-size:13px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:16px;margin-bottom:16px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px}
.tile{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px 14px}
.tile .label{color:var(--muted);font-size:12px}.tile .value{font-size:24px;font-weight:600;font-variant-numeric:tabular-nums}
.badge{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
.badge.passed{background:var(--good-bg);color:var(--good-text)}.badge.failed{background:var(--bad-bg);color:var(--bad-text)}.badge.incomplete,.badge.flaky{background:var(--warn-bg);color:var(--warn-text)}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--border);vertical-align:top}
th{color:var(--muted);font-weight:500;font-size:12px;white-space:nowrap}
tr:last-child td{border-bottom:0}
.num{text-align:right;white-space:nowrap}
.pass{color:var(--good-text)}.fail{color:var(--bad-text)}.muted{color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:4px}
.chip{border:1px solid var(--border);border-radius:6px;padding:0 6px;font-size:12px;white-space:nowrap}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
select{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:6px;padding:6px 8px;font:inherit}
.bar{display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px;min-width:120px;background:var(--surface)}
.bar span{display:block;height:100%}
.legend{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--muted);margin-bottom:8px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.chart{position:relative}
.chart svg{display:block;width:100%;height:auto}
.tip{position:absolute;pointer-events:none;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.12);display:none;white-space:nowrap;z-index:2}
pre{background:var(--code);border-radius:6px;padding:10px;overflow-x:auto;font-size:12px;margin:8px 0 0;white-space:pre-wrap;word-break:break-word}
.problem{border-top:1px solid var(--border);padding:14px 0}.problem:first-of-type{border-top:0;padding-top:0}
.problem-head{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}
.problem img{max-width:100%;width:420px;border:1px solid var(--border);border-radius:6px;margin-top:8px}
.links{display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;font-size:13px}
.back{display:inline-block;margin-bottom:12px;font-size:13px}
@media (max-width:640px){.hide-sm{display:none}}
`;

function page(title: string, body: string, script = '') {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${styles}</style>
</head>
<body>
<div class="wrap">
${body}
</div>
${script ? `<script>${script}</script>` : ''}
</body>
</html>
`;
}

function bar(t: { passed: number; failed: number; skipped: number }) {
    const all = t.passed + t.failed + t.skipped || 1;
    const part = (n: number, color: string) => (n ? `<span style="width:${(n / all) * 100}%;background:var(${color})"></span>` : '');
    return `<div class="bar" role="img" aria-label="${t.passed} passed, ${t.failed} failed, ${t.skipped} skipped">${part(t.passed, '--good')}${part(t.failed, '--bad')}${part(t.skipped, '--skip')}</div>`;
}

function badge(status: Run['status']) {
    return `<span class="badge ${status}">${statusIcon[status]} ${statusLabel[status]}</span>`;
}

function trendChart(runs: Run[]) {
    const recent = runs.slice(0, 20).reverse();
    const width = 720;
    const height = 180;
    const left = 36;
    const bottom = 24;
    const plotH = height - bottom - 8;
    const max = Math.max(...recent.map((r) => { const t = totals(r); return t.passed + t.failed + t.skipped; }), 1);
    const slot = (width - left) / Math.max(recent.length, 1);
    const barW = Math.min(28, slot * 0.6);
    const ticks = [0, Math.round(max / 2), max];
    const grid = ticks.map((v) => {
        const y = 8 + plotH - (v / max) * plotH;
        return `<line x1="${left}" x2="${width}" y1="${y}" y2="${y}" stroke="var(--border)"/><text x="${left - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`;
    }).join('');
    const bars = recent.map((r, i) => {
        const t = totals(r);
        const x = left + i * slot + (slot - barW) / 2;
        let y = 8 + plotH;
        const seg = (n: number, color: string) => {
            if (!n) return '';
            const h = Math.max((n / max) * plotH - 2, 1);
            y -= h + 2;
            return `<rect x="${x}" y="${y + 2}" width="${barW}" height="${h}" rx="3" fill="var(${color})"/>`;
        };
        const data = esc(JSON.stringify({ run: r.number, name: r.name, date: formatDate(r.startedAt), ...t, rate: passRate(t) }));
        return `<g class="hit" data-tip="${data}"><rect x="${left + i * slot}" y="0" width="${slot}" height="${height - bottom}" fill="transparent"/>${seg(t.passed, '--good')}${seg(t.failed, '--bad')}${seg(t.skipped, '--skip')}<text x="${x + barW / 2}" y="${height - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">#${r.number}</text></g>`;
    }).join('');
    return `<div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--bad)"></i>Failed</span><span><i style="background:var(--skip)"></i>Skipped</span></div>
<div class="chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Scenarios per run for the last ${recent.length} runs">${grid}${bars}</svg><div class="tip"></div></div>`;
}

const tipScript = `
document.querySelectorAll('.chart').forEach(function(chart){
  var tip=chart.querySelector('.tip');
  chart.querySelectorAll('.hit').forEach(function(g){
    g.addEventListener('mousemove',function(e){
      var d=JSON.parse(g.dataset.tip),box=chart.getBoundingClientRect();
      tip.innerHTML='<b>Run #'+d.run+'</b> · '+d.date+'<br>'+d.name.replace(/[<>&]/g,'')+'<br>Passed '+d.passed+' · Failed '+d.failed+' · Skipped '+d.skipped+'<br>Pass rate '+d.rate+'%';
      tip.style.display='block';
      var x=e.clientX-box.left+12;if(x+tip.offsetWidth>box.width)x=e.clientX-box.left-tip.offsetWidth-12;
      tip.style.left=Math.max(x,0)+'px';tip.style.top=Math.max(e.clientY-box.top-tip.offsetHeight-8,0)+'px';
    });
    g.addEventListener('mouseleave',function(){tip.style.display='none'});
    g.addEventListener('click',function(){location.href='runs/'+JSON.parse(g.dataset.tip).run+'/index.html'});
    g.style.cursor='pointer';
  });
});`;

const filterScript = `
var screenSel=document.getElementById('f-screen'),statusSel=document.getElementById('f-status');
function applyFilter(){
  document.querySelectorAll('#runs tbody tr').forEach(function(tr){
    var okScreen=!screenSel.value||tr.dataset.screens.split(',').indexOf(screenSel.value)>=0;
    var okStatus=!statusSel.value||tr.dataset.status===statusSel.value;
    tr.hidden=!(okScreen&&okStatus);
  });
}
screenSel.addEventListener('change',applyFilter);statusSel.addEventListener('change',applyFilter);`;

function indexPage(runs: Run[], repo: string) {
    const latest = runs[0];
    const t = latest ? totals(latest) : { passed: 0, failed: 0, skipped: 0, flaky: 0 };
    const rows = runs.map((r) => {
        const rt = totals(r);
        const scope = r.screens.map((s) => `<span class="chip">${esc(screenTitles[s.key] ?? s.key)}</span>`).join('');
        const sha = r.sha ? `<a href="https://github.com/${esc(repo)}/commit/${esc(r.sha)}">${esc(r.sha.slice(0, 7))}</a>` : '';
        return `<tr data-status="${r.status}" data-screens="${r.screens.map((s) => s.key).join(',')}">
<td><a href="runs/${r.number}/index.html"><b>Run #${r.number}</b></a><div class="sub">${esc(r.name)}</div></td>
<td><div class="chips">${scope}</div><div class="sub">${rt.passed + rt.failed + rt.skipped} scenarios</div></td>
<td style="white-space:nowrap">${formatDate(r.startedAt)}<div class="sub">${eventLabel(r.event)}${r.actor ? ' · ' + esc(r.actor) : ''}</div></td>
<td>${badge(r.status)}<div style="margin-top:6px">${bar(rt)}</div><div class="sub"><span class="pass">${rt.passed} passed</span> · <span class="fail">${rt.failed} failed</span>${rt.skipped ? ` · ${rt.skipped} skipped` : ''}</div></td>
<td class="num hide-sm">${formatDuration(r.durationMs)}</td>
<td class="hide-sm">${esc(r.branch)}<div class="sub">${sha}</div></td>
<td style="white-space:nowrap"><a href="runs/${r.number}/index.html">Details</a>${r.url ? `<div><a href="${esc(r.url)}">GitHub Actions</a></div>` : ''}</td>
</tr>`;
    }).join('');

    const body = `<header><div><h1>OrangeHRM Test Runs</h1><div class="sub">Cucumber + Playwright automation · Times in GMT+7</div></div>${repo ? `<a class="sub" href="https://github.com/${esc(repo)}">${esc(repo)}</a>` : ''}</header>
${latest ? `<div class="tiles">
<div class="tile"><div class="label">Latest run</div><div class="value"><a href="runs/${latest.number}/index.html">#${latest.number}</a></div><div class="sub">${formatDate(latest.startedAt)}</div></div>
<div class="tile"><div class="label">Result</div><div class="value" style="font-size:18px;margin-top:4px">${badge(latest.status)}</div></div>
<div class="tile"><div class="label">Pass rate</div><div class="value">${passRate(t)}%</div><div class="sub">${t.passed} of ${t.passed + t.failed + t.skipped} scenarios</div></div>
<div class="tile"><div class="label">Failed</div><div class="value fail">${t.failed}</div><div class="sub">${t.flaky} passed on retry</div></div>
</div>
<div class="card"><h2>Last ${Math.min(runs.length, 20)} runs</h2>${trendChart(runs)}</div>` : ''}
<div class="card"><h2>All runs</h2>
<div class="filters"><select id="f-screen" aria-label="Screen"><option value="">All screens</option>${allScreens.map((k) => `<option value="${k}">${screenTitles[k]}</option>`).join('')}</select>
<select id="f-status" aria-label="Result"><option value="">All results</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="incomplete">Incomplete</option></select></div>
<div class="table-wrap"><table id="runs"><thead><tr><th>Run</th><th>Scope</th><th>Date</th><th>Result</th><th class="num hide-sm">Duration</th><th class="hide-sm">Branch</th><th>Links</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="muted">No runs yet.</td></tr>'}</tbody></table></div>
</div>`;
    return page('OrangeHRM Test Runs', body, tipScript + filterScript);
}

function problemBlock(p: Scenario, run: Run) {
    const traceLink = p.trace
        ? `<a class="trace" data-trace="${esc(p.trace)}" href="${esc(p.trace)}">Open trace</a><a href="${esc(p.trace)}" download>Download trace</a>`
        : p.status === 'failed' ? `<span class="muted">${run.tracesRemoved ? 'Trace removed (only the last ' + traceRuns + ' runs keep traces)' : 'No trace'}</span>` : '';
    return `<div class="problem">
<div class="problem-head">${p.status === 'failed' ? '<span class="badge failed">✕ Failed</span>' : '<span class="badge flaky">↻ Passed on retry</span>'}<b>${esc(p.name)}</b><span class="chip">${esc(screenTitles[p.screen] ?? p.screen)}</span></div>
${p.step ? `<div class="sub" style="margin-top:4px">Failed step: ${esc(p.step)}</div>` : ''}
${p.error ? `<pre>${esc(p.error)}</pre>` : ''}
${p.screenshot ? `<a href="${esc(p.screenshot)}"><img src="${esc(p.screenshot)}" alt="Screenshot of ${esc(p.name)}" loading="lazy"></a>` : ''}
<div class="links">${traceLink}<a href="${esc(p.screen)}.html">Cucumber report</a></div>
</div>`;
}

const traceScript = `
document.querySelectorAll('a.trace').forEach(function(a){
  var url=new URL(a.dataset.trace,location.href).href;
  if(location.protocol.indexOf('http')===0)a.href='https://trace.playwright.dev/?trace='+encodeURIComponent(url);
  a.target='_blank';a.rel='noopener';
});`;

function runPage(run: Run, repo: string) {
    const t = totals(run);
    const failed = run.problems.filter((p) => p.status === 'failed');
    const flaky = run.problems.filter((p) => p.status === 'passed');
    const screenRows = run.screens.map((s) => `<tr>
<td><b>${esc(screenTitles[s.key] ?? s.key)}</b></td>
<td>${s.report ? bar(s) : '<span class="badge incomplete">! No report</span>'}</td>
<td class="num pass">${s.passed}</td><td class="num fail">${s.failed}</td><td class="num">${s.skipped}</td><td class="num hide-sm">${s.flaky}</td>
<td class="num hide-sm">${formatDuration(s.durationMs)}</td>
<td>${s.report ? `<a href="${esc(s.report)}">Open report</a>${s.incomplete ? '<div class="sub">Stopped before the end (timeout or cancel)</div>' : ''}` : '<span class="muted">No report uploaded</span>'}</td>
</tr>`).join('');

    const body = `<a class="back" href="../../index.html">← All runs</a>
<header><div><h1>Run #${run.number} ${badge(run.status)}</h1><div class="sub">${esc(run.name)}</div></div></header>
<div class="card"><div class="table-wrap"><table>
<tr><th>Date</th><td>${formatDate(run.startedAt)} (GMT+7)</td></tr>
<tr><th>Scope</th><td><div class="chips">${run.screens.map((s) => `<span class="chip">${esc(screenTitles[s.key] ?? s.key)}</span>`).join('')}</div></td></tr>
<tr><th>Trigger</th><td>${eventLabel(run.event)}${run.actor ? ' by ' + esc(run.actor) : ''}${run.attempt > 1 ? ` · attempt ${run.attempt}` : ''}</td></tr>
<tr><th>Branch</th><td>${esc(run.branch)}${run.sha ? ` · <a href="https://github.com/${esc(repo)}/commit/${esc(run.sha)}">${esc(run.sha.slice(0, 7))}</a>` : ''}</td></tr>
${run.url ? `<tr><th>CI</th><td><a href="${esc(run.url)}">Open on GitHub Actions</a> (traces and full artifacts)</td></tr>` : ''}
</table></div></div>
<div class="tiles">
<div class="tile"><div class="label">Scenarios</div><div class="value">${t.passed + t.failed + t.skipped}</div></div>
<div class="tile"><div class="label">Passed</div><div class="value pass">${t.passed}</div><div class="sub">${t.flaky} on retry</div></div>
<div class="tile"><div class="label">Failed</div><div class="value fail">${t.failed}</div></div>
<div class="tile"><div class="label">Pass rate</div><div class="value">${passRate(t)}%</div></div>
<div class="tile"><div class="label">Duration</div><div class="value">${formatDuration(run.durationMs)}</div><div class="sub">Screens run in parallel</div></div>
</div>
<div class="card"><h2>Results by screen</h2>
<div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--bad)"></i>Failed</span><span><i style="background:var(--skip)"></i>Skipped</span></div>
<div class="table-wrap"><table><thead><tr><th>Screen</th><th>Result</th><th class="num">Passed</th><th class="num">Failed</th><th class="num">Skipped</th><th class="num hide-sm">On retry</th><th class="num hide-sm">Duration</th><th>Report</th></tr></thead><tbody>${screenRows}</tbody></table></div></div>
<div class="card"><h2>Failed scenarios (${failed.length})</h2>${failed.length ? failed.map((p) => problemBlock(p, run)).join('') : '<div class="muted">No failed scenarios.</div>'}</div>
${flaky.length ? `<div class="card"><h2>Passed on retry (${flaky.length})</h2>${flaky.map((p) => problemBlock(p, run)).join('')}</div>` : ''}`;
    return page(`Run #${run.number} · OrangeHRM Test Runs`, body, traceScript);
}

const repo = env.RUN_REPOSITORY ?? '';
mkdirSync(siteDir, { recursive: true });
const runs = env.RUN_NUMBER ? updateHistory(buildRun()) : existsSync(join(siteDir, 'runs.json')) ? JSON.parse(readFileSync(join(siteDir, 'runs.json'), 'utf8')) as Run[] : [];
for (const run of runs) {
    if (existsSync(join(siteDir, 'runs', String(run.number)))) writeFileSync(join(siteDir, 'runs', String(run.number), 'index.html'), runPage(run, repo));
}
writeFileSync(join(siteDir, 'index.html'), indexPage(runs, repo));
writeFileSync(join(siteDir, '.nojekyll'), '');
for (const dir of existsSync(join(siteDir, 'runs')) ? readdirSync(join(siteDir, 'runs')) : []) {
    if (!runs.some((r) => String(r.number) === dir)) rmSync(join(siteDir, 'runs', dir), { recursive: true, force: true });
}
console.log(`Report site updated: ${runs.length} runs in ${siteDir}`);
