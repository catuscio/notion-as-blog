import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const root = process.cwd();
const { safeLinkHref, safeResourceUrl, safeSameOriginPath, youtubeEmbedUrl } = await import(
  pathToFileURL(join(root, "src/lib/security/url.ts")).href
);
const { resolvePublicUrl } = await import(
  pathToFileURL(join(root, "src/lib/security/serverFetch.ts")).href
);

const siteUrl = "https://blog.gyuminlab.co.kr";

test("safeSameOriginPath accepts internal and same-origin URLs", () => {
  assert.equal(safeSameOriginPath("/post?a=1#top", siteUrl), "/post?a=1#top");
  assert.equal(safeSameOriginPath(`${siteUrl}/post?a=1#top`, siteUrl), "/post?a=1#top");
});

test("safeSameOriginPath rejects protocol-relative and cross-origin URLs", () => {
  assert.equal(safeSameOriginPath("//evil.example/a", siteUrl), null);
  assert.equal(safeSameOriginPath("https://evil.example/a", siteUrl), null);
});

test("safeLinkHref rejects scriptable protocols", () => {
  assert.equal(safeLinkHref("javascript:alert(1)"), null);
  assert.equal(safeLinkHref("data:text/html,hello"), null);
  assert.equal(safeLinkHref("https://example.com/a"), "https://example.com/a");
});

test("safeResourceUrl only accepts http resources or same-origin paths", () => {
  assert.equal(safeResourceUrl("/file.pdf", siteUrl), "/file.pdf");
  assert.equal(safeResourceUrl("https://example.com/file.pdf", siteUrl), "https://example.com/file.pdf");
  assert.equal(safeResourceUrl("mailto:test@example.com", siteUrl), null);
});

test("youtubeEmbedUrl normalizes supported YouTube URLs", () => {
  assert.equal(
    youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ"
  );
  assert.equal(youtubeEmbedUrl("https://example.com/watch?v=dQw4w9WgXcQ"), null);
});

test("resolvePublicUrl blocks local and private targets before fetch", async () => {
  assert.equal(await resolvePublicUrl("http://localhost:3000"), null);
  assert.equal(await resolvePublicUrl("http://127.0.0.1"), null);
  assert.equal(await resolvePublicUrl("http://169.254.169.254/latest/meta-data"), null);
  assert.equal(await resolvePublicUrl("file:///etc/passwd"), null);
});

const { renderEquationHtml } = await import(
  pathToFileURL(join(root, "src/lib/security/equation.ts")).href
);

test("equations render normal math and escape HTML when malformed nesting exhausts the parser", () => {
  assert.match(renderEquationHtml("x^2", false), /class="katex"/);
  const expression = "{".repeat(10000) + '<img src=x onerror="window.__audit=1">' + "}".repeat(10000);
  const html = renderEquationHtml(expression, true);
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes("&quot;"));
});

const dns = (await import("node:dns/promises")).default;
const undici = (await import("undici")).default;
const { fetchPublicHttpUrl, readResponseBytes } = await import(
  pathToFileURL(join(root, "src/lib/security/serverFetch.ts")).href
);

test("public resource validation rejects private IPv6 DNS answers and accepts global unicast", async () => {
  const lookup = dns.lookup;
  try {
    for (const address of ["::ffff:7f00:1", "::ffff:127.0.0.1", "fe90::1", "febf::1", "fd00::1", "::1", "2002:7f00:1::", "2001:db8::1"]) {
      dns.lookup = async () => [{ address, family: 6 }];
      assert.equal(await resolvePublicUrl("https://ipv6.example/"), null, address);
    }
    dns.lookup = async () => [{ address: "2606:4700:4700::1111", family: 6 }];
    assert.equal((await resolvePublicUrl("https://ipv6.example/"))?.hostname, "ipv6.example");
    assert.equal(await resolvePublicUrl("http://[::ffff:127.0.0.1]/"), null);
    assert.equal(await resolvePublicUrl("http://localhost./"), null);
  } finally {
    dns.lookup = lookup;
  }
});

test("a DNS answer changing to loopback cannot make a server connection", async () => {
  const lookup = dns.lookup;
  try {
    dns.lookup = async () => [{ address: "93.184.216.34", family: 4 }];
    assert.ok(await resolvePublicUrl("http://rebind.example:32123/"));
    dns.lookup = async () => [{ address: "127.0.0.1", family: 4 }];
    await assert.rejects(fetchPublicHttpUrl("http://rebind.example:32123/"), (error) =>
      /non-public address/.test(String(error.cause)));
  } finally {
    dns.lookup = lookup;
  }
});

test("public fetch rejects redirects to internal addresses and cancels redirect bodies", async () => {
  const originalFetch = undici.fetch;
  let calls = 0;
  let cancelled = false;
  try {
    undici.fetch = async () => {
      calls++;
      return new Response(new ReadableStream({ cancel() { cancelled = true; } }), {
        status: 302, headers: { location: "http://169.254.169.254/latest/meta-data" },
      });
    };
    assert.equal(await fetchPublicHttpUrl("https://redirect.example/"), null);
    assert.equal(calls, 1);
    assert.equal(cancelled, true);
  } finally {
    undici.fetch = originalFetch;
  }
});

test("public fetch limits redirect loops and honors caller cancellation", async () => {
  const originalFetch = undici.fetch;
  let calls = 0;
  try {
    undici.fetch = async (_url, init) => {
      init.signal.throwIfAborted();
      calls++;
      return new Response(null, { status: 302, headers: { location: "/loop" } });
    };
    assert.equal(await fetchPublicHttpUrl("https://redirect.example/"), null);
    assert.equal(calls, 4);
    await assert.rejects(fetchPublicHttpUrl("https://redirect.example/", { signal: AbortSignal.abort() }), { name: "AbortError" });
  } finally {
    undici.fetch = originalFetch;
  }
});

test("bounded resource reader accepts exact limit and rejects declared or streaming overflow", async () => {
  assert.equal((await readResponseBytes(new Response("1234"), 4)).toString(), "1234");
  await assert.rejects(readResponseBytes(new Response("12345", { headers: { "content-length": "5" } }), 4));
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]));
      controller.enqueue(new Uint8Array([4, 5, 6]));
    },
    cancel() { cancelled = true; },
  });
  await assert.rejects(readResponseBytes(new Response(body), 4));
  assert.equal(cancelled, true);
});

test("public fetch preserves same-origin credentials but strips them on cross-origin redirects", async () => {
  const originalFetch = undici.fetch;
  const received = [];
  try {
    undici.fetch = async (url, init) => {
      received.push({ url: url.href, auth: init.headers.get("authorization"), cookie: init.headers.get("cookie") });
      if (received.length === 1) return new Response(null, { status: 302, headers: { location: "/next" } });
      if (received.length === 2) return new Response(null, { status: 302, headers: { location: "https://other.example/final" } });
      return new Response("public image");
    };
    const response = await fetchPublicHttpUrl("https://source.example/start", {
      headers: { authorization: "Bearer private", cookie: "session=private" },
    });
    assert.equal(await response.text(), "public image");
    assert.deepEqual(received.map(({ auth, cookie }) => [auth, cookie]), [
      ["Bearer private", "session=private"], ["Bearer private", "session=private"], [null, null],
    ]);
    await assert.rejects(fetchPublicHttpUrl("https://source.example/", { method: "POST", body: "private" }));
    assert.equal(received.length, 3);
  } finally {
    undici.fetch = originalFetch;
  }
});
