// Isolated test: no real files are accepted and no token is persisted.
const EXPECTED = '021d9c73252d7190f740b7bd8d5e29e9bcfb7c484657064c7a3440a5a9f7a301';
const NAME = 'AURUM-Mobil-Testbestand.aurum';
const CLIENT = '55113038369-e5jkcs3a1g4sbc9uq9vonnfna4oou0l5.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
let token = null;
const $ = id => document.getElementById(id);
async function check(bytes) {
  if (bytes.byteLength > 1024*1024) throw Error('Testdatei ist zu groß.');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(hash !== EXPECTED) throw Error('Nur der künstliche Testbestand wird akzeptiert.');
}
async function request(url, options={}) {
  if(!token) throw Error('Bitte zuerst anmelden.');
  const r=await fetch(url,{...options,headers:{...options.headers,Authorization:`Bearer ${token}`}});
  if(!r.ok) throw Error(`Google Drive antwortet mit Fehler ${r.status}.`);
  return r;
}
$('login').onclick=()=>{
  if(!window.google?.accounts?.oauth2) { $('status').textContent='Google-Anmeldung konnte nicht geladen werden.'; return; }
  google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,callback:r=>{
    if(r.error || !r.access_token) { $('status').textContent='Anmeldung abgebrochen oder fehlgeschlagen.'; return; }
    token=r.access_token; $('status').textContent='Google-Anmeldung für den Test erfolgreich.';
  },error_callback:()=>{$('status').textContent='Anmeldung abgebrochen oder fehlgeschlagen.';}}).requestAccessToken();
};
$('upload').onclick=async()=>{try{
  const q=encodeURIComponent(`name = '${NAME}' and trashed = false`);
  const existing=await (await request(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name)&pageSize=100`)).json();
  if(existing.files?.length) throw Error('Eine Testdatei ist bereits vorhanden. Bitte direkt abrufen.');
  const bytes=await (await fetch('Testbestand.aurum')).arrayBuffer(); await check(bytes);
  const boundary='aurum-test-boundary-2026';
  const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,JSON.stringify({name:NAME,parents:['appDataFolder']}),`\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`,bytes,`\r\n--${boundary}--\r\n`]);
  await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});
  $('status').textContent='Künstliche Testdatei in Google Drive gespeichert.';
}catch(e){$('status').textContent=e.message;}};
$('download').onclick=async()=>{try{
  const q=encodeURIComponent(`name = '${NAME}' and trashed = false`);
  const list=await (await request(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name)&pageSize=100`)).json();
  if(list.files?.length!==1) throw Error('Genau eine Testdatei wird benötigt; bitte Testbestand einmal hochladen.');
  if(!/^[a-zA-Z0-9_-]+$/.test(list.files[0].id)) throw Error('Ungültige Datei-ID.');
  const bytes=await (await request(`https://www.googleapis.com/drive/v3/files/${list.files[0].id}?alt=media`)).arrayBuffer();
  await check(bytes);
  $('status').textContent='Künstliche Testdatei unverändert aus Google Drive geladen.';
}catch(e){$('status').textContent=e.message;}};
$('logout').onclick=()=>{token=null;$('status').textContent='Lokale Testsitzung geschlossen.';};
