import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const RUN = !!process.env.QCM_PG;
const psql = sql => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(r.stderr || 'psql'); return r.stdout.trim().split('\n').filter(Boolean).pop(); };
const as = (ip, sql) => JSON.parse(psql(`select set_config('request.headers', '{"cf-connecting-ip":"${ip}"}', false); set role anon; ${sql}`));
const hex = (p, n = 64) => p.repeat(n).slice(0, n), rid = () => Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const put = (ip, box, rev, len) => as(ip, `select qcm_sync_put('${box}', '${hex('a')}', ${rev}, repeat('x', ${len}));`);
const reset = () => psql("truncate qcm_sync, qcm_quota; update qcm_limits set sync_total = 300000000, ip_bytes = 100000000, ip_box = 20, ip_group = 10, ip_join = 80, day_group = 300;");
test('synchro : plafond total, refus de créer et de grossir, réduire reste permis', { skip: !RUN }, () => {
  reset(); psql('update qcm_limits set sync_total = 1000;'); const b = rid();
  assert.equal(put('1.1.1.1', b, 0, 600).ok, true);
  assert.throws(() => put('2.2.2.2', rid(), 0, 500), /server_full/);
  assert.throws(() => put('1.1.1.1', b, 1, 1001), /server_full/);
  assert.equal(put('1.1.1.1', b, 1, 1000).rev, 2); assert.equal(put('1.1.1.1', b, 2, 10).rev, 3);
  assert.equal(psql('select sum(size) from qcm_sync;'), '10');
});
test('synchro : 20 boîtes par jour et par connexion ; une boîte existante continue', { skip: !RUN }, () => {
  reset(); const first = rid(); put('3.3.3.3', first, 0, 5); for (let i = 1; i < 20; i++) put('3.3.3.3', rid(), 0, 5);
  assert.throws(() => put('3.3.3.3', rid(), 0, 5), /rate_limited/); assert.equal(put('3.3.3.3', first, 1, 9).ok, true); assert.equal(put('4.4.4.4', rid(), 0, 5).ok, true);
  assert.equal(psql("select count(*) from qcm_quota where who like '%3.3.3.3%';"), '0');
});
test('synchro : octets ajoutés par jour et par connexion', { skip: !RUN }, () => {
  reset(); psql('update qcm_limits set ip_bytes = 1000;'); put('5.5.5.5', rid(), 0, 900); assert.throws(() => put('5.5.5.5', rid(), 0, 200), /rate_limited/);
});
const mk = (ip, t) => as(ip, `select qcm_create_group('G', 'chef', '${t}');`), join = (ip, c, p, t) => as(ip, `select qcm_join_group('${c}', '${p}', '${t}');`);
test('groupes : 10 par jour et par connexion', { skip: !RUN }, () => {
  reset(); for (let i = 0; i < 10; i++) mk('6.6.6.6', rid()); assert.throws(() => mk('6.6.6.6', rid()), /rate_limited/); mk('7.7.7.7', rid());
});
test('droits : fonctions internes et tables inaccessibles', { skip: !RUN }, () => {
  for (const q of ["select _qcm_quota('box', 1);", 'select _qcm_room(1);', 'select * from qcm_limits;', 'select * from qcm_quota;']) assert.throws(() => psql('set role anon; ' + q), /permission denied/);
});
