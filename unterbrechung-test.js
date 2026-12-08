'use strict';
const CLIENT='55113038369-e5jkcs3a1g4sbc9uq9vonnfna4oou0l5.apps.googleusercontent.com',SCOPE='https://www.googleapis.com/auth/drive.appdata';
const status=document.getElementById('status');let token=null,busy=false;
async function req(url,opt={}){if(!token)throw Error('Bitte zuerst anmelden.');return fetch(url,{...opt,headers:{...opt.headers,Authorization:`Bearer ${token}`}});}
document.getElementById('login').onclick=()=>{if(!window.google?.accounts?.oauth2){status.textContent='Google-Anmeldung konnte nicht geladen werden.';return;}google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,callback:r=>{token=r.access_token||null;status.textContent=token?'Angemeldet.':'Anmeldung fehlgeschlagen.';},error_callback:()=>{status.textContent='Anmeldung fehlgeschlagen.';}}).requestAccessToken();};
document.getElementById('test').onclick=async()=>{if(busy)return;busy=true;try{
 status.textContent='Test läuft …';let r=await req('https://www.googleapis.com/drive/v3/files/generateIds?count=1&space=appDataFolder');if(!r.ok)throw Error(`Test-ID konnte nicht erzeugt werden (${r.status}).`);const id=(await r.json()).ids?.[0];if(!/^[\w-]+$/.test(id||''))throw Error('Ungültige Test-ID.');
 const name=`AURUM-UNTERBRECHUNGSTEST-${crypto.randomUUID()}.txt`,content='AURUM-KUENSTLICHER-UNTERBRECHUNGSTEST',boundary='aurum-interruption-test-boundary';
 const body=()=>new Blob([`--${boundary}\r\nContent-Type: application/json\r\n\r\n`,JSON.stringify({id,name,parents:['appDataFolder']}),`\r\n--${boundary}\r\nContent-Type: text/plain\r\n\r\n`,content,`\r\n--${boundary}--\r\n`]);
 const upload=()=>req('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body:body()});
 r=await upload();if(!r.ok)throw Error(`Testdatei konnte nicht gespeichert werden (${r.status}).`);
 // The upload succeeded. Deliberately discard its response to model an unknown outcome.
 r=await req(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);if(!r.ok||await r.text()!==content)throw Error('Testdatei wurde nach simulierter Unterbrechung nicht unverändert gefunden.');
 const retry=await upload();if(retry.status!==409)throw Error(`Wiederholung ergab ${retry.status} statt 409; Test bitte melden.`);
 r=await req(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);if(!r.ok||await r.text()!==content)throw Error('Testdatei nach Wiederholung nicht unverändert.');
 status.textContent='Test bestanden: Datei nach simulierter verlorener Antwort wiedergefunden; Wiederholung erzeugte keine zweite Datei.';
 }catch(e){status.textContent=e.message||'Test fehlgeschlagen.';}finally{busy=false;}};
