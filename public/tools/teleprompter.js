import {PrompterClock, formatElapsed} from './teleprompter-clock.js';
import {annotateScript,tokenAtOffset} from './teleprompter-pronunciation.js';
import {tokensWithAnnotations,reconcileAnnotations,upsertAnnotation} from './teleprompter-marks.js';
import {PALETTES,contrastRatio} from './teleprompter-colors.js';
import {SpeechPreviewController} from './speech-preview-core.js';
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
let settingsWereOpen = false;
let speech=null, speechState=null, voiceListKey="";
let pendingEdit=null;
let marks=[],previousScript="",annotationDraft=null,annotationGeneration=0,annotationSerial=0;
let tokens=[], tokenElements=[], hasStarted=false;
let colors={...PALETTES.dark};
let pageViewProgress = 0;
const settings = player.querySelector('.prompter-settings');
const values = Object.fromEntries(copy.groups.map(group => [group.name, group.default]));
const running = () => ['playing', 'countdown'].includes(clock.state);
const maxScroll = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
function iconButton(id,name,label,visible=false) {
  const button=$(id);
  if(button.dataset.icon===name && button.getAttribute('aria-label')===label)return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href',`#prompter-icon-${name}`);svg.append(use);
  const span=document.createElement('span');span.textContent=label;if(!visible)span.className='sr-only';
  button.replaceChildren(svg,span);button.dataset.icon=name;button.title=label;button.setAttribute('aria-label',label);
  button.classList.toggle('prompter-icon-button',!visible);
}
function updateFocus() {
  text.style.setProperty('--focus-y',`${viewport.scrollTop+viewport.clientHeight*.5-parseFloat(paper.style.paddingTop||0)}px`);
}
function stopSpeech() {if(speechState?.busy)speech.stop();}
function renderTokens(next) {
  tokens=next;tokenElements=[];
  const fragment=document.createDocumentFragment();
  for(const token of tokens){
    const node=document.createElement(token.reading?'ruby':'span');
    const base=document.createElement('span');base.textContent=token.text;node.append(base);
    if(token.reading){const rt=document.createElement('rt');rt.textContent=token.reading;node.append(rt);}
    fragment.append(node);tokenElements.push(node);
  }
  text.replaceChildren(fragment);fitAnnotations();updateFocus();
}
function fitAnnotations() {
  const rubies=[...text.querySelectorAll('ruby')];
  for(const node of rubies)node.classList.remove('is-wide');
  const width=text.clientWidth;
  const wide=rubies.filter(node=>node.getBoundingClientRect().width>width);
  for(const node of wide)node.classList.add('is-wide');
}
function renderScript() {
  if(!input.value.trim()){text.textContent=copy.emptyPreview;tokens=[];tokenElements=[];}
  else renderTokens(tokensWithAnnotations(input.value,marks));
  renderMarks();
}
function renderMarks() {
  const fragment=document.createDocumentFragment();
  for(const mark of marks){
    const row=document.createElement('div');row.className='prompter-mark';
    const edit=document.createElement('button');edit.type='button';edit.className='prompter-mark-edit';edit.setAttribute('aria-label',`${copy.annotationEdit}: ${mark.text}`);
    const term=document.createElement('strong');term.textContent=mark.text;const reading=document.createElement('small');reading.textContent=mark.reading;edit.append(term,reading);
    edit.addEventListener('click',()=>openAnnotation(mark));
    const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',`${copy.annotationRemove}: ${mark.text}`);remove.title=copy.annotationRemove;
    remove.addEventListener('click',()=>{pause();marks=marks.filter(item=>item.id!==mark.id);renderScript();});row.append(edit,remove);fragment.append(row);
  }
  $('prompter-marks').replaceChildren(fragment);$('prompter-marks-empty').hidden=marks.length>0;
}
async function referenceReading() {
  if(!annotationDraft)return;
  const generation=++annotationGeneration,draft=annotationDraft;
  $('prompter-reference-status').textContent=copy.pronunciationLoading;
  try {
    const result=await annotateScript(draft.text,'both');
    if(generation!==annotationGeneration||annotationDraft!==draft)return;
    const reference=result.some(token=>token.reading)?result.map(token=>token.reading||token.text).join(' ').replace(/\s+/g,' ').trim():'';
    $('prompter-reading').value=reference;
    $('prompter-reference-status').textContent=reference?copy.annotationReview:copy.annotationMissing;
  }catch{if(generation===annotationGeneration)$('prompter-reference-status').textContent=copy.pronunciationError;}
}
function openAnnotation(mark) {
  pause();annotationGeneration++;
  annotationDraft={...mark};$('prompter-annotation-term').textContent=mark.text;$('prompter-reading').value=mark.reading||'';
  $('prompter-reference-status').textContent='';$('prompter-annotation-dialog').showModal();
  if(!mark.reading)referenceReading();
}
$('prompter-annotate').addEventListener('click',()=>{
  const start=input.selectionStart,end=input.selectionEnd,selected=input.value.slice(start,end);
  if(!selected.trim()||Array.from(selected).length>40){$('prompter-selection-help').textContent=copy.annotationSelectHelp;input.focus();return;}
  if(marks.length>=100){$('prompter-selection-help').textContent=copy.annotationLimit;return;}
  $('prompter-selection-help').textContent='';openAnnotation({id:++annotationSerial,start,end,text:selected,reading:''});
});
$('prompter-reading').addEventListener('input',()=>{annotationGeneration++;$('prompter-reference-status').textContent=copy.annotationReview;});
$('prompter-reference').addEventListener('click',referenceReading);
$('prompter-annotation-cancel').addEventListener('click',()=>$('prompter-annotation-dialog').close());
$('prompter-annotation-dialog').addEventListener('close',()=>{annotationGeneration++;annotationDraft=null;});
$('prompter-annotation-form').addEventListener('submit',event=>{
  event.preventDefault();const reading=$('prompter-reading').value.trim();
  if(!reading||!annotationDraft)return;
  const mark=annotationDraft;
  if(input.value.slice(mark.start,mark.end)!==mark.text){$('prompter-annotation-dialog').close();return;}
  marks=upsertAnnotation(marks,{...mark,reading});$('prompter-annotation-dialog').close();renderScript();
  $('prompter-annotation-status').textContent=copy.annotationSaved;
});
function applyColors(preset) {
  if(preset)colors={...PALETTES[preset]};
  for(const [key,css] of Object.entries({background:'bg',text:'ink',highlight:'highlight'})){
    player.style.setProperty(`--prompt-${css}`,colors[key]);
    $(`prompter-color-${key}`).value=colors[key];$(`prompter-hex-${key}`).textContent=colors[key].toUpperCase();
  }
  player.dataset.theme=preset||'custom';
  $('prompter-color-status').textContent=Math.min(contrastRatio(colors.background,colors.text),contrastRatio(colors.background,colors.highlight))<4.5?copy.lowContrast:preset?'':copy.customColors;
}
function openPanel(name) {
  const panel=$(`prompter-${name}-panel`),open=!settings.open||!panel.open;
  if(open)settings.open=true;
  for(const item of player.querySelectorAll('.prompter-panel'))item.open=item===panel&&open;
}
function paintSpeech(state) {
  speechState=state;
  const key=state.entries.map(entry=>entry.id).join('|');
  if(key!==voiceListKey){
    voiceListKey=key;const fragment=document.createDocumentFragment();
    for(const entry of state.entries){
      const label=document.createElement('label');label.className='prompter-voice-choice';
      const radio=document.createElement('input');radio.type='radio';radio.name='prompter-voice';radio.value=entry.id;
      const span=document.createElement('span');span.textContent=`${entry.voice.name} · ${entry.voice.lang}${entry.duplicate?` · ${entry.ordinal}`:''}`;
      label.append(radio,span);fragment.append(label);
    }
    $('prompter-voices').replaceChildren(fragment);
  }
  for(const radio of $('prompter-voices').querySelectorAll('input'))radio.checked=radio.value===state.selectedId;
  $('prompter-voice-reload').disabled=!state.canReload;
  $('prompter-speak').disabled=!state.busy&&(!state.canPlay||!state.selectedId||!input.value.trim());
  $('prompter-audio-dock').hidden=!state.busy;
  iconButton('prompter-speak',state.busy?'stop':'play',state.busy?copy.stopListening:copy.listen,true);
  let message=state.voiceState==='unsupported'?copy.speechUnsupported:
    ['noMatch','unready'].includes(state.voiceState)?copy.speechUnavailable:
    state.voiceState==='loading'?copy.speechLoading:state.selectedId?copy.voiceSelected:copy.voiceChoose;
  if(state.busy)message=`${copy.speechPlaying} · ${state.segment} / ${state.total}`;
  else if(state.voiceState==='ready'){
    if(state.playState==='error')message=copy.speechError;
    else if(state.playState==='finished')message=copy.speechFinished;
    else if(state.playState==='stopped')message=copy.speechStopped;
  }
  $('prompter-speech-status').textContent=message;
  player.classList.toggle('is-rehearsing',state.busy);
  update();
}
function speechPosition({offset}) {
  const index=tokenAtOffset(tokens,offset),node=tokenElements[index];
  if(!node)return;
  const range=document.createRange();range.selectNodeContents(node.firstChild);
  const bounds=range.getBoundingClientRect(),view=viewport.getBoundingClientRect();
  const position=viewport.scrollTop+bounds.top-view.top-viewport.clientHeight*.5+bounds.height*.5;
  clock.seek(position,maxScroll());viewport.scrollTop=clock.position;updateFocus();update();
}
function update() {
  const state = clock.state;
  const valid = input.value.trim().length > 0;
  $('prompter-play').disabled = !valid;
  $('prompter-open').disabled = !valid;
  $('prompter-reset').disabled = !valid;
  iconButton('prompter-play',running()?'pause':'play',running()?copy.pause:state==='paused'?copy.resume:state==='finished'?copy.replay:copy.start,true);
  player.classList.toggle('is-focused',hasStarted);
  if(speechState)$('prompter-speak').disabled=!speechState.busy&&(!speechState.canPlay||!speechState.selectedId||!valid);
  $('prompter-play').setAttribute('aria-pressed', String(running()));
  $('prompter-time').textContent = formatElapsed(clock.elapsed);
  $('prompter-progress').value = maxScroll() ? clock.position / maxScroll() * 100 : 0;
  $('prompter-countdown').hidden = state !== 'countdown';
  $('prompter-countdown').textContent = Math.ceil(clock.remaining / 1000);
  player.dataset.state = state;
  const status = speechState?.busy ? 'speechPlaying' : state === 'idle' && valid ? 'ready' : state;
  if (status !== previousState) {
    $('prompter-status').textContent = copy[status];
    previousState = status;
  }
}
function pause() { stopSpeech(); clock.pause(); cancelAnimationFrame(frame); update(); }
function reset() { stopSpeech();hasStarted=false;cancelAnimationFrame(frame); clock.reset(); viewport.scrollTop = 0; update(); }
function animate(now) {
  clock.tick(now, Number(values.speed), maxScroll());
  viewport.scrollTop = clock.position;
  update();
  if (running()) frame = requestAnimationFrame(animate);
}
function toggle() {
  if (!input.value.trim()) { input.focus(); return; }
  if (running()) { pause(); return; }
  stopSpeech();hasStarted=true;
  clock.start(performance.now(), Number(values.delay));
  viewport.scrollTop = clock.position;
  update(); frame = requestAnimationFrame(animate);
}
function resize() {
  // Layout changes (including the stop dock) must not cancel an active spoken take.
  clock.pause();cancelAnimationFrame(frame);
  paper.style.paddingTop = `${viewport.clientHeight * .5}px`;
  paper.style.paddingBottom = `${viewport.clientHeight * .5}px`;
  clock.seek(viewport.scrollTop, maxScroll());
  fitAnnotations();updateFocus();update();
}
function syncScript() {
  reset();
  marks=reconcileAnnotations(previousScript,input.value,marks,pendingEdit);previousScript=input.value;pendingEdit=null;
  // Safe text nodes and ruby annotations; pasted HTML never becomes page markup.
  renderScript();
  updateMixedSpeech();
  player.classList.toggle('is-empty', !input.value.trim());
  $('prompter-count').textContent = `${input.value.length.toLocaleString()} / 30,000`;
  update();
}
input.value = '';
for (const control of player.querySelectorAll('input[data-setting]')) {
  control.checked = control.value === values[control.dataset.setting];
}
input.addEventListener('beforeinput',event=>{pendingEdit=event.inputType?.startsWith('insert')?{start:input.selectionStart,end:input.selectionEnd}:null;});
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
  if (name === 'font') { pause(); text.style.fontSize = `${control.value}px`;fitAnnotations(); }
  if (name === 'width') { pause(); text.style.maxWidth = `${control.value}ch`;fitAnnotations(); }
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
  iconButton('prompter-expand','close',copy.exitPageScreen);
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
  iconButton('prompter-expand','page',copy.pageScreen);
  resize(); restoreReadingProgress(pageViewProgress); $('prompter-open').focus();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && !screenDialog.open) settings.open = settingsWereOpen;
  $('prompter-expand').disabled = Boolean(document.fullscreenElement);
  pause(); iconButton('prompter-fullscreen',document.fullscreenElement?'close':'fullscreen',document.fullscreenElement?copy.exitScreen:copy.fullscreen);
  resize();
});
// Wheel and touch scrolling intentionally pause playback for manual positioning.
viewport.addEventListener('wheel', pause, {passive:true});
viewport.addEventListener('touchstart', pause, {passive:true});
viewport.addEventListener('pointerdown', pause);
viewport.addEventListener('scroll', () => { updateFocus();if (!running()) { clock.seek(viewport.scrollTop, maxScroll()); update(); } });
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
window.addEventListener('pagehide', () => { speech?.dispose();input.value = ''; syncScript(); });
window.addEventListener('pageshow', e => { if (e.persisted) { input.value = ''; speech?.mount();syncScript(); } });
window.addEventListener('beforeunload', e => { if (input.value.trim()) { e.preventDefault(); e.returnValue = ''; } });
for (const link of document.querySelectorAll('[data-language-link]')) {
  link.addEventListener('click', e => {
    if (link.getAttribute('aria-current') === 'page') { e.preventDefault(); return; }
    if (!input.value.trim()) return;
    e.preventDefault(); confirmAction(() => { input.value = ''; location.assign(link.href); });
  });
}
function updateMixedSpeech() {
  const language=player.querySelector('[name="prompter-speech-language"]:checked')?.value||document.documentElement.lang;
  $('prompter-mixed').hidden=!(language==='zh'?/[A-Za-z]/.test(input.value):/\p{Script=Han}/u.test(input.value));
}
for(const [id,name,label] of [
  ['prompter-annotate','annotation',copy.annotateSelection],['prompter-reset','reset',copy.reset],['prompter-expand','page',copy.pageScreen],['prompter-fullscreen','fullscreen',copy.fullscreen],
  ['prompter-audio-toggle','audio',copy.rehearsal],['prompter-annotation-toggle','annotation',copy.pronunciation],['prompter-color-toggle','colors',copy.colors],
  ['prompter-voice-reload','refresh',copy.reloadVoices],['prompter-speech-stop','stop',copy.stopListening]
])iconButton(id,name,label,id==='prompter-annotate');
if($('prompter-fullscreen').disabled)$('prompter-fullscreen').title=copy.fullscreenUnavailable;
for(const name of ['audio','annotation','color']){
  $(`prompter-${name}-toggle`).addEventListener('click',()=>openPanel(name));
  const sync=()=>{$(`prompter-${name}-toggle`).setAttribute('aria-expanded',String(settings.open&&$(`prompter-${name}-panel`).open));};
  $(`prompter-${name}-panel`).addEventListener('toggle',sync);settings.addEventListener('toggle',sync);
}
for(const radio of player.querySelectorAll('[name="prompter-palette"]'))radio.addEventListener('change',()=>applyColors(radio.value));
for(const key of Object.keys(colors))$(`prompter-color-${key}`).addEventListener('input',event=>{
  colors[key]=event.target.value;
  for(const radio of player.querySelectorAll('[name="prompter-palette"]'))radio.checked=false;
  applyColors();
});
let synth;try{synth=window.speechSynthesis;}catch{}
speech=new SpeechPreviewController({synth,Utterance:window.SpeechSynthesisUtterance,
  language:document.documentElement.lang.startsWith('zh')?'zh':'en',
  segmentation:{limit:30000,allowMarkup:true,segmentLimit:200},
  onChange:paintSpeech,onPosition:speechPosition,isVisible:()=>!document.hidden});
$('prompter-voices').addEventListener('change',event=>{if(event.target.matches('input'))speech.selectVoice(event.target.value);});
$('prompter-voice-reload').addEventListener('click',()=>speech.reloadVoices());
for(const radio of player.querySelectorAll('[name="prompter-speech-language"]'))radio.addEventListener('change',()=>{speech.setLanguage(radio.value);updateMixedSpeech();});
for(const radio of player.querySelectorAll('[name="prompter-speech-rate"]'))radio.addEventListener('change',()=>speech.edited());
$('prompter-speak').addEventListener('click',()=>{
  if(speechState.busy){speech.stop();return;}
  if(!input.value.trim()){$('prompter-speech-status').textContent=copy.speechEmpty;return;}
  pause();clock.reset();viewport.scrollTop=0;hasStarted=true;updateFocus();
  speech.play({text:input.value,rate:Number(player.querySelector('[name="prompter-speech-rate"]:checked').value)});
});
$('prompter-speech-stop').addEventListener('click',()=>speech.stop());
applyColors('dark');speech.mount();
new ResizeObserver(resize).observe(viewport);
$('prompter-editor-controls').disabled = false;
$('prompter-player-controls').disabled = false;
syncScript(); resize();
