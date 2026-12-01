/**
 * Google SEO signals on the actual owner-confirmed apex, not a simulated URL.
 * Read-only, no Search Console submission, indexing approval or Cloudflare writes.
 * Keep stale/temporarily unreachable deployments distinct from passing builds.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicCrawlerAgents,robotsDecision} from '../src/crawler-policy.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://convertunits.cc';
const mirror='https://convert-units-bwa.pages.dev';
const routes=['/','/convert/lbs-to-kg/','/convert/lbs-to-kg/149/','/convert/kg-to-lbs/240/','/category/mass/','/contact/','/privacy/','/robots.txt','/sitemap.xml','/llms.txt','/build-info.json'];
const out=path.join(root,'qa-google-seo');
fs.mkdirSync(out,{recursive:true});

async function get(host,route,agent='ConvertUnits.cc-Google-SEO-Audit/1.0'){
  const url=host+route;
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(12500),headers:{'User-Agent':agent}});
    const body=(await response.text()).slice(0,180000);
    return {url,finalUrl:response.url,status:response.status,contentType:response.headers.get('content-type'),
      robotsHeader:response.headers.get('x-robots-tag')||'',mitigated:response.headers.get('cf-mitigated')||'',body};
  }catch(e){return {url,status:null,error:e?.message||String(e),body:'',robotsHeader:''};}
}
const [main,preview,mirrorNumeric]=await Promise.all([
  Promise.all(routes.map(r=>get(origin,r))),
  get(mirror,'/'),get(mirror,'/convert/lbs-to-kg/149/')
]);
const byRoute=new Map(routes.map((r,i)=>[r,main[i]]));
const issues=[],observations=[];
const fetchFail=main.filter(x=>x.status!==200);
for(const x of fetchFail)issues.push('HTTP unavailable '+x.url+': '+(x.error||x.status));
const infoJson=byRoute.get('/build-info.json');
let info=null;
try{if(infoJson?.status===200)info=JSON.parse(infoJson.body);}catch{issues.push('Invalid live build-info.json');}
const isNoindex=x=>/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(x?.body||'')||/(?:^|,)\s*noindex\b/i.test(x?.robotsHeader||'');
const canonicalOf=x=>x?.body?.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]||null;
const locs=[...(byRoute.get('/sitemap.xml')?.body||'').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
if(info){
  observations.push('mode='+info.mode,'site='+String(info.site),'indexable='+info.indexablePages);
  if(info.mode==='preview'){
    if(info.site!==null||info.indexablePages!==0)issues.push('Preview build has publication metadata');
    for(const route of ['/','/convert/lbs-to-kg/','/category/mass/','/convert/kg-to-lbs/240/']){
      const x=byRoute.get(route);
      if(x?.status===200&&(!isNoindex(x)||canonicalOf(x)))issues.push('Preview index leak: '+route);
    }
    if(locs.length)issues.push('Preview sitemap unexpectedly lists '+locs.length+' URLs');
    observations.push('Preview is intentionally not eligible for Google indexing');
  }else if(info.mode==='production'){
    if(info.site!==origin)issues.push('Production canonical origin mismatch: '+info.site);
    for(const route of ['/','/convert/lbs-to-kg/','/category/mass/']){
      const x=byRoute.get(route);
      if(x?.status===200&&(isNoindex(x)||canonicalOf(x)!==origin+route))issues.push('Production canonical or robots mismatch: '+route);
      if(!locs.includes(origin+route))issues.push('Production sitemap misses '+route);
    }
    // The owner has approved every valid numeric result URL for publication.
    if(info.indexablePages!==156||info.numericIndexablePages!==92)
      issues.push('Official domain must expose all 156 URLs including all 92 numeric values');
    if(locs.length!==156||new Set(locs).size!==156)
      issues.push('Public sitemap is not the complete 156-URL canonical inventory');
    for(const route of ['/convert/lbs-to-kg/149/','/convert/kg-to-lbs/240/']){
      const page=byRoute.get(route);
      if(page?.status===200&&(isNoindex(page)||canonicalOf(page)!==origin+route||!locs.includes(origin+route)))
        issues.push('Numeric URL not publicly indexable or missing sitemap canonical: '+route);
    }
    if(locs.some(u=>!u.startsWith(origin+'/')||u.includes('.pages.dev')))issues.push('Off-host sitemap loc');
    observations.push('Production release detected; inspect real Google Search Console separately');
  }else issues.push('Unexpected build mode: '+info.mode);
}
for(const route of ['/','/contact/','/privacy/']){
 const x=byRoute.get(route);
 if(x?.status===200&&!x.body.includes('ConvertUnits.cc'))issues.push('Live brand missing: '+route);
}
if(byRoute.get('/contact/')?.status===200&&!byRoute.get('/contact/').body.includes('mailto:contact@convertunits.cc'))
 issues.push('Official contact link absent from live contact page');
for(const response of [preview,mirrorNumeric]){
 // A permanent mirror redirect to the matching official path also protects
 // against duplication. The ordinary live mirror returns noindex via headers.
 if(response.status===200&&new URL(response.finalUrl).origin===mirror&&!isNoindex(response))
  issues.push('Cloudflare pages.dev mirror missing noindex response-header protection: '+response.url);
 if(response.status!==200)issues.push('Could not verify mirror policy: '+response.url);
}
const samplePaths=['/','/convert/lbs-to-kg/149/'];
const searchAudit=[];
if(info?.mode==='production'){
 const normalRobots=byRoute.get('/robots.txt');
 if(!normalRobots?.body.includes('Sitemap: '+origin+'/sitemap.xml'))
  issues.push('robots.txt must publish the official sitemap');
 // Sample each named UA from the same GitHub-hosted runner. This is only
 // a user-agent smoke test, not a verified provider-IP crawl or ranking.
 // Some providers use user-triggered retrieval outside robots.txt.
 const agentUA={
  Googlebot:'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot:'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'OAI-SearchBot':'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
  'ChatGPT-User':'Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)',
  PerplexityBot:'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)'
 };
 for(const agent of publicCrawlerAgents){
  const ua=agentUA[agent]||agent;
  const [robot,...samples]=await Promise.all(['/robots.txt',...samplePaths].map(route=>get(origin,route,ua)));
  const decisions=samplePaths.map(route=>({route,...robotsDecision(robot.body,agent,route)}));
  const signalBlock=/\b(?:search|ai-input)\s*=\s*no\b/i.test(decisions.flatMap(d=>d.signals).join(' '));
  const records=samples.map((r,i)=>({
   route:samplePaths[i],status:r.status,robotsHeader:r.robotsHeader,mitigated:r.mitigated||null,
   canonical:canonicalOf(r),usable:r.status===200&&!r.mitigated&&
    /text\/html/i.test(r.contentType||'')&&r.body.includes('ConvertUnits.cc')&&
    canonicalOf(r)===origin+samplePaths[i]&&!isNoindex(r)&&
    !/\bnosnippet\b|\bmax-snippet\s*:\s*0\b/i.test(r.robotsHeader||'')&&
    !/<meta\s+name=["'](?:robots|googlebot|bingbot)["']\s+content=["'][^"']*(?:nosnippet|max-snippet\s*:\s*0)/i.test(r.body)
  }));
  const robotsOK=robot.status===200&&!robot.mitigated&&/text\/plain/i.test(robot.contentType||'')&&
   /(?:^|\n)\s*User-agent:/i.test(robot.body)&&decisions.every(d=>d.allowed)&&!signalBlock;
  const passed=robotsOK&&records.every(r=>r.usable);
  searchAudit.push({agent,robotsStatus:robot.status,robotsOK,decisions,signalBlock,pages:records,status:passed?'PASS':'REVIEW_REQUIRED'});
  if(!passed)issues.push('Search/retrieval UA diagnostic needs review: '+agent+' (robots '+robot.status+', pages '+records.map(r=>r.status).join('/')+')');
 }
 observations.push('UA-only smoke probes; real verified crawler IP access, Search Console and AI citations remain separate evidence.');
}
const result={date:new Date().toISOString(),origin,mirror:preview.url,mode:info?.mode||'unknown',
  buildCommit:info?.buildCommit||null,site:info?.site||null,sitemapUrls:locs.length,
  sampledRoutes:main.map(({url,status,robotsHeader,error})=>({url,status,robotsHeader,error})),
  pagesMirror:{status:preview.status,robotsHeader:preview.robotsHeader,noindex:isNoindex(preview),finalUrl:preview.finalUrl,error:preview.error,numericRoute:{status:mirrorNumeric.status,robotsHeader:mirrorNumeric.robotsHeader,noindex:isNoindex(mirrorNumeric),finalUrl:mirrorNumeric.finalUrl}},
  crawlerAccess:searchAudit,
  status:issues.length?'REVIEW_REQUIRED':'PASS',issues,observations,
  caveat:'Public HTTP responses and named user-agent probes from a GitHub runner; not verified provider IP crawls, Search Console, search rankings or owner indexing approval.'};
fs.writeFileSync(path.join(out,'official-domain-audit.json'),JSON.stringify(result,null,2));
console.log('OFFICIAL GOOGLE SEO LIVE AUDIT:',JSON.stringify({status:result.status,mode:result.mode,commit:result.buildCommit,sitemapUrls:locs.length,mirror:result.pagesMirror,crawlerAccess:searchAudit.map(x=>({agent:x.agent,status:x.status,robotsStatus:x.robotsStatus,robotsOK:x.robotsOK,pages:x.pages.map(y=>({route:y.route,status:y.status,usable:y.usable,mitigated:y.mitigated}))})),issues}));
