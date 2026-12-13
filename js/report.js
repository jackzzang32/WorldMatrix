import { axes, level, toneLabels } from './parameters.js';
import { contextLabels } from './genres.js';
import { activeRules, reviewStatus } from './consistency.js';

export function report(
  { name, values, tone, context, explanations },
  { scores, title, detail, occupations },
) {
  const checks = activeRules(values).map((rule) => {
    const explanation = explanations[rule.id]?.trim();
    return [
      `${rule.title} / ${reviewStatus(rule, explanation)}`,
      `질문: ${rule.question}`,
      `설명: ${explanation || '미기록'}`,
    ].join('\n');
  });
  return [
    name,
    ...axes.map((axis, i) => `${axis.kr} ${values[i]}/100 (${level(i, values[i])})`),
    `분위기: ${toneLabels[tone] || '미지정'}`,
    '',
    `복합 세계관: ${title} | ${detail}`,
    `세부 장르 단서: ${context.map((id) => contextLabels[id]).join(' · ') || '미지정'}`,
    '',
    '장르 유사도 (참고용)',
    ...scores.map((genre) => `${genre.name} ${Math.round(genre.s)}%`),
    '',
    '개연성 검토 (규칙 기반, 모순 확정 아님)',
    checks.join('\n\n') || '현재 규칙에서 검토 신호 없음',
    '',
    '추천 직업군',
    ...occupations.map(({ name, roles, reason }) => `${name}: ${roles.join(' · ')} — ${reason}`),
  ].join('\n');
}
