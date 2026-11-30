// Static dictionaries load only when requested. Script text never leaves this page.
const dictionaries = new Map();
const english = /[A-Za-z]+(?:['’][A-Za-z]+)*/gu;
const han = /\p{Script=Han}/u;
export function scriptTokens(source) {
  return [...source.matchAll(/\p{Script=Han}|[A-Za-z]+(?:['’][A-Za-z]+)*|[^\p{Script=Han}A-Za-z]+/gu)]
    .map(match=>({text:match[0],start:match.index,end:match.index+match[0].length,reading:''}));
}
async function loadEnglish(letter) {
  if (!dictionaries.has(letter)) {
    const loading=import(`../vendor/ipa-dict/${letter}.js`).then(module=>module.default)
      .catch(error=>{dictionaries.delete(letter);throw error;});
    dictionaries.set(letter,loading);
  }
  return dictionaries.get(letter);
}
export async function annotateScript(source,mode) {
  const tokens=scriptTokens(source);
  const pinyinEnabled=['pinyin','both'].includes(mode) && han.test(source);
  const ipaEnabled=['ipa','both'].includes(mode);
  const letters=ipaEnabled ? [...new Set([...source.matchAll(english)].map(match=>match[0][0].toLowerCase()))] : [];
  const [pinyinModule,lexicons]=await Promise.all([
    pinyinEnabled ? import('../vendor/pinyin-pro/core/pinyin/index.mjs') : null,
    Promise.all(letters.map(async letter=>[letter,await loadEnglish(letter)]))
  ]);
  const lookup=Object.fromEntries(lexicons);
  const readings=new Map();
  // Convert a whole Han phrase at a time so the dictionary can resolve common polyphonic words.
  if(pinyinModule) for(const match of source.matchAll(/\p{Script=Han}+/gu)) {
    const result=pinyinModule.pinyin(match[0],{type:'array'});
    let offset=match.index;
    for(const [index,char] of Array.from(match[0]).entries()) {
      if(result[index] && result[index]!==char) readings.set(offset,result[index]);
      offset+=char.length;
    }
  }
  for(const token of tokens) {
    if(readings.has(token.start)) token.reading=readings.get(token.start);
    else if(ipaEnabled && /^[A-Za-z]/.test(token.text)) {
      const key=token.text.toLowerCase().replaceAll('’',"'");
      const dictionary=lookup[key[0]];
      token.reading=dictionary && Object.hasOwn(dictionary,key)?dictionary[key]:'';
    }
  }
  return tokens;
}
export function tokenAtOffset(tokens,offset) {
  let low=0,high=tokens.length-1;
  while(low<=high){const middle=(low+high)>>1,token=tokens[middle];if(offset<token.start)high=middle-1;else if(offset>=token.end)low=middle+1;else return middle;}
  return -1;
}
