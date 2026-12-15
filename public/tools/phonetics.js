const get = id=>document.getElementById(id);
const all = selector=>[...document.querySelectorAll(selector)];
const audio=get('pronunciation'), player=document.querySelector('.ipa-player');
const search=get('ipa-search'), groups=all('.ipa-group'), filters=all('[data-filter]');
const chart=new Map(all('.ipa-key').map(button=>{
  const li=button.closest('li');
  return [button.dataset.id,{button,li,symbol:button.querySelector('.ipa-sign').textContent,
    example:button.querySelector('.ipa-word').textContent, transcription:li.querySelector('[data-pron]').textContent,
    gloss:li.querySelector('[data-meaning]').textContent, tip:li.querySelector('[data-tip]').textContent}];
}));
let selected='ee',accent='uk',rate=1,category='all',session=0;

function mark(buttons,current) {
  for(const button of buttons) button.setAttribute('aria-pressed',String(button===current));
}
function select(id) {
  const item=chart.get(id);
  chart.get(selected).button.setAttribute('aria-pressed','false');
  selected=id;
  item.button.setAttribute('aria-pressed','true');
  for(const key of ['symbol','example','transcription','gloss','tip']) get(key).textContent=item[key];
}
function stop() {
  session++;
  audio.onended=audio.onerror=null;
  audio.pause();
  player.removeAttribute('data-playing');
  get('audio-stop').disabled=true;
  get('playback-status').textContent='';
  get('playback-error').hidden=true;
  for(const el of all('.ipa .is-playing')) el.classList.remove('is-playing');
}
function listen(clips,trigger) {
  const toggle=trigger.classList.contains('is-playing');
  stop();
  if(toggle) return;
  const token=session;
  trigger.classList.add('is-playing');
  get('audio-stop').disabled=false;
  player.dataset.playing='';
  function advance() {
    if(token!==session) return;
    for(const el of trigger.querySelectorAll('.is-playing')) el.classList.remove('is-playing');
    const next=clips.shift();
    if(!next){stop();return;}
    const [id,word]=next;
    const item=chart.get(id);
    const url='/sounds/english/'+id+(word?'-'+accent:'')+'.mp3';
    const failed=()=>{
      if(token!==session) return;
      stop();
      get('playback-status').textContent=audio.dataset.failed;
      get('playback-error').hidden=false;
      get('clip-link').href=url;
    };
    trigger.querySelector('[data-item="'+id+'"]')?.classList.add('is-playing');
    get('playback-status').textContent=audio.dataset.playing+' '+(word?item.example:item.symbol);
    audio.onended=advance;
    audio.onerror=failed;
    audio.src=url;
    audio.playbackRate=rate;
    audio.play().catch(failed);
  }
  advance();
}
function normalize(value) {
  return value.trim().toLowerCase().replace(/[\/\[\]\s]/g,'').replaceAll(':','ː').replaceAll('g','ɡ');
}
function filter() {
  const term=normalize(search.value);
  let first=null;
  for(const group of groups){
    let count=0;
    for(const button of group.querySelectorAll('.ipa-key')){
      const id=button.dataset.id,item=chart.get(id);
      const matches=(category==='all'||category===group.dataset.kind) &&
        [item.symbol,item.example,item.transcription,item.gloss].some(value=>normalize(value).includes(term));
      item.li.hidden=!matches;
      if(matches) {count++;first??=id;}
    }
    group.hidden=!count;
    group.querySelector('h3 span').textContent=count;
  }
  get('no-matches').hidden=!!first;
  if(first && chart.get(selected).li.hidden)select(first);
}
for(const button of filters) button.addEventListener('click',()=>{
  stop();category=button.dataset.filter;mark(filters,button);filter();
});
search.addEventListener('input',()=>{stop();filter();});
get('reset-search').addEventListener('click',()=>{search.value='';filters[0].click();search.focus();});
for(const [id,{button}] of chart) button.addEventListener('click',()=>{
  select(id);listen([[id,false],[id,true]],button);
});
for(const button of all('[data-accent]')) button.addEventListener('click',()=>{
  stop();accent=button.dataset.accent;mark(all('[data-accent]'),button);
});
for(const button of all('[data-rate]')) button.addEventListener('click',()=>{
  rate=Number(button.dataset.rate);audio.playbackRate=rate;mark(all('[data-rate]'),button);
});
for(const button of all('[data-pair]')) button.addEventListener('click',()=>{
  listen(button.dataset.pair.split(',').map(id=>[id,true]),button);
});
get('sound-play').addEventListener('click',e=>listen([[selected,false]],e.currentTarget));
get('word-play').addEventListener('click',e=>listen([[selected,true]],e.currentTarget));
get('audio-stop').addEventListener('click',stop);
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
window.addEventListener('pagehide',stop);
function followAnchor(){
  if(location.hash.startsWith('#ipa-')){
    const id=location.hash.slice(5);
    if(chart.has(id)) {
      stop();search.value='';category='all';mark(filters,filters[0]);filter();select(id);
      chart.get(id).li.scrollIntoView({block:'nearest'});
    }
  }
}
window.addEventListener('hashchange',followAnchor);
followAnchor();
