import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readingLines, readTextFile} from '../public/tools/text-to-speech-core.js';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('the reader preserves emoji, decimals, CJK sentences and paragraph boundaries',()=>{
  const result=readingLines('Coffee is $1.25. Next stop!\r\n你好！再见。','en');
  assert.deepEqual(result.lines.map(x=>x.text),['Coffee is $1.25.','Next stop!','你好！','再见。']);
  assert.equal(result.lines[1].breakAfter,true);
  const text='👩‍💻'.repeat(200);
  const {lines}=readingLines(text,'zh');
  assert.equal(lines.map(l=>l.text).join(''),text);
  assert.ok(lines.every(l=>Array.from(l.text).length<=180&&l.text.endsWith('💻')));
  for (const [value,error] of [[' ','empty'],['<audio>','markup'],['文'.repeat(10001),'tooLong']]) {
    assert.equal(readingLines(value,'zh').error,error);
  }
});

test('TXT import rejects binary and oversized input without interpreting markup',async()=>{
  const file=(text,name='draft.txt')=>({name,size:text.length,arrayBuffer:async()=>Buffer.from(text)});
  assert.deepEqual(await readTextFile(file('练习一下。')), {text:'练习一下。'});
  for(const f of [file('x','draft.pdf'),file('x\0x'),file([255,254]),file(' '.repeat(65537))]) {
    assert.equal((await readTextFile(f)).error,'fileError');
  }
  assert.equal((await readTextFile(file('a'.repeat(10001)))).error,'tooLong');
});

test('both text readers are static, discoverable and keep text out of storage and requests',()=>{
  for(const lang of ['zh','en']){
    const path='/'+lang+'/tools/text-to-speech/';
    const page=read('public'+path+'index.html');
    assert.ok(page.includes('rel="canonical" href="https://oralo.fun'+path+'"'));
    assert.ok(read('public/sitemap.xml').includes('<loc>https://oralo.fun'+path+'</loc>'));
    for(const slug of ['','tools/speech-preview/'])assert.ok(read('public/'+lang+'/'+slug+'index.html').includes('href="'+path+'"'));
    assert.match(page,/type="file"[^>]+\.txt/);
    assert.match(page,/WebApplication/);
    assert.equal((page.match(/<h1>/g)||[]).length,1);
    assert.doesNotMatch(page,/noindex|\{\{|<form/);
  }
  const js=read('public/tools/text-to-speech.js')+read('public/tools/text-to-speech-core.js');
  assert.doesNotMatch(js,/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|indexedDB|sendBeacon|getUserMedia|innerHTML)\b/);
});
