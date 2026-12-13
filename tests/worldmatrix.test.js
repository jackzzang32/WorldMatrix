import test from 'node:test';
import assert from 'node:assert/strict';
import { axes, clamp, initialValues, level, presets } from '../js/parameters.js';
import { genres, themeDefs } from '../js/genres.js';
import { analyze, rankGenres, similarity } from '../js/analysis.js';
import { activeRules, rules } from '../js/consistency.js';
import { createProject, readProject } from '../js/project.js';

test('eight axes, integer input limits and five value bands', () => {
  assert.equal(axes.length, 8);
  assert.deepEqual([-1, 0, 1.5, 100, 101].map(clamp), [0, 0, 2, 100, 100]);
  for (const [i, axis] of axes.entries()) {
    assert.equal(axis.levels.length, 5);
    for (let v = 0; v <= 100; v++)
      assert.equal(level(i, v), axis.levels[v === 100 ? 4 : Math.floor(v / 20)]);
  }
});

test('all 30 numeric profiles are valid and give a perfect self-match', () => {
  assert.equal(genres.length, 30);
  assert.equal(themeDefs.length, 10);
  assert.equal(new Set([...genres, ...themeDefs].map((g) => g.name)).size, 40);
  for (const g of genres) {
    assert.equal(g.p.length, 8);
    assert.equal(g.w.length, 8);
    assert.ok(g.p.every((v) => v >= 0 && v <= 100));
    assert.ok(g.w.every((w) => w >= 0) && g.w.some((w) => w > 0));
    assert.equal(similarity(g.p, g), 100);
  }
});

test('weighted distance ignores zero weights and rankings use unrounded values', () => {
  assert.equal(similarity([4, 8, 100], { p: [0, 0, 0], w: [3, 1, 0] }), 100 - Math.sqrt(28));
  assert.deepEqual(
    rankGenres(initialValues)
      .slice(0, 5)
      .map((g) => [g.name, Math.round(g.s)]),
    [
      ['중세 판타지', 91],
      ['르네상스 판타지', 86],
      ['고대 판타지', 84],
      ['역사 판타지', 82],
      ['무협', 80],
    ],
  );
  for (const values of [
    initialValues,
    ...presets.map(([, p]) => p),
    Array(8).fill(0),
    Array(8).fill(100),
  ]) {
    const scores = rankGenres(values);
    assert.ok(scores.every(({ s }, i) => s >= 0 && s <= 100 && (i === 0 || scores[i - 1].s >= s)));
  }
});

test('theme conditions and tone affect the compound interpretation independently of scores', () => {
  const context = new Set(themeDefs.map((t) => t.id));
  const values = [35, 50, 50, 60, 50, 50, 50, 50];
  const all = analyze({ values, tone: 'none', context });
  assert.equal(all.themes.length, 10);
  const dark = analyze({ values, tone: 'dark', context: new Set() });
  assert.deepEqual(
    dark.themes.map((t) => t.id),
    ['dark'],
  );
  assert.equal(dark.traits.length, 9);
  assert.deepEqual(all.scores, dark.scores);
  const below = analyze({ values: [34, 50, 50, 59, 50, 50, 50, 50], tone: 'dark', context });
  assert.deepEqual(
    below.themes.map((t) => t.id),
    ['cosmic', 'gothic', 'folk', 'body', 'dystopia', 'utopia', 'alternate'],
  );
});

test('all ten checks have reasons and questions at their thresholds', () => {
  const cases = [
    ['tech-ahead', [50, 45, 50, 85, 50, 50, 50, 50], 3, 84],
    ['tech-behind', [50, 80, 50, 40, 50, 50, 50, 50], 3, 41],
    ['space-tech', [50, 50, 75, 35, 50, 50, 50, 50], 2, 74],
    ['economy-tech', [50, 50, 50, 35, 75, 50, 50, 50], 3, 36],
    ['tech-economy', [50, 50, 50, 80, 30, 50, 50, 50], 4, 31],
    ['space-politics', [50, 50, 70, 50, 50, 75, 50, 50], 2, 69],
    ['religion-politics', [50, 50, 50, 50, 50, 75, 75, 50], 6, 74],
    ['fantasy-economy', [75, 50, 50, 50, 65, 50, 50, 50], 4, 64],
    ['values-politics', [50, 50, 50, 50, 50, 75, 50, 25], 7, 26],
    ['fantasy-tech', [75, 50, 50, 75, 50, 50, 50, 50], 0, 74],
  ];
  assert.equal(rules.length, cases.length);
  assert.deepEqual(activeRules(initialValues), []);
  for (const [id, values, axis, outside] of cases) {
    const [match] = activeRules(values);
    assert.equal(match.id, id);
    assert.ok(match.why && match.question && match.example);
    values[axis] = outside;
    assert.deepEqual(activeRules(values), []);
  }
  const mixed = activeRules([90, 90, 90, 10, 90, 90, 90, 10]);
  assert.deepEqual(
    mixed.slice(0, 2).map((r) => r.id),
    ['space-tech', 'economy-tech'],
  );
  assert.ok(mixed.slice(2).every((r) => !r.priority));
});

const legacy = { version: 1, name: '고대의 문', values: initialValues, tone: 'heroic' };
const notes = { ...legacy, version: 2, explanations: { 'space-tech': '차원문' } };
const current = { ...notes, version: 3, context: ['epic', 'folk'] };

test('read V1/V2/V3 projects and save V3 without losing inactive notes', () => {
  assert.deepEqual(createProject(readProject(legacy)), {
    ...legacy,
    version: 3,
    context: [],
    explanations: {},
  });
  assert.deepEqual(createProject(readProject(notes)), { ...notes, version: 3, context: [] });
  assert.deepEqual(createProject(readProject(current)), current);
});

test('reject malformed projects before changing editor state', () => {
  for (const patch of [
    { version: 4 },
    { name: 42 },
    { values: [10] },
    { values: Array(8).fill(-1) },
    { values: Array(8).fill(101) },
    { values: Array(8).fill(NaN) },
    { values: Array(8).fill('50') },
    { tone: ['dark'] },
    { tone: 'toString' },
    { explanations: [] },
    { explanations: { unknown: 'a' } },
    { explanations: { 'tech-ahead': 'a'.repeat(2001) } },
    { context: ['unknown'] },
    { context: null },
  ])
    assert.throws(() => readProject({ ...current, ...patch }));
});

test('all numeric profiles suggest three distinct groups with six roles and reasons', () => {
  for (const genre of genres) {
    const { occupations } = analyze({ values: genre.p, tone: 'none', context: new Set() });
    assert.equal(occupations[0].basis, genre.name);
    assert.equal(occupations.length, 3);
    assert.equal(new Set(occupations.map((job) => job.name)).size, 3);
    assert.equal(new Set(occupations.flatMap((job) => job.roles)).size, 6);
    for (const job of occupations) {
      assert.ok(job.name && job.basis && job.reason);
      assert.equal(job.roles.length, 2);
      assert.ok(job.roles.every((role) => role.length > 0));
    }
  }
});

test('suggest jobs for every matching theme and respect existing theme thresholds', () => {
  const context = new Set(themeDefs.map((theme) => theme.id));
  const values = [35, 50, 50, 60, 50, 50, 50, 50];
  const { occupations } = analyze({ values, context, tone: 'dark' });
  assert.deepEqual(
    occupations.slice(2).map((job) => job.basis),
    themeDefs.map((theme) => theme.name),
  );
  assert.ok(occupations.every((job) => job.reason && job.roles.length === 2));
  const below = analyze({ values: [34, 50, 50, 59, 50, 50, 50, 50], context, tone: 'none' });
  assert.deepEqual(
    below.occupations.slice(2).map((job) => job.basis),
    below.themes.map((t) => t.name),
  );
});

test('jobs respond to the world within a genre without influencing rankings', () => {
  const world = { values: initialValues, tone: 'none', context: new Set() };
  const initial = analyze(world);
  assert.deepEqual(
    initial.occupations.map((job) => job.name),
    ['마법 공예', '차원 이동', '종교·순례'],
  );
  const local = analyze({ ...world, values: [62, 30, 40, 30, 40, 65, 65, 60] });
  assert.equal(local.scores[0].name, initial.scores[0].name);
  assert.equal(local.occupations[1].name, '수공업');
  const hopeful = analyze({ ...world, tone: 'hopeful' });
  assert.equal(hopeful.occupations[2].name, '재건·교육');
  assert.deepEqual(hopeful.scores, initial.scores);
  assert.equal(analyze({ ...world, tone: 'dark' }).occupations[2].name, '저주·정화');
});
