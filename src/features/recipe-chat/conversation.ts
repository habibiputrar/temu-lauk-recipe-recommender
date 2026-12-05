import type { Dataset, Ingredient, Recipe } from '../../types/data';
import { expandIngredients, normalizeSearch, recommend, type Match, type Order } from '../recommendations/rank.ts';

export const messageLimit = 320;
export const greeting = 'Ada bahan apa di rumah?';
export const outOfScope = 'Aku bisa bantu mencari resep dari bahan yang kamu punya. Sebutkan bahannya dulu, ya.';
const allergyNote = 'Kalau ada alergi, tetap periksa bahan resep dan label produk.';
const suggestionsPerReply = 3;

export type Conversation = {
  availableIngredientIds: string[];
  excludedIngredientIds: string[];
  sortMode: Order;
  lastRecommendedRecipeIds: string[];
  paginationOffset: number;
  selectedRecipeId?: string;
};

type Reply = {
  state: Conversation;
  text: string;
  results?: Match[];
  openRecipe?: Recipe;
  steps?: string[];
  reset?: boolean;
};

export function newConversation(): Conversation {
  return {
    availableIngredientIds: [],
    excludedIngredientIds: [],
    sortMode: 'relevance',
    lastRecommendedRecipeIds: [],
    paginationOffset: 0,
  };
}

type Action = 'add' | 'remove' | 'exclude' | 'allow';
type IngredientMention = { id: string; action: Action };
type Phrase = { id: string; words: string[] };

const commands: [Action, string[]][] = [
  ['allow', ['hapus larangan', 'hapus filter', 'hapus pengecualian', 'batalkan larangan', 'jangan hindari', 'tidak perlu dihindari', 'boleh pakai', 'boleh gunakan', 'boleh memakai', 'boleh menggunakan']],
  ['remove', ['tidak punya', 'tidak memiliki', 'tidak ada', 'nggak punya', 'enggak punya', 'gak punya', 'ga punya', 'tidak pakai stok', 'hapus', 'keluarkan', 'kurangi']],
  ['exclude', ['tanpa', 'hindari', 'jangan pakai', 'jangan gunakan', 'tidak boleh pakai', 'alergi terhadap', 'alergi dengan', 'alergi']],
  ['add', ['aku punya', 'saya punya', 'bahan saya', 'bahan yang ada', 'aku ada', 'saya ada', 'punya', 'tambahkan', 'tambah', 'masukkan']],
];
const commandPhrases = commands.flatMap(([action, names]) =>
  names.map(name => ({ action, words: name.split(' ') }))).sort((a, b) => b.words.length - a.words.length);
const bareConnectors = new Set(['dan', 'serta', 'sama', 'plus', ',', '.', '!', '?', '\n']);
const breakWords = new Set(['tapi', 'tetapi', 'namun', 'sedangkan', 'lalu', '.', '!', '?', ';', '\n']);

function wordsOf(text: string) {
  return normalizeSearch(text.replace(/\r?\n/g, ' ; ')).match(/[\p{L}\p{M}\d]+|[,.;?!]/gu) ?? [];
}

function matchesAt(words: string[], offset: number, phrase: string[]) {
  return phrase.every((word, index) => words[offset + index] === word);
}

function ingredientPhrases(ingredients: Ingredient[]) {
  const phrases = new Map<string, Phrase[]>();
  for (const ingredient of ingredients) {
    for (const name of [ingredient.name, ...ingredient.aliases]) {
      const words = wordsOf(name).filter(word => !/^[,.;?!]$/.test(word));
      if (!words.length) continue;
      const group = phrases.get(words[0]) ?? [];
      group.push({ id: ingredient.id, words });
      phrases.set(words[0], group);
    }
  }
  for (const group of phrases.values()) group.sort((a, b) => b.words.length - a.words.length);
  return phrases;
}

export function parseIngredients(text: string, ingredients: Ingredient[]) {
  const words = wordsOf(text);
  const phrases = ingredientPhrases(ingredients);
  const mentions: IngredientMention[] = [];
  const unparsed: string[] = [];
  let action: Action = 'add';
  let explicit = false;
  for (let index = 0; index < words.length;) {
    const word = words[index];
    if (breakWords.has(word)) {
      action = 'add';
      index += 1;
      continue;
    }
    const command = commandPhrases.find(item => matchesAt(words, index, item.words));
    if (command) {
      action = command.action;
      explicit = true;
      index += command.words.length;
      continue;
    }
    const ingredient = phrases.get(word)?.find(item => matchesAt(words, index, item.words));
    if (ingredient) {
      mentions.push({ id: ingredient.id, action });
      index += ingredient.words.length;
    } else {
      if (!bareConnectors.has(word)) unparsed.push(word);
      index += 1;
    }
  }
  return { mentions, actions: explicit, bare: unparsed.length === 0 };
}

const ordinals: Record<string, number> = {
  pertama: 1, kesatu: 1, satu: 1, kedua: 2, dua: 2, ketiga: 3, tiga: 3,
};

function recipeNumber(text: string) {
  const match = text.match(/^(?:(?:tolong|coba)\s+)?(?:(?:buka|lihat|tampilkan|pilih)\s+)?(?:detail\s+)?(?:resep\s+)?(?:(?:nomor|ke)[\s-]*|[#])?(pertama|kesatu|satu|kedua|dua|ketiga|tiga|\d+)(?:\s+(?:dong|ya))?[.?!]*$/u);
  if (!match) return undefined;
  return ordinals[match[1]] ?? Number(match[1]);
}

export function replyTo(
  text: string, current: Conversation, data: Dataset, pantryIds: string[] = [],
): Reply {
  const query = normalizeSearch(text);
  const say = (message: string): Reply => ({ state: current, text: message });
  if (!query) return say('');
  if (text.length > messageLimit) return say('Pesan terlalu panjang. Maksimal ' + messageLimit + ' karakter.');
  if (/^(?:(?:mulai|buat)\s+)?(?:percakapan baru|pencarian baru|mulai ulang|reset)(?:[.?!\s]+)?$/.test(query)) {
    return { state: newConversation(), text: greeting, reset: true };
  }
  const allergy = /\balergi\b/.test(query);
  const preferenceNotes: string[] = [];
  if (/\b(?:pedas|tidak pedas)\b/.test(query)) preferenceNotes.push('Tingkat pedas belum bisa dipastikan.');
  if (/\b(?:sehat|kalori|diet|diabetes|gizi)\b/.test(query)) preferenceNotes.push('Informasi gizi atau kesehatan belum bisa dipastikan.');
  if (/\b(?:menit|jam|durasi|cepat matang|waktu masak|masak cepat)\b/.test(query)) preferenceNotes.push('Durasi memasak belum bisa dipastikan.');
  if (/\b(?:yang|resep|harus)\s+(?:vegan|vegetarian|halal|bebas gluten|gurih|manis)\b/.test(query)) {
    preferenceNotes.push('Preferensi itu belum bisa dipastikan dari data resep.');
  }
  if (allergy) preferenceNotes.push(allergyNote);
  const withNotes = (message: string) => [message, ...preferenceNotes].join(' ');

  const number = recipeNumber(query);
  if (number !== undefined) {
    const id = current.lastRecommendedRecipeIds[number - 1];
    const recipe = data.recipes.find(item => item.id === id);
    return recipe
      ? { state: { ...current, selectedRecipeId: recipe.id }, text: 'Aku buka ' + recipe.title + '.', openRecipe: recipe }
      : say('Nomor itu belum ada di hasil terakhir. Pilih nomor dari kartu yang ditampilkan.');
  }

  if (/^(?:apa |lihat |tampilkan |beri tahu )?(?:langkah(?: memasak)?|cara (?:memasak|masak|membuat))(?:nya|nya\?)?(?:[.?!\s]+)?$/.test(query)) {
    const recipe = data.recipes.find(item => item.id === current.selectedRecipeId);
    return recipe
      ? { state: current, text: 'Langkah memasak ' + recipe.title + '.', steps: recipe.steps.map(step => step.instruction) }
      : say('Pilih resep dari hasil terakhir dulu. Contohnya, “Tampilkan resep kedua”.');
  }

  const pantryRequested = /\b(?:pakai|gunakan|ambil)\s+(?:semua\s+)?(?:bahan\s+)?(?:dari\s+)?isi dapur\b/.test(query);
  const nextRequested = /^(?:ada\s+)?(?:pilihan lain|yang lain|resep lain|pilihan berikutnya|resep berikutnya|lanjut|berikutnya)(?:[.?!\s]+)?$/.test(query);
  const fewestRequested = /\b(?:bahan (?:tambahannya|tambahan)(?: lebih)? (?:sedikit|paling sedikit|minimal|paling minim)|tambahan paling sedikit|lebih sedikit bahan|paling sedikit bahan|kurang bahan paling sedikit)\b/.test(query);
  const relevanceRequested = /\b(?:urutkan paling cocok|urutkan menurut kecocokan|paling cocok)\b/.test(query);
  const wantsRecipes = /\b(?:cari resep|rekomendasi|sarankan resep|resep apa|bisa masak apa|mau masak|ingin masak|ingin resep|mau resep|minta resep)\b/.test(query);
  const clearExcluded = /\b(?:hapus|batalkan|lepas|reset)\s+(?:semua\s+)?(?:filter|larangan|pengecualian)(?:\s+(?:bahan|yang dihindari))?[.?!]*$/.test(query);
  const filterChange = query.match(/\bganti (?:filter|larangan) (.+?) (?:dengan|jadi) (.+)$/);
  const parsed = parseIngredients(filterChange ? 'boleh pakai ' + filterChange[1] + '; tanpa ' + filterChange[2] : query, data.ingredients);
  if (filterChange && (!parsed.mentions.some(item => item.action === 'allow') || !parsed.mentions.some(item => item.action === 'exclude'))) {
    return say('Bahan yang mana akan dilepas dan bahan mana yang ingin dihindari?');
  }
  if (/\batau\b/.test(query) && parsed.mentions.length === 2 && parsed.mentions.every(item => item.action === 'add')) {
    const options = parsed.mentions.map(item => data.ingredients.find(ingredient => ingredient.id === item.id)?.name);
    return say(withNotes('Mau pakai ' + options[0] + ', ' + options[1] + ', atau keduanya?'));
  }
  const usableMentions = parsed.actions || (parsed.bare && parsed.mentions.length > 0) || wantsRecipes || pantryRequested;
  if (!usableMentions && !nextRequested && !fewestRequested && !relevanceRequested && !clearExcluded) {
    return say(withNotes(outOfScope));
  }
  if (nextRequested && !current.paginationOffset) {
    return say(current.availableIngredientIds.length
      ? 'Belum ada hasil sebelumnya. Coba ubah bahan atau minta “Cari resep”.'
      : 'Sebutkan bahan yang kamu punya dulu agar aku bisa mencari pilihan resep.');
  }
  if (parsed.actions && !parsed.mentions.length && !pantryRequested && !clearExcluded) {
    return say(withNotes('Bahan apa yang ingin kamu ubah? Coba sebutkan nama bahannya, misalnya “tanpa santan”.'));
  }

  const names = new Map(data.ingredients.map(item => [item.id, item.name]));
  const available = new Set(current.availableIngredientIds);
  const excluded = new Set(clearExcluded ? [] : current.excludedIngredientIds);
  const updates: string[] = [];
  if (pantryRequested) {
    const valid = pantryIds.filter(id => names.has(id));
    if (!valid.length) return say(withNotes('Isi Dapur masih kosong. Sebutkan bahan yang kamu punya atau tambahkan bahan di Isi Dapur.'));
    valid.forEach(id => available.add(id));
    updates.push('Bahan di Isi Dapur sudah dipakai untuk pencarian ini.');
  }
  for (const { id, action } of parsed.mentions) {
    if (action === 'add') available.add(id);
    if (action === 'remove') available.delete(id);
    if (action === 'exclude') excluded.add(id);
    if (action === 'allow') excluded.delete(id);
  }
  if (clearExcluded) updates.push('Filter bahan sudah dilepas.');
  const state: Conversation = {
    availableIngredientIds: [...available],
    excludedIngredientIds: [...excluded],
    sortMode: fewestRequested ? 'missing' : relevanceRequested ? 'relevance' : current.sortMode,
    lastRecommendedRecipeIds: [],
    paginationOffset: 0,
    selectedRecipeId: current.selectedRecipeId,
  };
  const message = (body: string) => withNotes([...updates, body].join(' '));
  if (!available.size) {
    const exclusions = excluded.size ? ' Aku akan menghindari ' + [...excluded].map(id => names.get(id)).join(', ') + '.' : '';
    return { state, text: message(greeting + exclusions) };
  }

  const results = recommend(data, state.availableIngredientIds, state.excludedIngredientIds, state.sortMode);
  const start = nextRequested ? current.paginationOffset : 0;
  const shown = results.slice(start, start + suggestionsPerReply);
  if (!shown.length && nextRequested) return say('Itu semua pilihan dari pencarian ini. Coba tambah bahan atau ubah filter untuk mencari lagi.');
  if (!shown.length) return { state, text: message(excluded.size
    ? 'Belum ada resep yang cocok dengan pilihan ini. Coba tambah bahan atau ubah sendiri filter bahan.'
    : 'Belum ada resep yang cocok. Coba sebutkan bahan utama lain, misalnya ayam atau tahu.') };

  state.lastRecommendedRecipeIds = shown.map(item => item.recipe.id);
  state.paginationOffset = start + shown.length;
  const order = state.sortMode === 'missing' ? ' Urut dari tambahan bahan paling sedikit.' : '';
  const filters = excluded.size ? ' Bahan yang dihindari sudah disaring.' : '';
  const heading = start ? 'Ini pilihan berikutnya.' : 'Ini beberapa pilihan dari bahan yang kamu sebutkan.';
  return { state, text: message(heading + order + filters), results: shown };
}

export function matchedIngredientIds(data: Dataset, state: Conversation) {
  const excluded = expandIngredients(data, state.excludedIngredientIds);
  return state.availableIngredientIds.filter(id => !excluded.has(id));
}
