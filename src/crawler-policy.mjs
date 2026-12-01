/**
 * Explicit search and user-requested retrieval policy. These agents were
 * already permitted by the wildcard. Keep training agents' prior wildcard
 * behavior unchanged; do not assume that training access improves search.
 */
export const searchAgents=Object.freeze(['Googlebot','bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot']);
export const retrievalAgents=Object.freeze(['ChatGPT-User','Claude-User','Perplexity-User']);
export const publicCrawlerAgents=Object.freeze([...searchAgents,...retrievalAgents]);
export function publicRobots(site){
 if(site!=='https://convertunits.cc')throw new RangeError('Robots publication is locked to official apex');
 return '# Public search and user-requested retrieval. Training policy is unchanged.\n'+
  publicCrawlerAgents.map(x=>'User-agent: '+x).join('\n')+'\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: '+site+'/sitemap.xml\n';
}
export function previewRobots(){
 return 'User-agent: *\nAllow: /\n# Preview noindex provided by meta and HTTP header.\n';
}
// Read the robots groups that apply to a named product token. Public test
// paths are plain ASCII. Support wildcard and end-anchor rules, longest
// matching rule and equal-length Allow precedence, without claiming to
// simulate every crawler's normalization or proprietary interpretation.
export function robotsDecision(text,token,pathname){
 const groups=[];let group=null;
 for(const raw of String(text).split(/\r?\n/)){
  const line=raw.replace(/#.*$/,'').trim();
  if(!line)continue;
  const m=line.match(/^([^:]+):\s*(.*?)\s*$/);
  if(!m)continue;
  const key=m[1].trim().toLowerCase(),value=m[2];
  if(key==='user-agent'){
   if(!group||group.started){group={agents:[],rules:[],signals:[],started:false};groups.push(group);}
   group.agents.push(value.toLowerCase());
  }else if(group&&(key==='allow'||key==='disallow'||key==='content-signal')){
   group.started=true;
   if(key==='content-signal'){group.signals.push(value);continue;}
   if(value&&value.startsWith('/'))group.rules.push({allow:key==='allow',path:value});
  }
 }
 const name=token.toLowerCase();
 const exact=groups.filter(g=>g.agents.includes(name));
 const selected=exact.length?exact:groups.filter(g=>g.agents.includes('*'));
 const matches=[];
 for(const g of selected)for(const r of g.rules){
  const anchor=r.path.endsWith('$'),raw=anchor?r.path.slice(0,-1):r.path;
  const pattern='^'+raw.split('*').map(p=>p.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')).join('.*')+(anchor?'$':'');
  if(new RegExp(pattern).test(pathname))matches.push({...r,length:raw.replaceAll('*','').length});
 }
 matches.sort((a,b)=>b.length-a.length||Number(b.allow)-Number(a.allow));
 return {allowed:matches[0]?.allow??true,rule:matches[0]?.path??null,
  signals:selected.flatMap(g=>g.signals),explicit:exact.length>0};
}
