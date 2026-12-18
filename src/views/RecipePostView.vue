<!--
  P18 RecipePostView.vue — レシピ投稿
  外部設計書 Ver.1.1「11_レシピ投稿画面設計書」（画面ID：RECIPE_POST）・URL：#/recipe-post
  内部設計書 Ver.1.12「P18」
  呼ぶ API：F07 saveRecipe.js
-->
<script setup>
import { ref, reactive, watch, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';
import Validator from '@/services/validator.js';
import PublicData from '@/services/publicData.js';
import { resizeImage, checkImage } from '@/services/imageResize.js';
import FormField from '@/components/FormField.vue';
import { db, storage, auth } from '@/services/firebaseClient.js';
import {
  doc,
  collection,
  query,
  where,
  orderBy,
  getDoc,
  getDocs,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytes,
  deleteObject,
} from 'firebase/storage';

// ---- F07 saveRecipe.js / gram.json に合わせた値
const GENRES = [
  { value: 'japanese', label: '和食' },
  { value: 'western', label: '洋食' },
  { value: 'chinese', label: '中華' },
  { value: 'other', label: 'その他' },
];
const CATEGORIES = [
  { value: 'staple', label: '主食' },
  { value: 'main', label: '主菜' },
  { value: 'side', label: '副菜' },
  { value: 'soup', label: '汁物' },
  { value: 'other', label: 'その他' },
];
const VISIBILITIES = [
  { value: 'public', label: '全体に公開' },
  { value: 'household', label: '世帯内のみ' },
];
const UNITS = [
  'g', 'kg', 'ml', 'cc', '大さじ', '小さじ', 'カップ',
  '個', '本', '枚', '丁', 'パック', '束', '株', '房', '袋', '杯', '玉', '切れ', '皿分', 'かけ', 'cm',
  '少々', 'ひとつまみ', '適量',
];

const TIME_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];
const SERVINGS_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MAX_INGREDIENTS = 30;
const MAX_STEPS = 20;

const {
  message,
  messageType,
  errors,
  busy,
  showError,
  toast,
  clearMessage,
  setErrors,
  confirm,
  submit,
  go,
  params,
} = usePage();

// ---- 画面の状態
const form = reactive({
  titleField: '',
  timeSelect: 30,
  servingsSelect: 4,
  descriptionField: '',
  genre: '',
  category: '',
  makeAheadCheck: false,
  visibilitySeg: 'public',
});

const dirty = ref(false);
const initialized = ref(false);

/** 料理の写真 { path, file, preview } */
const mainPhoto = ref({ path: null, file: null, preview: null });

/** 材料 { foodId, name, amount, unit, candidates } */
const ingredients = ref([]);

/** 作り方 { text } */
const steps = ref([]);

/** 編集するレシピ ID（新規は onMounted で発行） */
const recipeId = ref(null);
const isExisting = ref(false);

/** 今回送った一時ファイル（失敗・戻る時に消す） */
const tmpPaths = ref([]);

/** 下書き一覧 */
const showDrafts = ref(false);
const draftList = ref([]);

const schema = {
  titleField: { required: { id: '11.E01', vars: { 項目名: 'レシピ名' } } },
  timeSelect: { required: { id: '11.E01', vars: { 項目名: '調理時間' } } },
  servingsSelect: { required: { id: '11.E01', vars: { 項目名: '何人分' } } },
  genre: { required: { id: '11.E01', vars: { 項目名: 'ジャンル' } } },
  category: { required: { id: '11.E01', vars: { 項目名: '料理の区分' } } },
  visibilitySeg: { required: { id: '11.E01', vars: { 項目名: '公開範囲' } } },
};

const draftSchema = {
  titleField: { required: { id: '11.E01', vars: { 項目名: 'レシピ名' } } },
};

function createEmptyIngredient() {
  return {
    foodId: '',
    name: '',
    amount: '',
    unit: 'g',
    candidates: [],
  };
}

function createEmptyStep() {
  return { text: '' };
}

function markDirty() {
  if (initialized.value) dirty.value = true;
}

watch(form, markDirty, { deep: true });

// ---- 画面を開いたときの処理（load）
onMounted(async () => {
  const uid = auth.currentUser?.uid;
  const editId = params?.id;

  if (editId) {
    const snap = await getDoc(doc(db, 'recipes', editId));
    if (!snap.exists() || snap.data().authorUid !== uid) {
      go('/recipes');
      return;
    }
    const data = snap.data();
    recipeId.value = editId;
    isExisting.value = true;

    form.titleField = data.title ?? '';
    form.timeSelect = data.time ?? data.cookTimeMin ?? 30;
    form.servingsSelect = data.servings ?? 4;
    form.descriptionField = data.description ?? '';
    form.genre = data.genre ?? '';
    form.category = data.category ?? '';
    form.makeAheadCheck = Boolean(data.makeAhead);
    form.visibilitySeg = data.visibility ?? 'public';

    const existingMainPath =
      Array.isArray(data.imagePaths) ? data.imagePaths[0] : data.photoPath ?? null;
    mainPhoto.value = {
      path: existingMainPath ?? null,
      file: null,
      preview: data.photoUrl ?? null,
    };

    ingredients.value =
      Array.isArray(data.ingredients) && data.ingredients.length > 0
        ? data.ingredients.map((ing) => ({
            foodId: ing.foodId ?? '',
            name: ing.name ?? '',
            amount: ing.amount ?? '',
            unit: ing.unit ?? 'g',
            candidates: [],
          }))
        : [createEmptyIngredient()];

    steps.value =
      Array.isArray(data.steps) && data.steps.length > 0
        ? data.steps.map((st) => ({
            text: typeof st === 'string' ? st : st.text ?? '',
          }))
        : [createEmptyStep()];
  } else {
    recipeId.value = doc(collection(db, 'recipes')).id;
    ingredients.value = [createEmptyIngredient()];
    steps.value = [createEmptyStep()];
  }

  dirty.value = false;
  initialized.value = true;
});

// ---- 下書き一覧（IX05）
async function openDraftList() {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const q = query(
    collection(db, 'recipes'),
    where('authorUid', '==', uid),
    where('draft', '==', true),
    orderBy('updatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  draftList.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  showDrafts.value = true;
}

function selectDraft(id) {
  showDrafts.value = false;
  go(`/recipe-post?id=${encodeURIComponent(id)}`);
}

// ---- 行の追加・削除
function addIngredient() {
  if (ingredients.value.length >= MAX_INGREDIENTS) return;
  ingredients.value.push(createEmptyIngredient());
  markDirty();
}

function removeIngredient(index) {
  if (ingredients.value.length <= 1) return;
  ingredients.value.splice(index, 1);
  markDirty();
}

function addStep() {
  if (steps.value.length >= MAX_STEPS) return;
  steps.value.push(createEmptyStep());
  markDirty();
}

function removeStep(index) {
  if (steps.value.length <= 1) return;
  steps.value.splice(index, 1);
  markDirty();
}

// ---- 料理の写真を選ぶ（onPhoto）
async function onPhoto(file) {
  if (!file) return;
  clearMessage();

  const err = await checkImage(file);
  if (err) {
    showError('11.E04');
    return;
  }

  let resized;
  try {
    resized = await resizeImage(file);
  } catch {
    showError('11.E04');
    return;
  }

  const preview = URL.createObjectURL(resized);
  mainPhoto.value = { path: mainPhoto.value.path, file: resized, preview };
  markDirty();
}

function removeMainPhoto() {
  mainPhoto.value = { path: null, file: null, preview: null };
  markDirty();
}

// ---- 材料名の候補（onIngredientInput）
async function onIngredientInput(e, index) {
  const value = e?.target?.value ?? '';
  const row = ingredients.value[index];
  if (!row) return;

  row.name = value;
  row.foodId = '';
  markDirty();

  if (value.trim().length < 2) {
    row.candidates = [];
    return;
  }
  row.candidates = await PublicData.searchFoods(value.trim());
}

function selectFood(index, food) {
  const row = ingredients.value[index];
  if (!row) return;
  row.foodId = food.id ?? food.foodId ?? '';
  row.name = food.name ?? '';
  row.candidates = [];
  markDirty();
}

// ---- 一時フォルダへのアップロード・削除
async function upload() {
  const uid = auth.currentUser?.uid;
  if (!uid || !mainPhoto.value.file) return [];

  const uuid = crypto.randomUUID();
  const path = `recipeImages/${uid}/tmp/${uuid}.jpg`;
  const refObj = storageRef(storage, path);
  await uploadBytes(refObj, mainPhoto.value.file, { contentType: 'image/jpeg' });
  tmpPaths.value.push(path);
  mainPhoto.value.path = path;
  mainPhoto.value.file = null;
  return [path];
}

async function cleanupTmpPaths() {
  const paths = [...tmpPaths.value];
  tmpPaths.value = [];
  await Promise.allSettled(
    paths.map((p) => deleteObject(storageRef(storage, p))),
  );
}

// ---- 下書き保存・投稿（onSubmit）
async function onSubmit(draft = false) {
  const isDraft = draft === true;
  clearMessage();

  const activeSchema = isDraft ? draftSchema : schema;
  if (setErrors(Validator.validate(form, activeSchema))) return;

  if (!isDraft) {
    const activeIngredients = ingredients.value.filter(
      (ing) => ing.name.trim() !== '' || String(ing.amount).trim() !== '',
    );
    if (activeIngredients.length === 0) {
      showError('11.E01', { 項目名: '材料' });
      return;
    }
    for (const ing of activeIngredients) {
      if (!ing.foodId) {
        showError('11.E02');
        return;
      }
      const amt = Number(ing.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        showError('11.E03');
        return;
      }
    }

    const activeSteps = steps.value.filter((st) => st.text.trim() !== '');
    if (activeSteps.length === 0) {
      showError('11.E01', { 項目名: '作り方' });
      return;
    }
    for (const st of activeSteps) {
      if (st.text.trim().length > 200) {
        showError('11.E01', { 項目名: '作り方（200文字以内）' });
        return;
      }
    }
  }

  await upload();

  const recipe = {
    title: form.titleField.trim(),
    time: Number(form.timeSelect) || 30,
    servings: Number(form.servingsSelect) || 4,
    description: form.descriptionField.trim(),
    genre: form.genre,
    category: form.category,
    makeAhead: form.makeAheadCheck,
    visibility: form.visibilitySeg,
    imagePaths: mainPhoto.value.path ? [mainPhoto.value.path] : [],
    ingredients: ingredients.value
      .filter((ing) => ing.name.trim() !== '')
      .map((ing) => ({
        foodId: ing.foodId,
        name: ing.name.trim(),
        amount: Number(ing.amount) || 0,
        unit: ing.unit,
      })),
    steps: steps.value
      .filter((st) => st.text.trim() !== '')
      .map((st) => ({ text: st.text.trim() })),
  };

  const result = await submit('saveRecipe', {
    action: 'save',
    recipeId: recipeId.value,
    draft: isDraft,
    recipe,
  });

  if (!result) {
    // 結果が分からない E97 以外の失敗時は一時ファイルを消す
    const isUnknownResult = result === undefined;
    if (!isUnknownResult) {
      await cleanupTmpPaths();
    }
    return;
  }

  tmpPaths.value = [];
  dirty.value = false;
  toast(isDraft ? '11.I02' : '11.I01');
  go('/recipes?tab=all');
}

// ---- 下書き・レシピを削除する（onDeleteDraft）
async function onDeleteDraft() {
  if (!recipeId.value) return;
  const ok = await confirm('11.W02');
  if (!ok) return;

  const result = await submit('saveRecipe', {
    action: 'delete',
    recipeId: recipeId.value,
  });
  if (!result) return;

  await cleanupTmpPaths();
  dirty.value = false;
  go('/recipes');
}

// ---- 戻る（onBack）
async function onBack() {
  if (dirty.value) {
    const ok = await confirm('11.W01');
    if (!ok) return;
  }
  await cleanupTmpPaths();
  go('/recipes');
}
</script>

<template>
  <div class="page">
    <p v-if="message" :class="['message', `message--${messageType}`]">
      {{ message }}
    </p>

    <div class="row" style="justify-content: space-between; margin-bottom: 12px;">
      <button type="button" class="btn btn-outline" @click="onBack">‹ 戻る</button>
      <div class="row" style="gap: 8px;">
        <button type="button" class="btn btn-outline" @click="openDraftList">
          下書き一覧
        </button>
        <button
          v-if="isExisting"
          type="button"
          class="btn btn-outline"
          :disabled="busy"
          @click="onDeleteDraft"
        >
          削除
        </button>
      </div>
    </div>

    <form class="card stack" novalidate @submit.prevent="onSubmit(false)">
      <!-- 料理の写真 -->
      <div class="stack">
        <div v-if="mainPhoto.preview" class="stack">
          <img
            :src="mainPhoto.preview"
            alt="料理の写真"
            style="max-width: 100%; border-radius: 8px;"
          >
          <button type="button" class="btn btn-outline" @click="removeMainPhoto">
            × 写真を外す
          </button>
        </div>
        <label class="btn btn-outline">
          料理の写真を追加
          <input
            type="file"
            accept="image/*"
            hidden
            @change="onPhoto($event.target.files[0])"
          >
        </label>
      </div>

      <!-- レシピ名 -->
      <FormField label="レシピ名" for-id="titleField" :error="errors.titleField">
        <input id="titleField" v-model="form.titleField" class="input" maxlength="40">
      </FormField>

      <!-- 調理時間 -->
      <FormField label="調理時間" for-id="timeSelect" :error="errors.timeSelect">
        <select id="timeSelect" v-model.number="form.timeSelect" class="input">
          <option v-for="t in TIME_OPTIONS" :key="t" :value="t">{{ t }}分</option>
        </select>
      </FormField>

      <!-- 何人分 -->
      <FormField label="何人分" for-id="servingsSelect" :error="errors.servingsSelect">
        <select id="servingsSelect" v-model.number="form.servingsSelect" class="input">
          <option v-for="s in SERVINGS_OPTIONS" :key="s" :value="s">
            {{ s }}人分
          </option>
        </select>
      </FormField>

      <!-- ひとこと紹介 -->
      <FormField
        label="ひとこと紹介"
        for-id="descriptionField"
        :error="errors.descriptionField"
      >
        <textarea
          id="descriptionField"
          v-model="form.descriptionField"
          class="input"
          maxlength="200"
        />
      </FormField>

      <!-- ジャンル -->
      <FormField label="ジャンル" :error="errors.genre">
        <div class="row" style="flex-wrap: wrap; gap: 8px;">
          <button
            v-for="g in GENRES"
            :key="g.value"
            type="button"
            :class="['btn', form.genre === g.value ? 'btn-primary' : 'btn-outline']"
            @click="form.genre = g.value"
          >
            {{ g.label }}
          </button>
        </div>
      </FormField>

      <!-- 料理の区分 -->
      <FormField label="料理の区分" :error="errors.category">
        <div class="row" style="flex-wrap: wrap; gap: 8px;">
          <button
            v-for="c in CATEGORIES"
            :key="c.value"
            type="button"
            :class="['btn', form.category === c.value ? 'btn-primary' : 'btn-outline']"
            @click="form.category = c.value"
          >
            {{ c.label }}
          </button>
        </div>
      </FormField>

      <!-- 作り置き -->
      <label class="checkbox">
        <input id="makeAheadCheck" v-model="form.makeAheadCheck" type="checkbox">
        作り置きできる
      </label>

      <!-- 材料 -->
      <div class="stack">
        <span class="field-label">材料（成分表の候補から選ぶ）</span>
        <div v-for="(row, index) in ingredients" :key="index" class="card stack">
          <div class="row" style="gap: 8px; align-items: center;">
            <input
              :value="row.name"
              class="input"
              placeholder="材料名（2文字以上で候補表示）"
              @input="onIngredientInput($event, index)"
            >
            <input
              v-model="row.amount"
              class="input"
              type="number"
              step="any"
              min="0"
              placeholder="分量"
              style="max-width: 90px;"
            >
            <select v-model="row.unit" class="input" style="max-width: 95px;">
              <option v-for="u in UNITS" :key="u" :value="u">{{ u }}</option>
            </select>
            <button
              type="button"
              class="btn btn-outline"
              :disabled="ingredients.length <= 1"
              @click="removeIngredient(index)"
            >
              ×
            </button>
          </div>
          <p v-if="row.foodId" class="muted">選択済み（ID: {{ row.foodId }}）</p>
          <ul
            v-if="row.candidates.length > 0"
            class="stack"
            style="list-style: none; padding: 0;"
          >
            <li v-for="cand in row.candidates" :key="cand.id ?? cand.foodId">
              <button
                type="button"
                class="btn btn-outline"
                style="width: 100%; text-align: left;"
                @click="selectFood(index, cand)"
              >
                {{ cand.name }}
              </button>
            </li>
          </ul>
        </div>
        <button
          type="button"
          class="btn btn-outline"
          :disabled="ingredients.length >= MAX_INGREDIENTS"
          @click="addIngredient"
        >
          材料を追加
        </button>
      </div>

      <!-- 作り方 -->
      <div class="stack">
        <span class="field-label">作り方</span>
        <div v-for="(step, index) in steps" :key="index" class="card stack">
          <div class="row" style="justify-content: space-between; align-items: center;">
            <span>手順 {{ index + 1 }}</span>
            <button
              type="button"
              class="btn btn-outline"
              :disabled="steps.length <= 1"
              @click="removeStep(index)"
            >
              ×
            </button>
          </div>
          <textarea
            v-model="step.text"
            class="input"
            maxlength="200"
            placeholder="作り方を入力（200文字まで）"
            @input="markDirty"
          />
        </div>
        <button
          type="button"
          class="btn btn-outline"
          :disabled="steps.length >= MAX_STEPS"
          @click="addStep"
        >
          手順を追加
        </button>
      </div>

      <!-- 公開範囲 -->
      <div class="field">
        <span class="field-label">公開範囲</span>
        <div class="segmented">
          <label v-for="v in VISIBILITIES" :key="v.value">
            <input v-model="form.visibilitySeg" type="radio" :value="v.value">
            <span>{{ v.label }}</span>
          </label>
        </div>
        <p class="muted">※ 子どもの顔が写った写真の公開にはご注意ください。</p>
      </div>

      <p class="muted">自動で計算されます（1人分）</p>

      <div class="row" style="gap: 8px;">
        <button
          type="button"
          class="btn btn-outline"
          :disabled="busy"
          @click="onSubmit(true)"
        >
          下書き保存
        </button>
        <button type="submit" class="btn btn-primary" :disabled="busy">
          レシピを投稿する
        </button>
      </div>
    </form>

    <!-- 下書き一覧 -->
    <div v-if="showDrafts" class="card stack" style="margin-top: 12px;">
      <div class="row" style="justify-content: space-between; align-items: center;">
        <strong>下書き一覧</strong>
        <button type="button" class="btn btn-outline" @click="showDrafts = false">
          閉じる
        </button>
      </div>
      <p v-if="draftList.length === 0" class="muted">下書きはありません。</p>
      <button
        v-for="d in draftList"
        :key="d.id"
        type="button"
        class="btn btn-outline"
        style="text-align: left;"
        @click="selectDraft(d.id)"
      >
        {{ d.title || '（無題）' }}
      </button>
    </div>
  </div>
</template>