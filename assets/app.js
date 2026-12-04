(() => {
  'use strict';

  const MODES = {
    ot: {
      checkSub: '실습을 시작하기 전, 지금 내 상태를 먼저 확인합니다. <b>3문항 중 2개 이상 ‘예’</b>면 고위험군으로 분류되어 NFC 잠금을 권장합니다.',
      lockTitle: '실습실 입구 태그에 스마트폰을 대세요',
      lockSub: '태깅 한 번으로 릴스·숏츠·틱톡이 잠기고, <b>‘지금은 대상자 안전 시간’</b>이라는 자각 화면이 뜹니다. <b>다시 NFC 태그를 대기 전에는 임의로 해제할 수 없습니다.</b>',
      nfcHint: '버튼을 누르면 태그 인식 애니메이션이 시작됩니다.',
      where: '극동대학교 간호학과 · 임상실습실',
      mode: '대상자 안전 집중 모드',
      quote: '지금은 <b>대상자 안전 시간</b>입니다<br />1분 숏폼 대신 온전한 집중',
      meta: ['적용 : 임상실습 OT', '장소 : 실습실 입구', '잠금 : 릴스·숏츠·틱톡'],
      practice: [
        '4-7-8 호흡 1회로 긴장 낮추기',
        '투약 전 5 Rights 10초 확인',
        '스마트폰을 눈에 안 보이는 곳에 두기'
      ],
      msg: '“1분 숏폼 대신 온전한 집중”'
    },
    fire: {
      checkSub: '근무를 시작하기 전, 지금 내 상태를 먼저 확인합니다. <b>3문항 중 2개 이상 ‘예’</b>면 고위험군으로 분류되어 NFC 잠금을 권장합니다.',
      lockTitle: '휴게실 ‘숏폼 프리존’ 태그에 스마트폰을 대세요',
      lockSub: '교대 근무 전 태깅 한 번으로 숏폼 앱이 잠기고, <b>‘지금은 회복 시간’</b>이라는 자각 화면이 뜹니다. <b>다시 NFC 태그를 대기 전에는 임의로 해제할 수 없습니다.</b> 짧은 휴식의 질을 지키는 단계입니다.',
      nfcHint: '버튼을 누르면 태그 인식 애니메이션이 시작됩니다.',
      where: '국립소방병원 · 신규간호사·소방관 휴게실',
      mode: '휴식 집중 모드',
      quote: '지금은 <b>회복 시간</b>입니다<br />1분 숏폼 대신 온전한 휴식',
      meta: ['적용 : 소방병원 휴게실', '장소 : 숏폼 프리존', '잠금 : 릴스·숏츠·틱톡'],
      practice: [
        '4-7-8 호흡 1회로 긴장 낮추기',
        '다음 출동·인수인계 전 컨디션 10초 점검',
        '스마트폰을 사물함에 넣어 두기'
      ],
      msg: '“1분 숏폼 대신 온전한 휴식”'
    }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let mode = 'ot';
  const answers = {};
  let lockStart = 0;
  let timerId = null;
  let reachedMinute = false;

  const els = {
    situBtns: $$('.situ-btn'),
    steps: $$('.step'),
    panes: $$('.pane'),
    checkSub: $('#checkSub'),
    result: $('#checkResult'),
    resultBadge: $('#resultBadge'),
    resultText: $('#resultText'),
    toStep2: $('#toStep2'),
    quizHint: $('#quizHint'),
    lockTitle: $('#lockTitle'),
    lockSub: $('#lockSub'),
    where: $('#lsWhere'),
    mode: $('#lockScreen .ls-mode'),
    quote: $('#lsQuote'),
    nfcBtn: $('#nfcBtn'),
    nfcPhone: $('#nfcPhone'),
    ripple: $('#ripple'),
    nfcHint: $('#nfcHint'),
    timer: $('#timer'),
    ring: $('#ringFg'),
    kept: $('#keptTime'),
    reportMeta: $('#reportMeta'),
    practice: $('#practice'),
    msgBox: $('#msgBox p'),
    lockScreen: $('#lockScreen'),
    unlockRetag: $('#unlockRetag'),
    retagHint: $('#retagHint'),
    toast: $('#toast')
  };

  /* ---------- helpers ---------- */
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => els.toast.classList.remove('on'), 2400);
  }

  function fmt(ms) {
    const total = Math.floor(ms / 1000);
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function showPane(name, stepForBar) {
    els.panes.forEach(p => p.classList.toggle('is-on', p.dataset.pane === name));
    if (stepForBar) {
      els.steps.forEach(s => {
        const n = Number(s.dataset.step);
        s.classList.toggle('is-done', n < stepForBar);
        s.classList.toggle('is-cur', n === stepForBar);
      });
    }
  }

  /* ---------- situation ---------- */
  function applyMode(next) {
    mode = next;
    const m = MODES[mode];
    els.situBtns.forEach(b => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    els.checkSub.innerHTML = m.checkSub;
    els.lockTitle.textContent = m.lockTitle;
    els.lockSub.innerHTML = m.lockSub;
    els.where.textContent = m.where;
    els.mode.textContent = m.mode;
    els.quote.innerHTML = m.quote;
    els.msgBox.textContent = m.msg;
    els.practice.innerHTML = m.practice
      .map(t => `<li><label><input type="checkbox" /><span>${t}</span></label></li>`)
      .join('');
  }

  els.situBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === mode) return;
      applyMode(btn.dataset.mode);
      resetDemo(true);
      toast(btn.dataset.mode === 'ot' ? '임상실습 OT 상황으로 바꿨습니다.' : '소방병원 휴게실 상황으로 바꿨습니다.');
    });
  });

  /* ---------- step 1 : quiz ---------- */
  function updateQuiz() {
    const done = Object.keys(answers).length;
    els.toStep2.disabled = done < 3;
    if (done < 3) {
      els.quizHint.textContent = `3문항 중 ${done}문항 완료 · 모두 답하면 다음 단계로 넘어갈 수 있어요.`;
    } else {
      els.quizHint.textContent = '자가점검 완료 · NFC 태그 단계로 이동하세요.';
    }

    if (done === 3) {
      const yes = Object.values(answers).filter(v => v === 1).length;
      const high = yes >= 2;
      els.result.hidden = false;
      els.result.classList.toggle('low', !high);
      els.resultBadge.textContent = high ? '고위험군 · 잠금 권장' : '관찰군 · 자율 점검';
      els.resultText.textContent = high
        ? '숏폼 몰입·충동성이 높은 편입니다. 지금부터 NFC 잠금으로 주의를 전환해 보세요.'
        : '현재는 고위험 기준(2개 이상)에 해당하지 않습니다. 그래도 근무·실습 전 짧은 잠금을 권장합니다.';
    } else {
      els.result.hidden = true;
    }
  }

  $$('#quiz .q').forEach(q => {
    q.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const qn = q.dataset.q;
        answers[qn] = Number(chip.dataset.v);
        q.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c === chip));
        q.classList.add('is-answered');
        updateQuiz();
      });
    });
  });

  els.toStep2.addEventListener('click', () => {
    showPane('2', 2);
    window.requestAnimationFrame(() => {
      $('#demoCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  $('#backTo1').addEventListener('click', () => showPane('1', 1));

  /* ---------- step 2 : NFC ---------- */
  els.nfcBtn.addEventListener('click', () => {
    if (els.nfcBtn.disabled) return;
    els.nfcBtn.disabled = true;
    els.nfcBtn.classList.add('scanning');
    els.nfcBtn.querySelector('span:last-child').textContent = '태그 인식 중…';
    els.nfcHint.textContent = '스마트폰을 태그에 대는 중입니다…';
    els.nfcPhone.classList.add('near');
    els.ripple.classList.remove('go');
    void els.ripple.offsetWidth;
    els.ripple.classList.add('go');

    if (navigator.vibrate) {
      try { navigator.vibrate([40, 60, 80]); } catch (e) { /* ignore */ }
    }

    setTimeout(() => {
      startLock();
    }, 1200);
  });

  function startLock() {
    reachedMinute = false;
    lockStart = Date.now();
    els.timer.textContent = '00:00';
    els.ring.style.strokeDashoffset = '326.7';
    showPane('locked', 2);
    $('#demoCard').scrollIntoView({ behavior: 'smooth', block: 'center' });

    clearInterval(timerId);
    timerId = setInterval(tick, 250);
  }

  function tick() {
    if (!lockStart) return;
    const ms = Date.now() - lockStart;
    els.timer.textContent = fmt(ms);
    const ratio = Math.min(ms / 60000, 1);
    els.ring.style.strokeDashoffset = String(326.7 * (1 - ratio));
    if (!reachedMinute && ms >= 60000) {
      reachedMinute = true;
      toast('1분 달성! 숏폼 1편을 건너뛰었습니다 🎉');
    }
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  /* 잠금 해제는 NFC 재태깅으로만 — 잠금 화면에서 바로 나갈 수 없다 */
  function resetRetagBtn() {
    els.unlockRetag.disabled = false;
    els.unlockRetag.classList.remove('scanning');
    els.unlockRetag.querySelector('span:last-child').textContent = 'NFC 재태깅으로 해제하기';
    els.retagHint.textContent = '잠금은 바로 풀리지 않습니다. 태그에 한 번 더 대야 해제됩니다.';
    els.lockScreen.classList.remove('retagging');
  }

  function finishLock(kept) {
    stopTimer();
    lockStart = 0;
    els.kept.textContent = fmt(kept);
    const m = MODES[mode];
    els.reportMeta.innerHTML = m.meta.map(t => `<span>${t}</span>`).join('') +
      `<span>유지 ${fmt(kept)}</span>`;
    showPane('3', 3);
    $('#demoCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  els.unlockRetag.addEventListener('click', () => {
    if (els.unlockRetag.disabled) return;
    const kept = lockStart ? Date.now() - lockStart : 0;
    els.unlockRetag.disabled = true;
    els.unlockRetag.classList.add('scanning');
    els.unlockRetag.querySelector('span:last-child').textContent = '태그에 다시 대는 중…';
    els.retagHint.textContent = '스마트폰을 태그에 다시 대는 중입니다…';
    els.lockScreen.classList.add('retagging');

    if (navigator.vibrate) {
      try { navigator.vibrate([40, 60, 80]); } catch (e) { /* ignore */ }
    }

    setTimeout(() => {
      resetRetagBtn();
      finishLock(kept);
      toast('NFC 재태깅 완료 · 잠금을 해제했습니다.');
    }, 1300);
  });

  /* ---------- reset ---------- */
  function resetDemo(keepMode) {
    stopTimer();
    lockStart = 0;
    reachedMinute = false;
    Object.keys(answers).forEach(k => delete answers[k]);
    $$('#quiz .q').forEach(q => {
      q.classList.remove('is-answered');
      q.querySelectorAll('.chip').forEach(c => c.classList.remove('is-on'));
    });
    els.result.hidden = true;
    els.toStep2.disabled = true;
    els.quizHint.textContent = '3문항에 모두 답하면 다음 단계로 넘어갈 수 있어요.';
    els.nfcBtn.disabled = false;
    els.nfcBtn.classList.remove('scanning');
    els.nfcBtn.querySelector('span:last-child').textContent = 'NFC 태그 터치하기';
    els.nfcPhone.classList.remove('near');
    els.ripple.classList.remove('go');
    els.nfcHint.textContent = MODES[mode].nfcHint;
    els.timer.textContent = '00:00';
    els.ring.style.strokeDashoffset = '326.7';
    els.practice.querySelectorAll('input').forEach(cb => { cb.checked = false; });
    resetRetagBtn();
    if (!keepMode) applyMode(mode);
    showPane('1', 1);
  }

  $('#again').addEventListener('click', () => {
    resetDemo(true);
    $('#demoCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- copy mail ---------- */
  const copyBtn = $('#copyMail');
  copyBtn.addEventListener('click', async () => {
    const text = copyBtn.dataset.mail;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      copyBtn.textContent = '복사됨 ✓';
      toast('이메일 주소를 복사했습니다.');
      setTimeout(() => { copyBtn.textContent = '주소 복사'; }, 2000);
    } catch (e) {
      toast('복사가 되지 않으면 주소를 길게 눌러 선택해 주세요.');
    }
  });

  /* ---------- nav highlight ---------- */
  const navLinks = $$('.nav-link');
  const sections = navLinks
    .map(a => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(s => io.observe(s));
  }

  /* ---------- init ---------- */
  applyMode('ot');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
})();
