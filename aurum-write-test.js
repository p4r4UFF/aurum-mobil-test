'use strict';
// Test-only: fixed, synthetic payload and password; no user input is accepted.
async function sealSyntheticAurum() {
  const passwordBytes = new TextEncoder().encode('aurum-schreibtest-nur-test');
  const payload = new TextEncoder().encode(JSON.stringify({schema:19,lots:[{Name:'Künstlicher Schreibtest',FineGrams:'10'}]}));
  const header = new Uint8Array(36); header.set(new TextEncoder().encode('AURUMV01')); header.set(crypto.getRandomValues(new Uint8Array(16)),8); header.set(crypto.getRandomValues(new Uint8Array(12)),24);
  let keyBytes, encrypted;
  try {
    keyBytes=await scryptAsync(passwordBytes,header.subarray(8,24),{N:16384,r:8,p:1,dkLen:32});
    const key=await crypto.subtle.importKey('raw',keyBytes,{name:'AES-GCM'},false,['encrypt']);
    encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:header.subarray(24,36),additionalData:header,tagLength:128},key,payload));
    const output=new Uint8Array(36+encrypted.length); output.set(header); output.set(encrypted.subarray(encrypted.length-16),36); output.set(encrypted.subarray(0,encrypted.length-16),52); return output;
  } finally {passwordBytes.fill(0);payload.fill(0);keyBytes?.fill(0);}
}
