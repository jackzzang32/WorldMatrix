import { $, el } from './dom.js';
import { initialValues } from './parameters.js';
import { analyze } from './analysis.js';
import { setupControls } from './controls.js';
import { setupChecks } from './checks.js';
import { renderResults, showAll } from './results.js';
import { report } from './report.js';
import { createProject, readProject, storageKey } from './project.js';

const state = {
  values: initialValues.slice(),
  context: new Set(),
  explanations: {},
};
let analysis;
let timer;
const syncControls = setupControls(state, render);
const renderChecks = setupChecks(state);

function render() {
  syncControls();
  analysis = analyze({ ...state, tone: $('tone').value });
  renderResults(state.values, analysis);
  renderChecks();
}

function data() {
  return createProject({ ...state, name: $('project').value, tone: $('tone').value });
}

function restore(raw) {
  const { name, tone, ...project } = readProject(raw);
  Object.assign(state, project);
  $('project').value = name;
  $('tone').value = tone;
  render();
}

$('tone').addEventListener('change', render);
$('toggle').onclick = () => showAll(analysis);
$('reset').onclick = () => {
  if (
    !Object.values(state.explanations).some((v) => v.trim()) ||
    confirm('기록한 설정 설명도 초기화할까요? 취소하면 설명은 유지됩니다.')
  )
    state.explanations = {};
  state.values = initialValues.map(() => 50);
  $('tone').value = 'none';
  state.context.clear();
  render();
  notify('수치를 50으로 초기화했습니다.');
};

function notify(msg) {
  $('status').textContent = msg;
  $('status').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('status').hidden = true), 2800);
}
document
  .querySelectorAll('[data-dialog]')
  .forEach((b) => (b.onclick = () => $(b.dataset.dialog).showModal()));
document
  .querySelectorAll('[data-close]')
  .forEach((b) => (b.onclick = () => b.closest('dialog').close()));
$('save').onclick = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data()));
    notify('현재 브라우저에 저장했습니다.');
  } catch (e) {
    notify('브라우저 저장이 제한되어 있습니다. JSON으로 내보내세요.');
  }
};
$('load').onclick = () => {
  try {
    let raw = localStorage.getItem(storageKey);
    if (!raw) return notify('저장된 프로젝트가 없습니다.');
    restore(JSON.parse(raw));
    notify('저장된 프로젝트를 불러왔습니다.');
  } catch (e) {
    notify('불러오기 실패: ' + e.message);
  }
};
$('export').onclick = () => {
  let d = data(),
    url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })),
    a = el('a');
  a.href = url;
  a.download = (d.name.replace(/[\\/:*?"<>|]/g, '_') || 'worldmatrix') + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('JSON 파일 내보내기 요청 완료');
};
$('import').onclick = () => $('file').click();
$('file').onchange = async () => {
  try {
    let f = $('file').files[0];
    if (f) {
      if (f.size > 1000000) throw Error('파일이 너무 큽니다.');
      restore(JSON.parse(await f.text()));
      notify('프로젝트를 가져왔습니다.');
    }
  } catch (e) {
    notify('가져오기 실패: ' + e.message);
  } finally {
    $('file').value = '';
  }
};
$('copy').onclick = async () => {
  const text = report(data(), analysis);
  try {
    await navigator.clipboard.writeText(text);
    notify('분석 결과를 복사했습니다.');
  } catch (e) {
    let ta = el('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = document.execCommand('copy');
    ta.remove();
    notify(ok ? '분석 결과를 복사했습니다.' : '복사할 수 없습니다. JSON 내보내기를 이용하세요.');
  }
};
render();
