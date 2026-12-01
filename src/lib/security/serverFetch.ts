import dns from "node:dns/promises";
import net from "node:net";
import undici from "undici";

const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 10_000;

function isPublicIpv4(ip: string) {
  const [a, b, c] = ip.split(".").map(Number);
  return !(
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function isPublicIp(ip: string) {
  if (net.isIP(ip) === 4) return isPublicIpv4(ip);
  if (net.isIP(ip) !== 6) return false;

  const normalized = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const [left, right = ""] = normalized.split("::");
  const start = left ? left.split(":") : [];
  const end = right ? right.split(":") : [];
  const words = [...start, ...Array(8 - start.length - end.length).fill("0"), ...end]
    .map((word) => parseInt(word, 16));

  // Permit global unicast only, excluding transition and special-purpose ranges.
  return (words[0] & 0xe000) === 0x2000 &&
    !(words[0] === 0x2001 && words[1] < 0x0200) &&
    !(words[0] === 0x2001 && words[1] === 0x0db8) &&
    words[0] !== 0x2002 &&
    !(words[0] === 0x3fff && (words[1] & 0xf000) === 0);
}

function parsePublicHttpUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (net.isIP(hostname)) return isPublicIp(hostname) ? url : null;
    const host = hostname.replace(/\.$/, "");
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || !host.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

async function publicAddresses(hostname: string) {
  const records = await dns.lookup(hostname, { all: true, verbatim: true });
  if (records.length === 0 || records.some((record) => !isPublicIp(record.address))) {
    throw new Error("External resource resolved to a non-public address");
  }
  return records;
}

const publicDispatcher = new undici.Agent({
  connect: {
    lookup(hostname, options, callback) {
      publicAddresses(hostname).then((records) => {
        const family = typeof options.family === "number" ? options.family : 0;
        const matches = family ? records.filter((record) => record.family === family) : records;
        if (!matches.length) {
          callback(new Error("No public address for requested family"), "", 4);
          return;
        }
        if (options.all) callback(null, matches);
        else callback(null, matches[0].address, matches[0].family);
      }, (error: Error) => callback(error, "", 4));
    },
  },
});

export async function resolvePublicUrl(value: string) {
  const url = parsePublicHttpUrl(value);
  if (!url) return null;
  if (net.isIP(url.hostname.replace(/^\[|\]$/g, ""))) return url;
  try {
    await publicAddresses(url.hostname);
    return url;
  } catch {
    return null;
  }
}

export async function fetchPublicHttpUrl(
  value: string,
  init: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS,
) {
  const method = init.method?.toUpperCase() ?? "GET";
  if (method !== "GET" && method !== "HEAD") throw new Error("Public resource requests must use GET or HEAD");
  let current = value;
  const headers = new Headers(init.headers);
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const url = parsePublicHttpUrl(current);
    if (!url) return null;
    const response = await undici.fetch(url, {
      ...init, method, headers, signal, redirect: "manual", dispatcher: publicDispatcher,
    } as Parameters<typeof undici.fetch>[1]) as unknown as Response;
    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location) return null;
    const next = new URL(location, url);
    if (next.origin !== url.origin) {
      headers.delete("authorization");
      headers.delete("cookie");
      headers.delete("proxy-authorization");
    }
    current = next.href;
  }
  return null;
}

export async function readResponseBytes(response: Response, maxBytes: number): Promise<Buffer> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (declaredLength > maxBytes) {
    await response.body?.cancel();
    throw new Error("External resource exceeds size limit");
  }
  const reader = response.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new Error("External resource exceeds size limit");
      chunks.push(value);
    }
    return Buffer.concat(chunks, bytes);
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}
