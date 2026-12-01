/** Source-specific, value-specific arithmetic trace for existing numeric URLs. */
import {units,convert,formatNumber,displayRelation} from './assets/engine.mjs';
import {geoVerificationFacts} from './geo-verification.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function numericSourceProof(seed,pair){
 if(seed.slug!==pair.slug||Number(seed.valueText)!==seed.value)throw new RangeError('Numeric source does not match its conversion');
 const f=geoVerificationFacts(pair),from=units[pair.from],to=units[pair.to];
 const result=convert(seed.value,pair.from,pair.to),shown=formatNumber(result,9),relation=displayRelation(result,shown);
 const input=seed.valueText;
 let expression,approximateFactor=false;
 if(pair.from==='celsius'&&pair.to==='fahrenheit'){
  expression='('+input+' × 9/5) + 32';
 }else if(pair.from==='fahrenheit'&&pair.to==='celsius'){
  expression='('+input+' − 32) × 5/9';
 }else if(from.dimension==='temperature'||from.dimension==='fuel'){
  // Other nonlinear directions are not part of the 92 approved values.
  expression=input+' '+from.symbol+' using '+f.rule;
 }else{
  const factor=convert(1,pair.from,pair.to),inverse=1/factor,whole=Math.round(inverse);
  if(inverse>=2&&inverse<=1e12&&Math.abs(inverse-whole)<=1e-12*Math.max(1,Math.abs(inverse))){
   expression=input+' ÷ '+formatNumber(whole,0);
  }else{
   const displayed=formatNumber(factor,12);
   approximateFactor=displayRelation(factor,displayed)==='≈';
   expression=input+' × '+displayed;
  }
 }
 const eq=expression+' '+(approximateFactor?'≈':relation)+' '+shown+' '+to.symbol;
 return {expression,eq,relation,shown,approximateFactor,sourceUrl:f.sourceUrl,sourceLabel:f.sourceLabel,limit:f.limit};
}
export function numericSourceProofHtml(seed,pair){
 const proof=numericSourceProof(seed,pair);
 return '<p data-numeric-source-proof><strong>Substitute the stated value:</strong> '+esc(proof.eq)+'. '+
  (proof.approximateFactor?'The displayed multiplier is rounded; the calculator uses its underlying factor. ':'')+
  'Reference: <a href="'+esc(proof.sourceUrl)+'" rel="noopener noreferrer">'+esc(proof.sourceLabel)+'</a>. '+
  'This reference explains the measurement convention; the numerical result is calculated by ConvertUnits.cc. '+
  esc(proof.limit)+'</p>';
}
