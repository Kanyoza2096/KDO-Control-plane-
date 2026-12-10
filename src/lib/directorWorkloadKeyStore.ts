export type DirectorPublicJwk = {
  kty: 'OKP';
  crv: 'Ed25519';
  x: string;
};

export type DirectorWorkloadKeyRecord = {
  id: string;
  workspaceId: string;
  agentId: string;
  publicJwk: DirectorPublicJwk;
  thumbprint: string;
  privateKey: CryptoKey;
  keyId?: string;
  sessionId?: string;
  keyExpiresAt?: string;
  sessionExpiresAt?: string;
};

const DB_NAME = 'kdo-director-workload-keys';
const STORE_NAME = 'keys';
const DB_VERSION = 1;

function openKeyDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('This browser does not support secure local key storage.'));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local Director key storage.'));
    request.onblocked = () => reject(new Error('Local Director key storage is blocked by another browser tab.'));
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Local key storage request failed.'));
  });
}

export async function loadDirectorWorkloadKey(id: string): Promise<DirectorWorkloadKeyRecord | null> {
  const db = await openKeyDatabase();
  try {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Local key read failed.'));
      tx.onabort = () => reject(tx.error || new Error('Local key read was aborted.'));
    });
    const value = await requestValue(tx.objectStore(STORE_NAME).get(id));
    await done;
    return value || null;
  } finally {
    db.close();
  }
}

export async function saveDirectorWorkloadKey(record: DirectorWorkloadKeyRecord): Promise<void> {
  const db = await openKeyDatabase();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Local key save failed.'));
      tx.onabort = () => reject(tx.error || new Error('Local key save was aborted.'));
    });
    tx.objectStore(STORE_NAME).put(record);
    await done;
  } finally {
    db.close();
  }
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\\+/g, '-').replace(/\\//g, '_');
}

export async function deriveDirectorAgentId(workspaceId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(workspaceId));
  const hex = Array.from(new Uint8Array(digest).slice(0, 10))
    .map((value) => value.toString(16).padStart(2, '0')).join('');
  return 'director-' + hex;
}

export async function loadOrCreateDirectorWorkloadKey(
  workspaceId: string,
  agentId: string,
): Promise<DirectorWorkloadKeyRecord> {
  if (!globalThis.crypto?.subtle || typeof crypto.subtle.generateKey !== 'function') {
    throw new Error('WebCrypto is unavailable. Open Command Center in a modern HTTPS browser.');
  }
  const id = workspaceId + ':' + agentId;
  const existing = await loadDirectorWorkloadKey(id);
  if (existing) return existing;

  let generated: CryptoKeyPair;
  try {
    generated = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']) as CryptoKeyPair;
  } catch {
    throw new Error('This browser does not support Ed25519 WebCrypto key generation. No key was enrolled.');
  }
  const publicExport = await crypto.subtle.exportKey('jwk', generated.publicKey);
  const privateExport = await crypto.subtle.exportKey('jwk', generated.privateKey);
  if (!publicExport.x || !privateExport.d) {
    throw new Error('The browser did not return a valid Ed25519 key pair.');
  }
  const publicJwk: DirectorPublicJwk = { kty: 'OKP', crv: 'Ed25519', x: publicExport.x };
  const privateKey = await crypto.subtle.importKey(
    'jwk',
    privateExport,
    { name: 'Ed25519' },
    false,
    ['sign'],
  );
  const canonical = JSON.stringify({ crv: 'Ed25519', kty: 'OKP', x: publicJwk.x });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  const record: DirectorWorkloadKeyRecord = {
    id,
    workspaceId,
    agentId,
    publicJwk,
    thumbprint: base64Url(new Uint8Array(digest)),
    privateKey,
  };
  // Persist the non-extractable CryptoKey before making the network request so
  // a timeout cannot leave a server-side binding without its client key.
  await saveDirectorWorkloadKey(record);
  delete privateExport.d;
  return record;
}

export async function createDirectorPossessionProof(
  record: DirectorWorkloadKeyRecord,
  nonce: string,
  tokenEndpointUri: string,
): Promise<string> {
  const header = { typ: 'dpop+jwt', alg: 'EdDSA', jwk: record.publicJwk };
  const claims = {
    htm: 'POST',
    htu: tokenEndpointUri,
    iat: Math.floor(Date.now() / 1000),
    jti: crypto.randomUUID(),
    nonce,
  };
  const encode = (value: unknown) => base64Url(new TextEncoder().encode(JSON.stringify(value)));
  const signingInput = encode(header) + '.' + encode(claims);
  const signature = await crypto.subtle.sign(
    { name: 'Ed25519' },
    record.privateKey,
    new TextEncoder().encode(signingInput),
  );
  return signingInput + '.' + base64Url(new Uint8Array(signature));
}
