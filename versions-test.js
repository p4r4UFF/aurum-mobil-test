'use strict';
const CLIENT = '55113038369-e5jkcs3a1g4sbc9uq9vonnfna4oou0l5.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const status = document.getElementById('status');
let token = null, running = false;
async function req(url, options = {}) {
  const response = await fetch(url, {...options, headers: {...options.headers, Authorization: `Bearer ${token}`}});
  if (!response.ok) throw Error(`Google Drive antwortet mit Fehler ${response.status}.`);
  return response;
}
document.getElementById('login').onclick = () => {
  if (!window.google?.accounts?.oauth2) { status.textContent = 'Google-Anmeldung konnte nicht geladen werden.'; return; }
  google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,callback:r=>{token=r.access_token||null; status.textContent=token?'Angemeldet. Jetzt Test starten.':'Anmeldung fehlgeschlagen.';},error_callback:()=>{status.textContent='Anmeldung fehlgeschlagen.';}}).requestAccessToken();
};
document.getElementById('test').onclick = async () => {
  if (!token) { status.textContent='Bitte zuerst anmelden.'; return; }
  if (running) return;
  running=true;
  try {
    status.textContent='Test läuft …';
    const tag=crypto.randomUUID();
    const name=`AURUM-VERSIONSTEST-${tag}.json`;
    const root=crypto.randomUUID(), a=crypto.randomUUID(), b=crypto.randomUUID();
    const revisions=[{id:root,parents:[],value:'TEST-AUSGANG'},{id:a,parents:[root],value:'TEST-PC'},{id:b,parents:[root],value:'TEST-IPHONE'}];
    async function create(item) {
      const boundary='aurum-version-test-boundary';
      const body=new Blob([`--${boundary}\r\nContent-Type: application/json\r\n\r\n`,JSON.stringify({name,parents:['appDataFolder']}),`\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n`,JSON.stringify(item),`\r\n--${boundary}--\r\n`]);
      const r=await req('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});
      return (await r.json()).id;
    }
    await create(revisions[0]);
    await Promise.all([create(revisions[1]),create(revisions[2])]);
    const q=encodeURIComponent(`name = '${name}' and trashed = false`);
    const files=[]; let pageToken;
    do {
      const suffix=pageToken?`&pageToken=${encodeURIComponent(pageToken)}`:'';
      const page=await (await req(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=nextPageToken,files(id,name)&pageSize=100${suffix}`)).json();
      files.push(...(page.files||[])); pageToken=page.nextPageToken;
    } while(pageToken);
    if(files.length!==3) throw Error(`Es wurden ${files.length} statt drei Teststände gefunden. Bitte Ergebnis mitteilen.`);
    const loaded=await Promise.all(files.map(async file=>{
      if(!/^[\w-]+$/.test(file.id)) throw Error('Ungültige Testdatei-ID.');
      return (await req(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`)).json();
    }));
    const canonical=x=>JSON.stringify([x.id,x.parents,x.value]);
    const expected=revisions.map(canonical).sort(), actual=loaded.map(canonical).sort();
    if(JSON.stringify(expected)!==JSON.stringify(actual)) throw Error('Die Teststände stimmen nicht überein.');
    const parentIds=new Set(loaded.flatMap(x=>x.parents));
    const heads=loaded.filter(x=>!parentIds.has(x.id));
    if(heads.length!==2 || !heads.every(x=>x.parents.length===1 && x.parents[0]===root)) throw Error('Der Konflikt wurde nicht eindeutig erkannt.');
    status.textContent='Test bestanden: Beide getrennten Teststände wurden unverändert gefunden und als Konflikt erkannt.';
  } catch(e) { status.textContent=e.message; }
  finally { running=false; }
};
