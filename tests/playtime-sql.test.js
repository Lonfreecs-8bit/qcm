// Tests du SQL du temps de jeu (supabase/schema.sql, section v8) sur une vraie base PostgreSQL. Ignorés si QCM_PG n'est pas défini.
// Lancer : QCM_PG=1 PGHOST=/tmp PGPORT=5544 PGUSER=postgres PGDATABASE=qcm node --test tests/playtime-sql.test.js (après avoir chargé le schéma).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const RUN = !!process.env.QCM_PG;
const psql = sql => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr || 'psql'); return r.stdout.trim().split('\n').filter(Boolean); };
const one = sql => JSON.parse(psql(sql).pop());

test('temps de jeu : envoi validé, mesure > estimation, jamais en baisse, partage', { skip: !RUN }, () => {
  const ta = 'pta' + Date.now().toString(16).padEnd(20, '0'), tb = 'ptb' + Date.now().toString(16).padEnd(20, '0');
  const g = one(`select qcm_create_group('PT', 'alice', '${ta}');`);
  one(`select qcm_join_group('${g.code}', 'bob', '${tb}');`);
  const today = psql(`select to_char(now() at time zone 'UTC', 'YYYYMMDD');`)[0];
  const r = one(`set role anon; select qcm_push_playtime('${ta}', '[{"d":"ipad","k":${today},"ms":1800000},{"d":"est","k":${today},"ms":9000000},{"d":"est","k":20250115,"ms":3600000},
    {"d":"ipad","k":20250231,"ms":1},{"d":"IPAD","k":20250210,"ms":1},{"d":"ipad","k":"abc","ms":1},{"d":"ipad","k":20991231,"ms":1},{"d":"ipad","k":20250210,"ms":99999999},null]'::jsonb);`);
  assert.equal(r.received, 9); assert.equal(r.new, 3);
  one(`set role anon; select qcm_push_playtime('${ta}', '[{"d":"ipad","k":${today},"ms":5},{"d":"mac","k":${today},"ms":700000},{"d":"mac","k":${today},"ms":600000}]'::jsonb);`);
  one(`set role anon; select qcm_push_playtime('${tb}', '[]'::jsonb, false);`);
  const va = one(`set role anon; select qcm_group_playtime('${ta}', 0);`), vb = one(`set role anon; select qcm_group_playtime('${tb}', 0);`);
  const a = va.members.find(m => m.pseudo === 'alice'), bSeenByA = va.members.find(m => m.pseudo === 'bob'), bSelf = vb.members.find(m => m.pseudo === 'bob');
  assert.equal(a.today, 2500000); assert.equal(a.total, 2500000 + 3600000);
  assert.equal(bSeenByA.total, null); assert.equal(bSeenByA.shared, false); assert.equal(bSelf.total, 0);
  assert.equal(va.group.today, 2500000);
  one(`set role anon; select qcm_clear_events('${ta}');`);
  assert.equal(one(`set role anon; select qcm_group_playtime('${ta}', 0);`).members.find(m => m.pseudo === 'alice').total, 0);
  assert.throws(() => psql('set role anon; select count(*) from qcm_playtime;'));
  one(`set role anon; select qcm_leave_group('${ta}');`); one(`set role anon; select qcm_leave_group('${tb}');`);
});
