{
  const D = window.SCRIPT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- 舞台缩放：1920×1080 等比适配窗口 ---------- */
  const stage = $('#stage');
  const fit = () => {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  };
  addEventListener('resize', fit);
  fit();

  /* 系统开启“减少动态效果”时，动画几乎瞬间完成 */
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const setSpeed = () => gsap.globalTimeline.timeScale(motion.matches ? 20 : 1.5);
  motion.addEventListener?.('change', setSpeed);
  setSpeed();

  /* ---------- 游戏状态 ---------- */
  const blankAlloc = () => Object.fromEntries(D.stats.map(s => [s.id, 0]));
  const freshState = () => ({
    screen: 's-menu',
    choice: null,
    resume: { name: '', race: '', cert: '', major: '', alloc: blankAlloc() },
    signed: false
  });
  let state = freshState();
  window.claude?.hot?.snapshot?.(() => state);

  function show(...ids) {
    $$('.screen').forEach(s => s.classList.toggle('on', ids.includes(s.id)));
    state.screen = ids[ids.length - 1];
  }

  /* ---------- 1. 开始界面 ---------- */
  const toast = $('#toast');
  $$('#s-menu .menu button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.act === 'new') return startQuote();
    toast.textContent = b.textContent + '：原型中暂未开放';
    gsap.killTweensOf(toast);
    gsap.fromTo(toast, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .3 });
    gsap.to(toast, { opacity: 0, duration: .4, delay: 2.5 });
  }));

  /* ---------- 2. 引言：主体渐显 → 出处渐显 → 全部渐隐 ---------- */
  let quoteTl = null;
  function startQuote() {
    quoteTl?.kill();
    show('s-quote');
    gsap.set(['#q-text', '#q-cite'], { opacity: 0 });
    let done = false;
    quoteTl = gsap.timeline({ onComplete: () => { if (!done) { done = true; startPrologue(); } } })
      .to('#q-text', { opacity: 1, duration: 2.4, ease: 'power1.out' })
      .to('#q-cite', { opacity: 1, duration: 1 }, '+=1')
      .to(['#q-text', '#q-cite'], { opacity: 0, duration: 1.2 }, '+=2.4');
  }
  // 点击可以跳过引言
  $('#s-quote').addEventListener('click', () => quoteTl?.progress(1));

  /* ---------- 3. 序章对话 ---------- */
  const chat = $('#chat'), banner = $('#banner'), hint = $('#hint');
  let step = 'banner', busy = false, introBox = null, introIdx = 0, sceneIdx = 0;

  function startPrologue() {
    show('s-pro');
    chat.innerHTML = '';
    state.choice = null;
    busy = false;
    step = 'banner'; introBox = null; introIdx = 0; sceneIdx = 0;
    gsap.set(banner, { clipPath: 'inset(0 100% 0 0)', opacity: 0 });
    gsap.set('#fade', { opacity: 0 });
    showHint();
  }
  const showHint = () => gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: .5, delay: .3, overwrite: true });
  const hideHint = () => gsap.to(hint, { opacity: 0, duration: .2, overwrite: true });
  const scrollDown = () => chat.scrollTo({ top: chat.scrollHeight, behavior: motion.matches ? 'auto' : 'smooth' });

  // 点击屏幕推进：第一次出横幅，之后每次点击出一段世界观介绍，介绍完再点出对话
  $('#s-pro').addEventListener('click', e => {
    if (busy || e.target.closest('button') || state.screen !== 's-pro') return;
    if (step === 'banner') {
      hideHint(); busy = true; step = 'intro';
      gsap.to(banner, {
        clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 2.1, ease: 'power2.out',
        onComplete: () => {
          gsap.to('#fade', { opacity: 1, duration: .5 }); // 横幅完全展开后，投影再淡入
          busy = false; showHint();
        }
      });
    } else if (step === 'intro') {
      hideHint(); busy = true;
      showIntroLine().then(() => {
        while (D.intro[introIdx] === '' && introIdx === D.intro.length - 1) introIdx++; // 末尾的空行不占点击
        if (introIdx >= D.intro.length) step = D.scene?.length ? 'scene' : 'open';
        busy = false; showHint();
      });
    } else if (step === 'scene') {
      // 过场：学长说话或旁白，一次一条
      hideHint(); busy = true;
      const b = D.scene[sceneIdx++];
      const done = b.narr ? narrLine(b.narr) : say(D[b.say], b.text, b.face);
      done.then(() => {
        if (sceneIdx >= D.scene.length) step = 'open';
        busy = false; showHint();
      });
    } else if (step === 'open') {
      hideHint(); busy = true; step = 'choose';
      say(D.senior, D.opening, 'normal').then(showOptions);
    }
  });

  // 世界观介绍：居中的游戏文本，每次点击出一段，从下往上淡入
  function showIntroLine() {
    if (!introBox) {
      introBox = document.createElement('div');
      introBox.className = 'intro';
      chat.append(introBox);
    }
    const p = document.createElement('p');
    // 空字符串表示空一行：跳过它，让下一段离上面远一点
    if (D.intro[introIdx] === '') { introIdx++; p.classList.add('gap'); }
    p.textContent = D.intro[introIdx++];
    introBox.append(p);
    scrollDown();
    return new Promise(res => {
      gsap.from(p, { opacity: 0, y: 20, duration: 1.2, ease: 'power2.out', onComplete: res });
    });
  }

  // 过场里的一句旁白：样式和世界观介绍一样，居中
  function narrLine(text) {
    const box = document.createElement('div');
    box.className = 'intro';
    const p = document.createElement('p');
    p.textContent = text;
    box.append(p);
    chat.append(box);
    scrollDown();
    return new Promise(res => gsap.from(p, { opacity: 0, y: 20, duration: 1.2, ease: 'power2.out', onComplete: res }));
  }

  // 一条对话：头像和名字先出，对话框和文字稍晚，都从下往上渐显
  // face：头像用哪张立绘（见 script.js 里 senior.faces）
  function say(who, text, face) {
    const m = document.createElement('div');
    m.className = 'msg';
    m.innerHTML = '<div class="who"><div class="ava"></div><div class="name"></div><div class="role"></div></div><div class="line"><div class="bubble"></div></div>';
    $('.name', m).textContent = who.name;
    $('.role', m).textContent = who.title || '';
    const src = who.faces?.[face];
    if (src) $('.ava', m).style.backgroundImage = `url("${src}")`;
    $('.bubble', m).textContent = text;
    chat.append(m);
    scrollDown();
    return new Promise(res => {
      gsap.timeline({ onComplete: res })
        .from($('.who', m), { opacity: 0, y: 30, duration: 1.45, ease: 'power2.out' })
        .from($('.bubble', m), { opacity: 0, y: 30, duration: 1.5, ease: 'power2.out' }, '<0.5');
    });
  }

  // 三个选项依次从下往上渐显
  function showOptions() {
    const m = document.createElement('div');
    m.className = 'msg me';
    m.innerHTML = '<div class="who"><div class="ava"></div><div class="name"></div></div><div class="opts"></div>';
    $('.name', m).textContent = D.player.name;
    const box = $('.opts', m);
    D.options.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.textContent = o.text;
      b.addEventListener('click', () => choose(i, b, box));
      box.append(b);
    });
    chat.append(m);
    scrollDown();
    gsap.timeline({ onComplete: () => { busy = false; } })
      .from($('.who', m), { opacity: 0, y: 30, duration: 1.45, ease: 'power2.out' })
      .from($$('.opt', box), { opacity: 0, y: 30, duration: 1.45, stagger: 0.5, ease: 'power2.out' }, '<0.2');
  }

  // 选择后：其他选项消失，选中的变成对话框 → 旁白 → 学长回答 → “填写简历”
  function choose(i, btn, box) {
    if (state.choice !== null) return;
    state.choice = i;
    busy = true;
    const o = D.options[i];
    const others = $$('.opt', box).filter(b => b !== btn);
    $$('.opt', box).forEach(b => { b.disabled = true; });
    gsap.timeline()
      .to(others, { opacity: 0, duration: 1.25 })
      .to(others, {
        height: 0, paddingTop: 0, paddingBottom: 0, duration: .35, ease: 'power2.inOut',
        onComplete: () => others.forEach(b => b.remove())
      })
      .add(() => btn.classList.add('picked'))
      .add(() => narrate(o), '+=0.5');
  }

  function narrate(o) {
    const n = document.createElement('p');
    n.className = 'note';
    n.textContent = o.note;
    const s = document.createElement('small');
    s.textContent = D.noteSmall;
    n.append(s);
    chat.append(n);
    scrollDown();
    gsap.from(n, {
      opacity: 0, y: 20, duration: 1.5,
      onComplete: () => gsap.delayedCall(.5, () => say(D.senior, o.reply, o.face).then(showCta))
    });
  }

  function showCta() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cta';
    b.textContent = '填写简历';
    b.addEventListener('click', openResume);
    chat.append(b);
    scrollDown();
    gsap.from(b, { opacity: 0, y: 20, duration: 1.45 });
    busy = false;
    step = 'done';
  }

  /* ---------- 4. 简历 ---------- */
  const R = () => state.resume;
  const fName = $('#f-name'), fRace = $('#f-race'), fCert = $('#f-cert'), fMajor = $('#f-major');
  const statsBox = $('#stats'), info = $('#info'), err = $('#err'), sign = $('#sign');

  const fill = (sel, items) => {
    sel.innerHTML = '<option value="">请选择</option>' +
      items.map(x => `<option value="${x.id}">${x.name}</option>`).join('');
  };
  fill(fRace, D.races);
  fill(fCert, D.certs);
  fill(fMajor, D.majors);

  statsBox.innerHTML = D.stats.map(s => `
    <div class="stat" data-info="stat:${s.id}">
      <b>${s.id}<span class="bonus"></span></b>
      <div class="ctl">
        <button type="button" class="dec" aria-label="${s.id} 减一">−</button>
        <span class="v"></span>
        <button type="button" class="inc" aria-label="${s.id} 加一">+</button>
      </div>
    </div>`).join('') +
    '<div class="pts" data-info="pts"><button type="button" id="reset">重置</button><span id="pts"></span></div>';

  const race = () => D.races.find(r => r.id === R().race);
  const major = () => D.majors.find(m => m.id === R().major);
  const freePoints = () => (race() ? race().points : 5);
  const used = () => Object.values(R().alloc).reduce((a, b) => a + b, 0);
  const left = () => freePoints() - used();

  function render() {
    D.stats.forEach(s => {
      const row = $(`.stat[data-info="stat:${s.id}"]`, statsBox);
      const v = D.statStart + R().alloc[s.id];
      $('.v', row).textContent = v;
      $('.dec', row).disabled = R().alloc[s.id] === 0;
      $('.inc', row).disabled = left() === 0 || v >= D.statMax;
      $('.bonus', row).textContent = major()?.stat === s.id ? `(+${D.majorBonus})` : '';
    });
    $('#pts').textContent = `可用点数：${left()}`;
    updatePhoto();
  }

  /* 证件照：选了种族才出现人物；选了专业、并且人物已经出现，才穿上对应的毕业服 */
  const photoLabel = $('#photo .ph-label'), bodyImg = $('#photo .body'), robeImg = $('#photo .robe');
  // animate = false 时直接换图，没有过渡
  function swapLayer(img, src, animate) {
    if ((img.dataset.src || '') === (src || '')) return false;
    img.dataset.src = src || '';
    gsap.killTweensOf(img);
    if (src) img.src = src;
    if (!animate) { gsap.set(img, { opacity: src ? 1 : 0, y: 0 }); return true; }
    if (!src) { gsap.to(img, { opacity: 0, duration: .25 }); return true; }
    gsap.fromTo(img, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' });
    return true;
  }
  function updatePhoto() {
    const r = race();
    const expr = state.choice !== null ? D.options[state.choice].expr : '面无表情';
    const body = r?.portraits?.[expr] || '';
    const robe = body ? (major()?.robe || '') : '';
    photoLabel.textContent = !r ? '' : body ? '' : `${r.name} · ${expr}（立绘制作中）`;
    // 只有第一次选种族（照片原本是空的）时淡入；之后换种族直接替换
    const first = !bodyImg.dataset.src;
    const bodyChanged = swapLayer(bodyImg, body, first);
    // 毕业服没有“穿上”的动画：只换专业时直接换；人物第一次出现时，跟着人物一起淡入
    swapLayer(robeImg, robe, bodyChanged && first);
  }

  statsBox.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'reset') { R().alloc = blankAlloc(); }
    else {
      const id = b.closest('.stat').dataset.info.slice(5);
      R().alloc[id] += b.classList.contains('inc') ? 1 : -1;
    }
    $('.pts', statsBox).classList.remove('bad');
    render();
  });

  fName.addEventListener('input', () => { R().name = fName.value; fName.classList.remove('bad'); });
  [[fRace, 'race'], [fCert, 'cert'], [fMajor, 'major']].forEach(([sel, key]) => {
    sel.addEventListener('change', () => {
      R()[key] = sel.value;
      sel.classList.remove('bad');
      if (key === 'race' && used() > freePoints()) R().alloc = blankAlloc(); // 换成点数更少的种族时重置
      render();
      showInfo(key);
    });
  });

  /* 说明面板：悬停或聚焦哪一项，就显示哪一项 */
  const DEFAULT_INFO = '把鼠标移到简历上的任意一项，这里会显示说明。';
  function showInfo(key) {
    let title = '', tag = '', body = DEFAULT_INFO;
    if (key === 'name') { title = '姓名'; body = '你的名字。签字时会用到。'; }
    else if (key === 'race') {
      const r = race();
      title = '种族'; body = '一岁时由户籍局判定，不能更改。选择一个种族查看它的天生能力。';
      if (r) { title = r.name; tag = r.type; body = r.desc; }
    } else if (key === 'cert') {
      const c = D.certs.find(x => x.id === R().cert);
      title = '二级法术凭证'; body = '选择一个属性，开局获得该属性的一个技能。';
      if (c) { title = c.name + ' · 二级法术凭证'; body = c.desc; }
    } else if (key === 'major') {
      const m = major();
      title = '主修专业'; body = `主修专业会让一项属性 +${D.majorBonus}。`;
      if (m) { title = m.name; body = `主修${m.name}：${m.stat} +${D.majorBonus}。`; }
    } else if (key?.startsWith('stat:')) {
      const s = D.stats.find(x => x.id === key.slice(5));
      title = s.id; tag = `起始 ${D.statStart} 点，开局最高 ${D.statMax} 点`; body = s.desc;
    } else if (key === 'pts') {
      title = '可用点数'; body = '选修课的学分，自由分配到五项属性上。铜族多 2 点。';
    } else if (key === 'photo') {
      title = '证件照'; body = '选择种族后显示对应的头像；表情由序章里的选择决定。';
    }
    info.innerHTML = '';
    if (title) { const h = document.createElement('h3'); h.textContent = title; info.append(h); }
    if (tag) { const t = document.createElement('p'); t.className = 'tag'; t.textContent = tag; info.append(t); }
    const p = document.createElement('p'); p.textContent = body; info.append(p);
  }
  $$('[data-info]', $('#paper')).forEach(el => {
    el.addEventListener('mouseenter', () => showInfo(el.dataset.info));
    el.addEventListener('focusin', () => showInfo(el.dataset.info));
  });
  statsBox.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-info]');
    if (el) showInfo(el.dataset.info);
  });

  /* 签字：检查没填的项，标红并抖一下；填完就签名 */
  const shake = el => gsap.fromTo(el, { x: -10 }, { x: 0, duration: .5, ease: 'elastic.out(1, 0.3)' });
  sign.addEventListener('click', () => {
    if (state.signed) return;
    const missing = [];
    if (!R().name.trim()) missing.push(['姓名', fName]);
    if (!R().race) missing.push(['种族', fRace]);
    if (!R().cert) missing.push(['法术凭证', fCert]);
    if (!R().major) missing.push(['主修专业', fMajor]);
    const parts = [];
    if (missing.length) parts.push(missing.map(m => m[0]).join('、') + '还空着！');
    if (left() > 0) parts.push(`点数还剩 ${left()}！`);
    if (parts.length) {
      err.textContent = parts.join('');
      gsap.to(err, { opacity: 1, duration: .2 });
      missing.forEach(([, el]) => { el.classList.add('bad'); shake(el); });
      if (left() > 0) { const p = $('.pts', statsBox); p.classList.add('bad'); shake(p); }
      return;
    }
    state.signed = true;
    gsap.to(err, { opacity: 0, duration: .2 });
    $('#fs').disabled = true;
    $('.ink', sign).textContent = R().name.trim();
    gsap.timeline()
      .to($('.ph', sign), { opacity: 0, duration: .2 })
      .fromTo($('.ink', sign), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'none' })
      // 签完字，户籍局的印章盖下来：从大到小砸下，纸张轻轻一震
      .fromTo('#stamp', { opacity: 0, scale: 1.8, rotation: -18 }, { opacity: .6, scale: 1, rotation: -6, duration: .28, ease: 'power4.in' }, '+=0.3')
      .fromTo('#paper', { y: 0 }, { y: 5, duration: .06, yoyo: true, repeat: 1, ease: 'power1.inOut' })
      .add(toEnd, '+=1.2');
  });

  function resetSign() {
    $('#fs').disabled = false;
    $('.ink', sign).textContent = '';
    gsap.set($('.ink', sign), { clipPath: 'inset(0 100% 0 0)' });
    gsap.set($('.ph', sign), { opacity: 1 });
    gsap.set(err, { opacity: 0 });
    gsap.set('#stamp', { opacity: 0 });
    $$('.bad', $('#paper')).forEach(el => el.classList.remove('bad'));
  }

  function syncForm() {
    fName.value = R().name;
    fRace.value = R().race;
    fCert.value = R().cert;
    fMajor.value = R().major;
  }

  // 简历从下往上渐显
  function openResume(instant) {
    state.signed = false;
    resetSign();
    syncForm();
    render();
    showInfo('');
    show('s-pro', 's-resume');
    if (instant === true) return;
    gsap.fromTo('#s-resume', { opacity: 0 }, { opacity: 1, duration: .4 });
    gsap.fromTo('#paper', { y: 140, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out' });
  }

  // 点击简历外的空白处（或按 Esc）：简历渐隐收起，已填的内容保留在 state 里
  function closeResume() {
    if (state.signed || state.screen !== 's-resume') return;
    state.screen = 's-pro';
    gsap.timeline({ onComplete: () => show('s-pro') })
      .to('#paper', { y: 140, opacity: 0, duration: .5, ease: 'power2.in' })
      .to('#s-resume', { opacity: 0, duration: .3 }, '<0.2');
    const cta = $('.cta', chat);
    if (cta) cta.textContent = '继续填写简历';
  }
  $('#s-resume').addEventListener('click', e => { if (e.target.id === 's-resume') closeResume(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeResume(); });

  /* ---------- 5. 原型结束：汇总这次的选择 ---------- */
  function toEnd(instant) {
    const r = R();
    const rows = [
      ['姓名', r.name],
      ['种族', race()?.name],
      ['表情', state.choice !== null ? D.options[state.choice].expr : '未选择'],
      ['二级法术凭证', D.certs.find(c => c.id === r.cert)?.name],
      ['主修专业', major()?.name],
      ['属性', D.stats.map(s => `${s.id} ${D.statStart + r.alloc[s.id] + (major()?.stat === s.id ? D.majorBonus : 0)}`).join(' · ')]
    ];
    const sum = $('#sum');
    sum.innerHTML = '';
    rows.forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v || '—';
      sum.append(dt, dd);
    });
    state.signed = true;
    show('s-end');
    if (instant !== true) gsap.from('.end > *', { opacity: 0, y: 20, duration: .5, stagger: .08 });
  }

  $('#again').addEventListener('click', () => {
    state = freshState();
    show('s-menu');
  });

  /* ---------- 开发者快捷键：Shift + 1～4 直接跳到各个界面 ---------- */
  addEventListener('keydown', e => {
    if (!e.shiftKey || e.target.matches('input, select, textarea')) return;
    const go = {
      Digit1: () => { quoteTl?.kill(); show('s-menu'); },
      Digit2: startQuote,
      Digit3: () => { quoteTl?.kill(); startPrologue(); },
      Digit4: () => { quoteTl?.kill(); if (state.choice === null) state.choice = 0; openResume(); }
    }[e.code];
    if (go) { e.preventDefault(); go(); }
  });

  /* ---------- 启动：页面重新加载时回到原来的界面 ---------- */
  function start(data) {
    if (data && data.resume) {
      state = Object.assign(freshState(), data, { resume: Object.assign(freshState().resume, data.resume) });
    }
    if (state.screen === 's-resume') openResume(true);
    else if (state.screen === 's-end') toEnd(true);
    else show('s-menu');
  }
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
