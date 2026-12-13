// Reuse the existing static URL inventory. This is not an HTTP observation.
export function seoEvidence(build,inventory,locations,failures){
 const origin=build.site;
 if(build.mode!=='production'||!origin)return null;
 const urls=new Set(locations),pages=inventory.filter(r=>urls.has(origin+r.route)||r.prospectiveIndexable==='yes').map(r=>({
  route:r.route,title:r.title,description:r.metaDescription,h1:r.h1?[r.h1]:[],
  canonical:r.canonical?[r.canonical]:[],robots_meta:r.robots?[r.robots]:[],
  sitemap_listed:urls.has(origin+r.route),in_site_links:r.outboundStaticLinks
 }));
 const complete=locations.length===build.indexablePages&&urls.size===locations.length&&pages.length===urls.size&&pages.every(p=>p.sitemap_listed&&p.canonical.length===1&&p.canonical[0]===origin+p.route&&p.robots_meta.length&&!p.robots_meta.some(v=>/\bnoindex\b/i.test(v)));
 return {kind:'seo-static',base_url:origin,summary:{error:failures.length+(complete?0:1)},pages,scope:'Existing production static URL inventory and sitemap; no HTTP or indexing claim'};
}
