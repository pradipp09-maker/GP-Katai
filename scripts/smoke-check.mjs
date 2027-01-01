const base = process.env.CHECK_URL || 'http://127.0.0.1:3000';

let failed = 0;

function report(ok, label, detail) {
  const tag = ok ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${label}: ${detail}`);
  if (!ok) failed += 1;
}

try {
  // 1. Health endpoint
  const hRes = await fetch(`${base}/api/health`);
  const health = await hRes.json().catch(() => ({}));
  report(hRes.ok && health.dbOk === true, 'GET /api/health', `${hRes.status} (${health.mode || 'unknown'})`);

  // 2. Public portal payload
  const pRes = await fetch(`${base}/api/portal`);
  const portal = await pRes.json().catch(() => ({}));
  const d = portal.data || {};
  report(
    pRes.ok && Array.isArray(d.gallery) && Array.isArray(d.works),
    'GET /api/portal',
    `${pRes.status} (gallery: ${d.gallery?.length ?? 0}, works: ${d.works?.length ?? 0}, wards: ${d.wards?.length ?? 0}, notices: ${d.notices?.length ?? 0})`
  );

  // 3. Unknown API returns JSON 404
  const nfRes = await fetch(`${base}/api/does-not-exist`);
  const nfType = nfRes.headers.get('content-type') || '';
  report(nfRes.status === 404 && nfType.includes('application/json'), 'GET /api/does-not-exist', `${nfRes.status} JSON`);

  // 4. Protected admin routes must reject unauthenticated calls
  for (const [method, route] of [
    ['GET', '/api/admin/overview'],
    ['GET', '/api/admin/export-data'],
    ['POST', '/api/admin/upload'],
  ]) {
    const res = await fetch(`${base}${route}`, {
      method,
      headers: method === 'POST' ? { 'Content-Type': 'application/json' } : {},
      body: method === 'POST' ? '{}' : undefined,
    });
    report(res.status === 401, `${method} ${route} (unauth)`, `${res.status}`);
  }
} catch (err) {
  console.error('[FAIL] Unable to reach server at', base, err instanceof Error ? err.message : err);
  process.exit(1);
}

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll live smoke checks passed.');
