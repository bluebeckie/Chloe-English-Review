const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const elements=new Map(),storage=new Map();
const el=()=>({style:{},classList:{toggle(){}},append(){},textContent:"",innerHTML:"",showModal(){},close(){}});
const document={querySelector(k){if(!elements.has(k))elements.set(k,el());return elements.get(k)},querySelectorAll(){return []},createElement:el};
const ctx=vm.createContext({window:{scrollTo(){}},document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},innerWidth:1000,setTimeout(){},clearTimeout(){},console,assert});
vm.runInContext(fs.readFileSync("dist/words.js","utf8"),ctx);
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
