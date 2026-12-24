"use strict";

const DEFAULT_PACK = "snowy-adventure";
const QUESTIONS_PER_ROUND = 18;
const BUILTIN_PACK = {
  id: DEFAULT_PACK,
  title: "節慶與生活",
  words: window.WORDS
};
const WORD_FIELDS = ["word", "pos", "zh", "definition", "example", "cloze"];
const duplicateKey = text => text.toLowerCase().trim().replace(/\s+/g, " ");

function parseContentPack(text, existingPacks) {
  let pack;
  try {
    pack = JSON.parse(text);
  } catch {
    throw new Error("無法讀取 JSON，請檢查教材檔的格式。");
  }
  if (!pack || typeof pack.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(pack.id)) {
    throw new Error("教材 id 請使用小寫英文字母、數字或連字號。");
  }
  if (existingPacks.some(existing => existing.id === pack.id)) {
    throw new Error("這個教材 id 已經存在，請為新教材使用不同的 id。");
  }
  if (typeof pack.title !== "string" || !pack.title.trim()) {
    throw new Error("請填寫教材名稱 title。");
  }
  if (!Array.isArray(pack.words) || pack.words.length < 4) {
    throw new Error("請在 words 裡提供至少 4 個單字。");
  }
  const words = pack.words.map((entry, index) => {
    const word = {};
    for (const field of WORD_FIELDS) {
      if (typeof entry?.[field] !== "string" || !entry[field].trim()) {
        throw new Error("第 " + (index + 1) + " 個單字缺少 " + field + "。");
      }
      word[field] = entry[field].trim();
    }
    if (word.cloze.split("___").length !== 2 || /_{4,}/.test(word.cloze)) {
      throw new Error("第 " + (index + 1) + " 個單字的 cloze 需要有一個 ___ 空格。");
    }
    return word;
  });
  if (new Set(words.map(word => duplicateKey(word.word))).size !== words.length) {
    throw new Error("同一份教材中的英文單字需要各不相同。");
  }
  if (new Set(words.map(word => duplicateKey(word.zh))).size < 4) {
    throw new Error("至少需要 4 個不同的中文詞義，才能出四選一的題目。");
  }
  return {id: pack.id, title: pack.title.trim(), words};
}

function selectedWords(packs, selection) {
  return packs.filter(pack => selection.includes(pack.id)).flatMap(pack =>
    pack.words.map((word, index) => ({
      ...word,
      packId: pack.id,
      recordKey: pack.id === DEFAULT_PACK ? index : pack.id + ":" + duplicateKey(word.word)
    }))
  );
}

function sampleByPack(indices, words, limit) {
  const groups = new Map();
  for (const index of indices) {
    const packId = words[index].packId;
    if (!groups.has(packId)) groups.set(packId, []);
    groups.get(packId).push(index);
  }
  const samples = [];
  const target = Math.min(limit, indices.length);
  for (let offset = 0; samples.length < target; offset++) {
    for (const group of groups.values()) {
      if (offset < group.length) samples.push(group[offset]);
      if (samples.length === target) break;
    }
  }
  return samples;
}
