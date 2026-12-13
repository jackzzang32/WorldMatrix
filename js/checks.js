import { axes } from './parameters.js';
import { activeRules, reviewStatus } from './consistency.js';
import { $, el } from './dom.js';

function checkCard(rule, state, onEdit) {
  const card = el('article', 'check');
  const heading = el('div', 'checktop');
  const tag = el('span', 'checktag');
  heading.append(el('strong', '', rule.title), tag);
  const label = el('label', '', '설정 설명 (선택 · 사용자가 직접 작성)');
  const input = el('textarea');
  input.id = 'reason-' + rule.id;
  label.htmlFor = input.id;
  input.maxLength = 2000;
  input.placeholder = '이 조합이 성립하는 세계관 내부의 이유를 기록하세요.';
  input.value = state.explanations[rule.id] || '';

  function updateStatus() {
    const recorded = !!input.value.trim();
    card.classList.toggle('priority', rule.priority && !recorded);
    card.classList.toggle('documented', recorded);
    tag.textContent = reviewStatus(rule, input.value);
  }
  input.addEventListener('input', () => {
    state.explanations[rule.id] = input.value;
    updateStatus();
    onEdit();
  });
  updateStatus();
  card.append(
    heading,
    el('div', 'pair', rule.pair.map((i) => axes[i].kr + ' ' + state.values[i]).join(' × ')),
    el('p', '', rule.why),
    el('p', 'question', '검토 질문: ' + rule.question),
    el('p', 'example', '설정 예시: ' + rule.example),
    label,
    input,
  );
  return card;
}

function updateCounts(active, explanations) {
  const open = active.filter((rule) => !explanations[rule.id]?.trim());
  const priority = open.filter((rule) => rule.priority).length;
  $('priorityCount').textContent = priority;
  $('contextCount').textContent = open.length - priority;
  $('documentedCount').textContent = active.length - open.length;
}

export function setupChecks(state) {
  let index = 0;
  function renderChecks() {
    const active = activeRules(state.values);
    index = Math.max(0, Math.min(index, active.length - 1));
    $('checknav').hidden = active.length < 2;
    $('checkPosition').textContent = active.length
      ? `검토 항목 ${index + 1} / ${active.length}`
      : '';
    $('prevCheck').disabled = index === 0;
    $('nextCheck').disabled = index >= active.length - 1;

    const refreshCounts = () => updateCounts(active, state.explanations);
    refreshCounts();
    $('checks').replaceChildren(
      active.length
        ? checkCard(active[index], state, refreshCounts)
        : el(
            'div',
            'empty-check',
            '현재 적용된 규칙에서 검토 신호가 없습니다. 모든 설정의 개연성이 검증된 것은 아닙니다.',
          ),
    );
  }
  $('prevCheck').onclick = () => {
    index--;
    renderChecks();
  };
  $('nextCheck').onclick = () => {
    index++;
    renderChecks();
  };
  return renderChecks;
}
