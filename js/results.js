import { $, el } from './dom.js';
import { themeDefs } from './genres.js';
import { draw } from './radar.js';

function rankRow(genre, index) {
  const row = el('div', 'rank');
  const middle = el('div');
  const name = el('div', 'rankname');
  name.append(el('strong', '', genre.name), el('span', '', genre.en));
  const track = el('div', 'track');
  const fill = el('div', 'fill');
  fill.style.width = genre.s + '%';
  track.append(fill);
  middle.append(name, track);
  row.append(
    el('div', 'rankno', String(index + 1).padStart(2, '0')),
    middle,
    el('div', 'rankscore', Math.round(genre.s) + '%'),
  );
  return row;
}

export function showAll({ scores, themes }) {
  $('allRanks').replaceChildren(...scores.map(rankRow));
  $('allThemes').replaceChildren(
    ...themeDefs.map((theme) =>
      el(
        'div',
        'themeRow',
        theme.name +
          ' — ' +
          (themes.includes(theme) ? '해당 후보' : '단서 부족 또는 조건 미충족') +
          ' · ' +
          theme.desc,
      ),
    ),
  );
  $('rankDialog').showModal();
}

export function renderResults(values, { scores, traits, title, detail, why }) {
  const best = scores[0];
  $('best').textContent = best.name;
  $('bestEn').textContent = best.en;
  $('bestScore').textContent = Math.round(best.s) + '%';
  $('bestDesc').textContent = best.desc;
  $('why').textContent = why;
  draw($('radar'), values, best);
  $('ranks').replaceChildren(...scores.slice(0, 5).map(rankRow));
  $('rankNote').textContent =
    '수치 ' +
    scores.length +
    '종 · 주제 ' +
    themeDefs.length +
    '종 · 확률 아님 | ' +
    (best.s - scores[1].s < 3 ? '상위 후보 간 차이 작음' : '점수는 참고용 후보');
  $('compoundTitle').textContent = $('compoundTitle').title = title;
  $('compoundDetail').textContent = $('compoundDetail').title = detail;
  $('chips').replaceChildren(...traits.map((trait) => el('span', 'chip', trait)));
}
