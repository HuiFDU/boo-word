const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
assert.match(html,/questions\.js/);
assert.ok(html.indexOf('questions.js')<html.indexOf('app.js'),'load questions before app');
for(const file of ['app.js','audio.js','companions.js']) new vm.Script(read(file));
const ctx={window:{}};
vm.runInNewContext(read('questions.js'),ctx);
const qs=ctx.window.BOO_QUESTIONS;
assert.ok(Array.isArray(qs) && qs.length>=18 && qs.length<=24);
assert.equal(new Set(qs.map(q=>q.id)).size,qs.length);
const types=['letters','sentence','reading'];
for(const q of qs) {
  assert.ok(q.id && q.prompt && q.explanation);
  assert.equal(q.type,types[q.chapter-1]);
  assert.ok(q.options.length>=3 && q.options.length<=4 && new Set(q.options).size===q.options.length);
  assert.ok(Number.isInteger(q.answer) && q.answer>=0 && q.answer<q.options.length);
  if(q.type==='reading') assert.ok(typeof q.passage==='string' && q.passage.trim().split(/\s+/).length>=40);
}
for(const [i,t] of types.entries()) assert.ok(qs.filter(q=>q.chapter===i+1&&q.type===t).length>=5);
assert.ok(new Set(qs.filter(q=>q.type==='reading').map(q=>q.passage)).size>=3);
for(const f of ['scene.webp','ghost.webp','notebook.webp','lumi.webp','letter-loft.webp','sentence-hall.webp','reading-room.webp','castle-arrival.webp','santa-workshop.webp','star-tower.webp','pet-dog.webp','pet-owl.webp','pet-rabbit.webp','pet-fox.webp','santa-festive.webp','star-halloween.webp','christmas-ornament.webp','halloween-pumpkin.webp','castle-key.webp']) {
  const b=fs.readFileSync(path.join(root,'assets',f));
  assert.ok(b.length>1000 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP',f);
}
// ---- Fresh practice pairs ----
const pairs=ctx.window.BOO_PRACTICE_PAIRS;
assert.ok(Array.isArray(pairs)&&pairs.length>=3,'authored practice pairs exist');
const srcById=new Map(qs.map(q=>[q.id,q]));
const seenSources=new Set(),seenIds=new Set();
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const appears=(text,needle)=>new RegExp('(^|[^A-Za-z])'+esc(needle)+'([^A-Za-z]|$)','i').test(text);
for(const p of pairs){
  const s=srcById.get(p.sourceId);
  assert.ok(s,'pair source exists: '+p.sourceId);
  assert.ok(!seenSources.has(p.sourceId),'one pair per source: '+p.sourceId); seenSources.add(p.sourceId);
  assert.ok(p.id&&!seenIds.has(p.id)&&!srcById.has(p.id),'unique pair id: '+p.id); seenIds.add(p.id);
  assert.equal(p.type,s.type); assert.equal(p.chapter,s.chapter);
  assert.notEqual(p.prompt,s.prompt,'prompt differs: '+p.id);
  assert.ok(p.options.length>=3&&p.options.length<=4&&new Set(p.options).size===p.options.length,'options: '+p.id);
  assert.ok(Math.abs(p.options.length-s.options.length)<=1,'difficulty (option count): '+p.id);
  assert.notEqual([...p.options].sort().join('|'),[...s.options].sort().join('|'),'option set differs: '+p.id);
  assert.ok(Number.isInteger(p.answer)&&p.answer>=0&&p.answer<p.options.length,'answer index: '+p.id);
  assert.ok(p.explanation&&p.clue&&p.gloss&&p.storyTag&&p.keyword,'authored fields: '+p.id);
  assert.ok(p.prompt.toLowerCase().includes(p.keyword.toLowerCase()),'keyword in prompt: '+p.id);
  const right=p.options[p.answer];
  for(const field of ['clue','gloss']) {
    assert.ok(!appears(p[field],right),'no answer leak in '+field+': '+p.id);
    if(p.word) assert.ok(!appears(p[field],p.word),'no word leak in '+field+': '+p.id);
  }
  assert.ok(!appears(p.clue,p.evidence||'\u0000'),'clue does not quote evidence: '+p.id);
  if(p.type==='letters'){
    const m=/\b([A-Za-z]+)(_+)([A-Za-z]+)\b/.exec(p.prompt);
    assert.ok(m&&m.length,'letter gap: '+p.id);
    assert.equal(m[1]+right+m[3],p.word,'answer completes word: '+p.id);
    assert.equal(right.length,m[2].length,'gap length matches answer: '+p.id);
    assert.ok(p.speakSentence.includes(p.word));
    assert.notEqual(p.word,s.word);
    assert.ok(!/_/.test(p.prompt.replace(m[0],'')),'single gap: '+p.id);
  }
  if(p.type==='sentence') assert.equal(p.prompt.split('___').length,2,'single blank: '+p.id);
  if(p.type==='reading'){
    assert.ok(p.passage.trim().split(/\s+/).length>=40,'passage length: '+p.id);
    assert.notEqual(p.passage,s.passage,'new passage: '+p.id);
    assert.ok(!qs.some(q=>q.passage===p.passage),'passage not reused: '+p.id);
    assert.ok(p.passage.includes(p.evidence),'evidence in passage: '+p.id);
  }
}
for(const [i,t] of types.entries()) assert.ok(pairs.some(p=>p.chapter===i+1&&p.type===t),'pair for chapter '+(i+1));
assert.ok(qs.some(q=>!seenSources.has(q.id)),'some cards stay unpaired (fallback is exercised)');

// ---- Static regression checks of the app wiring ----
const app=read('app.js'),css=read('style.css');
for(const k of ['boo-word.v1.solved','boo-word.v1.mistakes','boo-word.v3.mastered','boo-word.v3.meta','boo-word.v2.sound']) assert.ok(app.includes(k),'save key kept: '+k);
assert.ok(app.includes('boo-word.v4.fresh')&&app.includes('BOO_PRACTICE_PAIRS'),'fresh key and pairs wired');
assert.ok(app.includes('remember(keys.mistakes, mistakes, cardId(q))'),'one notebook card per source id');
assert.equal(app.split('remember(keys.solved, solved, q.id)').length-1,1,'solved written once');
assert.match(app,/session\.mode === "story"\) \{\s*const wasSolved/,'solved only written in story mode');
assert.equal(app.split('meta.stars[ch] = earned').length-1,1,'stars written only by recordChapterStars');
assert.ok(!/freshMastered[^\n]*meta\.stars|meta\.stars[^\n]*freshMastered/.test(app),'fresh mastery does not touch stars');
assert.ok(app.includes('"Try again"')&&app.includes('session.tried.has(idx)')&&app.includes('choice.dataset.result = "tried"'),'campaign retry kept');
assert.ok(app.includes('isCardDone(q)')&&app.includes('sourceOfFresh.get(raw)'),'fresh mastery and de-dup wired');
assert.ok(/mastery-pill\.fresh/.test(css)&&/mastery-pill\.earlier/.test(css));
assert.ok(!css.split('\n').filter(l=>/mastery-pill\.(fresh|earlier)/.test(l)).some(l=>/animation|transition/.test(l)),'new styles add no motion');
assert.ok(css.includes('prefers-reduced-motion'),'reduced-motion rules kept');

console.log('PASS: '+qs.length+' question records, '+pairs.length+' authored practice pairs, 3 chapters, scripts and 19 WebP resources.');

