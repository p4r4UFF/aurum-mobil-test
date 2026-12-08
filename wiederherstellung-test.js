'use strict';
const KEY='aurum-only-synthetic-recovery-test-v1',status=document.getElementById('status');let busy=false;
const encode=b=>btoa(String.fromCharCode(...b));
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function run(fn){return async()=>{if(busy)return;busy=true;try{await fn();}catch(e){status.textContent=e.message||'Test fehlgeschlagen.';}finally{busy=false;}};}
document.getElementById('save').onclick=run(async()=>{status.textContent='Künstlicher Teststand wird verschlüsselt …';const bytes=await sealSyntheticAurum();localStorage.setItem(KEY,encode(bytes));status.textContent='Künstlicher Teststand verschlüsselt gespeichert. Seite jetzt schließen und erneut öffnen.';});
document.getElementById('read').onclick=run(async()=>{const text=localStorage.getItem(KEY);if(!text)throw Error('Kein lokaler Teststand gefunden.');if(text.length>8192)throw Error('Teststand ist zu groß.');status.textContent='Künstlicher Teststand wird geprüft …';const value=await openAurum(decode(text),'aurum-schreibtest-nur-test');if(value.schema!==19||value.lots.length!==1||value.lots[0].Name!=='Künstlicher Schreibtest'||value.lots[0].FineGrams!=='10')throw Error('Testinhalt stimmt nicht.');status.textContent='Test bestanden: Der verschlüsselte künstliche Teststand wurde wiederhergestellt.';});
document.getElementById('remove').onclick=run(async()=>{localStorage.removeItem(KEY);status.textContent='Lokaler künstlicher Teststand entfernt.';});
