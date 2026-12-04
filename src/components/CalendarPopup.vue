<!--
  C13 CalendarPopup.vue — カレンダー（日付・月の選択）（内部設計書 Ver.1.12「C13」）
  食事記録・栄養管理の日付の横の📅ボタンで開く。日ごとは1か月、月ごとは12か月を表示し、選んだ日（月）を親に返す。
  記録がある日に点、未入力がある日に赤い点を付ける。

  使い方：
    <CalendarPopup
      v-if="showCalendar"
      mode="day"                      ← 'day'（日を選ぶ）か 'month'（月を選ぶ）
      :value="date"                   ← 今の日付（yyyy-MM-dd）か月（yyyy-MM）
      :min="startDate"                ← 使い始めた日（これより前は選べない）
      :load-marks="loadMarks"         ← (yyyyMM) => ({ '2026-10-29': 'done' | 'missing' }) を返す関数（なくてもよい）
      @select="(v) => { date = v; showCalendar = false; }"
      @close="showCalendar = false"
    />
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { todayKey } from '@shared/dateJst.js';

const props = defineProps({
  mode: { type: String, default: 'day' },
  value: { type: String, default: '' },
  min: { type: String, default: '' },
  max: { type: String, default: '' },
  loadMarks: { type: Function, default: null },
});
const emit = defineEmits(['select', 'close']);

const today = todayKey();
const maxKey = computed(() => props.max || today);
/** 表示している月（yyyy-MM）・年（yyyy） */
const cursor = ref((props.value || today).slice(0, props.mode === 'day' ? 7 : 4));
const marks = ref({});
const root = ref(null);

const pad = (n) => String(n).padStart(2, '0');

/** 月曜はじまりの7列（前の月の分は空き） */
const days = computed(() => {
  const [y, m] = cursor.value.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 日曜
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const blanks = (first + 6) % 7;
  const list = Array.from({ length: blanks }, () => null);
  for (let d = 1; d <= count; d++) list.push(`${cursor.value}-${pad(d)}`);
  return list;
});

/** 12か月（3列×4行） */
const months = computed(() => Array.from({ length: 12 }, (_, i) => `${cursor.value}-${pad(i + 1)}`));

const title = computed(() => {
  if (props.mode !== 'day') return `${cursor.value}年`;
  const [y, m] = cursor.value.split('-');
  return `${y}年${Number(m)}月`;
});

function disabled(key) {
  const cmpMin = props.min ? props.min.slice(0, key.length) : '';
  return (cmpMin && key < cmpMin) || key > maxKey.value.slice(0, key.length);
}

/** ‹ ›（前後の月・年） */
function move(step) {
  if (props.mode === 'day') {
    const [y, m] = cursor.value.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + step, 1));
    cursor.value = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
  } else {
    cursor.value = String(Number(cursor.value) + step);
  }
}

function goToday() {
  cursor.value = today.slice(0, props.mode === 'day' ? 7 : 4);
}

function select(key) {
  if (disabled(key)) return;
  emit('select', key);
}

// 点を付ける日を読む（月が変わるたび）
watch(cursor, async (value) => {
  marks.value = {};
  if (props.loadMarks) marks.value = (await props.loadMarks(value)) ?? {};
}, { immediate: true });

// 外側のクリック・Esc キーで閉じる
function onDocClick(e) {
  if (root.value && !root.value.contains(e.target)) emit('close');
}
function onKey(e) {
  if (e.key === 'Escape') emit('close');
}
onMounted(() => {
  setTimeout(() => document.addEventListener('click', onDocClick));
  document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
});
</script>

<template>
  <div ref="root" class="calendar card stack-sm" role="dialog" aria-label="日付を選ぶ">
    <div class="row-between">
      <button type="button" class="btn btn-ghost btn-sm" aria-label="前" @click="move(-1)">‹</button>
      <strong>{{ title }}</strong>
      <button type="button" class="btn btn-ghost btn-sm" aria-label="次" @click="move(1)">›</button>
    </div>
    <div v-if="mode === 'day'" class="calendar__grid">
      <span v-for="w in ['月', '火', '水', '木', '金', '土', '日']" :key="w" class="calendar__week">{{ w }}</span>
      <template v-for="(key, i) in days" :key="i">
        <span v-if="!key" />
        <button
          v-else
          type="button"
          :class="['calendar__day', { 'is-today': key === today, 'is-selected': key === value, [`has-${marks[key]}`]: marks[key] }]"
          :disabled="disabled(key)"
          @click="select(key)"
        >
          {{ Number(key.slice(8)) }}
        </button>
      </template>
    </div>
    <div v-else class="calendar__grid calendar__grid--month">
      <button
        v-for="key in months"
        :key="key"
        type="button"
        :class="['calendar__day', { 'is-selected': key === value, [`has-${marks[key]}`]: marks[key] }]"
        :disabled="disabled(key)"
        @click="select(key)"
      >
        {{ Number(key.slice(5)) }}月
      </button>
    </div>
    <button type="button" class="btn btn-link btn-sm" @click="goToday">今日</button>
  </div>
</template>
