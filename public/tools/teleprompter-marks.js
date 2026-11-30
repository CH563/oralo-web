import {scriptTokens} from './teleprompter-pronunciation.js';
export function reconcileAnnotations(previous,next,marks,edit=null) {
  if(previous===next)return marks;
  let start=0;while(start<previous.length&&start<next.length&&previous[start]===next[start])start++;
  let oldEnd=previous.length,newEnd=next.length;
  while(oldEnd>start&&newEnd>start&&previous[oldEnd-1]===next[newEnd-1]){oldEnd--;newEnd--;}
  // Use the editor's actual insertion/replacement range when available. Repeated
  // letters can otherwise make a leading insertion look like an edit inside a word.
  if(edit && next.slice(0,edit.start)===previous.slice(0,edit.start) && next.endsWith(previous.slice(edit.end))){start=edit.start;oldEnd=edit.end;newEnd=edit.end+next.length-previous.length;}
  else if(next.endsWith(previous)){start=0;oldEnd=0;newEnd=next.length-previous.length;}
  const delta=newEnd-oldEnd;
  return marks.flatMap(mark=>mark.end<=start?[mark]:mark.start>=oldEnd?[{...mark,start:mark.start+delta,end:mark.end+delta}]:[])
    .filter(mark=>next.slice(mark.start,mark.end)===mark.text);
}
export function upsertAnnotation(marks,mark) {
  return [...marks.filter(item=>item.end<=mark.start||item.start>=mark.end),mark].sort((a,b)=>a.start-b.start);
}
export function tokensWithAnnotations(source,marks) {
  const output=[];let offset=0;
  const plain=(start,end)=>output.push(...scriptTokens(source.slice(start,end)).map(token=>({...token,start:token.start+start,end:token.end+start})));
  for(const mark of marks){
    if(mark.start<offset||source.slice(mark.start,mark.end)!==mark.text)continue;
    plain(offset,mark.start);output.push({text:mark.text,start:mark.start,end:mark.end,reading:mark.reading});offset=mark.end;
  }
  plain(offset,source.length);return output;
}
