import { axes, clamp, level, presets } from './parameters.js';
import { themeDefs } from './genres.js';
import { $, el } from './dom.js';

export function setupControls(state, render) {
  const ranges = [],
    nums = [],
    meanings = [];
  for (const theme of themeDefs) {
    const label = el('label', 'contextoption'),
      input = el('input');
    input.type = 'checkbox';
    input.value = theme.id;
    input.addEventListener('change', () => {
      if (input.checked) state.context.add(theme.id);
      else state.context.delete(theme.id);
      render();
    });
    label.append(input, el('span', '', theme.clue));
    $('contextOptions').append(label);
  }
  axes.forEach((axis, i) => {
    const row = el('div', 'axis'),
      top = el('div', 'axisTop'),
      label = el('label');
    label.htmlFor = 'range' + i;
    label.append(el('strong', '', axis.kr));
    top.append(label, el('span', 'en', axis.en));
    const field = el('div', 'num'),
      number = el('input');
    number.type = 'number';
    number.min = 0;
    number.max = 100;
    number.step = 1;
    number.setAttribute('aria-label', axis.kr + ' 수치');
    field.append(number, el('span', '', '/ 100'));
    top.append(field);
    const slider = el('input');
    slider.type = 'range';
    slider.id = 'range' + i;
    slider.min = 0;
    slider.max = 100;
    slider.step = 1;
    slider.setAttribute('aria-label', axis.kr);
    const ends = el('div', 'ends');
    ends.append(el('span', '', axis.lo), el('span', '', axis.hi));
    const meaning = el('div', 'meaning');
    row.append(top, slider, ends, meaning);
    $('axes').append(row);
    ranges.push(slider);
    nums.push(number);
    meanings.push(meaning);
    slider.addEventListener('input', () => {
      state.values[i] = +slider.value;
      render();
    });
    number.addEventListener('input', () => {
      if (number.value !== '' && Number.isFinite(+number.value)) {
        state.values[i] = clamp(+number.value);
        render();
      }
    });
    number.addEventListener('blur', () => {
      number.value = state.values[i];
    });
  });
  presets.forEach(([name, values]) => {
    const button = el('button', '', name);
    button.addEventListener('click', () => {
      state.values = values.slice();
      $('tone').value = 'none';
      state.context.clear();
      render();
    });
    $('presets').append(button);
  });
  function syncContext() {
    document
      .querySelectorAll('#contextOptions input')
      .forEach((input) => (input.checked = state.context.has(input.value)));
    $('contextButton').textContent = '세부 장르 단서 ' + state.context.size + '개 ↗';
  }
  return function syncControls() {
    syncContext();
    ranges.forEach((slider, i) => {
      slider.value = state.values[i];
      slider.style.setProperty('--pct', state.values[i] + '%');
      nums[i].value = state.values[i];
      meanings[i].textContent = level(i, state.values[i]);
    });
    Array.from($('presets').children).forEach((button, i) =>
      button.classList.toggle(
        'active',
        presets[i][1].every((v, j) => v === state.values[j]),
      ),
    );
  };
}
