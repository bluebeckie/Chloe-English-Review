"use strict";
const KEY="chloe-snow-adventure-v1";
const LEVELS=[
{icon:"🎿",name:"滑雪裝備店",en:"Gear Shop",desc:"中英文單字配對",story:"先備好裝備！認出英文單字，就能出發。"},
{icon:"🚡",name:"雪山纜車",en:"Snowy Gondola",desc:"英文定義辨識",story:"纜車要開啦！讀懂英文線索，找出正確的單字。"},
{icon:"☕",name:"雪地小木屋",en:"Snowy Cabin",desc:"故事情境填空",story:"雪兔在小木屋等你。用對單字，完成冬日任務。"},
{icon:"❄️",name:"冰晶魔法森林",en:"Crystal Forest",desc:"拼字魔法",story:"每個正確拼字都能點亮一顆冰晶！"},
{icon:"🏆",name:"雪山冠軍賽",en:"Snowy Championship",desc:"綜合與錯題挑戰",story:"最後一場比賽！雪兔會挑選需要加強的單字。"}];
const CONCERT_ID = "music-and-performance";
const CONCERT_LEVELS = [
  {icon:"🥁", name:"樂器準備室", story:"音樂會快開始了！先認出樂譜上的英文單字。"},
  {icon:"🎼", name:"雪山彩排", story:"雪兔帶來了彩排線索。讀懂英文定義，找出正確的詞。"},
  {icon:"🎤", name:"舞台試音", story:"舞台準備好了！用合適的單字完成試音任務。"},
  {icon:"✨", name:"點亮舞台", story:"每拼對一個單字，就點亮一盞舞台燈。"},
  {icon:"🎵", name:"雪山音樂會", story:"觀眾已經入場！和雪兔一起完成演出前的最後挑戰。"}
].map((level, index) => ({...LEVELS[index], ...level}));
const SKILLS=["詞義","定義","應用","拼字"];
const GEARS=[
{id:"pink",icon:"🧣",name:"櫻花圍巾",cost:25,desc:"雪兔同款櫻花粉"},
{id:"hat",icon:"🧤",name:"莓果手套",cost:45,desc:"粉紅柔軟的滑雪手套"},
{id:"ski",icon:"🎿",name:"星光滑雪板",cost:60,desc:"滑過雪地時閃閃發光"},
{id:"goggles",icon:"🥽",name:"冰晶護目鏡",cost:80,desc:"雪山冠軍的冰晶護目鏡"},
{id:"medal",icon:"🏅",name:"雪兔勳章",cost:100,desc:"獻給努力的雪地冒險家"},
{id:"crown",icon:"👑",name:"雪花皇冠",cost:150,desc:"雪山小女王"}];
const empty=()=>({coins:0,levels:{},words:{},owned:[],equipped:null,session:null,packs:[],selection:[DEFAULT_PACK],routes:{}});
let s=empty(), storageOK=true;try{let data=localStorage.getItem(KEY);if(data)s={...s,...JSON.parse(data)}}catch(e){storageOK=false}
function allPacks() {
  const packs = [BUILTIN_PACK, ...s.packs];
  const concert = window.CONCERT_PACK;
  // Keep existing selections and saved question indices in their original order.
  if (concert && !packs.some(pack => pack.id === concert.id)) packs.push(concert);
  return packs;
}
// On first load after the upgrade, restore the scene shown by the previous release.
if (!s.chapter) {
  s.chapter = s.selection.length === 1 && s.selection[0] === CONCERT_ID ? "concert" : "carnival";
}
const isConcert = () => s.chapter === "concert";
const mapLevels=()=>isConcert()?CONCERT_LEVELS:LEVELS;
let W=selectedWords(allPacks(),s.selection);
const app=document.querySelector("#app"),modal=document.querySelector("#modal");let screen="home",timer;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const normalize=x=>x.toLowerCase().trim().replace(/\s+/g," ");
const wordProgress=i=>s.words[W[i].recordKey];
const record=i=>s.words[W[i].recordKey]??={tries:0,correct:0,wrong:0,skills:{},pending:{}};
const mastery=i=>Object.keys(wordProgress(i)?.skills||{}).filter(t=>wordProgress(i).skills[t]&&!wordProgress(i)?.pending?.[t]).length;
const pending=i=>Object.keys(wordProgress(i)?.pending||{}).map(Number);
const missed=()=>W.map((_,i)=>i).filter(i=>(wordProgress(i)?.wrong||0)>0);
const weak=()=>W.map((_,i)=>i).filter(i=>pending(i).length);
const cleared=()=>LEVELS.filter((_,i)=>s.levels[i]?.done).length;
const unlocked=i=>i===0||!!s.levels[i-1]?.done;
function selectPacks(ids) {
  const selection = allPacks().filter(pack => ids.includes(pack.id)).map(pack => pack.id);
  if (!selection.length || selection.join(",") === s.selection.join(",")) return false;
  const previousKey = "packs:" + s.selection.join(",");
  const nextKey = "packs:" + selection.join(",");
  s.routes[previousKey] = {levels: s.levels, session: s.session};
  const route = s.routes[nextKey];
  s.selection = selection;
  s.levels = route?.levels ?? {};
  s.session = route?.session ?? null;
  delete s.routes[nextKey];
  W = selectedWords(allPacks(), selection);
  save();
  return true;
}

const currentLevel=()=>LEVELS.findIndex((_,i)=>!s.levels[i]?.done);
function save(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){storageOK=false}document.querySelector("#coins").textContent=s.coins}
function toast(t){let a=document.querySelector("#toast");a.textContent=t;a.style.display="block";clearTimeout(timer);timer=setTimeout(()=>a.style.display="none",2800)}
function speak(t){if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast("這個瀏覽器不支援發音功能。");return}try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang="en-US";u.rate=.84;u.pitch=1;u.onerror=()=>toast("目前無法播放發音，請確認裝置語音設定。");speechSynthesis.speak(u)}catch(e){toast("目前無法播放發音。")}}
function nav(to){screen=to;if(to==="home")home();if(to==="shop")shop();if(to==="parent")parent();if(to==="quiz")quiz();window.scrollTo({top:0,behavior:"instant"})}
function stat(icon,value,label){return '<div class="stat"><span class="stat-icon">'+icon+'</span><div><b>'+value+'</b><small>'+label+'</small></div></div>'}
function gearMark(){let g=GEARS.find(g=>g.id===s.equipped);return g?'<span class="gear-label">'+g.icon+' '+g.name+'</span>':''}
function packPicker() {
  const choices = allPacks().map(pack =>
    '<label><input type="checkbox" name="pack" value="' + esc(pack.id) + '"' +
    (s.selection.includes(pack.id) ? ' checked' : '') + '> ' + esc(pack.title) +
    ' <small>（' + pack.words.length + ' 詞）</small></label>'
  ).join("");
  const chapters = '<fieldset><legend>選擇篇章</legend><div class="pack-options">' +
    '<label><input type="radio" name="chapter" value="carnival"' + (!isConcert() ? ' checked' : '') + '>雪山嘉年華</label>' +
    '<label><input type="radio" name="chapter" value="concert"' + (isConcert() ? ' checked' : '') + '>雪山音樂會</label>' +
    '</div></fieldset>';
  return '<form id="pack-picker" class="panel pack-picker">' + chapters + '<fieldset><legend>選擇教材</legend>' +
    '<div class="pack-options">' + choices + '</div></fieldset>' +
    '<button class="secondary" id="apply-packs" disabled>套用選擇</button>' +
    '<p class="notes">可勾選一份或多份，每關共最多 ' + QUESTIONS_PER_ROUND + ' 道基礎題。</p></form>';
}

function setupPackPicker() {
  const form = document.querySelector("#pack-picker");
  const checkedIds = () => Array.from(form.querySelectorAll('input[name="pack"]:checked'), input => input.value);
  form.onchange = () => {
    const ids = checkedIds();
    const changed = form.elements.chapter.value !== s.chapter || ids.join(",") !== s.selection.join(",");
    document.querySelector("#apply-packs").disabled = !ids.length || !changed;
  };
  form.onsubmit = event => {
    event.preventDefault();
    const ids = checkedIds();
    if (!ids.length) return;
    s.chapter = form.elements.chapter.value;
    if (!selectPacks(ids)) save();
    home();
  };
}

function setupPackImport() {
  const fileInput = document.querySelector("#pack-file");
  const message = document.querySelector("#pack-import-message");
  const template = {id: "new-unit", title: "新教材", words: BUILTIN_PACK.words.slice(0, 4)};
  document.querySelector("#pack-template").href =
    "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(template, null, 2));
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    fileInput.disabled = true;
    message.textContent = "";
    try {
      if (file.size > 1024 * 1024) throw new Error("教材檔大小請控制在 1 MB 以內。");
      const pack = parseContentPack(await file.text(), allPacks());
      s.packs.push(pack);
      try {
        localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        s.packs.pop();
        throw new Error("無法儲存教材，請確認瀏覽器允許本機儲存且有足夠空間。");
      }
      nav("home");
      toast("已新增「" + pack.title + "」，可在地圖上選擇教材。");
    } catch (error) {
      message.textContent = error.message;
    } finally {
      fileInput.value = "";
      fileInput.disabled = false;
    }
  };
}

function home(){screen="home";let next=currentLevel(),learned=W.filter((_,i)=>mastery(i)===4).length;
const subtitle=isConcert()?"雪山音樂會":"雪山嘉年華";
const description=isConcert()?"和雪兔一起彩排、點亮舞台，為雪山音樂會做好準備！":"和雪兔搭纜車、穿越冰晶森林，一起挑戰嘉年華的滑雪冠軍賽！";
const choosePack='<a class="chapter-link" href="#pack-picker">篇章與教材</a>';
app.innerHTML='<section class="hero"><img class="hero-art" src="hero.png" alt="長馬尾、粉色髮夾的 Chloe 滑雪，雪兔陪伴"><div class="hero-copy"><div class="eyebrow">✦ SNOWY ADVENTURE ✦</div><h1>Chloe’s <em>Snowy<br>Adventure</em></h1><div class="sub">'+subtitle+'</div><p>'+description+'</p><button class="primary" id="play">'+(s.session?'繼續冒險':next<0?(isConcert()?'再演出一次':'再挑戰冠軍賽'):'開始冒險')+' 🎿</button>'+choosePack+'</div></section>'+packPicker()+'<div class="stats">'+stat("🏔️",cleared()+"/5","完成關卡")+stat("⭐",learned+"/"+W.length,"四項皆達標")+stat("❄️",s.coins,"雪花金幣")+'</div><div class="section-title"><h2>'+(isConcert()?"音樂會地圖":"嘉年華地圖")+'</h2><p>'+W.length+' 個單字 · 5 個關卡</p></div><div class="levels">'+mapLevels().map((l,i)=>'<button class="level '+(!unlocked(i)?'locked':'')+'" data-level="'+i+'" '+(!unlocked(i)?'disabled':'')+'><div class="level-top"><span class="level-status">'+(s.levels[i]?.done?'✓ 完成':unlocked(i)?'可挑戰':'🔒')+'</span><span class="level-emoji">'+l.icon+'</span></div><div class="level-copy"><h3>'+l.name+'</h3><p>'+l.desc+'</p><b>'+(s.session?.level===i?'繼續挑戰':s.levels[i]?.done?'再玩一次':unlocked(i)?'開始挑戰':'等待解鎖')+'</b></div></button>').join("")+'</div><div class="review-strip"><div><h3>🐇 雪兔複習站</h3><p>'+ (weak().length?'還有 '+weak().length+' 個待加強單字。':missed().length?'之前答錯的單字也可以再練一次。':'隨時練習目前教材的單字。')+'</p></div><button class="secondary" id="review">自由複習</button></div>'+(!storageOK?'<p class="notes">本機儲存目前不可用，關閉頁面可能失去紀錄。</p>':'');
setupPackPicker();document.querySelector("#play").onclick=()=>s.session?nav("quiz"):start(next<0?4:next);document.querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>start(Number(b.dataset.level)));document.querySelector("#review").onclick=()=>start("review")}
function makeQuestion(i, t) {
  const w = W[i];
  const mode = t === 0 ? (Math.random() < .5 ? "zh-en" : "en-zh") : ["", "definition", "cloze", "spell"][t];
  const q = {i, t, mode};
  if (mode === "spell") {
    q.tiles = shuffle([...w.word.replaceAll(" ", "")]);
    q.hint = Math.random() < .5;
    return q;
  }
  const field = mode === "en-zh" ? "zh" : "word";
  const confusing = [["location", "spot"], ["festival", "event", "occasion"]];
  const group = w.packId === DEFAULT_PACK && confusing.find(words => words.includes(w.word));
  const excluded = new Set([w.word, ...(group || [])].map(normalize));
  const options = new Map();
  const samePartOfSpeech = new Map();
  const candidates = shuffle(W.filter(word => word.packId === w.packId));
  const correct = normalize(w[field]);
  for (const candidate of candidates) {
    const key = normalize(candidate[field]);
    if (excluded.has(normalize(candidate.word)) || key === correct) continue;
    if (mode === "zh-en" && normalize(candidate.zh) === normalize(w.zh)) continue;
    if (!options.has(key)) options.set(key, candidate[field]);
    if (candidate.pos === w.pos && !samePartOfSpeech.has(key)) {
      samePartOfSpeech.set(key, candidate[field]);
    }
  }
  const preferSamePart = mode === "cloze" || mode === "definition";
  const pool = preferSamePart && samePartOfSpeech.size >= 3 ? samePartOfSpeech : options;
  q.answer = w[field];
  q.options = shuffle([q.answer, ...Array.from(pool.values()).slice(0, 3)]);
  return q;
}

function makeQueue(level) {
  const ids = shuffle(W.map((_, i) => i));
  const choose = indices => sampleByPack(indices, W, QUESTIONS_PER_ROUND);
  if (level !== 4 && level !== "review") return choose(ids).map(i => makeQuestion(i, level));

  const weakWords = level === "review" ? weak() : [];
  const focus = new Set(weakWords.length ? weakWords : missed());
  const focused = ids.filter(i => focus.has(i));
  const others = ids.filter(i => !focus.has(i));
  const pool = level === "review" && focus.size ? focused : [...focused, ...others];
  return choose(pool).map(i => {
    const unanswered = [0, 1, 2, 3].filter(t => !wordProgress(i)?.skills?.[t]);
    const needsPractice = pending(i);
    const types = needsPractice.length ? needsPractice : unanswered;
    const t = types.length ? shuffle(types)[0] : Math.floor(Math.random() * 4);
    return makeQuestion(i, t);
  });
}
function start(level){if(level!=="review"&&!unlocked(level))return;if(s.session){if(s.session.level===level){nav("quiz");return}showDialog("換一條滑雪路線？","目前的關卡進度會結束，但已獲得的金幣與單字紀錄仍保留。",()=>newSession(level));return}newSession(level)}
function newSession(level){let queue=makeQueue(level);s.session={level,queue,index:0,initial:queue.length,first:0,earned:0,answer:null,retries:0};save();nav("quiz")}
function quiz(){let r=s.session;if(!r){nav("home");return}if(r.index>=r.queue.length){finish();return}screen="quiz";let q=r.queue[r.index],w=W[q.i],meta=r.level==="review"?{icon:"🐇",name:"雪兔複習站",story:"別著急，雪兔會陪你再練一次！"}:mapLevels()[r.level];let answered=r.answer!==null,correct=answered&&r.answer.ok,progress=Math.min(100,r.index/r.queue.length*100);let prompt=q.mode==="zh-en"?w.zh:q.mode==="en-zh"?w.word:q.mode==="definition"?w.definition:q.mode==="cloze"?w.cloze:w.zh+"（"+w.pos+"）";
let instruction={ "zh-en":"選出正確的英文單字","en-zh":"選出正確的中文意思","definition":"Read the definition. Choose the word.","cloze":"Choose the word that completes the sentence.","spell":"Type the word. 輸入完整英文單字。"}[q.mode];
let controls=q.mode==="spell"?'<button class="audio small" id="toggle-hint">'+(q.hint?'隱藏字母提示':'顯示字母提示')+'</button><div id="letters" class="lettertiles '+(q.hint?'':'hide')+'" aria-label="拼字提示">'+q.tiles.map(c=>'<span class="tile">'+esc(c)+'</span>').join("")+'</div><form class="spell" id="spell-form"><input aria-label="輸入英文拼字" id="spell-input" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type here..." '+(answered?'disabled value="'+esc(r.answer.value)+'"':'required')+'><button class="primary" '+(answered?'disabled':'')+'>確認</button></form>':'<div class="options">'+q.options.map((o,i)=>'<button class="option '+(answered?(o===q.answer?'correct':o===r.answer.value?'wrong':''):'')+'" data-option="'+i+'" '+(answered?'disabled':'')+'><i>'+String.fromCharCode(65+i)+'</i>'+esc(o)+'</button>').join("")+'</div>';
let feedback=answered?'<div class="feedback '+(correct?'good':'bad')+'" role="status"><h3>'+(correct?'⭐ Excellent! +'+r.answer.reward+' 金幣':'🐇 Nice try! 稍後再練習')+'</h3><b>'+esc(w.word)+' </b> <span>'+esc(w.pos)+' '+esc(w.zh)+'</span> <button class="audio small" id="say-word">🔊 單字</button><p>'+esc(w.definition)+'</p><p><b>課本例句：</b> '+esc(w.example)+'</p><button class="audio small" id="say-example">🔊 聽例句</button></div><div class="next"><button class="primary" id="next">'+(r.index===r.queue.length-1?'完成挑戰 🏆':'下一題')+'</button></div>':'';
app.innerHTML='<div class="quiz-layout"><aside class="side"><div class="side-art">'+gearMark()+'</div><div class="side-copy"><h3>'+meta.icon+' '+meta.name+'</h3><p>'+meta.story+'</p><div class="slope"><span class="skier">⛷️</span></div></div></aside><section class="quiz"><div class="quizhead"><div class="tag">'+meta.icon+' '+meta.name+'</div><button class="secondary small" id="pause">暫停</button></div><div class="quizhead"><span class="instruction">第 '+(r.index+1)+' / '+r.queue.length+' 題'+(q.retry?' · 加強練習':'')+(s.selection.length>1?' · '+esc(allPacks().find(pack=>pack.id===w.packId).title):'')+'</span><span class="instruction">✦ +'+r.earned+'</span></div><div class="progress" aria-label="練習進度"><div style="width:'+progress+'%"></div></div><div class="instruction">'+instruction+'</div><div class="prompt">'+esc(prompt)+'</div>'+((q.mode==="en-zh"||q.mode==="definition"||q.mode==="cloze")?'<button class="audio" id="say-prompt">🔊 聽題目</button>':'')+controls+feedback+'</section></div>';
document.querySelector("#pause").onclick=()=>nav("home");let hint=document.querySelector("#toggle-hint");if(hint)hint.onclick=()=>{q.hint=!q.hint;document.querySelector("#letters").classList.toggle("hide",!q.hint);hint.textContent=q.hint?"隱藏字母提示":"顯示字母提示";save()};let say=document.querySelector("#say-prompt");if(say)say.onclick=()=>speak(q.mode==="cloze"?w.cloze.replace("___","blank"):prompt);
if(!answered){document.querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>answer(q.options[Number(b.dataset.option)]));let form=document.querySelector("#spell-form");if(form)form.onsubmit=e=>{e.preventDefault();let input=document.querySelector("#spell-input");if(input.value.trim())answer(input.value)}}else{document.querySelector("#say-word").onclick=()=>speak(w.word);document.querySelector("#say-example").onclick=()=>speak(w.example);document.querySelector("#next").onclick=()=>{r.index++;r.answer=null;save();quiz();window.scrollTo({top:0,behavior:"instant"})}}}
function answer(value){let r=s.session;if(!r||r.answer!==null)return;let q=r.queue[r.index],w=W[q.i],ok=normalize(value)===normalize(q.mode==="spell"?w.word:q.answer),rec=record(q.i);rec.tries++;let reward=0;if(ok){rec.correct++;rec.skills[q.t]=true;delete rec.pending[q.t];reward=q.retry?3:5;s.coins+=reward;r.earned+=reward;if(!q.retry)r.first++}else{rec.wrong++;rec.pending[q.t]=true;let repeat=makeQuestion(q.i,q.t);repeat.retry=true;r.queue.splice(Math.min(r.queue.length,r.index+4),0,repeat);r.retries++}r.answer={value,ok,reward};save();quiz();if(innerWidth<580)setTimeout(()=>document.querySelector(".feedback")?.scrollIntoView({behavior:"smooth",block:"nearest"}),50)}
function finish(){let r=s.session;if(!r)return;let bonus=0;if(r.level!=="review"){let prev=s.levels[r.level]||{};if(!prev.done){bonus=15;s.coins+=bonus}s.levels[r.level]={done:true,best:Math.max(prev.best||0,r.first),attempts:(prev.attempts||0)+1}}let level=r.level,earned=r.earned+bonus,first=r.first,total=r.initial,retries=r.retries;s.session=null;save();screen="complete";app.innerHTML='<section class="complete"><div class="trophy">'+(level===4?'🏆':'🌟')+'</div><div class="eyebrow">ADVENTURE COMPLETE</div><h1>'+ (level===4?(isConcert()?'Bravo, Chloe!':'Snowy Champion!'):'Well done, Chloe!')+'</h1><p>'+ (level==="review"?'雪兔複習完成！':mapLevels()[level].name+' 過關！')+'</p><p>每一次練習都讓你更厲害！</p><div class="complete-rewards">'+stat("⭐",first+"/"+total,"首次答對")+stat("❄️","+"+earned,"獲得金幣")+stat("🐇",retries,"加強練習")+'</div><div class="action-row"><button class="secondary" id="back-map">回雪山地圖</button><button class="primary" id="next-level">'+(level!=="review"&&level<4?'前往下一關':'去裝備商店')+'</button></div></section>';document.querySelector("#back-map").onclick=()=>nav("home");document.querySelector("#next-level").onclick=()=>level!=="review"&&level<4?start(level+1):nav("shop")}
function shop(){screen="shop";app.innerHTML='<section class="panel"><div class="panel-head"><div><div class="eyebrow">SKI BOUTIQUE</div><h2>🎿 Chloe 的裝備商店</h2></div><button class="secondary small" id="back">回地圖</button></div><p class="notes">用雪花金幣換取可愛裝備，裝備後會顯示在 Chloe 的角色卡上！目前裝備：'+(GEARS.find(g=>g.id===s.equipped)?.name||"基本滑雪套裝")+'</p><div class="shop-list">'+GEARS.map(g=>{let owned=s.owned.includes(g.id),equipped=s.equipped===g.id;return '<div class="gear"><div class="gear-icon">'+g.icon+'</div><h3>'+g.name+'</h3><p>'+g.desc+'</p><button data-gear="'+g.id+'" class="'+(owned?'secondary':'primary')+'" '+(!owned&&s.coins<g.cost?'disabled':'')+'>'+(equipped?'已裝備 · 卸下':owned?'裝備':'✦ '+g.cost+' 兌換')+'</button></div>'}).join("")+'</div></section>';document.querySelector("#back").onclick=()=>nav("home");document.querySelectorAll("[data-gear]").forEach(b=>b.onclick=()=>{let g=GEARS.find(g=>g.id===b.dataset.gear);if(!s.owned.includes(g.id)){if(s.coins<g.cost)return;s.coins-=g.cost;s.owned.push(g.id);s.equipped=g.id;toast("獲得 "+g.name+"！")}else{s.equipped=s.equipped===g.id?null:g.id;toast(s.equipped?"已裝備 "+g.name:"已卸下裝備")}save();shop()})}
function parent(){screen="parent";let learned=W.filter((_,i)=>mastery(i)===4).length,attempts=W.reduce((total,_,i)=>total+(wordProgress(i)?.tries||0),0);app.innerHTML='<section class="panel"><div class="panel-head"><div><div class="eyebrow">LEARNING RECORD</div><h2>📊 家長模式</h2></div><button class="secondary small" id="back">回地圖</button></div><div class="summary">'+stat("⭐",learned+"/"+W.length,"四項皆達標")+stat("🐇",weak().length,"待複習單字")+stat("✏️",attempts,"作答次數")+'</div><p class="notes">熟練度依四種題型各自答對一次計算；不是長期記憶的保證。待複習代表有答錯、尚未再次答對的題型。所有紀錄只存在這個瀏覽器。</p><button class="primary" id="review">開始錯題複習</button><div class="table-wrap"><table class="word-table"><thead><tr><th>單字</th><th>中文</th>'+SKILLS.map(x=>'<th>'+x+'</th>').join("")+'<th>錯誤次數</th><th>發音</th></tr></thead><tbody>'+W.map((w,i)=>{let rec=wordProgress(i);return '<tr><td>'+esc(w.word)+'</td><td>'+esc(w.zh)+'</td>'+SKILLS.map((_,t)=>'<td>'+(rec?.pending?.[t]?'<span class="pill">待練</span>':rec?.skills?.[t]?'<span class="pill master">✓</span>':'—')+'</td>').join("")+'<td>'+ (rec?.wrong||0)+'</td><td><button data-speak="'+i+'" aria-label="聽 '+esc(w.word)+'">🔊</button></td></tr>'}).join("")+'</tbody></table></div><section class="pack-import"><h3>新增教材</h3><p class="notes">選擇教材 JSON 檔，匯入後可回地圖勾選。 <a id="pack-template" download="content-pack-template.json">下載 JSON 範本</a></p><label for="pack-file">匯入教材 JSON</label> <input id="pack-file" type="file" accept=".json,application/json"><p id="pack-import-message" role="status"></p></section><p class="notes">清除紀錄會一併清除金幣、裝備與關卡進度，無法復原。</p><button class="danger" id="reset">清除本機學習紀錄</button></section>';document.querySelector("#back").onclick=()=>nav("home");document.querySelector("#review").onclick=()=>start("review");document.querySelectorAll("[data-speak]").forEach(b=>b.onclick=()=>speak(W[Number(b.dataset.speak)].word));document.querySelector("#reset").onclick=()=>showDialog("清除所有遊戲紀錄？","這個裝置上的關卡、單字、金幣和裝備都會重設，無法復原。",()=>{s={...empty(),packs:s.packs,selection:s.selection,chapter:s.chapter};save();parent();toast("已清除紀錄")});setupPackImport()}
function showDialog(title,body,confirm){modal.innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><div class="action-row"><button class="secondary" id="cancel">取消</button><button class="primary" id="confirm">確認</button></div>';modal.showModal();document.querySelector("#cancel").onclick=()=>modal.close();document.querySelector("#confirm").onclick=()=>{modal.close();confirm()}}
document.querySelector("#home").onclick=()=>nav("home");document.querySelector("#shop").onclick=()=>nav("shop");document.querySelector("#parent").onclick=()=>nav("parent");
for(let i=0;i<28;i++){let f=document.createElement("span");f.className="flake";f.textContent=i%3===0?"❄":"•";f.style.cssText="left:"+Math.random()*100+"%;animation-duration:"+(9+Math.random()*14)+"s;animation-delay:-"+Math.random()*20+"s;font-size:"+(8+Math.random()*14)+"px";document.querySelector(".snow").append(f)}
save();home();
