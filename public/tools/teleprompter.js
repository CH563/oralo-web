import {PrompterClock, formatElapsed} from './teleprompter-clock.js';
const $ = id => document.getElementById(id);
const copy = JSON.parse($('prompter-copy').textContent);
const input = $('prompter-script');
const player = $('prompter-player');
const viewport = $('prompter-viewport');
const paper = $('prompter-paper');
const text = $('prompter-text');
const clock = new PrompterClock();
const screenDialog = $('prompter-screen');
let frame = 0;
let previousState = '';
let pendingAction = null;
let settingsWereOpen = true;
let pageViewProgress = 0;
const settings = player.querySelector('.prompter-settings');
const values = Object.fromEntries(copy.groups.map(group => [group.name, group.default]));
const running = () => ['playing', 'countdown'].includes(clock.state);
const maxScroll = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
function update() {
  const state = clock.state;
  const valid = input.value.trim().length > 0;
  $('prompter-play').disabled = !valid;
  $('prompter-open').disabled = !valid;
  $('prompter-reset').disabled = !valid;
  $('prompter-play').textContent = running() ? copy.pause : state === 'paused' ? copy.resume : state === 'finished' ? copy.replay : copy.start;
  $('prompter-play').setAttribute('aria-pressed', String(running()));
  $('prompter-time').textContent = formatElapsed(clock.elapsed);
  $('prompter-progress').value = maxScroll() ? clock.position / maxScroll() * 100 : 0;
  $('prompter-countdown').hidden = state !== 'countdown';
  $('prompter-countdown').textContent = Math.ceil(clock.remaining / 1000);
  player.dataset.state = state;
  const status = state === 'idle' && valid ? 'ready' : state;
  if (status !== previousState) {
    $('prompter-status').textContent = copy[status];
    previousState = status;
  }
}
function pause() { clock.pause(); cancelAnimationFrame(frame); update(); }
function reset() { cancelAnimationFrame(frame); clock.reset(); viewport.scrollTop = 0; update(); }
function animate(now) {
  clock.tick(now, Number(values.speed), maxScroll());
  viewport.scrollTop = clock.position;
  update();
  if (running()) frame = requestAnimationFrame(animate);
}
function toggle() {
  if (!input.value.trim()) { input.focus(); return; }
  if (running()) { pause(); return; }
  clock.start(performance.now(), Number(values.delay));
  viewport.scrollTop = clock.position;
  update(); frame = requestAnimationFrame(animate);
}
function resize() {
  pause();
  paper.style.paddingTop = `${viewport.clientHeight * .33}px`;
  paper.style.paddingBottom = `${viewport.clientHeight * .67}px`;
  clock.seek(viewport.scrollTop, maxScroll());
  update();
}
function syncScript() {
  reset();
  // Render only text. Pasted HTML must never become page markup.
  text.textContent = input.value.trim() ? input.value : copy.emptyPreview;
  player.classList.toggle('is-empty', !input.value.trim());
  $('prompter-count').textContent = `${input.value.length.toLocaleString()} / 30,000`;
  update();
}
input.value = '';
for (const control of player.querySelectorAll('input[data-setting]')) {
  control.checked = control.value === values[control.dataset.setting];
}
input.addEventListener('input', syncScript);
$('prompter-play').addEventListener('click', toggle);
$('prompter-open').addEventListener('click', () => $('prompter-expand').click());
$('prompter-reset').addEventListener('click', reset);
function confirmAction(action) {
  if (!input.value.trim()) { action(); return; }
  pause(); pendingAction = action; $('prompter-confirm').showModal();
}
$('prompter-keep').addEventListener('click', () => $('prompter-confirm').close());
$('prompter-replace').addEventListener('click', () => { const action = pendingAction; $('prompter-confirm').close(); action?.(); });
$('prompter-confirm').addEventListener('close', () => { pendingAction = null; });
$('prompter-sample').addEventListener('click', () => confirmAction(() => { input.value = copy.sample; syncScript(); }));
$('prompter-clear').addEventListener('click', () => confirmAction(() => { input.value = ''; syncScript(); input.focus(); }));
player.addEventListener('change', e => {
  const control = e.target;
  if (!control.matches('input[data-setting]')) return;
  const name = control.dataset.setting;
  values[name] = control.value;
  const output = $(`prompter-${name}-value`);
  if (output) output.textContent = control.value;
  if (name === 'font') { pause(); text.style.fontSize = `${control.value}px`; }
  if (name === 'width') { pause(); text.style.maxWidth = `${control.value}ch`; }
  if (name === 'align') text.style.textAlign = control.value;
  if (name === 'theme') player.dataset.theme = control.value;
  if (name === 'mirror') paper.classList.toggle('is-mirrored', control.value === 'mirrored');
});
function restoreReadingProgress(progress) {
  clock.seek(progress * maxScroll(), maxScroll());
  viewport.scrollTop = clock.position;
  update();
}
$('prompter-expand').addEventListener('click', () => {
  pageViewProgress = clock.position / Math.max(1, maxScroll());
  pause();
  if (screenDialog.open) { screenDialog.close(); return; }
  settingsWereOpen = settings.open; settings.open = false;
  screenDialog.append(player); screenDialog.showModal();
  $('prompter-expand').textContent = copy.exitPageScreen;
  resize(); restoreReadingProgress(pageViewProgress);
});
$('prompter-fullscreen').disabled = !(player.requestFullscreen && document.fullscreenEnabled);
if ($('prompter-fullscreen').disabled) $('prompter-fullscreen').title = copy.fullscreenUnavailable;
$('prompter-fullscreen').addEventListener('click', async () => {
  pause();
  if (document.fullscreenElement) { await document.exitFullscreen(); return; }
  if (!screenDialog.open) { settingsWereOpen = settings.open; settings.open = false; }
  try { await player.requestFullscreen(); }
  catch {
    if (!screenDialog.open) settings.open = settingsWereOpen;
    $('prompter-status').textContent = copy.fullscreenError;
  }
});
screenDialog.addEventListener('cancel', e => {
  pageViewProgress = clock.position / Math.max(1, maxScroll());
  if (document.fullscreenElement) { e.preventDefault(); document.exitFullscreen(); }
});
screenDialog.addEventListener('close', () => {
  pause(); $('prompter-mount').append(player); settings.open = settingsWereOpen;
  $('prompter-expand').textContent = copy.pageScreen;
  resize(); restoreReadingProgress(pageViewProgress); $('prompter-open').focus();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && !screenDialog.open) settings.open = settingsWereOpen;
  $('prompter-expand').disabled = Boolean(document.fullscreenElement);
  pause(); $('prompter-fullscreen').textContent = document.fullscreenElement ? copy.exitScreen : copy.fullscreen;
  resize();
});
// Wheel and touch scrolling intentionally pause playback for manual positioning.
viewport.addEventListener('wheel', pause, {passive:true});
viewport.addEventListener('touchstart', pause, {passive:true});
viewport.addEventListener('pointerdown', pause);
viewport.addEventListener('scroll', () => { if (!running()) { clock.seek(viewport.scrollTop, maxScroll()); update(); } });
player.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea,button,summary')) return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault(); pause(); viewport.scrollTop += e.key === 'ArrowUp' ? -80 : 80;
    clock.seek(viewport.scrollTop, maxScroll()); update();
  }
  if (e.key === 'Home') { e.preventDefault(); reset(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('pagehide', () => { input.value = ''; syncScript(); });
window.addEventListener('pageshow', e => { if (e.persisted) { input.value = ''; syncScript(); } });
window.addEventListener('beforeunload', e => { if (input.value.trim()) { e.preventDefault(); e.returnValue = ''; } });
for (const link of document.querySelectorAll('[data-language-link]')) {
  link.addEventListener('click', e => {
    if (link.getAttribute('aria-current') === 'page') { e.preventDefault(); return; }
    if (!input.value.trim()) return;
    e.preventDefault(); confirmAction(() => { input.value = ''; location.assign(link.href); });
  });
}
new ResizeObserver(resize).observe(viewport);
$('prompter-editor-controls').disabled = false;
$('prompter-player-controls').disabled = false;
syncScript(); resize();
