const icons = {
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  open: '<path d="M5 19 19 5M6 5h13v13"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
  play: '<path fill="currentColor" d="M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20Z"/>',
  browser: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M6 6.5h.2M9 6.5h.2m0 8 2 2 4-4"/>',
  api: '<path d="m6 7-5 5 5 5m12-10 5 5-5 5M14 4l-4 16"/>',
  data: '<ellipse cx="12" cy="5.5" rx="8" ry="3.5"/><path d="M4 5.5v13c0 4.7 16 4.7 16 0v-13M4 12c0 4.7 16 4.7 16 0"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 13h8m-8 4h6"/>',
  braces: '<path d="M9 3H7a2 2 0 0 0-2 2v4q0 3-3 3 3 0 3 3v4a2 2 0 0 0 2 2h2m6 0h2a2 2 0 0 0 2-2v-4q0-3 3-3-3 0-3-3V5a2 2 0 0 0-2-2h-2"/>',
  ci: '<circle cx="5" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M8 5h7a4 4 0 0 1 4 4v7M5 11v9m-3-3 3 3 3-3"/>',
  check: '<path d="m5 12 4.5 4.5L19 7" stroke-width="3"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  chart: '<path d="M4 20v-8m8 8V4m8 16V9" stroke-width="3"/>'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const technologies = { robotframework:'Robot Framework', python:'Python', openapiinitiative:'OpenAPI', docker:'Docker', githubactions:'GitHub Actions', xray:'Xray' };
const capabilityIcons = ['browser','api','data','braces','file','ci'];
const brand = `<a href="index.html" class="brand"><img src="assets/playbot.svg" width="42" height="42" alt="">Playbot</a>`;

function artwork() {
  return `<div class="art" aria-hidden="true">
    <div class="orbit"></div><div class="orbit inner"></div>
    <img src="presentation/images/playbot.webp" alt="" width="1254" height="1254" fetchpriority="high">
    ${['browser','api','file'].map(name => `<span class="tile ${name}">${icon(name)}<i>${icon('check')}</i></span>`).join('')}
  </div>`;
}

function demoPanel(kind, demo, archive, esc) {
  const item = demo[kind];
  const pdf = kind === 'pdf';
  const label = pdf ? 'PDF-Vergleich' : 'Allure-Bericht';
  const href = archive && esc(archive + kind + '/' + (pdf ? '#' + demo.pdf.test : ''));
  const picture = `<img loading="lazy" src="presentation/images/${kind}-${demo.number}.png" alt="${esc(item.alt)}" ${pdf ? 'width="686" height="300"' : 'width="1160" height="740"'}>`;
  return `<article class="example ${kind}">
    <div class="description">
      <h3>${esc(item.title)}</h3><p>${esc(item.description)}</p>
      ${href ? `<a class="action primary" href="${href}">${label} öffnen ${icon('open')}</a>` : '<p>Der Originalbericht ist im Archiv nicht verfügbar.</p>'}
    </div>
    <div class="screen">${href ? `<a href="${href}">${picture}</a>` : picture}</div>
  </article>`;
}

function pipelineSection(pipeline, demo, archive, esc) {
  if (!pipeline) return '';
  const { trigger, run, xray, allure, gate } = pipeline;
  const guide = 'presentation/index.html';
  const node = (step, mark, link = '') => `<div class="pipeline-node">
    <span class="pipeline-icon">${mark === 'chart' ? icon('chart') : `<img src="assets/${mark}.svg" alt="" width="29" height="29">`}</span>
    <div><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p>${link}</div>
  </div>`;
  return `<section class="pipeline" id="cicd" aria-labelledby="pipeline-title"><div class="wrap band">
    <p class="kicker">${esc(pipeline.label)}</p>
    <h2 id="pipeline-title">${esc(pipeline.title)}</h2>
    <p class="sub">${esc(pipeline.example)}</p>
    <div class="pipeline-flow">
      ${node(trigger, 'githubactions')}
      ${node(run, 'docker')}
      <div class="pipeline-results">
        ${node(xray, 'xray', `<a class="more" href="${guide}#xray-export">${esc(xray.link)} ${icon('arrow')}</a>`)}
        ${node(allure, 'chart', archive ? `<a class="more" href="${esc(archive)}allure/">${esc(allure.link.replace('{number}', demo.number))} ${icon('open')}</a>` : '')}
      </div>
    </div>
    <div class="pipeline-gate">
      ${icon('ci')}
      <div><h3>${esc(gate.title)}</h3><p>${esc(gate.text)}</p></div>
      <a class="action" href="${guide}#cicd-pipeline">${esc(gate.link)} ${icon('arrow')}</a>
    </div>
  </div></section>`;
}

export function landingPage(manifest, archive, versionOptions, esc) {
  const { headline, summary, capabilitiesTitle, capabilitiesIntro, capabilities, pipeline, demo, windows } = manifest.landing;
  if (typeof windows.previewTag !== 'string' || !/^windows-preview-[a-f0-9]{7,40}$/.test(windows.previewTag)) {
    throw new Error('Invalid Windows preview tag');
  }
  const releases = 'https://github.com/Test-Automation-PTS/playbot/releases';
  const download = `${releases}/download/${windows.previewTag}`;
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Playbot · Testautomatisierung für Web, APIs, Daten und PDFs</title>
  <meta name="description" content="${esc(summary)}">
  <link rel="icon" href="assets/playbot.svg">
  <link rel="preload" href="assets/manrope.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/manrope-extrabold.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/landing.css">
  <script defer src="assets/app.js"></script>
  <script defer src="assets/workshop.js"></script>
</head>
<body>
  <a class="skip" href="#main">Zum Inhalt</a>
  <header><div class="wrap bar">
    ${brand}
    <button id="toggle" type="button" aria-label="Menü" aria-expanded="false" aria-controls="navigation" hidden>${icon('menu')}</button>
    <nav id="navigation" aria-label="Hauptnavigation">
      <a href="#funktionen">Funktionen</a>
      ${pipeline ? '<a href="#cicd">CI/CD</a>' : ''}
      <a href="#demo">Demo-Berichte</a>
      <a href="#schnellstart">Schnellstart</a>
      <a href="releases.html">Releases</a>
    </nav>
    <a class="action docs" href="start.html">${icon('book')} Entwicklerportal</a>
  </div></header>
  <main id="main">
    <section class="intro">
      <div class="wrap hero">
        <div class="pitch">
          <p class="kicker"><span></span> Testautomatisierung mit Playbot</p>
          <h1>${esc(headline[0])}<br><em>${esc(headline[1])}</em></h1>
          <p class="lead">${esc(summary)}</p>
          <div class="actions">
            <a class="action primary" href="#demo">${icon('play')} Demo ansehen</a>
            <a class="action secondary" href="#schnellstart">Schnellstart ${icon('arrow')}</a>
          </div>
        </div>
        ${artwork()}
      </div>
    </section>
    <div class="tech"><ul class="wrap" aria-label="Technologien und Integrationen">
      ${Object.entries(technologies).map(([name,label]) => `<li><img src="assets/${name}.svg" alt="" width="30" height="30">${label}</li>`).join('')}
    </ul></div>
    ${workshop(manifest.landing.examples, esc)}
    <section class="wrap band" id="funktionen">
      <p class="kicker">Funktionen</p>
      <h2>${esc(capabilitiesTitle ?? 'Playbot-Module')}</h2>
      ${capabilitiesIntro ? `<p class="sub">${esc(capabilitiesIntro)}</p>` : ''}
      <div class="features">
        ${capabilities.map(([title,text,anchor], i) => `<a class="feature ${capabilityIcons[i]}" href="${pipeline && capabilityIcons[i] === 'ci' ? '#cicd' : 'docs/modules.html#' + esc(anchor)}">
          <span>${icon(capabilityIcons[i])}</span>${icon('arrow')}
          <h3>${esc(title)}</h3><p>${esc(text)}</p>
        </a>`).join('')}
      </div>
      <a class="more" href="docs/modules.html#module-matrix">Alle Module entdecken ${icon('arrow')}</a>
    </section>
    ${pipelineSection(pipeline, demo, archive, esc)}
    <section class="proof" id="demo"><div class="wrap band">
      <p class="kicker">Demo-Berichte</p>
      <h2>Was hat der Test gefunden?</h2>
      <p class="sub">Demolauf #${demo.number} vom ${esc(demo.date)} · Playbot ${esc(demo.version)}</p>
      <fieldset>
        <legend class="sr">Berichtsansicht auswählen</legend>
        <input type="radio" name="report" id="allure" checked><label for="allure">${icon('chart')} Allure</label>
        <input type="radio" name="report" id="pdf"><label for="pdf">${icon('file')} PDF-Vergleich</label>
        ${demoPanel('allure',demo,archive,esc)}
        ${demoPanel('pdf',demo,archive,esc)}
      </fieldset>
      ${archive?.startsWith('https:') ? '<p class="note">Kein lokaler Bericht verfügbar. Die Links führen zum öffentlichen Demo-Archiv.</p>' : ''}
      <a class="more" href="reports.html">Alle Dashboards und Testläufe ${icon('arrow')}</a>
    </div></section>
    <section class="wrap band starter" id="schnellstart">
      <img src="presentation/images/developer.webp" width="1536" height="1024" loading="lazy" alt="Entwicklerin am Laptop">
      <div>
        <p class="kicker">Windows x64 · Vorschau</p>
        <h2>${esc(windows.title)}</h2>
        <p>${esc(windows.availability)}</p>
        <div class="actions">
          <a class="action primary" href="${download}/Playbot-Online.exe">${icon('download')} Playbot herunterladen</a>
          <a class="action secondary" href="${download}/Playbot-Offline.exe">${icon('download')} Offline-Version<span class="sr"> herunterladen</span></a>
        </div>
        <ol>${windows.steps.map(([title,desc])=>`<li><h3>${esc(title)}</h3><p>${esc(desc)}</p></li>`).join('')}</ol>
        <a class="more" href="${releases}/tag/${windows.previewTag}">Anleitung und Prüfsummen ${icon('open')}</a>
        <a class="more" href="presentation/index.html#dein-erster-eigener-test">Tutorial mit Screenshots ${icon('arrow')}</a>
      </div>
    </section>
    <section class="next"><div class="wrap">
      <div><h2>Playbot im eigenen Projekt einsetzen</h2>
      <p>${esc(manifest.landing.team)}</p></div>
      <a class="action" href="start.html">Zum Entwicklerportal ${icon('arrow')}</a>
    </div></section>
  </main>
  <footer><div class="wrap bar">
    ${brand}
    <nav aria-label="Ressourcen">
      <a href="presentation/index.html">Präsentation</a>
      <a href="docs/modules.html">Module</a>
      <a href="reports.html">Dashboards</a>
      <a href="https://github.com/${esc(manifest.repository)}">GitHub</a>
    </nav>
    <select aria-label="Version ansehen" id="version" data-clear-hash>${versionOptions}</select>
  </div></footer>
</body></html>`;
}

function workshop(examples, esc) {
  if (!examples?.length) return '';
  return `<section class="workshop" id="mitmachen" aria-labelledby="work-title">
    <div class="wrap band">
      <div>
        <p class="kicker">Robot Framework · Zum Mitmachen</p>
        <h2 id="work-title">Schreib deinen ersten Test</h2>
        <p>Was möchtest du in der Notiz-App prüfen? Wähle ein Beispiel und ändere den Code direkt im Editor.</p>
        <div class="choices" role="group" aria-label="Testbeispiel">
          ${examples.map(({label,hint,code},i)=>`<button aria-pressed="${i===0}" data-hint="${esc(hint)}" data-code="${esc(code)}">${esc(label)}</button>`).join('')}
        </div>
        <a class="more" href="presentation/index.html#dein-erster-eigener-test">Vom Download zum ersten Test ${icon('arrow')}</a>
      </div>
      <div class="robot-editor">
        <div class="filebar"><strong>demo.robot</strong><button data-replay>Neu tippen</button><button data-copy>Kopieren</button></div>
        <p aria-live="polite">${esc(examples[0].hint)}</p>
        <textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Robot-Test bearbeiten" rows="8">${esc(examples[0].code)}</textarea>
        <div role="status">Unter *** Test Cases *** einfügen und die EXE erneut starten.</div>
      </div>
    </div>
  </section>`;
}
