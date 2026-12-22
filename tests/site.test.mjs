import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { build, demoArchive, escape, renderMarkdown, readReport, reportForVersion, root } from '../scripts/build.mjs';
import { landingPage } from '../scripts/landing.mjs';

test('Markdown keeps code literal, disallows scripts and rewrites local documentation links', () => {
  const html = renderMarkdown('# Module\n\n# Module\n\n[Docs](../docs/modules.md#api-testing)\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n```bash\n<image> --config <path>\n```');
  assert.match(html, /id="module"/);
  assert.match(html, /id="module-1"/);
  assert.match(html, /href="\.\.\/docs\/modules.html#api-testing"/);
  assert.doesNotMatch(html, /<script>|href="javascript:/);
  assert.match(html, /&lt;image&gt;/);
});
test('Release report selection never substitutes another version', () => {
  const reports = [{ version: '0.6.1', run: '59' }, { version: '0.5.0', run: '43' }];
  assert.equal(reportForVersion(reports, '0.4.0'), undefined);
  assert.equal(reportForVersion(reports, '0.5.0').run, '43');
});
test('Illustrations link only to the same archived attempt, version and PDF example', () => {
  const source = mkdtempSync(join(tmpdir(), 'playbot-example-'));
  const demo = { run:'59', attempt:2, number:10, version:'0.6.1', pdf:{test:'color'} };
  const run = join(source, 'runs/59-2');
  try {
    assert.equal(demoArchive(demo, source), null);
    mkdirSync(join(run, 'allure/widgets'), { recursive:true });
    mkdirSync(join(run, 'pdf'));
    for (const name of ['pdf/index.html', 'allure/index.html']) writeFileSync(join(run,name), '');
    writeFileSync(join(run, 'allure/widgets/environment.json'), JSON.stringify([
      {name:'Playbot.version',values:['0.6.1']}, {name:'Customer.commit',values:['abc']}, {name:'GitHub.run',values:['59']}
    ]));
    writeFileSync(join(run, 'allure/widgets/summary.json'), '{}');
    writeFileSync(join(run, 'pdf/results.json'), JSON.stringify({
      version:'0.6.1', commit:'abc', run_url:'https://github.com/demo/actions/runs/59', cases:[{id:'color'}]
    }));
    assert.equal(demoArchive(demo, source), 'runs/59-2/');
    assert.equal(demoArchive({...demo, attempt:1}, source), null);
    assert.equal(demoArchive({...demo, pdf:{test:'different'}}, source), null);
    assert.throws(() => demoArchive({...demo, version:'0.4.0'}, source), /illustrated run/);
    assert.throws(() => demoArchive({...demo, run:'../59'}, source), /Invalid demo/);
  } finally { rmSync(source, { recursive:true, force:true }); }
});
test('Current overview retains public examples and identifies the private Windows preview', t => {
  const manifest = JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8'));
  if (!manifest.landing) return t.skip('Legacy framework export');
  const html = landingPage(manifest, null, '', String);
  assert.match(html, /Originalbericht ist im Archiv nicht verfügbar/);
  assert.doesNotMatch(html, /href="(?:null|undefined|allure\/|pdf\/)/);
  assert.match(html, /Windows x64 · Vorschau/);
  assert.match(html, /<img src="assets\/xray\.svg"[^>]*>Xray<\/li>/);
  assert.match(html, /GitHub.*privat/);
  assert.match(html, /demo\.robot/);
  assert.match(html, /erneut/);
});
test('CI/CD connects the guide and the exact Allure attempt without inventing report links', t => {
  const manifest = JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8'));
  if (!manifest.landing) return t.skip('Legacy framework export');
  const { pipeline, demo } = manifest.landing;
  const archive = `runs/${demo.run}-${demo.attempt}/`;
  const html = landingPage(manifest, archive, '', escape);
  assert.match(html, /href="#cicd">CI\/CD<\/a>/);
  const section = html.match(/<section [^>]*id="cicd"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  for (const stage of [pipeline.trigger, pipeline.run, pipeline.xray, pipeline.allure, pipeline.gate]) {
    assert.ok(section.includes(escape(stage.title)));
    assert.ok(section.includes(escape(stage.text)));
  }
  assert.match(section, /href="presentation\/index.html#xray-export"/);
  assert.match(section, /href="presentation\/index.html#cicd-pipeline"/);
  assert.ok(section.includes(`href="${archive}allure/"`));
  assert.doesNotMatch(landingPage(manifest, null, '', escape), /href="[^"]*allure\/"/);
  delete manifest.landing.pipeline;
  assert.doesNotMatch(landingPage(manifest, archive, '', escape), /(?:href="#|id=")cicd"/);
});
test('Windows quickstart downloads individual private EXEs before the installation steps', t => {
  const manifest = JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8'));
  if (!manifest.landing) return t.skip('Legacy framework export');
  const { windows } = manifest.landing;
  const html = landingPage(manifest, null, '', String).split('id="schnellstart">')[1].split('</section>')[0];
  const releases = 'https://github.com/Test-Automation-PTS/playbot/releases';
  const download = `${releases}/download/${windows.previewTag}`;
  assert.ok(html.includes(`class="action primary" href="${download}/Playbot-Online.exe"`));
  assert.ok(html.includes(`href="${download}/Playbot-Offline.exe"`));
  assert.ok(html.includes(`href="${releases}/tag/${windows.previewTag}"`));
  assert.ok(html.indexOf('Playbot-Online.exe') < html.indexOf('<ol>'));
  assert.match(html, /Installation starten/);
  assert.doesNotMatch(html, /Doppelklick|Artifacts|release-evidence|Entpacke|actions\/runs|Zum Windows-Build/i);
  for (const tag of ['https://other.invalid', '../other', 'windows-preview-1234567?token=x', 'v0.6.1', undefined]) {
    windows.previewTag = tag;
    assert.throws(() => landingPage(manifest, null, '', String), /Invalid Windows/);
  }
});
test('Allure/PDF provenance mismatch is rejected, stale publication metadata is ignored', () => {
  const folder = mkdtempSync(join(tmpdir(), 'playbot-portal-test-'));
  try {
    mkdirSync(join(folder, 'allure/widgets'), { recursive: true }); mkdirSync(join(folder, 'pdf'));
    writeFileSync(join(folder, 'publication.json'), JSON.stringify({ run_number: 43 }));
    writeFileSync(join(folder, 'pdf/results.json'), JSON.stringify({ version: '0.6.1', commit: 'abc', run_url: 'https://github.com/demo/actions/runs/59', generated_at: '2026-09-14' }));
    writeFileSync(join(folder, 'allure/widgets/summary.json'), JSON.stringify({ statistic: { total: 91, passed: 91 } }));
    const env = [{ name: 'Playbot.version', values: ['0.6.1'] }, { name: 'Customer.commit', values: ['abc'] }, { name: 'GitHub.run', values: ['59'] }];
    writeFileSync(join(folder, 'allure/widgets/environment.json'), JSON.stringify(env));
    assert.equal(readReport(folder).run, '59');
    env[0].values[0] = '0.5.0';
    writeFileSync(join(folder, 'allure/widgets/environment.json'), JSON.stringify(env));
    assert.throws(() => readReport(folder), /same run/);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
test('Complete documentation builds with valid local links, images, anchors and version targets under a Pages subpath', () => {
  build();
  const dist = join(root, 'dist');
  const files = readdirSync(dist, { recursive: true }).filter(p => p.endsWith('.html'));
  const missing = [];
  for (const file of files) {
    const html = readFileSync(join(dist, file), 'utf8');
    const current = new URL(file.replaceAll('\\', '/'), 'https://example.org/playbot-portal/');
    for (const match of html.matchAll(/(?:href|src|value)="([^"<>]+)"/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|data:)/.test(target)) continue;
      const url = new URL(target, current);
      if (!url.pathname.startsWith('/playbot-portal/')) { missing.push(`${file}: escapes project path: ${target}`); continue; }
      let path = join(dist, decodeURIComponent(url.pathname.slice('/playbot-portal/'.length)));
      if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
      if (!existsSync(path)) missing.push(`${file}: missing ${target}`);
      else if (url.hash && path.endsWith('.html')) {
        const doc = readFileSync(path, 'utf8');
        if (!doc.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) missing.push(`${file}: missing anchor ${target}`);
      }
    }
  }
  assert.ok(files.length >= 40);
  assert.deepEqual(missing, []);
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  if (JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8')).landing) {
    assert.match(home, /Kein lokaler Bericht verfügbar/);
    assert.match(home, /playbot-demo-reports\/runs\/\d+-\d+\/pdf\/#/);
  }
  for (const file of files.filter(path => path.startsWith('versions'))) {
    assert.doesNotMatch(readFileSync(join(dist,file), 'utf8'), /Windows-Schnellstart|release-evidence-windows|Playbot-(Online|Offline)\.exe|landing\.css/);
  }
  assert.match(readFileSync(join(dist, 'versions/0.4.0/reports.html'), 'utf8'), /kein zugeordneter Bericht/);
});
test('Build refuses to clear paths outside its generated directory', () => {
  assert.throws(() => build({ output: root }), /dist directory/);
});

test('The editor opens with a single cross-module test ready for demo.robot', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8'));
  const html = landingPage(manifest, null, '', escape);
  const { examplesIntro, examples: [{ code, hint }] } = manifest.landing;
  assert.match(examplesIntro, /Playbot.*Browser.*API.*Querschnittstest/);
  assert.ok(html.includes(escape(examplesIntro)));
  assert.ok(html.includes(`aria-pressed="true" data-hint="${escape(hint)}" data-code="${escape(code)}"`));
  assert.ok(html.includes(`>${escape(code)}</textarea>`));
  assert.match(code, /Keys\.Fill Text .*\n +Keys\.Click .*\n +Keys\.Element Text Should Be /);
  assert.match(code, /API Request +lokal +GET +\/note\n +Should Be Equal /);
  assert.doesNotMatch(code, /Formular öffnen/);
  assert.ok(code.split('\n').slice(1).every(line => line.startsWith('    ')));
});
test('Windows tutorial and editable examples stay in sync', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'content/manifest.json'), 'utf8'));
  if (!manifest.landing?.examples) return;
  const html = landingPage(manifest, null, '', String);
  const guide = readFileSync(join(root, 'content/current/presentation/README.md'), 'utf8').replaceAll('\r\n', '\n');
  assert.match(html, /href="presentation\/index.html#dein-erster-eigener-test"/);
  const { examples } = manifest.landing;
  assert.ok(guide.includes(examples.find(example => example.label === 'Schaltfläche').code));
  assert.equal(html.match(/data-code=/g).length, examples.length);
  for (const {code} of examples) {
    assert.ok(html.includes(code));
    assert.doesNotMatch(code, /^\*\*\*/m);
  }
});
