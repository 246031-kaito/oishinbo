// K01 dateJst.js の単体テスト（npm test で動く）
// サーバー（UTC）でもブラウザ（日本）でも同じ答えになるかを見るため、
// 時刻は「日本時間で何時か」がはっきりする書き方（+09:00 付き）で作る。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayKey, monthKey, toJst, mealTypeByTime, isHoliday, addDays } from '../functions/shared/dateJst.js';

const at = (s) => new Date(s); // 例：at('2026-12-05T08:59:00+09:00')

test('todayKey：日本時間の日付になる（UTC ではまだ前の日の時間でも）', () => {
  assert.equal(todayKey(at('2026-12-05T00:30:00+09:00')), '2026-12-05'); // UTC では 12/4 15:30
  assert.equal(todayKey(at('2026-12-05T23:59:00+09:00')), '2026-12-05');
  assert.equal(todayKey(at('2027-01-01T00:00:00+09:00')), '2027-01-01');
  assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/); // 省略すると今日
});

test('toJst：getUTC〇〇 で読むと日本時間', () => {
  const j = toJst(at('2026-12-05T07:15:00+09:00'));
  assert.equal(j.getUTCHours(), 7);
  assert.equal(j.getUTCMinutes(), 15);
  assert.equal(j.getUTCDate(), 5);
});

test('monthKey：yyyy-MM を返す（月の初日・末日も）', () => {
  assert.equal(monthKey('2026-12-01'), '2026-12');
  assert.equal(monthKey('2026-01-31'), '2026-01');
  assert.throws(() => monthKey('2026/12/01'), TypeError);
});

test('mealTypeByTime：〜10時は朝食、〜15時は昼食、それ以降は夕食', () => {
  assert.equal(mealTypeByTime(at('2026-12-05T00:00:00+09:00')), 'breakfast');
  assert.equal(mealTypeByTime(at('2026-12-05T09:59:00+09:00')), 'breakfast');
  assert.equal(mealTypeByTime(at('2026-12-05T10:00:00+09:00')), 'lunch');
  assert.equal(mealTypeByTime(at('2026-12-05T14:59:00+09:00')), 'lunch');
  assert.equal(mealTypeByTime(at('2026-12-05T15:00:00+09:00')), 'dinner');
  assert.equal(mealTypeByTime(at('2026-12-05T23:59:00+09:00')), 'dinner');
});

test('isHoliday：土日は true', () => {
  assert.equal(isHoliday('2026-12-05'), true);  // 土曜
  assert.equal(isHoliday('2026-12-06'), true);  // 日曜
  assert.equal(isHoliday('2026-12-07'), false); // 月曜
});

test('isHoliday：公開データの祝日は true', () => {
  const holidays = ['2026-11-03', '2026-11-23'];
  assert.equal(isHoliday('2026-11-03', holidays), true);  // 火曜・文化の日
  assert.equal(isHoliday('2026-11-04', holidays), false);
});

test('isHoliday：長期休みの期間は true（初日と最終日も）', () => {
  const vacations = [{ from: '2026-12-24', to: '2027-01-07' }, { from: '2027-03-25', to: '2027-04-06' }];
  assert.equal(isHoliday('2026-12-23', [], vacations), false); // 前の日（水曜）
  assert.equal(isHoliday('2026-12-24', [], vacations), true);  // 初日
  assert.equal(isHoliday('2027-01-07', [], vacations), true);  // 最終日
  assert.equal(isHoliday('2027-01-08', [], vacations), false); // 次の日（金曜）
  assert.equal(isHoliday('2027-03-30', [], vacations), true);  // 2つ目の期間
});

test('isHoliday：祝日・長期休みが空や未設定でも動く', () => {
  assert.equal(isHoliday('2026-12-07', undefined, undefined), false);
  assert.equal(isHoliday('2026-12-07', null, null), false);
  assert.equal(isHoliday('2026-12-07', [], [{ from: '2026-12-01' }]), false); // to がないものは見ない
});

test('addDays：月末・年末・うるう年・マイナス', () => {
  assert.equal(addDays('2026-12-05', 1), '2026-12-06');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); // うるう年
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(addDays('2026-12-01', -1), '2026-11-30');
  assert.equal(addDays('2026-12-05', 0), '2026-12-05');
  assert.equal(addDays('2026-12-05', 30), '2027-01-04');
});
