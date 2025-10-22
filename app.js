class SmartDevice {
  constructor(name){ this.name = name; this.listeners = {}; console.log(`SmartDevice "${name}" ready.`); }
  on(event, cb){ if(!this.listeners[event]) this.listeners[event]=[]; this.listeners[event].push(cb); }
  trigger(event, data){ if(this.listeners[event]) this.listeners[event].forEach(cb=>cb(data)); }
  async connectBluetooth(serviceUUID){
    try { const device = await navigator.bluetooth.requestDevice({ filters:[{services:[serviceUUID]}] }); const server = await device.gatt.connect(); return server; }
    catch(err){ console.error('Bluetooth error:', err); throw err; }
  }
}

(function(){
  const startBtn = document.getElementById('startBtn');
  const connectBtn = document.getElementById('connectBtn');
  const welcome = document.getElementById('welcome');
  const main = document.getElementById('main');
  const starsEl = document.getElementById('stars');
  const appTitle = document.getElementById('appTitle');

  const state = { stars: Number(localStorage.getItem('ms_stars') || 0) };
  starsEl.textContent = state.stars;
  appTitle.textContent = 'صَوتي – Linky';

  const device = new SmartDevice('سوار الطفل');

  function speak(text, opts = {}) {
    if(!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = opts.lang || 'ar-SA';
    if(opts.rate) u.rate = opts.rate;
    if(opts.volume !== undefined) u.volume = opts.volume;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return u;
  }

  function speakSequence(lines = [], opts = {}) {
    if(!('speechSynthesis' in window) || !Array.isArray(lines) || lines.length === 0) return;
    let idx = 0;
    const next = () => {
      const u = speak(lines[idx], opts);
      u.onend = () => {
        idx++;
        if(idx < lines.length) setTimeout(next, 180);
      };
    };
    next();
  }

  startBtn.addEventListener('click', () => {
    welcome.style.transition = 'opacity 300ms ease, transform 300ms ease';
    welcome.style.opacity = 0; welcome.style.transform = 'translateY(-8px)';
    setTimeout(()=> welcome.remove(), 320);
    speakSequence(['مَرْحَبًا', 'لِنَبْدَأ الآن'], { rate: 0.95, volume: 1 });
    showHome();
  });

  connectBtn.addEventListener('click', async () => {
    alert('محاكاة ربط السوار: سيتم إرسال إشارة \"انتهت المهمة\" بعد 3 ثوانٍ.');
    setTimeout(()=> device.trigger('taskCompleted', { task: 'مهمة مُحاكاة من السوار' }), 3000);
  });

  function backHomeButton(){
    const btn = document.createElement('button');
    btn.className = 'btn ghost back-home';
    btn.textContent = '🏠 الصفحة الرئيسية';
    btn.addEventListener('click', showHome);
    return btn;
  }

  function showHome(){
    main.innerHTML = `
      <section class="grid">
        <div class="tile card"><div class="icon">🏠</div><h3>مهام المنزل</h3><button class="btn primary" id="openHome">افتح</button></div>
        <div class="tile card"><div class="icon">🏫</div><h3>مهام المدرسة</h3><button class="btn primary" id="openSchool">افتح</button></div>
        <div class="tile card"><div class="icon">🗣️</div><h3>لوح التواصل</h3><button class="btn primary" id="openComm">افتح</button></div>
        <div class="tile card"><div class="icon">🎮</div><h3>ألعاب المهارات</h3><button class="btn primary" id="openGame">افتح</button></div>
        <div class="tile card"><div class="icon">⭐</div><h3>مكافآت</h3><button class="btn primary" id="giveStar">أعطِ نجمة</button></div>
      </section>
    `;
    document.getElementById('openHome').addEventListener('click', ()=> showTasks('home'));
    document.getElementById('openSchool').addEventListener('click', ()=> showTasks('school'));
    document.getElementById('openComm').addEventListener('click', showCommunicator);
    document.getElementById('openGame').addEventListener('click', showGame);
    document.getElementById('giveStar').addEventListener('click', ()=> { addStar(); speak('نَجْمَة'); });
  }

  function showTasks(type){
    const defaultHome = [{ icon: '🛁', title: 'الاستحمام' },{ icon: '🦷', title: 'تنظيف الأسنان' },{ icon: '🥣', title: 'تناول الفطور' },{ icon: '🧺', title: 'ترتيب الغرفة' }];
    const defaultSchool = [{ icon: '🏃', title: 'الوصول للصف' },{ icon: '✏️', title: 'كتابة الواجب' },{ icon: '📖', title: 'مراجعة الدرس' },{ icon: '🤝', title: 'التعاون مع الأصدقاء' }];
    const storageKey = 'ms_' + type;
    const tasks = JSON.parse(localStorage.getItem(storageKey) || JSON.stringify(type === 'home' ? defaultHome : defaultSchool));
    main.innerHTML = `<h3>${type==='home' ? 'مهام المنزل' : 'مهام المدرسة'}</h3><ul class="card-list" id="taskList"></ul><div class="input-row"><input id="newTaskInput" placeholder="أضف مهمة جديدة" style="flex:1;padding:8px;border-radius:8px;border:1px solid #eee" /><button id="addTaskBtn" class="btn primary">أضف</button></div>`;
    const taskList = document.getElementById('taskList');
    function render(){ taskList.innerHTML=''; taskList.appendChild(backHomeButton()); tasks.forEach((t)=>{ const li=document.createElement('li'); li.className='card-item'; li.innerHTML = `<div class="emoji">${t.icon}</div><div>${t.title}</div>`; li.addEventListener('click', ()=> speakSequence([t.title], { rate:1 })); taskList.appendChild(li); }); taskList.appendChild(backHomeButton()); }
    render();
    document.getElementById('addTaskBtn').addEventListener('click', ()=> { const v=document.getElementById('newTaskInput').value.trim(); if(!v) return; tasks.push({ icon:'✅', title:v }); localStorage.setItem(storageKey, JSON.stringify(tasks)); document.getElementById('newTaskInput').value=''; render(); });
  }

  function showCommunicator(){ const icons=[{emoji:'🍎',label:'أريد أن آكل'},{emoji:'🚽',label:'أحتاج حمام'},{emoji:'💧',label:'أريد ماء'},{emoji:'😴',label:'أشعر بالتعب'},{emoji:'🎵',label:'أريد موسيقى'},{emoji:'🤝',label:'أريد مساعدة'}]; main.innerHTML = `<h3>لوح التواصل</h3><div class="board" id="commBoard"></div>`; const board = document.getElementById('commBoard'); board.appendChild(backHomeButton()); icons.forEach(it=>{ const card=document.createElement('div'); card.className='icon-card'; card.innerHTML = `<div style="font-size:36px">${it.emoji}</div><p>${it.label}</p>`; card.addEventListener('click', ()=> { speakSequence([it.label], { rate:1 }); addStar(); }); board.appendChild(card); }); board.appendChild(backHomeButton()); }

  function showGame(){ const base=['🐶','🐱','🐭','🐹']; const cards=[...base,...base].sort(()=>Math.random()-0.5); main.innerHTML = `<h3>ألعاب المهارات — مطابقة</h3><div class="cards" id="gameBoard"></div>`; const board = document.getElementById('gameBoard'); board.appendChild(backHomeButton()); let flipped=[]; cards.forEach((c)=>{ const div=document.createElement('div'); div.className='card-item-game'; div.textContent='❓'; div.addEventListener('click', ()=>{ if(flipped.length<2 && !div.classList.contains('flipped')){ div.textContent=c; div.classList.add('flipped'); flipped.push({div,c}); if(flipped.length===2){ if(flipped[0].c === flipped[1].c){ flipped.forEach(f=> f.div.classList.add('matched')); flipped=[]; addStar(); speak('نَجْمَة! أحسنت!'); } else { setTimeout(()=>{ flipped.forEach(f=>{ f.div.textContent='❓'; f.div.classList.remove('flipped'); }); flipped=[]; },700); } } } }); board.appendChild(div); }); }

  function addStar(){ state.stars++; localStorage.setItem('ms_stars', state.stars); starsEl.textContent = state.stars; }

  device.on('taskCompleted', (data) => { console.log('Received taskCompleted from device:', data); addStar(); speakSequence(['تَمَّ إِنْجَازُ الْمَهَمَّة','نَجْمَة جَدِيدَة!'], { rate:0.95 }); });

  // لا نعرض الصفحة الرئيسية قبل الضغط على ابدأ (التصرف الافتراضي)
})();
