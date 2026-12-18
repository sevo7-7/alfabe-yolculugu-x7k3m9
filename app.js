(() => {
  'use strict';
  const ADS_LIVE = false;
  const STORAGE_KEY = 'alfabe-yolculugu-v1';
  const LETTERS = ILLER[0].sorular.map(item => item.harf);
  const views = ['homeView', 'mapView', 'gameView', 'resultView', 'settingsView', 'storeView', 'themeView', 'huntMapView', 'huntView', 'huntResultView'];
  const $ = id => document.getElementById(id);
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; } };
  let saved = safeRead();
  let settings = { mode: saved.mode === 'timed' ? 'timed' : 'calm', size: ['normal', 'large', 'larger'].includes(saved.size) ? saved.size : 'normal', sound: saved.sound === true };
  let completed = saved.completed && typeof saved.completed === 'object' ? saved.completed : {};
  let coins = Number.isSafeInteger(saved.coins) && saved.coins >= 0 ? saved.coins : 5;
  let streak = Number.isSafeInteger(saved.streak) && saved.streak > 0 ? saved.streak : 0;
  let lastStreakDate = typeof saved.lastStreakDate === 'string' ? saved.lastStreakDate : '';
  let questDate = saved.questDate === localDate() ? saved.questDate : localDate();
  let questDone = questDate === saved.questDate && saved.questDone === true;
  let themes = Array.isArray(saved.themes) ? [...new Set(['purple', ...saved.themes.filter(x => ['sunset','forest','ocean'].includes(x))])] : ['purple'];
  let theme = ['purple','sunset','forest','ocean'].includes(saved.theme) && themes.includes(saved.theme) ? saved.theme : 'purple';
  let milestones = Array.isArray(saved.milestones) ? [...new Set(saved.milestones.filter(x => [10,25,50].includes(x)))] : [];
  let hunt = saved.hunt && typeof saved.hunt === 'object' ? saved.hunt : { stars: {}, superDone: {} };
  hunt.stars = hunt.stars && typeof hunt.stars === 'object' ? hunt.stars : {};
  hunt.superDone = hunt.superDone && typeof hunt.superDone === 'object' ? hunt.superDone : {};
  let huntRun = null, huntResult = null;
  let run = null, toastTimer = 0;
  function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: settings.mode, size: settings.size, sound: settings.sound, completed, coins, giftDate: saved.giftDate || '', streak, lastStreakDate, questDate, questDone, themes, theme, milestones, hunt })); } catch { showToast('Bu cihazda kayıt yapılamadı.'); } }
  function paintCoins(old = coins) { ['coinCount', 'homeCoinCount', 'panelCoinCount'].forEach(id => { if ($(id)) $(id).textContent = coins; }); if (old !== coins) { document.querySelectorAll('#coinCount,#homeCoinCount').forEach(node => { node.classList.remove('coin-pop'); void node.offsetWidth; node.classList.add('coin-pop'); }); } }
  function spend(amount) { if (coins < amount) return false; const old = coins; coins -= amount; paintCoins(old); persist(); playTone('coin'); return true; }
  function localDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function updateGift() { const taken = saved.giftDate === localDate(); $('dailyGift').disabled = taken; $('dailyGift').textContent = taken ? 'Yarın tekrar gel' : `Günlük hediye · +${3 + Math.min(Math.max(0, streak - 1), 4)}`; {const dh=$('dailyHunt');if(dh){const done=hunt.daily===localDate();dh.querySelector('small').textContent=done?'Bugün tamamlandı ✓ · yarın yenisi':'Her gün yeni · +5 jeton';dh.classList.toggle('done',done);}}$('streakCount').textContent = `🔥 ${streak} gün seri`; $('questProgress').textContent = questDone ? '✓' : '0/1'; const total=Object.values(completed).reduce((n,x)=>n+Number(x||0),0)+Object.values(hunt.stars).reduce((n,x)=>n+Number(x||0),0); const target=[10,25,50].find(n=>!milestones.includes(n)); $('milestoneLine').textContent = target ? `Sonraki ödül: ${target} ★ = özel tema${total>=target?' · hazır!':` · ${total}/${target}`}` : 'Tüm yıldız ödülleri alındı!'; }
  function setTheme(name) { theme=name; document.documentElement.dataset.theme=name; persist(); }
  function playTone(kind) {
    if (!settings.sound) return;
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = context.createOscillator(), gain = context.createGain();
      const notes = { correct: [660, 880], wrong: [240, 180], star: [660, 990] }[kind] || [440];
      oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(notes[0], context.currentTime);
      if (notes[1]) oscillator.frequency.setValueAtTime(notes[1], context.currentTime + .09);
      gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(.08, context.currentTime + .015); gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .22);
      oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .23); oscillator.onended = () => context.close();
    } catch { /* Ses desteği olmayan tarayıcıda sessizce devam et. */ }
  }
  function setMascotMood(mood) { document.querySelectorAll('.mascot').forEach(node => { node.classList.remove('mood-happy', 'mood-sad'); if (mood !== 'normal') node.classList.add(`mood-${mood}`); }); }
  function showToast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2400); }
  function showView(id) { views.forEach(view => { $(view).hidden = view !== id; }); window.scrollTo(0, 0); }
  function navigate(hash) { if (location.hash !== `#${hash}`) location.hash = hash; }
  function showHome() { showView('homeView'); navigate('home'); }
  function showMap() { showView('mapView'); navigate('map'); }
  function make(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
  function cityUnlocked(i) { return i === 0 || Number(completed[ILLER[i - 1].id] || 0) >= 1; }
  function renderMap() {
    const stops = $('stops'); stops.replaceChildren();
    const cities = [...ILLER.map(c => ({ name: c.ad, id: c.id })), ...['Antalya', 'Trabzon'].map(name => ({ name, id: '' }))];
    let openCount = 0;
    cities.forEach((city, index) => {
      const open = Boolean(city.id) && cityUnlocked(index); if (open) openCount += 1;
      const isComplete = Boolean(city.id && Object.prototype.hasOwnProperty.call(completed, city.id));
      const wrap = make(open ? 'button' : 'div', 'stop' + (open ? '' : ' locked') + (isComplete ? ' completed' : ''));
      if (open) { wrap.type = 'button'; wrap.dataset.city = city.id; wrap.setAttribute('aria-label', city.name + ' turunu başlat' + (isComplete ? ', ' + completed[city.id] + ' yıldız' : '')); }
      const pin = make('span', 'stop-pin', open ? Array.from(city.name)[0] : '🔒');
      const details = make('span'); details.append(make('span', 'stop-name', city.name));
      if (isComplete) details.append(make('span', 'stop-stars', completed[city.id] ? '★'.repeat(completed[city.id]) : 'Tur tamamlandı'));
      else if (!open) details.append(make('span', 'stop-note', city.id ? (ILLER[index - 1].ad + ' turunda 1 ★ kazan') : 'Yakında'));
      wrap.append(pin, details); stops.append(wrap);
      if (index === 0) wrap.setAttribute('role', 'group');
    });
    $('progressCount').textContent = 'Açılan il: ' + openCount + '/81';
    $('starCount').textContent = Object.values(completed).reduce((sum, count) => sum + Number(count || 0), 0) + Object.values(hunt.stars).reduce((sum, count) => sum + Number(count || 0), 0);
  }
  function normalize(value) {
    return String(value).trim().toLocaleLowerCase('tr').replace(/[.,!?;:()[\]{}"'“”‘’…—–-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function compareForm(value) {
    return normalize(value).replace(/[ıi]/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u');
  }
  function isCorrect(value, question) { const answer = compareForm(value); return question.kabul.some(item => compareForm(item) === answer); }
  function renderLetters() {
    const grid = $('letterGrid'); grid.replaceChildren();
    let counts = { correct: 0, wrong: 0, passed: 0 };
    run.questions.forEach((q, index) => {
      if (q.state !== 'pending') counts[q.state] += 1;
      const cell = make('div', `letter-cell${index === run.order[run.index] ? ' current' : ''}${q.state !== 'pending' ? ` ${q.state}` : ''}`, q.harf);
      cell.setAttribute('aria-label', `${q.harf}: ${q.state === 'pending' ? 'bekliyor' : q.state === 'correct' ? 'doğru' : q.state === 'wrong' ? 'yanlış' : 'pas'}`);
      cell.classList.add(`letter-pos-${index}`);
      grid.append(cell);
    });
    $('correctCount').textContent = `✓ ${counts.correct}`; $('wrongCount').textContent = `✕ ${counts.wrong}`; $('passCount').textContent = `↻ ${counts.passed}`;
  }
  function renderQuestion() {
    if (!run) return;
    if (run.index >= run.order.length) { finishRun(); return; }
    setMascotMood('normal');
    const q = run.questions[run.order[run.index]];
    q.hints = q.hints || { first: false, count: false, letters: [] };
    $('questionPosition').textContent = `${run.index + 1}. soru · ${q.harf} harfi`;
    $('activeLetter').textContent = q.harf; $('questionText').textContent = q.soru;
    $('answerInput').value = ''; $('feedback').replaceChildren(); $('feedback').className = 'feedback';
    $('hintLine').hidden = true; $('hintLine').textContent = ''; $('hintBackdrop').hidden = true; $('hintButton').classList.add('hint-pulse'); $('hintButton').querySelector('.hint-bubble').hidden = false; clearTimeout(run.hintBubbleTimer); run.hintBubbleTimer=setTimeout(()=>{ $('hintButton').classList.remove('hint-pulse'); $('hintButton').querySelector('.hint-bubble').hidden=true; },3000);
    $('submitAnswer').disabled = false; renderLetters(); $('answerInput').focus({ preventScroll: true }); updateTimer();
  }
  function updateTimer() {
    if (!run || settings.mode !== 'timed') { $('timer').textContent = ''; return; }
    const left = Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000));
    $('timer').textContent = `Kalan süre: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (!left) finishRun();
  }
  let currentCity = ILLER[0].id;
  function startGame(cityId) {
    if (typeof cityId === 'string') currentCity = cityId;
    const city = ILLER.find(c => c.id === currentCity) || ILLER[0]; currentCity = city.id; $('gameTitle').textContent = city.ad + ' turu'; { const ps = $('playButton').querySelector('span'); if (ps) ps.textContent = '· ' + city.ad + ' durağı'; }
    const questions = city.sorular.map(item => ({ ...item, state: 'pending', given: '', retry: false }));
    run = { city, questions, order: questions.map((_, index) => index), index: 0, deadline: settings.mode === 'timed' ? Date.now() + 240000 : 0, finished: false };
    showView('gameView'); navigate('map'); renderQuestion();
  }
  function advance() { if (!run) return; run.index += 1; renderQuestion(); }
  function answer() {
    if (!run || run.index >= run.order.length) return;
    const input = $('answerInput'); const value = input.value.trim();
    if (!value) { showToast('Önce cevabını yaz.'); input.focus(); return; }
    const q = run.questions[run.order[run.index]]; q.given = value;
    if (isCorrect(value, q)) { q.state = 'correct'; $('feedback').textContent = 'Doğru cevap! ✨ +1'; $('feedback').className = 'feedback good'; $('activeLetter').classList.add('pop'); setMascotMood('happy'); playTone('correct'); }
    else { q.state = 'wrong'; $('feedback').textContent = `Bu kez olmadı. Doğru cevap: ${q.cevap}`; $('feedback').className = 'feedback bad'; $('activeLetter').classList.add('shake'); setMascotMood('sad'); playTone('wrong'); }
    if (q.neden) $('feedback').append(make('span', 'reason-inline', `Neden doğru? ${q.neden}`));
    setTimeout(() => $('activeLetter').classList.remove('pop', 'shake'), 500);
    renderLetters(); $('submitAnswer').disabled = true;
    setTimeout(advance, 650);
  }
  function pass() {
    if (!run || run.index >= run.order.length) return;
    const qi = run.order[run.index], q = run.questions[qi];
    if (!q.retry) { q.state = 'passed'; q.retry = true; run.order.push(qi); }
    else q.state = 'passed';
    advance();
  }
  function starCount(correct) { return correct >= 24 ? 3 : correct >= 18 ? 2 : correct >= 10 ? 1 : 0; }
  function finishRun() {
    if (!run || run.finished) return;
    run.finished = true;
    run.questions.forEach(q => { if (q.state === 'pending') q.state = 'passed'; });
    const correct = run.questions.filter(q => q.state === 'correct').length;
    const wrong = run.questions.filter(q => q.state === 'wrong').length;
    const passed = run.questions.filter(q => q.state === 'passed').length;
    const stars = starCount(correct);
    setMascotMood(stars >= 2 ? 'happy' : 'normal'); if (stars) playTone('star');
    const timedRun = run.deadline > 0, oldStars = Number(completed[run.city.id] || 0), unit = timedRun ? 2 : 1, earned = stars > oldStars ? (stars - oldStars) * 2 * unit : (stars ? unit : 0); const oldCoins = coins; coins += earned; paintCoins(oldCoins); $('earnedCoins').textContent = timedRun && stars ? `+${earned} jeton (süreli bonus ×2)` : `+${earned} jeton`;
    if (!questDone) { questDone=true; coins+=2; $('earnedCoins').textContent += ' · Günlük görev +2'; }
    completed[run.city.id] = Math.max(completed[run.city.id] || 0, stars);
    const totalStars=Object.values(completed).reduce((n,x)=>n+Number(x||0),0)+Object.values(hunt.stars).reduce((n,x)=>n+Number(x||0),0);
    [10,25,50].forEach(target=>{if(totalStars>=target&&!milestones.includes(target)){milestones.push(target);coins+=5;$('earnedCoins').textContent+=' · Yıldız ödülü +5';}});
    $('nearStar').textContent = stars<3 ? `Bir yıldız daha için ${correct<10?10-correct:correct<18?18-correct:24-correct} doğru daha!` : '';
    paintCoins(); updateGift(); persist(); renderMap(); $('resultStars').textContent = stars ? '★'.repeat(stars) : '☆'; $('resultStars').setAttribute('aria-label', `${stars} yıldız`);
    $('resultCounts').textContent = `Doğru: ${correct} · Yanlış: ${wrong} · Pas: ${passed}`;
    $('resultScore').textContent = '0/28 doğru'; countUp(correct);
    $('resultStars').replaceChildren(); for (let i = 0; i < stars; i++) { const star = make('span', `star-pop star-${i}`, '★'); $('resultStars').append(star); }
    if (stars === 3) confetti($('resultView'));
    buildReview(); showView('resultView');
  }
  function countUp(target) { let n = 0; const node = $('resultScore'); const step = () => { n = Math.min(target, n + Math.max(1, Math.ceil(target / 18))); node.textContent = `${n}/28 doğru`; if (n < target) setTimeout(step, 45); }; step(); }
  function confetti(parent) { for (let i = 0; i < 18; i++) { const bit = make('span', `confetti confetti-x-${i % 9} confetti-delay-${i % 6}`); bit.textContent = i % 2 ? '✦' : '•'; parent.append(bit); setTimeout(() => bit.remove(), 1700); } }
  function buildReview() {
    const box = $('answerReview'); box.replaceChildren();
    run.questions.forEach(q => {
      const item = make('article', 'review-item');
      item.append(make('strong', '', `${q.harf} · ${q.state === 'correct' ? 'Doğru' : q.state === 'passed' ? 'Pas' : 'Yanlış'} — Doğru cevap: ${q.cevap}`));
      const question = make('p', '', q.soru); item.append(question);
      if (q.neden) item.append(make('p', '', `Neden doğru? ${q.neden}`));
      box.append(item);
    });
    if (run.questions.every(q => q.state === 'correct')) box.prepend(make('p', '', 'Bütün cevaplar doğru. Tebrikler!'));
  }
  function shareText() { const correct = run.questions.filter(q => q.state === 'correct').length; const emojis = run.questions.map(q => q.state === 'correct' ? '🟩' : q.state === 'wrong' ? '🟥' : '🟨').join(''); return `Alfabe Yolculuğu: ${run.city.ad} turu ${correct}/28 ${emojis}`; }
  async function share(text) {
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (error) { if (error.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); showToast('Panoya kopyalandı.'); }
    catch { showToast('Paylaşım desteklenmiyor; metni seçip kopyalayabilirsin.'); }
  }
  function openSettings() { $('sizeSelect').value = settings.size; $('soundToggle').checked = settings.sound; showView('settingsView'); }
  function showStore() { showView('storeView'); }
  function renderThemes() { const root=$('themeChoices'); root.replaceChildren(); [['purple','Mor gece',0],['sunset','Gün batımı',8],['forest','Orman',12],['ocean','Okyanus',16]].forEach(([id,label,cost])=>{const card=make('article','theme-card');const sw=make('span','theme-swatch');sw.style.background=({purple:'linear-gradient(135deg,#6a4aa9,#231b58)',sunset:'linear-gradient(135deg,#ff9b70,#b0388f)',forest:'linear-gradient(135deg,#6fd08c,#1d5a49)',ocean:'linear-gradient(135deg,#5cc8ff,#1a3f8f)'})[id];const nm=make('div','theme-name');nm.append(sw,make('strong','',label));card.append(nm);const unlocked=themes.includes(id);const button=make('button','secondary-button',unlocked?(theme===id?'Uygulandı':'Uygula'):`🔒 ${cost} jeton`);button.type='button';button.disabled=unlocked&&theme===id;button.addEventListener('click',()=>{if(unlocked){setTheme(id);renderThemes();return;}if(!spend(cost)){showToast('Jeton yetmiyor.');return;}themes.push(id);setTheme(id);renderThemes();});card.append(button);root.append(card);}); }
  function showThemes() { renderThemes(); showView('themeView'); }
  function hintMask(q, reveal = []) { const chars = Array.from(q.cevap); const set = new Set(reveal); return chars.map((c,i) => /\s/.test(c) ? '　' : set.has(i) ? c.toLocaleUpperCase('tr') : '_').join(' '); }
  function showHint(text) { $('hintLine').textContent = text; $('hintLine').hidden = false; }
  function renderHintOptions() {
    const list = $('hintOptions'); list.replaceChildren(); $('panelCoinCount').textContent = coins;
    const q = run.questions[run.order[run.index]], chars = Array.from(q.cevap), letters = chars.map((c,i)=>/[\p{L}]/u.test(c)?i:-1).filter(i=>i>=0);
    const options = [
      ['İlk harf',1,'Cevabın ilk harfini aç.',q.hints.first,()=>{q.hints.first=true;showHint(`İlk harf: ${chars.find(c=>/[\p{L}]/u.test(c)).toLocaleUpperCase('tr')}`);}],
      ['Harf sayısı',1,'Cevaptaki harfleri ve kelime aralarını göster.',q.hints.count,()=>{q.hints.count=true;showHint(`${letters.length} harf · ${chars.map(c=>/\s/.test(c)?'　':'_').join(' ')}`);}],
      ['Bir harf daha',2,'Maskede kapalı bir harf aç.',q.hints.letters.length>=letters.length,()=>{const remaining=letters.filter(i=>!q.hints.letters.includes(i));const index=remaining[Math.floor(Math.random()*remaining.length)];q.hints.letters.push(index);showHint(hintMask(q,q.hints.letters));}],
      ['Cevabı göster',5,'Cevap gösterilir ve bu soru yanlış sayılır.',false,()=>{q.state='wrong';q.given='';const feedback=$('feedback');feedback.replaceChildren();feedback.textContent=`Cevap: ${q.cevap}`;feedback.className='feedback bad';if(q.neden)feedback.append(make('span','reason-inline',`Neden doğru? ${q.neden}`));renderLetters();$('submitAnswer').disabled=true;$('hintBackdrop').hidden=true;playTone('wrong');setTimeout(advance,1300);}]
    ];
    options.forEach(([title,cost,desc,used,action])=>{const b=make('button','hint-option');b.type='button';b.disabled=used||coins<cost;b.append(make('strong','',`${title} · ${cost} jeton`),make('span','',desc),make('small','',used?'Zaten açık':coins<cost?'Jeton yetmiyor':'Seç'));b.addEventListener('click',()=>{if(b.disabled||!spend(cost))return;action();if(!$('hintBackdrop').hidden){$('hintBackdrop').hidden=true;$('answerInput').focus({preventScroll:true});}});list.append(b);});
  }
  function openHints(){if(!run||run.finished)return;renderHintOptions();$('hintBackdrop').hidden=false;$('hintClose').focus();}
  function closeHints(){ $('hintBackdrop').hidden=true;$('hintButton').focus(); }
  function reportQuestion() { const q = run.questions[run.order[run.index]]; share(`Soru: ${q.soru} Cevap: ${q.cevap} Harf: ${q.harf}. Şu hata var:`); }
  function huntMap() {
    const root = $('huntMap'); root.replaceChildren();
    AVLAR.forEach((_, i) => { const n=i+1, stars=Number(hunt.stars[n]||0), unlocked=n===1||Number(hunt.stars[n-1]||0)>0; const b=make('button',`hunt-tile${unlocked?'':' locked'}`); b.type='button'; b.disabled=!unlocked; b.append(make('strong','',String(n)),make('span','',stars?'★'.repeat(stars):unlocked?'☆':'🔒')); b.addEventListener('click',()=>startHunt(n)); root.append(b); });
  }
  function showHuntMap(){huntMap();showView('huntMapView');navigate('huntmap');}
  function startHunt(n,daily){const p=AVLAR[n-1];$('huntFeedback').textContent='';$('huntFeedback').className='feedback';huntRun={daily:!!daily,n,p,letters:Array.from(p.harfler),used:[],found:new Set(),finished:false};showView('huntView');navigate('hunt');renderHunt();}
  function renderHunt(){if(!huntRun)return; $('huntPosition').textContent=`Bulmaca ${huntRun.n}/${AVLAR.length}`; $('huntWord').textContent=huntRun.used.map(i=>huntRun.letters[i]).join(''); const root=$('huntLetters');root.replaceChildren();huntRun.letters.forEach((letter,i)=>{const b=make('button',`hunt-letter${huntRun.used.includes(i)?' used':''}`,letter);b.type='button';b.disabled=huntRun.used.includes(i);b.dataset.i=i;b.addEventListener('click',e=>{if(e.detail===0&&!huntRun.used.includes(i)){huntRun.used.push(i);renderHunt();}});root.append(b);}); {const tot=huntRun.p.kelimeler.length,f=huntRun.found.size,need=[.4,.65,.9].map(r=>Math.ceil(tot*r-1e-9)),st=need.filter(n=>f>=n).length;$('huntProgressText').textContent=st>=3?`Bulunan: ${f}/${tot} · ★★★ tamam!`:`Bulunan: ${f}/${tot} · ${"★".repeat(st+1)} için ${need[st]-f} kelime daha`;}$('huntProgress').style.width=`${huntRun.found.size/huntRun.p.kelimeler.length*100}%`;const chips=$('huntFound');chips.replaceChildren();[...huntRun.found].forEach(w=>chips.append(make('span','hunt-chip',w))); }
  function huntRemove(){if(huntRun&&huntRun.used.length){huntRun.used.pop();renderHunt();}}
  function huntSubmit(){if(!huntRun)return;const word=huntRun.used.map(i=>huntRun.letters[i]).join('').toLocaleUpperCase('tr');if(huntRun.found.has(word)){ $('huntFeedback').textContent='Zaten buldun';$('huntFeedback').className='feedback bad';}else if(huntRun.p.kelimeler.includes(word)){huntRun.found.add(word);const score={3:1,4:2,5:4,6:6,7:10}[word.length]||0;$('huntFeedback').textContent=`Harika! +${score} puan`;if(word.length>=6&&word!==huntRun.p.ana){coins+=1;paintCoins();persist();$('huntFeedback').textContent+=' · uzun kelime +1 jeton';} $('huntFeedback').className='feedback good';$('huntWord').classList.add('hunt-celebrate');setTimeout(()=>$('huntWord').classList.remove('hunt-celebrate'),450);if(word===huntRun.p.ana&&!hunt.superDone[huntRun.n]){hunt.superDone[huntRun.n]=true;coins+=3;paintCoins();$('huntFeedback').textContent='Süper kelime! +3 jeton';persist();}renderHunt();if(huntRun.found.size===huntRun.p.kelimeler.length)finishHunt();}else{$('huntFeedback').textContent='Bu kelime listede yok';$('huntFeedback').className='feedback bad';$('huntWord').classList.add('hunt-shake');setTimeout(()=>$('huntWord').classList.remove('hunt-shake'),400);}huntRun.used=[];renderHunt();}
  function finishHunt(){if(!huntRun||huntRun.finished)return;huntRun.finished=true;const ratio=huntRun.found.size/huntRun.p.kelimeler.length;const stars=ratio>=.9?3:ratio>=.65?2:ratio>=.4?1:0;const old=Number(hunt.stars[huntRun.n]||0),earned=Math.max(0,stars-old);hunt.stars[huntRun.n]=Math.max(old,stars);const earnedC=earned*2;coins+=earnedC;let dailyTxt='';if(huntRun.daily&&hunt.daily!==localDate()){hunt.daily=localDate();coins+=5;dailyTxt=' · Günün bulmacası +5';}if(!questDone){questDone=true;coins+=2;}const totalStars=Object.values(completed).reduce((n,x)=>n+Number(x||0),0)+Object.values(hunt.stars).reduce((n,x)=>n+Number(x||0),0);[10,25,50].forEach(target=>{if(totalStars>=target&&!milestones.includes(target)){milestones.push(target);coins+=5;}});paintCoins();persist();renderMap();$('huntResultStars').textContent=stars?'★'.repeat(stars):'☆';$('huntResultCounts').textContent=`Bulunan: ${huntRun.found.size}/${huntRun.p.kelimeler.length} · +${earnedC} jeton${dailyTxt}`;huntRun.shareText=`Alfabe Yolculuğu · Kelime Avı ${huntRun.daily?'(Günün bulmacası) ':''}${stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'☆☆☆'} ${huntRun.found.size}/${huntRun.p.kelimeler.length} kelime`;const missed=huntRun.p.kelimeler.filter(w=>!huntRun.found.has(w));$('huntMissedTitle').textContent=missed.length?'Kaçırdıkların':'';$('huntMissed').replaceChildren(...missed.map(w=>make('span','hunt-chip',w)));$('huntNext').hidden=huntRun.n>=AVLAR.length;$('huntNext').disabled=stars===0&&!old;updateGift();showView('huntResultView');}
  function huntHint(kind){if(!huntRun)return;const remain=huntRun.p.kelimeler.filter(w=>!huntRun.found.has(w));if(!remain.length)return;const cost=kind==='first'?1:4;if(!spend(cost)){showToast('Jeton yetmiyor.');return;}const word=remain[Math.floor(Math.random()*remain.length)];if(kind==='first'){const ch=Array.from(word),k=ch.length>=5?2:1;const hl=`İpucu: ${ch.slice(0,k).join(' ')} ${ch.slice(k).map(()=> '_').join(' ')}`;$('huntFeedback').textContent=hl;showToast(hl);}else{huntRun.found.add(word);if(word===huntRun.p.ana&&!hunt.superDone[huntRun.n]){hunt.superDone[huntRun.n]=true;coins+=3;paintCoins();}renderHunt();if(huntRun.found.size===huntRun.p.kelimeler.length)finishHunt();}$('huntHintBackdrop').hidden=true;}
  function mixHunt(){if(!huntRun)return;huntRun.letters.sort(()=>Math.random()-.5);huntRun.used=[];renderHunt();}
  $('stops').addEventListener('click', event => { const stop = event.target.closest('.stop'); if (stop && stop.dataset.city) startGame(stop.dataset.city); });
  $('settingsButton').addEventListener('click', openSettings); $('settingsHome').addEventListener('click', openSettings); $('settingsMap').addEventListener('click', openSettings);
  $('questionRoad').addEventListener('click', showMap); $('playButton').addEventListener('click', () => startGame()); $('replayButton').addEventListener('click', () => startGame());
  $('mapHome').addEventListener('click', showHome); $('settingsBack').addEventListener('click', showHome);
  $('dailyGift').addEventListener('click',()=>{if(saved.giftDate===localDate())return;const today=localDate();const d=new Date();d.setDate(d.getDate()-1);const yesterday=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;streak=lastStreakDate===yesterday?streak+1:1;lastStreakDate=today;const old=coins;coins+=3+Math.min(streak-1,4);saved.giftDate=today;paintCoins(old);persist();updateGift();});
  $('storeOpenHome').addEventListener('click',showStore); $('storeOpenSettings').addEventListener('click',showStore); $('storeBack').addEventListener('click',showHome); $('themeOpen').addEventListener('click',showThemes); $('themeBack').addEventListener('click',showHome);
  $('adRewardButton').addEventListener('click',()=>{if(!ADS_LIVE)showToast('Reklam henüz bağlı değil (taslak).');});
  $('wordHunt').addEventListener('click',showHuntMap);
  $('huntHome').addEventListener('click',showHome);$('huntToMap').addEventListener('click',showHuntMap);$('huntSubmit').addEventListener('click',huntSubmit);$('huntDelete').addEventListener('click',huntRemove);$('huntShuffle').addEventListener('click',mixHunt);$('huntFinish').addEventListener('click',()=>{if(window.confirm('Bu turu bitirmek istiyor musun?'))finishHunt();});$('huntHint').addEventListener('click',()=>{$('huntCoins').textContent=coins;$('huntHintBackdrop').hidden=false;});$('huntHintClose').addEventListener('click',()=>$('huntHintBackdrop').hidden=true);(()=>{const ring=$('huntLetters');let drag=null;ring.style.touchAction='none';const letterAt=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('.hunt-letter'):null;};
ring.addEventListener('pointerdown',e=>{if(!huntRun)return;const b=e.target.closest('.hunt-letter');if(!b)return;const i=Number(b.dataset.i);if(huntRun.used.includes(i))return;e.preventDefault();try{ring.setPointerCapture(e.pointerId);}catch{}huntRun.used.push(i);drag={moved:false};renderHunt();});
ring.addEventListener('pointermove',e=>{if(!drag||!huntRun)return;const b=letterAt(e.clientX,e.clientY);if(!b)return;const i=Number(b.dataset.i),u=huntRun.used;if(u[u.length-1]===i)return;if(u.length>1&&u[u.length-2]===i){u.pop();drag.moved=true;renderHunt();return;}if(u.includes(i))return;const r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;if(Math.hypot(e.clientX-cx,e.clientY-cy)>r.width*0.42)return;u.push(i);drag.moved=true;renderHunt();});
const end=()=>{if(!drag)return;const d=drag;drag=null;if(d.moved&&huntRun&&huntRun.used.length>=2)huntSubmit();};
ring.addEventListener('pointerup',end);ring.addEventListener('pointercancel',()=>{drag=null;});})();
$('huntShare').addEventListener('click',async()=>{const t=huntRun&&huntRun.shareText||'Alfabe Yolculuğu';try{if(navigator.share){await navigator.share({text:t});}else{await navigator.clipboard.writeText(t);showToast('Sonuç kopyalandı.');}}catch{showToast('Paylaşılamadı.');}});
$('dailyHunt').addEventListener('click',()=>{const d=new Date();startHunt(Math.floor(d.getTime()/86400000)%AVLAR.length+1,true);});
$('huntReveal').addEventListener('click',()=>huntHint('first'));$('huntGive').addEventListener('click',()=>huntHint('give'));$('huntNext').addEventListener('click',()=>startHunt(huntRun.n+1));$('huntResultMap').addEventListener('click',showHuntMap);
  $('hintButton').addEventListener('click',openHints); $('hintClose').addEventListener('click',closeHints); $('hintBackdrop').addEventListener('click',e=>{if(e.target===$('hintBackdrop'))closeHints();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('hintBackdrop').hidden)closeHints();if(e.key==='Escape'&&!$('huntHintBackdrop').hidden)$('huntHintBackdrop').hidden=true;if(!$('huntView').hidden&&huntRun){const key=e.key.toLocaleUpperCase('tr'),i=huntRun.letters.findIndex((x,j)=>x===key&&!huntRun.used.includes(j));if(i>=0){huntRun.used.push(i);renderHunt();}else if(e.key==='Backspace'){huntRemove();}else if(e.key==='Enter'){huntSubmit();}}});
  function paintMode() { $('modeCalm').setAttribute('aria-pressed', String(settings.mode !== 'timed')); $('modeTimed').setAttribute('aria-pressed', String(settings.mode === 'timed')); }
  $('modeCalm').addEventListener('click', () => { settings.mode = 'calm'; persist(); paintMode(); }); $('modeTimed').addEventListener('click', () => { settings.mode = 'timed'; persist(); paintMode(); }); paintMode();
  $('sizeSelect').addEventListener('change', event => { settings.size = event.target.value; document.body.classList.remove('size-large', 'size-larger'); if (settings.size !== 'normal') document.body.classList.add(`size-${settings.size}`); persist(); });
  $('soundToggle').addEventListener('change', event => { settings.sound = event.target.checked; persist(); if (settings.sound) playTone('correct'); });
  $('resetButton').addEventListener('click', () => { if (window.confirm('Tüm il yıldızlarını, jetonları ve ayarları sıfırlamak istiyor musun?')) { completed = {}; hunt={stars:{},superDone:{}}; coins=5; saved.giftDate=''; streak=0;lastStreakDate='';questDate=localDate();questDone=false;themes=['purple'];theme='purple';milestones=[];document.documentElement.dataset.theme=theme;settings = { mode: 'calm', size: 'normal', sound: false }; document.body.classList.remove('size-large', 'size-larger'); persist(); paintCoins(); updateGift(); renderMap(); openSettings(); showToast('İlerleme sıfırlandı.'); } });
  $('answerForm').addEventListener('submit', event => { event.preventDefault(); answer(); });
  $('passButton').addEventListener('click', pass); $('reportButton').addEventListener('click', reportQuestion);
  $('shareButton').addEventListener('click', () => share(shareText())); $('resultHome').addEventListener('click', () => { run = null; showHome(); }); $('backHome').addEventListener('click', () => { run = null; showMap(); });
  $('brandLogo').closest('a').addEventListener('click',e=>{e.preventDefault();showHome();});
  document.addEventListener('visibilitychange', () => { if (run && settings.mode === 'timed' && !document.hidden) updateTimer(); });
  function renderLogo(node) { const a = make('b', '', 'Alfabe'); node.replaceChildren(a, document.createTextNode(' Yolculuğu')); }
  document.documentElement.dataset.theme=theme;
  renderLogo($('brandLogo')); renderLogo(document.querySelector('.splash-logo'));
  document.querySelectorAll('.home-mascot,.splash-mascot,.map-mascot,.question-mascot,.result-mascot').forEach((mount, index) => mount.append(window.createMascot(index === 1 ? 'large' : index === 2 ? 'small' : 'medium')));
  $('starCount').textContent = Object.values(completed).reduce((sum, count) => sum + Number(count || 0), 0);
  renderMap(); paintCoins(); updateGift(); renderThemes(); document.body.classList.remove('size-large', 'size-larger'); if (settings.size !== 'normal') document.body.classList.add(`size-${settings.size}`);
  window.addEventListener('hashchange',()=>{if(location.hash==='#home'){if(run)run=null;showView('homeView');}else if(location.hash==='#map'&&$('hintBackdrop').hidden&&!run)showView('mapView');});
  if(!['#home','#map'].includes(location.hash))location.hash='home'; showView(location.hash==='#map'?'mapView':'homeView');
  setTimeout(() => $('splash').classList.add('gone'), 700);
  setInterval(() => { if (run && !run.finished && settings.mode === 'timed') updateTimer(); }, 250);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
})();


