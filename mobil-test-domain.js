'use strict';
// Test-only miniature domain: accepts fixed synthetic examples only.
const EXAMPLES=Object.freeze({bar:{name:'TEST-Goldbarren',fineMilligrams:9990,productCents:100000,shippingCents:1000},coin:{name:'TEST-Goldmünze',fineMilligrams:5806,productCents:65000,shippingCents:500}});
function newState(){return {kind:'aurum-mobile-synthetic-domain-v1',lots:[]};}
function validate(state){if(state?.kind!=='aurum-mobile-synthetic-domain-v1'||!Array.isArray(state.lots)||state.lots.length>20)throw Error('Ungültiger Testbestand');for(const lot of state.lots){const prototype=EXAMPLES[lot.type];if(!prototype||lot.name!==prototype.name||lot.fineMilligrams!==prototype.fineMilligrams||lot.productCents!==prototype.productCents||lot.shippingCents!==prototype.shippingCents||!Number.isInteger(lot.quantity)||lot.quantity<1||lot.quantity>10)throw Error('Nur künstliche Testdaten');}return state;}
function add(state,type,quantity=1){validate(state);const prototype=EXAMPLES[type];if(!prototype||!Number.isInteger(quantity)||quantity<1||quantity>10)throw Error('Ungültiger Testkauf');return validate({...state,lots:[...state.lots,{type,...prototype,quantity}]});}
function totals(state){validate(state);return state.lots.reduce((sum,lot)=>({fineMilligrams:sum.fineMilligrams+lot.fineMilligrams*lot.quantity,totalCents:sum.totalCents+lot.productCents*lot.quantity+lot.shippingCents}),{fineMilligrams:0,totalCents:0});}
globalThis.AurumSynthetic={EXAMPLES,newState,validate,add,totals};
