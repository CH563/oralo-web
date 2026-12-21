import {SpeechPreviewController, voiceLanguage} from './speech-preview-core.js';
import {TEXT_LIMIT, readingLines, readTextFile} from './text-to-speech-core.js';

const get = id => document.getElementById(id);
const copy = JSON.parse(get('tts-copy').textContent);
const editor = get('tts-text'), reading = get('reading'), voice = get('voice');
const language = get('language'), pitch = get('pitch'), play = get('play');
const bars = [...document.querySelectorAll('.tts-wave rect')];
const rates = [...document.querySelectorAll('input[name="speed"]')];
const pageLanguage = voiceLanguage(document.documentElement.lang) || 'en';
let lines = [], index = 0, offset = 0, state = 'editing', message = '';
let generation = 0, fileRevision = 0, voiceOptions = '', charCount = 0;
let synth;
try { synth = window.speechSynthesis; } catch {}
const engine = new SpeechPreviewController({
  synth, Utterance:window.SpeechSynthesisUtterance, language:pageLanguage,
  isVisible:()=>!document.hidden,
  onChange:updateVoice, onPosition:trackWord
});

function updateVoice(snapshot) {
  const key = snapshot.entries.map(entry => entry.id).join(',');
  if (key !== voiceOptions || !key) {
    voiceOptions = key;
    const choices = snapshot.entries.map(({voice:v,id,duplicate,ordinal}) =>
      new Option((v.name || v.lang) + ' · ' + v.lang + (duplicate ? ' · '+ordinal : ''),id));
    if (!choices.length) choices.push(new Option(snapshot.voiceState==='loading' ? copy.wait : copy.noVoices,''));
    voice.replaceChildren(...choices);
    const region = {zh:document.documentElement.lang==='zh-Hant'?'zh-tw':'zh-cn',en:'en-us',ja:'ja-jp',ko:'ko-kr'}[language.value];
    const preferred = snapshot.entries.find(e=>e.voice.lang.toLowerCase()===region) ||
      snapshot.entries.find(e=>e.voice.default);
    voice.value = snapshot.selectedId || preferred?.id || choices[0].value;
  }
  voice.disabled = !snapshot.entries.length;
  get('refresh').disabled = !snapshot.canReload;
  if (snapshot.playState==='error' && state==='playing') {
    state='paused';
    message=copy[snapshot.message] || copy.failed;
  }
  if (snapshot.playState==='finished' && state==='playing') {
    const token = ++generation;
    if (index === lines.length-1) {
      state='finished'; offset=0;
    } else {
      // Let the previous utterance finish its callbacks before sending another.
      queueMicrotask(()=>{ if (token===generation && state==='playing') go(index+1); });
    }
  }
  render(snapshot);
}

function render(snapshot=engine.snapshot()) {
  const active=state==='playing', editing=state==='editing', complete=state==='finished';
  const empty=!editor.value.trim(), overflow=charCount>TEXT_LIMIT;
  editor.hidden=!editing;
  reading.hidden=editing;
  get('hint').hidden=editing;
  get('edit').hidden=editing;
  get('import').hidden=!editing;
  get('text-label').textContent=editing ? copy.editor : active ? copy.now : complete ? copy.done : copy.paused;
  get('clear').disabled=!editor.value;
  get('sample').hidden=!editing || !!editor.value;
  get('count').textContent=copy.count.replace('{n}',charCount.toLocaleString(pageLanguage));
  get('count').toggleAttribute('data-error',overflow);
  get('previous').disabled=editing || index===0;
  get('next').disabled=editing || index>=lines.length-1;
  get('stop').disabled=editing;
  play.disabled=!active && (!snapshot.canPlay || !voice.value || empty || overflow);
  play.querySelector('span').textContent=active?copy.pause:editing?copy.play:complete?copy.again:copy.resume;
  play.querySelector('path').setAttribute('d',active?'M6 5h3v14H6zM15 5h3v14h-3z':'M6 4v16l13-8Z');
  const missing=snapshot.voiceState!=='ready';
  let status=editing ? (empty?copy.blank:copy.ready) :
    complete ? copy.done : copy.sentence.replace('{i}',index+1).replace('{n}',lines.length);
  if (missing) status=copy[snapshot.voiceState] || copy.fallback;
  if (snapshot.voiceState==='noMatch' || snapshot.voiceState==='unready') status=copy.fallback;
  if (message) status=message;
  if (overflow) status=copy.tooLong;
  const note=get('note');
  if (note.textContent!==status) note.textContent=status;
  note.toggleAttribute('data-error',overflow || (missing && snapshot.voiceState!=='loading') || (!!message && message!==copy.hidden));
  showProgress(complete ? 1 : editing ? 0 : (index+offset/lines[index].text.length)/lines.length);
}

function showProgress(fraction) {
  bars.forEach((bar,i)=>bar.classList.toggle('read',i<Math.ceil(fraction*bars.length)));
}
let startOffset=0;
function trackWord({offset:relative}) {
  if (state!=='playing') return;
  const text=lines[index].text;
  const next=startOffset+relative;
  if (next>=text.length || next<offset || /[\uDC00-\uDFFF]/.test(text[next])) return;
  offset=next;
  showProgress((index+(offset+1)/text.length)/lines.length);
}

function stopSession(nextState) {
  generation++;
  state=nextState;
  if (engine.snapshot().busy) engine.stop();
}
function edit() {
  fileRevision++;
  message='';
  stopSession('editing');
  index=offset=0;
  lines=[];
  charCount=Array.from(editor.value).length;
  reading.replaceChildren();
  render();
}
function go(to, from=0) {
  if (!lines[to]) return;
  stopSession('paused');
  index=to;
  startOffset=offset=from;
  message='';
  const line=reading.querySelector('[aria-current]');
  if (line) line.removeAttribute('aria-current');
  const target=reading.querySelector('[data-line="'+index+'"]');
  target.setAttribute('aria-current','true');
  render();
  const top=target.getBoundingClientRect().top-reading.getBoundingClientRect().top;
  if (top<0 || top+target.offsetHeight>reading.clientHeight) {
    reading.scrollTop+=top-Math.max(0,(reading.clientHeight-target.offsetHeight)/2);
  }
  if (!voice.value || document.hidden) return;
  if (engine.snapshot().selectedId!==voice.value) engine.selectVoice(voice.value);
  state='playing';
  const result=engine.play({text:lines[index].text.slice(offset),
    rate:Number(rates.find(item=>item.checked).value),pitch:Number(pitch.value)});
  if (!result.ok && state==='playing') {
    state='paused'; message=copy.failed; render();
  }
}
function prepare() {
  let parsed;
  try { parsed=readingLines(editor.value,language.value); }
  catch { parsed={error:'unsupported'}; }
  if (parsed.error) { message=copy[parsed.error] || copy.failed;render();return false; }
  lines=parsed.lines;
  const fragment=document.createDocumentFragment();
  lines.forEach(({text,breakAfter,spaced},i)=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.line=String(i);button.textContent=text;
    fragment.append(button);
    if (breakAfter) fragment.append(document.createElement('br'));
    else if (spaced) fragment.append(' ');
  });
  reading.replaceChildren(fragment);
  return true;
}
function pause(reason='') {
  message=reason;
  // Cancel instead of relying on device pause support. Resume at the last
  // reported word or at the start of the sentence if boundaries are unavailable.
  stopSession('paused');
  render();
}
function changeSettings() {
  if (state==='playing') pause();
  message='';
}
play.addEventListener('click',()=>{
  if (state==='playing') {pause();return;}
  if (state==='editing' && !prepare()) return;
  if (state==='finished') go(0);
  else go(index,offset);
});
get('previous').addEventListener('click',()=>go(index-1));
get('next').addEventListener('click',()=>go(index+1));
reading.addEventListener('click',event=>{
  const line=event.target.closest('button[data-line]');
  if (line) go(Number(line.dataset.line));
});
for (const id of ['stop','edit']) get(id).addEventListener('click',()=>{edit();editor.focus({preventScroll:true});});
editor.addEventListener('input',edit);
get('sample').addEventListener('click',()=>{editor.value=copy.example;edit();});
get('clear').addEventListener('click',()=>{editor.value='';edit();editor.focus({preventScroll:true});});
get('import').addEventListener('click',()=>get('txt-file').click());
get('txt-file').addEventListener('change',async event=>{
  const file=event.target.files[0];
  event.target.value='';
  if (!file || (editor.value && !window.confirm(copy.replace))) return;
  const token=++fileRevision;
  const result=await readTextFile(file);
  if (token!==fileRevision || state!=='editing') return;
  if (result.error) {message=copy[result.error] || copy.fileError;render();return;}
  editor.value=result.text;
  edit();
});
language.addEventListener('change',()=>{changeSettings();engine.setLanguage(language.value);});
get('refresh').addEventListener('click',()=>{changeSettings();engine.reloadVoices();});
voice.addEventListener('change',()=>{changeSettings();engine.selectVoice(voice.value);});
for (const field of [pitch,...rates]) field.addEventListener('change',()=>{changeSettings();render();});
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && state==='playing') pause(copy.hidden);
});
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if (!link) return;
  if (link.hasAttribute('data-language-link') && editor.value && !window.confirm(copy.leave)) {
    event.preventDefault(); return;
  }
  if (state==='playing') pause();
});
window.addEventListener('pagehide',()=>{
  editor.value=''; edit();engine.dispose();
  language.value=pageLanguage; pitch.value='1';
  rates.find(el=>el.value==='1').checked=true;
});
window.addEventListener('pageshow',event=>{
  if (event.persisted) { editor.value='';edit();engine.setLanguage(pageLanguage);engine.mount(); }
});
editor.value='';
get('tts-controls').disabled=false;
engine.mount();
