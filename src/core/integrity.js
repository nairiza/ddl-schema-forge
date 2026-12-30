// Pure-JS FIPS 180-4 SHA-256 internal integrity helper (offline & Node compatible)

function buildConstants() {
  const primes = [];
  let candidate = 2;
  while (primes.length < 64) {
    let isPrime = true;
    for (let i = 2; i * i <= candidate; i += 1) {
      if (candidate % i === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) primes.push(candidate);
    candidate += 1;
  }

  const initHash = primes.slice(0, 8).map((p) => ((Math.pow(p, 1 / 2) % 1) * 0x100000000) >>> 0);
  const roundK = primes.map((p) => ((Math.pow(p, 1 / 3) % 1) * 0x100000000) >>> 0);
  return { initHash, roundK };
}

const { initHash: INIT_H, roundK: K } = buildConstants();

function rotr(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

function utf8ToBytes(str) {
  const safe = typeof str === "string" ? str : String(str ?? "");
  return Array.from(new TextEncoder().encode(safe));
}

export function sha256Hex(input) {
  const bytes = utf8ToBytes(input);
  const bitLen = bytes.length * 8;

  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) {
    bytes.push(0x00);
  }

  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  for (let i = 3; i >= 0; i -= 1) bytes.push((highBits >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i -= 1) bytes.push((lowBits >>> (i * 8)) & 0xff);

  const h = INIT_H.slice();
  const w = new Uint32Array(64);

  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      const idx = offset + i * 4;
      w[i] = ((bytes[idx] << 24) | (bytes[idx + 1] << 16) | (bytes[idx + 2] << 8) | bytes[idx + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;

    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return h.map((val) => val.toString(16).padStart(8, "0")).join("");
}

export function createIntegrityStamp(payload) {
  const serialized = typeof payload === "string" ? payload : JSON.stringify(payload ?? {});
  return {
    algorithm: "SHA-256",
    digest: sha256Hex(serialized),
    generatedAt: new Date().toISOString()
  };
}
