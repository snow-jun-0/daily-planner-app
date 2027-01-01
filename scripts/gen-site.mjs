// 소개·개인정보처리방침·이용약관 웹페이지(GitHub Pages, docs/)를 앱 안 문구에서 만든다: node scripts/gen-site.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const contact = readFileSync('src/lib/contact.ts', 'utf8');
const value = (name) => contact.match(new RegExp(`${name} = '([^']+)'`))[1];
const vars = {
  OPERATOR_NAME: value('OPERATOR_NAME'),
  LEGAL_EFFECTIVE_DATE: value('LEGAL_EFFECTIVE_DATE'),
  contact: value('CONTACT_EMAIL'),
};

const src = readFileSync('src/app/legal.tsx', 'utf8').replace(/\r\n/g, '\n');
/** legal.tsx의 `const 이름: Doc = {...};` 를 그대로 읽는다 */
const doc = (name) => {
  const literal = src.match(new RegExp(`const ${name}: Doc = (\\{[\\s\\S]*?\\n\\});`))[1];
  return new Function(...Object.keys(vars), `return ${literal}`)(...Object.values(vars));
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) =>
  s
    .split('\n')
    .map((l) => (l.startsWith('· ') ? `<li>${esc(l.slice(2))}</li>` : `<p>${esc(l)}</p>`))
    .join('')
    .replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>');

const page = (title, desc, body) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="icon" href="icon.png">
<style>
:root{color-scheme:light dark;--bg:#fafafa;--ink:#111;--sub:#5c5c5c;--line:#e6e6e6;--link:#2f6fdb}
@media(prefers-color-scheme:dark){:root{--bg:#0e0f14;--ink:#f4f4f6;--sub:#a4a7ba;--line:#2e303d;--link:#7fb0ff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 system-ui,-apple-system,"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:720px;margin:0 auto;padding:40px 20px 72px}h1{font-size:28px;line-height:1.35;margin:0 0 8px}h2{font-size:18px;margin:36px 0 8px}
p{margin:8px 0}ul{margin:8px 0;padding-left:20px}li{margin:4px 0}a{color:var(--link)}.sub{color:var(--sub)}
nav{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:48px;padding-top:20px;border-top:1px solid var(--line)}
.icon{width:84px;height:84px;border-radius:22px;display:block;margin-bottom:20px}.shot{width:100%;height:auto;border-radius:16px;margin:28px 0 8px;border:1px solid var(--line)}
</style>
</head>
<body><main>
${body}
<nav><a href="./">데일리 플래너</a><a href="privacy.html">개인정보처리방침</a><a href="terms.html">이용약관</a><a href="mailto:${vars.contact}">문의하기</a></nav>
</main></body>
</html>
`;

const legal = (name) => {
  const d = doc(name);
  const sections = d.sections.map(([h, b]) => `<h2>${esc(h)}</h2>${text(b)}`).join('\n');
  return page(
    `${d.title} · 데일리 플래너`,
    `데일리 플래너 앱의 ${d.title}`,
    `<h1>${d.title}</h1>\n<p class="sub">데일리 플래너 · 시행일 ${vars.LEGAL_EFFECTIVE_DATE}</p>\n${text(d.intro)}\n${sections}`,
  );
};

const home = page(
  '데일리 플래너 — 하루를 색칠하는 나만의 시간표',
  '하루를 10분 칸으로 나눠 계획을 칠하고, 집중 타이머로 채우는 무료 플래너 앱',
  `<img class="icon" src="icon.png" alt="">
<h1>하루를 색칠하는<br>나만의 시간표</h1>
<p class="sub">데일리 플래너는 하루를 10분 칸으로 나눠 계획을 칠하고, 집중한 만큼 채워 가는 안드로이드 앱이에요. 광고와 결제 없이 모두 무료예요.</p>
<img class="shot" src="themes.png" alt="클린 화이트, 반투명, 다이어리, 다크 테마의 오늘 화면">
<h2>이런 걸 할 수 있어요</h2>
<ul>
<li>드래그로 계획을 칠하고, 타이머를 켜면 실제로 집중한 시간이 채워져요</li>
<li>수업·알바·운동처럼 매주 반복되는 일을 주간 시간표로 모아 봐요</li>
<li>할 일, 일정, 메모, D-Day, 통계와 연속 기록</li>
<li>앱 테마 4종과 홈 화면 위젯 12종</li>
</ul>
<h2>구글 계정은 이렇게 써요</h2>
<p>계정 없이 쓸 수 있어요. 자동 백업을 켤 때만 구글 계정을 연결하고, 기록을 이용자 본인의 Google Drive 안 앱 전용 공간에 저장해요. 앱은 자신이 만든 백업 파일에만 접근할 수 있고, 다른 드라이브 파일은 볼 수 없어요. 연결은 언제든 앱 설정에서 끊을 수 있어요.</p>`,
);

writeFileSync('docs/index.html', home);
writeFileSync('docs/privacy.html', legal('PRIVACY'));
writeFileSync('docs/terms.html', legal('TERMS'));
writeFileSync('docs/.nojekyll', '');
console.log('docs/index.html, privacy.html, terms.html');
