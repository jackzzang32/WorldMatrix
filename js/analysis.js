import { axes, level, toneLabels } from './parameters.js';
import { recommendOccupations } from './occupations.js';
import { genres, themeDefs } from './genres.js';

// Match V0.4: compare unrounded scores. Ties retain the original profile order.
export function similarity(values, { p, w }) {
  const distanceSquared = p.reduce((sum, point, i) => sum + w[i] * (point - values[i]) ** 2, 0);
  const weight = w.reduce((sum, value) => sum + value, 0);
  return 100 - Math.sqrt(distanceSquared / weight);
}

export function rankGenres(values) {
  return genres
    .map((genre) => ({ ...genre, s: similarity(values, genre) }))
    .sort((a, b) => b.s - a.s);
}

export function explainMatch(values, genre) {
  const relevant = axes
    .map((axis, i) => ({
      name: axis.kr,
      difference: Math.abs(values[i] - genre.p[i]),
      weight: genre.w[i],
    }))
    .filter((item) => item.weight > 0);
  const near = relevant
    .slice()
    .sort((a, b) => a.difference - b.difference || b.weight - a.weight)
    .slice(0, 2);
  const far = relevant.sort((a, b) => b.difference * b.weight - a.difference * a.weight)[0];
  const describe = (item) => item.name + ' (' + item.difference + '점 차이)';
  return '가까운 요소: ' + near.map(describe).join(' · ') + ' | 주요 차이: ' + describe(far);
}

export function analyze({ values, tone, context }) {
  const scores = rankGenres(values);
  const themes = themeDefs.filter(
    ({ id, tone: matchingTone, minFantasy = 0, minTechnology = 0 }) =>
      values[0] >= minFantasy &&
      values[3] >= minTechnology &&
      (context.has(id) || (matchingTone && matchingTone === tone)),
  );
  const traits = values.map((value, i) => level(i, value));
  const title = [scores[0].name, ...themes.map((theme) => theme.name)].join(' + ');
  const detail = [traits[1], traits[5], traits[6], traits[7], toneLabels[tone]]
    .filter(Boolean)
    .join(' · ');
  if (toneLabels[tone]) traits.push(toneLabels[tone]);
  const occupations = recommendOccupations(values, tone, scores[0], themes);
  return {
    scores,
    themes,
    traits,
    title,
    detail,
    occupations,
    why: explainMatch(values, scores[0]),
  };
}
