# V52 — SEO and GEO release hardening (2026-12-01)

## Scope and decisions
The owner-approved production inventory is unchanged: 38 primary directional converters, 16 categories, 92 source-approved specific-value answers, 156 canonical URLs. No paid APIs or runtime services were added. No changes to the 55 unbuilt candidate values or the owner's training-crawler access preferences. Source inspection on December 1 found the apex was indexable and the production mirror HTML had an apex canonical. A prior November CI HTTP audit passed the mirror's noindex protection; HTML alone cannot establish whether the response header is present. The upgraded diagnostic explicitly samples both homepage and a numeric mirror URL.

## Search crawler access
- Explicitly declare the existing permissive policy for Googlebot, bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot, and the three user-requested retrieval agents. The wildcard remains Allow: /, including the preexisting training policy; no change to training consent is inferred from GEO.
- Keep branch preview noindex semantics and host-specific Cloudflare X-Robots-Tag rules unchanged; preserve public canonical apex, sitemap and owner-approved indexing.
- Existing GitHub CI now fetches robots.txt and homepage plus a sample numeric URL with eight user-agent tokens. Detect HTTP errors, mitigation/challenges, relevant robots rules, selected negative content signals, wrong canonical, noindex/nosnippet, missing HTML; check homepage and numeric pages.dev mirror protection. Publish results in the existing official-domain QA artifact and console log. A simulated UA from GitHub runner IP is not evidence of real provider-IP access. Do not treat a stale deployment or blocked probe as a successful live check.
- If Cloudflare blocks verified search or retrieval bots, review AI Crawl Control and WAF (separate from origin robots policy). Do not disable WAF globally or trust an unverified user-agent string.

## On-page SEO and GEO
- All 92 numeric pages receive a value-specific arithmetic substitution, computed via the shared conversion engine and directly linked primary unit reference. A rounded factor is explicitly identified; the reference explains the measurement convention and does not certify this site.
- Every existing directional and numeric WebPage adds only the primary citation visible on that page; publisher graph points at the real site organization. No fabricated reviews, FAQs, endorsements, citations from third-party AI systems, new indexable routes, or traffic claims.
- llms.txt contains 38 directly computed one-unit answers annotated beside the actual 38 links; retains 16 categories and source links. Corrects the approximation sign explanation and notes the existing extended units.
- Methodology explicitly distinguishes exact definitions, published approximate factors and measurement precision, with review date and descriptive meta. The 92-page similarity warning remains relevant; one more arithmetic statement does not establish a quality or ranking guarantee. Use real Search Console performance to decide whether consolidation is appropriate.

## Official guidance
- Google generative AI Search technical eligibility: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- OpenAI independent search/training/retrieval crawler roles: https://developers.openai.com/api/docs/bots
- Anthropic crawler roles: https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
- Perplexity crawler policy: https://docs.perplexity.ai/docs/resources/perplexity-crawlers
- Cloudflare managed robots and bot preferences: https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/
- Host-scoped response headers: https://developers.cloudflare.com/pages/configuration/headers/

No claim of actual Google indexing, AI citations, keyword rankings, direct verified crawler IP reachability, or third-party endorsement is made.
