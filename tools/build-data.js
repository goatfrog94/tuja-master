// 교과서 데이터팩(JSON) → data.js 변환기
// 사용법:  node game/build0/tools/build-data.js  [원본 JSON 경로]
// 결과:    game/build0/data.js  (window.TEXTBOOK_DATA = {...})
// index.html을 파일 더블클릭(file://)으로 열 수 있게 하려고 JSON을 스크립트로 바꿔 둔다.
'use strict';
const fs = require('fs');
const path = require('path');

const src = process.argv[2] || path.join(__dirname, '..', '..', '..', '16_데이터팩', 'textbook_mini_datapack.json');
const out = path.join(__dirname, '..', 'classic', 'data.js'); // 예전 Build 0 화면용 (새 화면은 game/build1)

const d = JSON.parse(fs.readFileSync(src, 'utf8'));
const problems = [];
const need = (cond, msg) => { if (!cond) problems.push(msg); };

// 간단 검사: 개수·범위
const months = d.macro && d.macro.months || [];
need(months.length === 36, `거시 월 개수 ${months.length} (36개여야 함)`);
need(months[0] && months[0].m === -11 && months[months.length - 1].m === 24, '거시 월 범위가 -11~24가 아님');
need(Array.isArray(d.companies) && d.companies.length === 4, '기업 수가 4개가 아님');
for (const c of d.companies || []) {
  need(c.quarters.length === 20, `${c.name}: 분기 ${c.quarters.length}개 (20개여야 함)`);
  need(c.monthly.length === 36, `${c.name}: 월 ${c.monthly.length}개 (36개여야 함)`);
  c.quarters.forEach((q, i) => need(q.q === -11 + i, `${c.name}: 분기 번호 순서 이상 (${q.q})`));
  c.monthly.forEach((x, i) => need(x.m === -11 + i, `${c.name}: 월 번호 순서 이상 (${x.m})`));
  for (const e of c.events) need(e.m >= 1 && e.m <= 24, `${c.name}: 사건 월 ${e.m} 범위 밖`);
  for (const h of c.hiddenContradictions) {
    for (const q of h.quarters) {
      const Q = c.quarters.find(x => x.q === q);
      need(Q, `${c.name}: 모순 분기 ${q} 없음`);
      if (Q && h.metric === 'operatingCashFlow') need(Q.netIncome > 0 && Q.operatingCashFlow < 0, `${c.name}: q${q} 순이익>0·현금<0 패턴 아님`);
    }
  }
}

if (problems.length) {
  console.warn('⚠ 데이터 점검에서 발견된 문제:');
  problems.forEach(p => console.warn('  - ' + p));
} else {
  console.log('데이터 점검 통과 (거시 36개월, 4개 기업 × 20분기 × 36개월)');
}

// 화면에 쓰지 않는 내부용 메모는 빼고 내보냄 (웹에 공개되므로)
for (const c of d.companies || []) delete c.referenceNote;

const banner =`// 자동 생성 파일입니다. 직접 고치지 말고 tools/build-data.js 를 다시 실행하세요.\n// 원본: ${path.basename(src)} · 생성: ${new Date().toISOString()}\n`;
fs.writeFileSync(out, banner + 'window.TEXTBOOK_DATA = ' + JSON.stringify(d, null, 1) + ';\n', 'utf8');
console.log('저장 완료: ' + out);
