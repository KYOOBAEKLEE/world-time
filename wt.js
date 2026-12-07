// 세계시간·시차 계산 — 확인일 2026-12-08
// 브라우저 시간대 자료(tzdata)가 오래되면 틀리므로(예: 2026a는 밴쿠버·캘거리 영구 서머타임 미반영) 도시별 규칙을 직접 계산한다.
// 미국·캐나다: 3월 둘째 일요일 02:00 ~ 11월 첫째 일요일 02:00(현지), 15 U.S.C. §260a(2005 에너지정책법, 2007~)
// 유럽(EU·영국): 3월 마지막 일요일 ~ 10월 마지막 일요일, 01:00 UTC(EU 지침 2000/84/EC)
// 호주 동남부: 10월 첫째 일요일 02:00 ~ 4월 첫째 일요일 03:00(현지, 2008~) / 뉴질랜드: 9월 마지막 일요일 02:00 ~ 4월 첫째 일요일 03:00(2007~)
// 브리티시컬럼비아(밴쿠버) 2026-03-08부터 연중 UTC-7, 앨버타(캘거리·에드먼턴) 2026-03-08부터 연중 UTC-6(각 주정부 발표)
var H = 3600000;
// [이름, 나라·지역, 표준시 오프셋(분), 규칙, 영구 서머타임 전환 시각(UTC ms, 없으면 0), IANA(검증용)]
var CITIES = [
  ['서울', '대한민국', 540, '', 0, 'Asia/Seoul'],
  ['뉴욕·워싱턴', '미국 동부', -300, 'US', 0, 'America/New_York'],
  ['시카고·댈러스', '미국 중부', -360, 'US', 0, 'America/Chicago'],
  ['덴버', '미국 산악', -420, 'US', 0, 'America/Denver'],
  ['피닉스', '미국 애리조나', -420, '', 0, 'America/Phoenix'],
  ['LA·샌프란시스코·시애틀', '미국 서부', -480, 'US', 0, 'America/Los_Angeles'],
  ['앵커리지', '미국 알래스카', -540, 'US', 0, 'America/Anchorage'],
  ['호놀룰루', '미국 하와이', -600, '', 0, 'Pacific/Honolulu'],
  ['괌·사이판', '미국령', 600, '', 0, 'Pacific/Guam'],
  ['토론토·몬트리올', '캐나다 동부', -300, 'US', 0, 'America/Toronto'],
  ['밴쿠버', '캐나다 BC주', -480, 'US', Date.UTC(2026, 2, 8, 10), 'America/Vancouver'],
  ['캘거리·에드먼턴', '캐나다 앨버타주', -420, 'US', Date.UTC(2026, 2, 8, 9), 'America/Edmonton'],
  ['멕시코시티', '멕시코', -360, '', 0, 'America/Mexico_City'],
  ['상파울루', '브라질', -180, '', 0, 'America/Sao_Paulo'],
  ['런던', '영국', 0, 'EU', 0, 'Europe/London'],
  ['파리·베를린·로마', '중부 유럽', 60, 'EU', 0, 'Europe/Paris'],
  ['헬싱키·아테네', '동부 유럽', 120, 'EU', 0, 'Europe/Helsinki'],
  ['이스탄불', '튀르키예', 180, '', 0, 'Europe/Istanbul'],
  ['모스크바', '러시아', 180, '', 0, 'Europe/Moscow'],
  ['두바이', '아랍에미리트', 240, '', 0, 'Asia/Dubai'],
  ['타슈켄트', '우즈베키스탄', 300, '', 0, 'Asia/Tashkent'],
  ['뉴델리·뭄바이', '인도', 330, '', 0, 'Asia/Kolkata'],
  ['하노이·호찌민·다낭', '베트남', 420, '', 0, 'Asia/Ho_Chi_Minh'],
  ['방콕', '태국', 420, '', 0, 'Asia/Bangkok'],
  ['자카르타', '인도네시아 서부', 420, '', 0, 'Asia/Jakarta'],
  ['발리', '인도네시아 중부', 480, '', 0, 'Asia/Makassar'],
  ['베이징·상하이', '중국', 480, '', 0, 'Asia/Shanghai'],
  ['홍콩', '홍콩', 480, '', 0, 'Asia/Hong_Kong'],
  ['타이베이', '대만', 480, '', 0, 'Asia/Taipei'],
  ['싱가포르', '싱가포르', 480, '', 0, 'Asia/Singapore'],
  ['마닐라·세부', '필리핀', 480, '', 0, 'Asia/Manila'],
  ['울란바토르', '몽골', 480, '', 0, 'Asia/Ulaanbaatar'],
  ['퍼스', '호주 서부', 480, '', 0, 'Australia/Perth'],
  ['도쿄·오사카', '일본', 540, '', 0, 'Asia/Tokyo'],
  ['브리즈번', '호주 퀸즐랜드', 600, '', 0, 'Australia/Brisbane'],
  ['시드니·멜버른', '호주 동남부', 600, 'AU', 0, 'Australia/Sydney'],
  ['오클랜드', '뉴질랜드', 720, 'NZ', 0, 'Pacific/Auckland'],
  ['UTC (협정 세계시)', '기준시', 0, '', 0, 'UTC']
];
// y년 m월(0~11)의 n번째 일요일(n=-1이면 마지막) 날짜
function sunday(y, m, n) {
  if (n > 0) { var d1 = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + (7 - d1) % 7 + 7 * (n - 1); }
  var last = new Date(Date.UTC(y, m + 1, 0)), d = last.getUTCDate(); return d - last.getUTCDay();
}
// 그해 서머타임 [시작, 끝) UTC ms. 남반구는 시작이 끝보다 늦다.
function dstRange(rule, std, y) {
  var L = function (m, d, hLocal, off) { return Date.UTC(y, m, d, hLocal) - off * 60000; };
  if (rule === 'US') return [L(2, sunday(y, 2, 2), 2, std), L(10, sunday(y, 10, 1), 2, std + 60)];
  if (rule === 'EU') return [Date.UTC(y, 2, sunday(y, 2, -1), 1), Date.UTC(y, 9, sunday(y, 9, -1), 1)];
  if (rule === 'AU') return [L(9, sunday(y, 9, 1), 2, std), L(3, sunday(y, 3, 1), 3, std + 60)];
  if (rule === 'NZ') return [L(8, sunday(y, 8, -1), 2, std), L(3, sunday(y, 3, 1), 3, std + 60)];
  return null;
}
// 도시 c의 시각 t(UTC ms)에서 UTC 오프셋(분)
function offsetAt(c, t) {
  if (c[4] && t >= c[4]) return c[2] + 60;
  var r = dstRange(c[3], c[2], new Date(t).getUTCFullYear());
  if (!r) return c[2];
  var on = r[0] < r[1] ? t >= r[0] && t < r[1] : t >= r[0] || t < r[1];
  return c[2] + (on ? 60 : 0);
}
function isDst(c, t) { return offsetAt(c, t) > c[2]; }
// 도시 c의 현지 벽시계(연·월·일·시·분)를 UTC ms로. 겹치는 시각(서머타임 끝)은 앞의 것, 없는 시각(서머타임 시작)은 표준시로 읽어 1시간 뒤로 밀린다.
function localToUtc(c, y, mo, d, h, mi) {
  var w = Date.UTC(y, mo, d, h, mi), offs = [c[2] + 60, c[2]];
  for (var i = 0; i < 2; i++) { var t = w - offs[i] * 60000; if (offsetAt(c, t) === offs[i]) return t; }
  return w - c[2] * 60000;
}
// 오프셋으로 현지 시각 부품
function parts(c, t) { var x = new Date(t + offsetAt(c, t) * 60000); return { y: x.getUTCFullYear(), mo: x.getUTCMonth(), d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes(), wd: x.getUTCDay() }; }
// 서울 기준 시차(분, 음수면 서울보다 늦음)
function diffSeoul(c, t) { return offsetAt(c, t) - 540; }
function fmtDiff(min) {
  if (!min) return '서울과 같음';
  var a = Math.abs(min), s = Math.floor(a / 60) + '시간' + (a % 60 ? ' ' + a % 60 + '분' : '');
  return '서울보다 ' + s + (min < 0 ? ' 늦음' : ' 빠름');
}
function fmtOff(min) { var a = Math.abs(min); return 'UTC' + (min < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : ''); }

if (typeof module !== 'undefined') module.exports = { CITIES: CITIES, sunday: sunday, dstRange: dstRange, offsetAt: offsetAt, isDst: isDst, localToUtc: localToUtc, parts: parts, diffSeoul: diffSeoul, fmtDiff: fmtDiff, fmtOff: fmtOff };

if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert'), eq = a.strictEqual, C = function (n) { return CITIES.filter(function (c) { return c[0].indexOf(n) === 0; })[0]; };
  // 일요일 계산: 2026 미국 3/8~11/1, 2027 3/14~11/7, EU 2027 3/28~10/31, 호주 2026-10-04, 2027-04-04, 뉴질랜드 2026-09-27
  eq(sunday(2026, 2, 2), 8); eq(sunday(2026, 10, 1), 1); eq(sunday(2027, 2, 2), 14); eq(sunday(2027, 10, 1), 7);
  eq(sunday(2027, 2, -1), 28); eq(sunday(2027, 9, -1), 31); eq(sunday(2026, 9, 1), 4); eq(sunday(2027, 3, 1), 4); eq(sunday(2026, 8, -1), 27);
  // 뉴욕: 겨울 서울보다 14시간 늦음, 여름 13시간
  var NY = C('뉴욕'), LA = C('LA'), VAN = C('밴쿠버'), CAL = C('캘거리'), LON = C('런던'), SYD = C('시드니');
  eq(diffSeoul(NY, Date.UTC(2026, 11, 8)), -840); eq(diffSeoul(NY, Date.UTC(2027, 6, 1)), -780);
  eq(fmtDiff(-840), '서울보다 14시간 늦음'); eq(fmtDiff(-210), '서울보다 3시간 30분 늦음'); eq(fmtDiff(0), '서울과 같음'); eq(fmtOff(330), 'UTC+5:30');
  // 전환 경계(뉴욕 2027-03-14 02:00 EST = 07:00 UTC 직전·직후)
  eq(offsetAt(NY, Date.UTC(2027, 2, 14, 6, 59)), -300); eq(offsetAt(NY, Date.UTC(2027, 2, 14, 7)), -240);
  eq(offsetAt(NY, Date.UTC(2027, 10, 7, 5, 59)), -240); eq(offsetAt(NY, Date.UTC(2027, 10, 7, 6)), -300);
  // 밴쿠버·캘거리: 2026-11-01 이후에도 되돌리지 않음(BC·앨버타 영구 서머타임) → 2026-12 LA보다 1시간 빠름
  eq(offsetAt(VAN, Date.UTC(2026, 11, 8)), -420); eq(offsetAt(VAN, Date.UTC(2027, 0, 15)), -420); eq(offsetAt(VAN, Date.UTC(2025, 11, 8)), -480);
  eq(offsetAt(CAL, Date.UTC(2026, 11, 8)), -360); eq(offsetAt(CAL, Date.UTC(2025, 11, 8)), -420);
  eq(diffSeoul(VAN, Date.UTC(2026, 11, 8)), -960); eq(diffSeoul(LA, Date.UTC(2026, 11, 8)), -1020);
  // 런던 2027-03-28 01:00 UTC, 시드니 여름(1월) UTC+11·겨울(7월) UTC+10
  eq(offsetAt(LON, Date.UTC(2027, 2, 28, 0, 59)), 0); eq(offsetAt(LON, Date.UTC(2027, 2, 28, 1)), 60);
  eq(offsetAt(SYD, Date.UTC(2027, 0, 1)), 660); eq(offsetAt(SYD, Date.UTC(2027, 6, 1)), 600);
  // 현지 → UTC: 뉴욕 2026-12-08 09:00 = 서울 12-08 23:00
  var t = localToUtc(NY, 2026, 11, 8, 9, 0), s = parts(CITIES[0], t); eq(t, Date.UTC(2026, 11, 8, 14)); eq(s.d + ' ' + s.h, '8 23');
  // 서울 2027-07-01 10:00 → 뉴욕 6-30 21:00
  t = localToUtc(CITIES[0], 2027, 6, 1, 10, 0); var p = parts(NY, t); eq(p.d + ' ' + p.h, '30 21');
  // 왕복: 2026~2030 모든 도시, 약 6시간 간격 현지시각 → UTC → 같은 현지시각
  CITIES.forEach(function (c) {
    for (var u = Date.UTC(2026, 0, 1); u < Date.UTC(2031, 0, 1); u += 6 * H + 17 * 60000) {
      var q = parts(c, u), r = parts(c, localToUtc(c, q.y, q.mo, q.d, q.h, q.mi)); a.deepStrictEqual(r, q, c[0] + ' ' + new Date(u).toISOString());
    }
  });
  // 독립 대조: Node(ICU tzdata)와 2026~2030 매시간 비교. 밴쿠버·캘거리는 2026-03 이후 tzdata 2026a가 영구 서머타임 미반영이라 2026-03-08 이전만 비교.
  var fmts = {}, icu = function (tz, u) {
    var f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'longOffset' }));
    var m = /GMT(?:([+-])(\d\d):(\d\d))?/.exec(f.formatToParts(new Date(u)).find(function (x) { return x.type === 'timeZoneName'; }).value);
    return m[1] ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
  }, n = 0;
  CITIES.forEach(function (c) {
    var end = c[4] ? c[4] : Date.UTC(2031, 0, 1);
    for (var u = Date.UTC(2026, 0, 1); u < end; u += H) { eq(offsetAt(c, u), icu(c[5], u), c[0] + ' ' + new Date(u).toISOString()); n++; }
  });
  // 없는 시각: 뉴욕 2027-03-14 02:30 → 03:30 EDT(07:30 UTC) / 겹치는 시각: 2027-11-07 01:30 → 앞의 EDT(05:30 UTC)
  eq(localToUtc(NY, 2027, 2, 14, 2, 30), Date.UTC(2027, 2, 14, 7, 30)); eq(localToUtc(NY, 2027, 10, 7, 1, 30), Date.UTC(2027, 10, 7, 5, 30));
  // 본문 표: 한국과 시차(시간, 2027-01-15 겨울 / 2027-07-15 여름)
  var W = Date.UTC(2027, 0, 15), S = Date.UTC(2027, 6, 15), hr = function (n, t) { return diffSeoul(C(n), t) / 60; };
  [['뉴욕', -14, -13], ['시카고', -15, -14], ['덴버', -16, -15], ['피닉스', -16, -16], ['LA', -17, -16], ['앵커리지', -18, -17], ['호놀룰루', -19, -19], ['토론토', -14, -13], ['밴쿠버', -16, -16], ['캘거리', -15, -15],
   ['도쿄', 0, 0], ['베이징', -1, -1], ['퍼스', -1, -1], ['발리', -1, -1], ['하노이', -2, -2], ['방콕', -2, -2], ['뉴델리', -3.5, -3.5], ['두바이', -5, -5], ['모스크바', -6, -6], ['이스탄불', -6, -6],
   ['파리', -8, -7], ['런던', -9, -8], ['브리즈번', 1, 1], ['괌', 1, 1], ['시드니', 2, 1], ['오클랜드', 4, 3]].forEach(function (r) { eq(hr(r[0], W), r[1], r[0]); eq(hr(r[0], S), r[2], r[0]); });
  // 본문 예시: 서울 12-08 10:00 → 뉴욕 12-07 20:00
  p = parts(NY, localToUtc(CITIES[0], 2026, 11, 8, 10, 0)); eq(p.d + ' ' + p.h, '7 20');
  console.log('ok 세계시간 검증 통과 (ICU 대조 ' + n + '시점, tz ' + process.versions.tz + ')');
}
