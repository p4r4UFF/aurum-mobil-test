'use strict';
// Only a newly-created disposable file containing fixed synthetic text is touched.
const CLIENT = '55113038369-e5jkcs3a1g4sbc9uq9vonnfna4oou0l5.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const status = document.getElementById('status');
let token = null;
async function req(url, options = {}) {
  return fetch(url, {...options, headers: {...options.headers, Authorization: `Bearer ${token}`}});
}
document.getElementById('login').onclick = () => {
  if (!window.google?.accounts?.oauth2) { status.textContent = 'Google-Anmeldung konnte nicht geladen werden.'; return; }
  google.accounts.oauth2.initTokenClient({client_id: CLIENT, scope: SCOPE, callback: r => {
    token = r.access_token || null;
    status.textContent = token ? 'Angemeldet. Jetzt Test starten.' : 'Anmeldung fehlgeschlagen.';
  }, error_callback: () => { status.textContent = 'Anmeldung fehlgeschlagen.'; }}).requestAccessToken();
};
document.getElementById('test').onclick = async () => {
  if (!token) { status.textContent = 'Bitte zuerst anmelden.'; return; }
  try {
    status.textContent = 'Test läuft …';
    const boundary = 'aurum-synthetic-conflict-test';
    const body = new Blob([`--${boundary}\r\nContent-Type: application/json\r\n\r\n`, JSON.stringify({name:'AURUM-KONFLIKTTEST-NUR-TESTDATEN.txt',parents:['appDataFolder']}), `\r\n--${boundary}\r\nContent-Type: text/plain\r\n\r\nTEST-START\r\n--${boundary}--\r\n`]);
    let response = await req('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});
    if (!response.ok) throw Error(`Testdatei konnte nicht erstellt werden (${response.status}).`);
    const {id} = await response.json();
    if (!/^[\w-]+$/.test(id)) throw Error('Ungültige Testdatei-ID.');
    const url = `https://www.googleapis.com/drive/v3/files/${id}?alt=media`;
    response = await req(url);
    const etag = response.headers.get('etag');
    if (!response.ok || !etag || etag.startsWith('W/')) throw Error('Google Drive liefert keinen nutzbaren ETag. Ein anderer Konfliktschutz wird benötigt.');
    const upload = `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`;
    const update = text => req(upload,{method:'PATCH',headers:{'Content-Type':'text/plain','If-Match':etag},body:text});
    const first = await update('TEST-GERAET-A');
    if (!first.ok) throw Error(`Erste Änderung fehlgeschlagen (${first.status}).`);
    const second = await update('TEST-GERAET-B');
    const final = await req(url);
    const content = await final.text();
    if (second.status === 412 && final.ok && content === 'TEST-GERAET-A') status.textContent = 'Test bestanden: Die veraltete Änderung wurde abgewiesen; der erste Teststand blieb erhalten.';
    else status.textContent = `Test nicht bestanden: Antwort ${second.status}; letzter Testinhalt: ${content}. Ein anderer Konfliktschutz ist nötig.`;
  } catch (e) { status.textContent = e.message; }
};
