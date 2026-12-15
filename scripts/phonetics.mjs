import {groups, sounds, comparisons} from '../src/content/phonetics.mjs';

const soundIcon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>';
const category = group => {
  if (['front','central','back','diphthongs'].includes(group)) return 'vowels';
  return group === 'clusters' ? group : 'consonants';
};

export function phoneticsMarkup(lang, copy, escape) {
  const zh=lang==='zh';
  const entries=sounds.map(([group,id,ipa,spelling,transcription,gloss,zhTip,enTip])=>({
    group,id,ipa,spelling,word:spelling.replace(/[\[\]]/g,''),transcription,gloss:zh?gloss:'',tip:zh?zhTip:enTip
  }));
  const card=({id,ipa,spelling,transcription,gloss,tip})=>{
    const marked=escape(spelling).replace(/\[([^\]]+)\]/,'<em>$1</em>');
    return `<li id="ipa-${id}">
      <button type="button" class="ipa-key" data-id="${id}" aria-pressed="${id==='ee'}" aria-describedby="tip-${id}">
        <span lang="en" class="ipa-sign">/${escape(ipa)}/</span>
        <span class="ipa-word" lang="en">${marked}</span>${soundIcon}
      </button>
      <span class="sr-only" lang="en" data-pron>/${escape(transcription)}/</span>
      <span class="sr-only" data-meaning>${escape(gloss)}</span>
      <span id="tip-${id}" class="sr-only" data-tip>${escape(tip)}</span>
    </li>`;
  };
  const filtersHtml=['all','vowels','consonants','clusters'].map(filter=>{
    const count=entries.filter(entry=>filter==='all'||category(entry.group)===filter).length;
    return `<button type="button" data-filter="${filter}" aria-pressed="${filter==='all'}">${escape(copy[filter])} <small>${count}</small></button>`;
  }).join('');
  const groupsHtml=groups.map(([id,zhLabel,enLabel])=>{
    const items=entries.filter(x=>x.group===id);
    return `<section class="ipa-group" id="${id}" data-kind="${category(id)}">
      <h3>${escape(zh?zhLabel:enLabel)} <span>${items.length}</span></h3>
      <ul>${items.map(card).join('\n')}</ul>
    </section>`;
  }).join('\n');
  const pairsHtml=comparisons.map(pair=>{
    const words=pair.map(id=>entries.find(e=>e.id===id));
    const spans=words.map(e=>`<span data-item="${e.id}"><b lang="en">${escape(e.word)}</b><small lang="en">/${escape(e.transcription)}/</small></span>`);
    return `<button type="button" class="ipa-pair" data-pair="${pair.join(',')}" aria-label="${escape(copy.pairPlay+' '+words.map(e=>e.word).join(' / '))}">${spans[0]}${soundIcon}${spans[1]}</button>`;
  }).join('\n');
  return {filtersHtml,groupsHtml,pairsHtml,soundIcon,firstTip:entries[0].tip,firstMeaning:entries[0].gloss};
}
