import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {sounds,groups,comparisons} from '../src/content/phonetics.mjs';

const file=name=>new URL('../public/'+name,import.meta.url);
const html=name=>readFileSync(file(name),'utf8');
const origin='https://oralo.fun';

test('the chart has 44 distinct teaching symbols and 4 extra clusters with complete audio',()=>{
  assert.equal(sounds.length,48);
  assert.equal(new Set(sounds.map(x=>x[2])).size,48);
  const ids=new Set(sounds.map(x=>x[1]));
  assert.equal(ids.size,48);
  assert.equal(sounds.filter(([group])=>group==='clusters').length,4);
  assert.equal(groups.length,10);
  assert.equal(comparisons.length,10);
  for(const [a,b] of comparisons)assert.ok(a!==b && ids.has(a) && ids.has(b));
  const clips=[];
  for(const [group,id,,spelling] of sounds) {
    assert.ok(groups.some(g=>g[0]===group));
    assert.match(id,/^[a-z-]+$/);
    assert.match(spelling,/^[a-z]*\[[a-z]+\][a-z]*$/);
    for(const suffix of ['','-uk','-us']) {
      const name=id+suffix+'.mp3';
      const media=readFileSync(file('sounds/english/'+name));
      assert.ok(media.length>1000 && (media.subarray(0,3).toString()==='ID3'||media[0]===255),name);
      clips.push(name);
    }
  }
  assert.deepEqual(readdirSync(file('sounds/english/')).sort(),clips.sort());
});

test('each localized chart exposes examples, tips, links and structured data in the initial document',()=>{
  for(const lang of ['en','zh']) {
    const route='/'+lang+'/tools/phonetics/';
    const page=html(route.slice(1)+'index.html');
    assert.equal((page.match(/<h1>/g)||[]).length,1);
    assert.equal((page.match(/class="ipa-key"/g)||[]).length,48);
    assert.equal((page.match(/data-pair="/g)||[]).length,10);
    assert.doesNotMatch(page,/noindex|\{\{|<audio[^>]*src=/);
    for(const [group,id,sign,word,pron,gloss,zhTip,enTip] of sounds) {
      assert.ok(page.includes('id="ipa-'+id+'"'));
      assert.ok(page.includes('/'+sign+'/'));
      assert.ok(page.includes('/'+pron+'/'));
      assert.ok(page.includes(lang==='zh'?zhTip:enTip));
    }
    for(const [locale,code] of [['zh-Hans','zh'],['en','en'],['x-default','en']]) {
      assert.ok(page.includes('hreflang="'+locale+'" href="'+origin+'/'+code+'/tools/phonetics/"'));
    }
    assert.ok(page.includes('rel="canonical" href="'+origin+route+'"'));
    assert.ok(html('sitemap.xml').includes('<loc>'+origin+route+'</loc>'));
    for(const slug of ['','tools/speech-preview/','tools/text-to-speech/'])
      assert.ok(html(lang+'/'+slug+'index.html').includes('href="'+route+'"'));
    const graph=JSON.parse(page.match(/id="site-structured-data"[^>]*>(.*?)<\/script>/s)[1])['@graph'];
    for(const type of ['WebPage','WebApplication','FAQPage','HowTo','BreadcrumbList'])
      assert.ok(graph.some(node=>node['@type']===type),type);
    for(const step of graph.find(node=>node['@type']==='HowTo').step)
      assert.ok(page.includes('id="'+step.url.split('#')[1]+'"'));
  }
});
