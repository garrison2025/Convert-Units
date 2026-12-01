import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicRobots,previewRobots,publicCrawlerAgents,robotsDecision} from '../src/crawler-policy.mjs';
import {numericSourceProof,numericSourceProofHtml} from '../src/numeric-source-proof.mjs';
import {units,convert,formatNumber} from '../src/assets/engine.mjs';
const pairs=JSON.parse(fs.readFileSync(new URL('../src/data/pairs.json',import.meta.url),'utf8'));
const seeds=JSON.parse(fs.readFileSync(new URL('../src/data/seeds.json',import.meta.url),'utf8'));
test('explicit search and retrieval groups allow actual paths; training policy stays wildcard',()=>{
 const r=publicRobots('https://convertunits.cc');
 for(const bot of publicCrawlerAgents)for(const route of ['/','/convert/lbs-to-kg/149/','/category/pressure/','/sitemap.xml','/assets/app.mjs']){
  const d=robotsDecision(r,bot,route);
  assert.equal(d.allowed,true,bot+route);
  assert.equal(d.explicit,true,bot);
 }
 for(const bot of ['GPTBot','ClaudeBot','Google-Extended']){
  const d=robotsDecision(r,bot,'/');
  assert.equal(d.allowed,true);assert.equal(d.explicit,false);
 }
 assert.throws(()=>publicRobots('https://example.com'));
 assert.doesNotMatch(previewRobots(),/Sitemap:/);
});
test('robot diagnostics detect group-specific and wildcard blocks and Allow precedence',()=>{
 const sample='User-agent: OAI-SearchBot\nDisallow: /\nAllow: /convert/public/\nUser-agent: *\nAllow: /\n';
 assert.equal(robotsDecision(sample,'OAI-SearchBot','/').allowed,false);
 assert.equal(robotsDecision(sample,'OAI-SearchBot','/convert/public/149/').allowed,true);
 assert.equal(robotsDecision(sample,'Googlebot','/').allowed,true);
 assert.equal(robotsDecision('User-agent: *\nDisallow: /*.txt$\nAllow: /llms.txt$','bingbot','/llms.txt').allowed,true);
 assert.equal(robotsDecision('User-agent: *\nDisallow: /*.txt$','bingbot','/test.txt').allowed,false);
});
test('all 92 approved numeric URLs show a trace derived from the engine with a primary source',()=>{
 assert.equal(seeds.length,92);
 for(const s of seeds){
  const pair=pairs.find(p=>p.slug===s.slug),proof=numericSourceProof(s,pair),markup=numericSourceProofHtml(s,pair);
  assert.equal(proof.shown,formatNumber(convert(s.value,pair.from,pair.to),9),s.url);
  assert.ok(proof.eq.includes(s.valueText),s.url);
  assert.ok(proof.eq.endsWith(proof.shown+' '+units[pair.to].symbol),s.url);
  assert.ok(markup.includes('data-numeric-source-proof')&&markup.includes(proof.sourceUrl),s.url);
  assert.match(proof.sourceUrl,/^https:\/\/(www\.nist\.gov|www\.bipm\.org|webstore\.iec\.ch)\//,s.url);
 }
 const s=seeds.find(x=>x.url==='/convert/lbs-to-kg/149/'),p=pairs.find(x=>x.slug===s.slug);
 assert.match(numericSourceProof(s,p).eq,/149 × 0\.45359237 = 67\.58526313 kg/);
 const t=seeds.find(x=>x.url==='/convert/celsius-to-fahrenheit/37.9/'),tp=pairs.find(x=>x.slug===t.slug);
 assert.match(numericSourceProof(t,tp).eq,/\(37\.9 × 9\/5\) \+ 32/);
});
