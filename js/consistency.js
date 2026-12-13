// Rules flag design questions, not logical contradictions. No genre is treated as a norm.
export const rules = [
  {
    id: 'tech-ahead',
    priority: true,
    pair: [1, 3],
    title: '시대보다 앞선 기술',
    when: (v) => v[1] <= 45 && v[3] - v[1] >= 40,
    why: '과거적 시대와 높은 기술력이 결합되어 있습니다. 시대 수치는 미학일 수도 있으므로 그 자체는 모순이 아닙니다.',
    question: '첨단 기술은 어디에서 왔으며, 누가 생산·유지할 수 있나요?',
    example: '고대 문명의 유산, 외계 기술, 마법 공학, 대체 역사',
  },
  {
    id: 'tech-behind',
    priority: false,
    pair: [1, 3],
    title: '미래 시대의 낮은 기술',
    when: (v) => v[1] >= 80 && v[1] - v[3] >= 40,
    why: '미래적 시간 배경과 낮은 기술 수준이 함께 나타납니다. 미래가 반드시 기술 발전을 뜻하지는 않습니다.',
    question: '기술 발전이 제한되거나 기존 기술을 잃은 이유가 있나요?',
    example: '문명 붕괴, 자원 고갈, 기술 금기, 발전 경로의 차이',
  },
  {
    id: 'space-tech',
    priority: true,
    pair: [2, 3, 0],
    title: '넓은 공간과 이동 수단',
    when: (v) => v[2] >= 75 && v[3] <= 35,
    why: '우주적 범위에 비해 기술 수준이 낮습니다. 여러 지역이 단순히 존재하는 것이라면 문제가 아닙니다.',
    question: '지역 간 이동·통신이 실제로 필요한가요? 필요하다면 어떤 수단이 이를 가능하게 하나요?',
    example: '차원문, 마법 이동, 고대 교통망, 서로 고립된 세계',
  },
  {
    id: 'economy-tech',
    priority: true,
    pair: [4, 3],
    title: '경제 규모와 생산·물류',
    when: (v) => v[4] >= 75 && v[3] <= 35,
    why: '복합적인 경제와 기초 기술이 공존합니다. 기술 수준만으로 경제의 복잡성을 결정할 수는 없습니다.',
    question: '광역 거래, 기록, 생산, 물류를 뒷받침하는 제도와 수단은 무엇인가요?',
    example: '상인 네트워크, 수공업, 마법 운송, 신용·회계 제도',
  },
  {
    id: 'tech-economy',
    priority: false,
    pair: [3, 4],
    title: '첨단 기술과 낮은 경제 수준',
    when: (v) => v[3] >= 80 && v[4] <= 30,
    why: '높은 기술과 자급 중심 경제가 함께 나타납니다.',
    question: '첨단 장비의 생산·수리·에너지 공급은 어떻게 유지되나요?',
    example: '외부 지원, 유물 재사용, 자동화 시설, 소수 집단의 기술 독점',
  },
  {
    id: 'space-politics',
    priority: false,
    pair: [2, 5, 3],
    title: '광역 세계의 중앙집권',
    when: (v) => v[2] >= 70 && v[5] >= 75 && v[3] <= 50,
    why: '넓은 세계에서 권력이 집중되어 있습니다. 세계 전체가 하나의 국가인지는 수치로 알 수 없습니다.',
    question: '권력이 광역적으로 적용된다면 명령 전달과 통치를 어떻게 유지하나요?',
    example: '지방 대리인, 마법 통신, 연방적 위임, 제한된 실제 통치 범위',
  },
  {
    id: 'religion-politics',
    priority: false,
    pair: [6, 5],
    title: '종교 권력과 정치 권력',
    when: (v) => v[6] >= 75 && v[5] >= 75,
    why: '종교 영향력과 권력 집중도가 모두 높습니다. 두 권력의 공존은 충분히 가능합니다.',
    question: '종교 조직과 국가 권력이 다른 결정을 내리면 어떤 권한이 우선하나요?',
    example: '신정 정치, 정교 분리, 왕권과 교권의 협약',
  },
  {
    id: 'fantasy-economy',
    priority: false,
    pair: [0, 4],
    title: '초자연적 능력과 경제',
    when: (v) => v[0] >= 75 && v[4] >= 65,
    why: '초자연적 법칙과 복합 경제가 공존합니다. 마법이 물질이나 생산을 바꾸는지는 별도 설정이 필요합니다.',
    question: '마법이 자원·노동·이동을 대체한다면 비용과 희소성은 어떻게 유지되나요?',
    example: '마력 비용, 제한적 사용자, 금기, 마법이 생산에 영향을 주지 않는 법칙',
  },
  {
    id: 'values-politics',
    priority: false,
    pair: [7, 5],
    title: '개인주의와 집중된 권력',
    when: (v) => v[7] <= 25 && v[5] >= 75,
    why: '개인주의적 가치와 집중된 정치 권력이 공존합니다. 개인주의는 곧 민주주의를 뜻하지 않습니다.',
    question: '개인의 선택권과 중앙 권력의 권한이 충돌할 때 사회는 어떻게 조정하나요?',
    example: '사적 자유 보장, 정치적 권리 제한, 사회 계약, 저항 문화',
  },
  {
    id: 'fantasy-tech',
    priority: false,
    pair: [0, 3],
    title: '마법과 첨단 기술의 관계',
    when: (v) => v[0] >= 75 && v[3] >= 75,
    why: '마법과 기술이 모두 높은 세계입니다. 둘은 상호 배타적이지 않습니다.',
    question: '마법과 기술은 결합하나요, 경쟁하나요, 아니면 서로 다른 영역에서 작동하나요?',
    example: '마법 공학, 별도 에너지원, 기술적 재현이 불가능한 마법',
  },
];

export function activeRules(vals) {
  return rules.filter((r) => r.when(vals)).sort((a, b) => Number(b.priority) - Number(a.priority));
}

export function reviewStatus(rule, explanation) {
  if (explanation?.trim()) return '설명 기록됨 · 검증 전';
  return rule.priority ? '우선 검토' : '설정 보완';
}
