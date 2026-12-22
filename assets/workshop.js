const workshop = document.querySelector('#mitmachen');
if (workshop) {
  const editor = workshop.querySelector('textarea');
  const choices = workshop.querySelectorAll('[data-code]');
  const replay = workshop.querySelector('[data-replay]');
  const status = workshop.querySelector('[role=status]');
  const instruction = status.textContent;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drafts = new Map();
  let selected = choices[0];
  let timer;
  let target;

  function finish() {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    editor.value = target;
    replay.textContent = 'Neu tippen';
  }

  function typeExample(button) {
    finish();
    drafts.set(selected, editor.value);
    selected = button;
    for (const item of choices) item.setAttribute('aria-pressed', String(item === selected));
    workshop.querySelector('.robot-editor p').textContent = selected.dataset.hint;
    status.textContent = instruction;
    target = drafts.get(selected) ?? selected.dataset.code;
    editor.value = target;
    if (reduced.matches || !target) return;
    replay.textContent = 'Sofort zeigen';
    let index = 0;
    function tick() {
      index += 2;
      editor.value = target.slice(0, index);
      if (index >= target.length) finish();
      else timer = setTimeout(tick, 28);
    }
    timer = setTimeout(tick, 28);
    editor.value = '';
  }

  for (const button of choices) button.onclick = () => typeExample(button);
  replay.onclick = () => timer ? finish() : typeExample(selected);
  editor.onfocus = finish;
  editor.oninput = () => { status.textContent = instruction; };
  workshop.querySelector('[data-copy]').onclick = async () => {
    finish();
    try {
      await navigator.clipboard.writeText(editor.value);
      status.textContent = 'Kopiert. ' + instruction;
    } catch {
      editor.select();
      status.textContent = 'Code markiert. Kopiere ihn mit Strg + C oder ⌘ + C.';
    }
  };
}
