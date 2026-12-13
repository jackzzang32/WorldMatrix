import { axes, clamp, toneLabels } from './parameters.js';
import { rules } from './consistency.js';
import { themeDefs } from './genres.js';

export const storageKey = 'worldmatrix-v1';

export function createProject({ name, values, tone, context, explanations }) {
  return {
    version: 3,
    context: [...context],
    explanations: { ...explanations },
    name: name.trim() || '나의 세계관',
    values: values.slice(),
    tone,
  };
}

function validate(d) {
  if (
    !d ||
    ![1, 2, 3].includes(d.version) ||
    typeof d.name !== 'string' ||
    !Array.isArray(d.values) ||
    d.values.length !== axes.length ||
    !d.values.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100) ||
    typeof d.tone !== 'string' ||
    !Object.hasOwn(toneLabels, d.tone)
  )
    throw Error('지원하지 않는 세계관 파일 형식입니다.');
  if (
    d.version >= 2 &&
    (!d.explanations ||
      typeof d.explanations !== 'object' ||
      Array.isArray(d.explanations) ||
      Object.entries(d.explanations).some(
        ([k, v]) => !rules.some((r) => r.id === k) || typeof v !== 'string' || v.length > 2000,
      ))
  )
    throw Error('설정 설명 데이터가 올바르지 않습니다.');
  if (
    d.version === 3 &&
    (!Array.isArray(d.context) ||
      d.context.some((k) => typeof k !== 'string' || !themeDefs.some((t) => t.id === k)))
  )
    throw Error('세부 장르 단서가 올바르지 않습니다.');
  return d;
}

export function readProject(d) {
  validate(d);
  return {
    name: d.name.slice(0, 100),
    values: d.values.map(clamp),
    tone: d.tone,
    context: new Set(d.version === 3 ? d.context : []),
    explanations: d.version >= 2 ? { ...d.explanations } : {},
  };
}
