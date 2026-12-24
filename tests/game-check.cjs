const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const elements=new Map(),storage=new Map();
const el=()=>({style:{},classList:{toggle(){}},append(){},textContent:"",innerHTML:"",showModal(){},close(){}});
const document={querySelector(k){if(!elements.has(k))elements.set(k,el());return elements.get(k)},querySelectorAll(){return []},createElement:el};
const ctx=vm.createContext({window:{scrollTo(){}},document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},innerWidth:1000,setTimeout(){},clearTimeout(){},console,assert});
vm.runInContext(fs.readFileSync("dist/words.js","utf8"),ctx);
vm.runInContext(fs.readFileSync("dist/content-packs.js","utf8"),ctx);
vm.runInContext(fs.readFileSync("dist/game.js","utf8"),ctx);
vm.runInContext(`
assert.equal(W.length,18); assert.equal(new Set(W.map(w=>w.word)).size,18);
for(let l=0;l<5;l++){
 assert.ok(unlocked(l));newSession(l);
 let r=s.session;assert.equal(r.initial,18);
 assert.equal(new Set(r.queue.map(q=>q.i)).size,18);
 if(l===0){const q=r.queue[0],coins=s.coins;answer("bad");assert.equal(s.coins,coins);assert.equal(r.queue.length,19);assert.ok(record(q.i).pending[q.t]);assert.equal(r.queue[4].i,q.i);r.index++;r.answer=null}
 while(r.index<r.queue.length){
   let q=r.queue[r.index];if(q.mode!=="spell"){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer))}
   answer(q.mode==="spell"?W[q.i].word:q.answer);assert.ok(r.answer.ok);r.index++;r.answer=null;
 }
 finish();assert.ok(s.levels[l].done);assert.equal(s.session,null)
}
assert.equal(cleared(),5); assert.equal(weak().length,0); assert.equal(W.filter((_,i)=>mastery(i)===4).length,18);
assert.ok(s.coins>=450);shop();parent();assert.equal(JSON.parse(localStorage.getItem(KEY)).coins,s.coins);
newSession("review");assert.ok(s.session.queue.length);console.log("Passed: all 90 base questions, spaced retry, mastery, unlocks, rewards, save, review, shop/parent rendering");
`,ctx);

async function checkContentPacks() {
  const openGame = ({concert = false, localStorage = ctx.localStorage} = {}) => {
    const game = vm.createContext({
      window: {scrollTo() {}}, document, localStorage,
      innerWidth: 1000, setTimeout() {}, clearTimeout() {}, assert
    });
    const files = ["words.js", "content-packs.js"];
    if (concert) files.push("music-and-performance.js");
    files.push("game.js");
    for (const file of files) {
      vm.runInContext(fs.readFileSync("dist/" + file, "utf8"), game);
    }
    return game;
  };

  const game = openGame();
  await vm.runInContext(`
    (async () => {
      assert.match(app.innerHTML, /雪山嘉年華/);
      const originalSession = s.session;
      assert.equal(cleared(), 5);
      const secondPack = {id: "unit-two", title: "<第二份教材>", words: window.WORDS};
      parent();
      const fileInput = document.querySelector("#pack-file");
      fileInput.files = [{size: 2, text: async () => "{}"}];
      await fileInput.onchange();
      assert.match(document.querySelector("#pack-import-message").textContent, /教材 id/);
      assert.equal(s.packs.length, 0);
      const json = JSON.stringify(secondPack);
      fileInput.files = [{size: json.length, text: async () => json}];
      await fileInput.onchange();
      assert.match(app.innerHTML, /id="pack-picker"/);
      assert.match(app.innerHTML, /&lt;第二份教材&gt;/);
      assert.throws(() => parseContentPack(json, allPacks()), /已經存在/);
      assert.equal(s.session, originalSession);

      assert.ok(selectPacks(["unit-two"]));
      assert.equal(cleared(), 0);
      assert.equal(mastery(0), 0);
      const solo = makeQueue(0);
      assert.equal(solo.length, 18);
      assert.ok(solo.every(q => W[q.i].packId === "unit-two"));

      assert.ok(selectPacks(["unit-two", DEFAULT_PACK]));
      assert.equal(mastery(0), 4);
      for (let level = 0; level < 5; level++) {
        const queue = makeQueue(level);
        assert.equal(queue.length, 18);
        assert.equal(new Set(queue.map(q => q.i)).size, 18);
        assert.equal(queue.filter(q => W[q.i].packId === "unit-two").length, 9);
        for (const q of queue) {
          if (q.mode !== "spell") {
            assert.equal(new Set(q.options).size, 4);
            assert.ok(q.options.includes(q.answer));
          }
        }
      }
      const shortPack = parseContentPack(JSON.stringify({
        ...secondPack, id: "short-unit", words: window.WORDS.slice(0, 4)
      }), allPacks());
      s.packs.push(shortPack);
      assert.ok(selectPacks(["short-unit"]));
      assert.equal(makeQueue(0).length, 4);
      assert.ok(selectPacks([DEFAULT_PACK, "short-unit"]));
      const shortMix = makeQueue(0);
      assert.equal(shortMix.length, 18);
      assert.equal(shortMix.filter(q => W[q.i].packId === "short-unit").length, 4);

      assert.ok(selectPacks([DEFAULT_PACK]));
      assert.deepEqual(s.session, originalSession);
      assert.equal(cleared(), 5);
      assert.ok(selectPacks([DEFAULT_PACK, "unit-two"]));
      newSession(0);
      const question = s.session.queue[0];
      answer(question.answer);
      assert.ok(s.session.answer.ok);
    })()
  `, game);

  vm.runInContext(`
    assert.equal(s.selection.join(","), "snowy-adventure,unit-two");
    assert.equal(s.session.initial, 18);
    assert.ok(s.session.answer.ok);
    const word = W[s.session.queue[0].i].word;
    assert.ok(selectPacks(["unit-two"]));
    assert.equal(W.length, 18);
    assert.ok(selectPacks(["unit-two", DEFAULT_PACK]));
    assert.equal(W[s.session.queue[0].i].word, word);
    assert.ok(s.session.answer.ok);
  `, openGame());

  console.log("Passed: pack import, validation, one and multiple selections, balanced 18-question rounds, and saved resume");

  const concertStore = new Map();
  const concertStorage = {
    getItem: key => concertStore.get(key) ?? null,
    setItem: (key, value) => concertStore.set(key, value)
  };
  const concertOptions = {concert: true, localStorage: concertStorage};
  vm.runInContext(`
    assert.equal(parseContentPack(JSON.stringify(window.CONCERT_PACK), [BUILTIN_PACK]).words.length, 15);
    assert.match(app.innerHTML, /音樂與表演 <small>/);
    assert.match(app.innerHTML, /節慶與生活 <small>/);
    assert.match(app.innerHTML, /嘉年華地圖/);
    newSession(0);
    const before = JSON.stringify(s.session);
    home();
    const picker = document.querySelector("#pack-picker");
    picker.elements = {chapter: {value: "concert"}};
    picker.querySelectorAll = () => [{value: DEFAULT_PACK}];
    picker.onsubmit({preventDefault() {}});
    assert.equal(JSON.stringify(s.session), before);
    assert.equal(JSON.parse(localStorage.getItem(KEY)).chapter, "concert");
    assert.match(app.innerHTML, /音樂會地圖/);
    assert.equal(W.length, 18);
    assert.ok(selectPacks([CONCERT_ID]));
    home();
    assert.match(app.innerHTML, /音樂會地圖/);
    assert.match(app.innerHTML, /樂器準備室/);
    for (let level = 0; level < 5; level++) {
      const queue = makeQueue(level);
      assert.equal(queue.length, 15);
      assert.ok(queue.every(({i}) => W[i].packId === CONCERT_ID));
      assert.ok(queue.every(q => q.mode === "spell" || new Set(q.options).size === 4));
    }
    newSession(0);
    assert.match(app.innerHTML, /樂器準備室/);
    finish();
    assert.match(app.innerHTML, /樂器準備室 過關/);
    assert.ok(selectPacks([DEFAULT_PACK, CONCERT_ID]));
    home();
    assert.match(app.innerHTML, /音樂會地圖/);
    picker.elements.chapter.value = "carnival";
    picker.querySelectorAll = () => s.selection.map(value => ({value}));
    picker.onsubmit({preventDefault() {}});
    assert.match(app.innerHTML, /嘉年華地圖/);
    const mixed = makeQueue(0);
    assert.equal(mixed.length, 18);
    assert.equal(mixed.filter(({i}) => W[i].packId === CONCERT_ID).length, 9);

    const previouslyImported = {...window.CONCERT_PACK, title: "音樂與表演"};
    s.packs = [previouslyImported, {id: "extra-pack", title: "額外教材", words: window.WORDS}];
    assert.ok(selectPacks(["extra-pack", CONCERT_ID]));
    newSession(0);
    assert.equal(allPacks().filter(pack => pack.id === CONCERT_ID).length, 1);
    localStorage.setItem("test-first-word-key", W[s.session.queue[0].i].recordKey);
  `, openGame(concertOptions));

  vm.runInContext(`
    assert.equal(allPacks().filter(pack => pack.id === CONCERT_ID).length, 1);
    assert.equal(W[s.session.queue[0].i].recordKey, localStorage.getItem("test-first-word-key"));
  `, openGame(concertOptions));

  console.log("Passed: concert chapter, 15 solo questions, 9 + 9 mixed, and previously imported concert resume");

}

checkContentPacks().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
