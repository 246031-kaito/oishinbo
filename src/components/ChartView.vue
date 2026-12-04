<!--
  C12 ChartView.vue — グラフの表示（内部設計書 Ver.1.12「C12」）
  Chart.js を使って、栄養管理のレーダーチャート・月ごとの推移、健康の変化のグラフを描く。色や文字の大きさはここでそろえる。

  使い方：
    <ChartView type="radar" :labels="['エネルギー', 'たんぱく質', …]" :datasets="[{ label: 'けんた', data: [95, 80, …] }]" />
    <ChartView type="line" :labels="['10月', '11月']" :datasets="[{ label: '体重', data: [52.1, 51.8] }]" />
  ・labels や datasets を変えると、自動で描き直す
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import Chart from 'chart.js/auto';

const props = defineProps({
  /** 'radar'（栄養の充足率）・'line'（推移）・'bar' */
  type: { type: String, default: 'line' },
  /** 横軸・各項目の名前 */
  labels: { type: Array, default: () => [] },
  /** [{ label: '名前', data: [数, …] }] */
  datasets: { type: Array, default: () => [] },
  /** 高さ（px） */
  height: { type: Number, default: 280 },
});

/** グラフの色（外部設計書の画面の色。順番に使う） */
const COLORS = ['#256c50', '#f08c3a', '#3b82c4', '#c2410c', '#7c3aed', '#0f766e'];

const canvas = ref(null);
let chart = null;

/** 0〜150% の目盛りで、80〜120% を薄い緑で塗る（radar） */
const targetBand = {
  id: 'targetBand',
  beforeDatasetsDraw(c) {
    if (c.config.type !== 'radar') return;
    const scale = c.scales.r;
    const { ctx } = c;
    const n = c.data.labels.length;
    ctx.save();
    ctx.beginPath();
    for (const r of [120, 80]) {
      for (let i = 0; i <= n; i++) {
        const p = scale.getPointPositionForValue(i % n, r);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
    }
    ctx.fillStyle = 'rgba(37, 108, 80, 0.12)';
    ctx.fill('evenodd');
    ctx.restore();
  },
};

function draw() {
  chart?.destroy(); // 前のグラフを消す
  const datasets = props.datasets.map((d, i) => ({
    borderColor: COLORS[i % COLORS.length],
    backgroundColor: props.type === 'radar' ? `${COLORS[i % COLORS.length]}33` : COLORS[i % COLORS.length],
    pointRadius: 3,
    ...d,
  }));
  const options = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: datasets.length > 1 } } };
  if (props.type === 'radar') options.scales = { r: { min: 0, max: 150, ticks: { stepSize: 50 } } };
  chart = new Chart(canvas.value, {
    type: props.type,
    data: { labels: props.labels, datasets },
    options,
    plugins: [targetBand],
  });
}

onMounted(draw);
watch(() => [props.type, props.labels, props.datasets], draw, { deep: true });
onBeforeUnmount(() => chart?.destroy());
</script>

<template>
  <div :style="{ position: 'relative', height: `${height}px` }">
    <canvas ref="canvas" />
  </div>
</template>
