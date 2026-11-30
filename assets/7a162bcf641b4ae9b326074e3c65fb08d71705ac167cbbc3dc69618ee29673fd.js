/* CLAUDE V760 (CLAUDE-LEVELUP-LAB3-20261130): lab level-up window — rendered emitter light, gold/orange
   reveal cards (user 11-30 17:46). Frame = V759's (image 3 with the remaining-rerolls plate) with the user's
   dark pedestal at rest. The window opens empty; light (pre-rendered frames: intro burst + seamless loop,
   screen-blended on a canvas) comes out of the pedestal, the cards come out of it one at a time, each
   turning a full turn on its way to its slot, and the light fades once every card is out. A legendary
   (mythic) card comes out on time as a gold (orange) card that hides its choice — the light turns gold
   (orange) while it flies — then spins at its slot for 1 s (1.5 s) and stops with a bang, showing the choice.
   Reroll sends 1, 2, 3 back into the light and brings the new cards out the same way. Same DOM contract as
   WEB-41 V608: #levelPanel.upgradeSceneryV608, .upgradeFooterV608 holding #rerollRow, reroll icon/label/
   count spans, window.__EVOLVE_UPGRADE_SCENERY_V608__ {ready, refresh, read}. Presentation only: the game's
   own reroll/choice handlers decide everything; a reroll click is only held back while cards move.
   CLAUDE V761 (CLAUDE-LEVELUP-LAB4-20261130, user 11-30 19:15): a legendary/mythic card is revealed before
   the next card leaves the light (the light rests while it spins); the bang's burst carries its own alpha
   (it was black RGB that relied on screen blending — outside the frame, over the overlay's see-through
   dark, its black square showed); the 3rd reroll of a run shows the video mark + AD in place of the
   "다시 뽑기" lettering (4th: the lettering again); with no rerolls left the remaining-count plate and its
   side lights go dark with the button; the plate's glass under the count is clean again (the X-shaped smear
   left where V759 removed the art's "2" is covered).
   CLAUDE V762 (CLAUDE-LEVELUP-LAB5-20261130, user 11-30 23:20): a legendary/mythic card keeps its light on until
   the bang; the reroll button is two sections split at its line — the art now has the refresh mark in the middle
   of the left one and "다시 뽑기" (or the AD mark) in the middle of the right one.
   CLAUDE V763 (CLAUDE-LEVELUP-LAB6-20261130, user 11-30 23:39): the gold/orange light no longer goes at the bang
   (that read as a common card) — it stays through the bang and the pause after it and only gives way when the
   next card leaves the light (blue again), or, after the last card, fades a pause after the bang; the pause
   before the next card is longer (0.52 s -> 0.8 s). The cards can be picked as soon as the bang is over. */
(() => {
  'use strict';
  const art = {"base": "assets/2d34ebaaf5514ad6dd69febcb8d37f1939ceaab9e1a176ba4c3c91d1fc2579b9.webp", "crystal": "assets/fabddc9d7abfca11780b1dacf591fcf5aba3178e5b5096b3ab32899ad2ebff25.webp", "light_blue": "assets/788d24c71c67a8feae8c41b10e4461587b940d9f8d21a07a28ca89b31344456d.webp", "light_gold": "assets/e37c1720acc842fe9a11d544a51e150d9b60f04916f871ae9d0c662468cdefcc.webp", "light_fire": "assets/0f703b83ec33317e886abdd6fe996b469f7dbce038f506358d542f88e8fd534b.webp", "back_gold": "assets/834b496a873fa79a11ee50d9dc2329dbb825a96b8dca24c4358a690d58146a47.webp", "back_fire": "assets/68fc5a190ed6e590c7bcce584bdb356c4b474984ea7d1fb5b98f259bfa072415.webp", "burst_gold": "assets/efa1c054d91aa1518ccb6110a58b185c92fbdfe1d64a58ed185b613d74d6e6eb.webp", "burst_fire": "assets/2f248a7bb95cd27223938c08472c67ceb7b347c058ff918e52d8156b6297d9c6.webp", "reroll_ad": "assets/b57b659f0c87e31410291c49e06c7fd44a631b432a7a65d0778e7fab1407c371.webp", "reroll_plate": "assets/15a45b1c0e92923c3ff4668d9fce1203e4422cac79609ccb70b5d375ae2e9ffe.webp"};
  const STAGGER_IN = 340, DURATION_IN = 800, OPEN_DELAY = 260, STAGGER_OUT = 140, DURATION_OUT = 340;
  const SPIN = {legend: 1000, myth: 1500};
  const REVEAL_HOLD = 800;          // after a bang, before the next card leaves the light (V763: 520 -> 800)
  const LIGHT_LEAD = 140;           // blue light comes up this long before a card leaves it
  const AD_REROLL = 3;              // the run's 3rd reroll shows the video mark + AD
  const EMITTER_X = 491, EMITTER_Y = 1250, ART_W = 982;
  const LIGHT = {w: 395, h: 280, cols: 5, intro: 9, loop: 20, fps: 20};
  const state = {ready:false, paints:0, language:'', failures:[], mode:'idle', light:'off', entrances:0, exits:0, rerolls:0, specials:0, reveals:0, rerollTotal:0, rerollAd:false};
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  const seen = new WeakSet(), sheets = {};
  let panel, head, overlay, cardsEl, left, canvas, paint2d, token = 0, bypass = false, afterReroll = false, pending = false;
  let rerollLast = null;

  /* Is the next reroll the run's 3rd? The V761 engine counts this run's rerolls on the button
     (data-reroll-uses: 0 at the run's start, +1 per reroll) — rewards that add a reroll mid-run don't move it.
     Without that count (older engine) it is inferred: a rise of the remaining count = a new run. */
  function adTurn(button, remaining) {
    const n = Number(remaining), uses = button.dataset.rerollUses;
    if (rerollLast === null || n > rerollLast) state.rerollTotal = n;
    rerollLast = n;
    const used = uses !== undefined && uses !== '' ? Number(uses) : state.rerollTotal - n;
    return n > 0 && used === AD_REROLL - 1;
  }

  function syncReroll(language) {
    const button=document.getElementById('rerollBtn'),row=document.getElementById('rerollRow');
    if(panel){const mode=!button||row?.hidden?'none':button.disabled?'off':'on';if(panel.dataset.labReroll!==mode)panel.dataset.labReroll=mode;}
    if(!button)return;
    const decorated=button.querySelector('.upgradeRerollLabelV608');
    const remaining=decorated?button.dataset.rerollRemainingV608:button.textContent.match(/(\d+)\s*$/)?.[1];
    if(remaining===undefined)return;
    const ad=adTurn(button,remaining);state.rerollAd=ad;
    if(panel){if(ad){if(panel.dataset.labRerollAd!=='1')panel.dataset.labRerollAd='1';}else if(panel.dataset.labRerollAd)delete panel.dataset.labRerollAd;}
    if(left&&left.textContent!==remaining)left.textContent=remaining;
    const key=language+':'+remaining+(ad?':ad':'');
    if(decorated&&button.dataset.rerollPresentationV608===key)return;
    const label=language==='en'?'REROLL':'다시 뽑기';
    button.innerHTML=`<span class="upgradeRerollIconV608" aria-hidden="true"></span><span class="upgradeRerollLabelV608">${label}</span><span class="upgradeRerollCountV608" aria-hidden="true">${remaining}</span>`;
    button.dataset.rerollRemainingV608=remaining;button.dataset.rerollPresentationV608=key;
    button.setAttribute('data-i18n-ignore','');
    button.setAttribute('aria-label',language==='en'?`Reroll${ad?' (AD)':''}, ${remaining} remaining`:`다시 뽑기${ad?'(광고)':''}, 남은 ${remaining}회`);
  }

  function sync() {
    if(!panel)return;
    const language=(window.EVOLVE_I18N?.getLanguage?.()||panel.dataset.upgradeLanguage)==='en'?'en':'ko';
    if(panel.dataset.upgradeLanguage!==language)panel.dataset.upgradeLanguage=language;
    const title=head.querySelector('h2'),subtitle=head.querySelector('p');
    const titleText=language==='en'?'LEVEL UP':'레벨 업';
    const subtitleText=language==='en'?'CHOOSE 1 UPGRADE':'강화 1개 선택';
    if(title&&title.textContent!==titleText)title.textContent=titleText;
    if(subtitle&&subtitle.textContent!==subtitleText)subtitle.textContent=subtitleText;
    const duplicate=document.getElementById('levelContext');
    if(duplicate)duplicate.setAttribute('aria-hidden','true');
    syncReroll(language);state.language=language;
  }


  /* ---- rendered light (sprite sheets on a canvas) ---- */
  const light = {on:false, start:0, tier:'blue', prev:null, switchAt:0, raf:0, stopAt:0};
  function sheet(name) {
    if (!sheets[name]) {const image = new Image(); image.decoding = 'async'; image.src = art['light_' + name]; sheets[name] = image;}
    return sheets[name];
  }
  function warm(name) {const image = sheet(name); image.decode?.().catch(() => {});}
  function cell(k) {return [(k % LIGHT.cols) * LIGHT.w, Math.floor(k / LIGHT.cols) * LIGHT.h];}
  function blit(name, i, j, frac, alpha) {
    const image = sheets[name]; if (!image || !image.complete || !image.naturalWidth) return;
    const [ix, iy] = cell(i), [jx, jy] = cell(j);
    paint2d.globalAlpha = alpha; paint2d.drawImage(image, ix, iy, LIGHT.w, LIGHT.h, 0, 0, LIGHT.w, LIGHT.h);
    if (frac > 0.01) {paint2d.globalAlpha = alpha * frac; paint2d.drawImage(image, jx, jy, LIGHT.w, LIGHT.h, 0, 0, LIGHT.w, LIGHT.h);}
    paint2d.globalAlpha = 1;
  }
  function drawLight(now) {
    light.raf = 0;
    if (!light.on && now > light.stopAt) {paint2d.clearRect(0, 0, LIGHT.w, LIGHT.h); state.light = 'off'; return;}
    const seconds = (now - light.start) / 1000, introLength = LIGHT.intro / LIGHT.fps;
    const f = seconds < introLength ? seconds * LIGHT.fps : LIGHT.intro + ((seconds - introLength) * LIGHT.fps) % LIGHT.loop;
    const i = Math.floor(f), j = i + 1 >= LIGHT.intro + LIGHT.loop ? LIGHT.intro : i + 1, frac = f - i;
    const mix = light.prev ? Math.min(1, (now - light.switchAt) / 260) : 1;
    blit(light.prev || light.tier, i, j, frac, 1);
    if (light.prev) {blit(light.tier, i, j, frac, mix); if (mix >= 1) light.prev = null;}
    light.raf = requestAnimationFrame(drawLight);
  }
  const lightFor = flying => flying.includes('fire') ? 'fire' : flying.includes('gold') ? 'gold' : 'blue';   // highest card in the air wins
  function lightUp(name) {
    const now = performance.now();
    sheet(name);
    if (!light.on) {light.on = true; light.start = now; light.tier = name; light.prev = null; canvas.classList.add('on');}
    else if (light.tier !== name) {light.prev = light.tier; light.tier = name; light.switchAt = now;}
    state.light = name;
    if (!light.raf) light.raf = requestAnimationFrame(drawLight);
  }
  function lightDown() {
    if (!light.on) return;
    light.on = false; light.stopAt = performance.now() + 560; canvas.classList.remove('on');   // CSS fade; frames keep running under it
  }
  function lightOff() {
    light.on = false; light.stopAt = 0; canvas.classList.remove('on');
    if (light.raf) cancelAnimationFrame(light.raf); light.raf = 0; paint2d.clearRect(0, 0, LIGHT.w, LIGHT.h); state.light = 'off';
  }

  /* ---- cards in / out of the light ---- */
  const visible = () => !!overlay && getComputedStyle(overlay).display !== 'none';
  const cardList = () => cardsEl ? [...cardsEl.children].filter(node => node.matches('button.card')) : [];
  const tierOf = card => {const grade = card.dataset.grade || card.dataset.rarity || ''; return grade === 'mythic' ? 'myth' : grade === 'legendary' ? 'legend' : 'normal';};
  const sheetOf = tier => tier === 'legend' ? 'gold' : tier === 'myth' ? 'fire' : 'blue';
  function later(t, ms, fn) {setTimeout(() => {if (t === token) fn();}, ms);}
  /* Steps are timed from the moment the cards' CSS animations really start. A busy main thread (the window
     opening, images decoding) can start them a few hundred ms after the class change; steps counted from the
     class change would then cut a spin short, drop the light before the last card is out, or settle early. */
  function follow(t, card, plan) {
    const anim = card?.getAnimations?.()?.[0];
    const go = () => {
      const shift = anim && anim.startTime != null ? Math.max(0, performance.now() - anim.startTime) : 0;
      for (const [ms, fn] of plan) later(t, Math.max(0, ms - shift), fn);
    };
    if (anim?.ready) anim.ready.then(go, go); else go();
  }
  function aim(card) {
    const box = panel.getBoundingClientRect(), rect = card.getBoundingClientRect(), u = box.width / ART_W;
    card.style.setProperty('--lab-dx', (box.left + EMITTER_X * u - (rect.left + rect.width / 2)).toFixed(1) + 'px');
    card.style.setProperty('--lab-dy', (box.top + EMITTER_Y * u - (rect.top + rect.height / 2)).toFixed(1) + 'px');
  }
  function dropBack(card) {for (const node of card.querySelectorAll(':scope > .labCardBackV760')) node.remove();}
  function reset(card) {
    card.classList.remove('labCardInV758', 'labCardOutV758', 'labRevealV760');
    delete card.dataset.labTier; delete card.dataset.labRevealed; dropBack(card);
    for (const name of ['--lab-dx', '--lab-dy', '--lab-delay']) card.style.removeProperty(name);
  }
  function settle(t, keepLight) {
    if (t !== token) return;
    cardList().forEach(reset); if (!keepLight) lightDown(); panel.dataset.labBusy = '0'; state.mode = 'idle';
  }
  function reveal(t, card, tier) {
    if (t !== token || card.dataset.labRevealed === '1' || !card.isConnected) return;
    card.dataset.labRevealed = '1'; state.reveals++;
    dropBack(card);
    card.classList.remove('labCardInV758'); void card.offsetWidth; card.classList.add('labRevealV760');
    const box = panel.getBoundingClientRect(), rect = card.getBoundingClientRect(), size = rect.width * 2.7;
    const burst = new Image(); burst.className = 'labBurstV760'; burst.alt = ''; burst.setAttribute('aria-hidden', 'true');
    burst.src = art['burst_' + sheetOf(tier)];
    burst.style.cssText = `left:${(rect.left + rect.width / 2 - box.left).toFixed(1)}px;top:${(rect.top + rect.height / 2 - box.top).toFixed(1)}px;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px`;
    panel.append(burst); setTimeout(() => burst.remove(), 700);
  }
  /* Cards leave the light one after another. A legendary/mythic card ends a run of cards: its gold/orange
     light comes up as it leaves and stays on through its spin, its bang and the pause after it (V763); it only
     gives way when the next card leaves the light (blue again, LIGHT_LEAD before), or, after the last card,
     fades REVEAL_HOLD after the bang — the cards can be picked from the end of the bang. Every card step is on
     the CSS clock (animation-delay), so the next card cannot start before that spin has ended. */
  function enter(cards, delay) {
    const t = ++token; state.mode = 'in'; state.entrances++;
    if (reduce.matches || !cards.length) {settle(t); return;}
    panel.dataset.labBusy = '1';
    const tiers = cards.map(tierOf);
    for (const tier of tiers) if (tier !== 'normal') warm(sheetOf(tier));
    const plan = [[Math.max(0, delay - LIGHT_LEAD), () => lightUp('blue')]];   // [ms from the cards' real start, step]
    let at = delay, quiet = delay, lightOff = delay, done = delay;         // quiet: last landing or bang
    const flying = [];                                                     // special cards out of the light, not yet revealed
    cards.forEach((card, i) => {
      reset(card); aim(card);
      const tier = tiers[i], land = at + DURATION_IN, last = i === cards.length - 1;
      card.dataset.labTier = tier;
      card.style.setProperty('--lab-delay', at + 'ms');
      quiet = lightOff = land;
      if (tier !== 'normal') {
        state.specials++;
        const back = document.createElement('i'); back.className = 'labCardBackV760'; back.dataset.tier = sheetOf(tier); back.setAttribute('aria-hidden', 'true'); card.append(back);
        const end = land + SPIN[tier];
        plan.push([at, () => {flying.push(sheetOf(tier)); lightUp(lightFor(flying));}]);   // its light from take-off ...
        plan.push([end, () => {flying.splice(flying.indexOf(sheetOf(tier)), 1);}]);   // ... through the bang (the light stays)
        const onEnd = event => {if (event.target === card && /^labCardSpin/.test(event.animationName)) {card.removeEventListener('animationend', onEnd); reveal(t, card, tier);}};
        card.addEventListener('animationend', onEnd);
        plan.push([end + 150, () => {                                      // backup in case animationend never comes
          const spin = card.getAnimations?.().find(a => /^labCardSpin/.test(a.animationName) && a.playState === 'running');
          if (spin) {spin.finished.then(() => reveal(t, card, tier), () => {}); return;}
          card.removeEventListener('animationend', onEnd); reveal(t, card, tier);
        }]);
        done = Math.max(done, end + 440);
        quiet = end; lightOff = end + REVEAL_HOLD;                         // ... and the pause after it
        if (!last) {
          at = end + REVEAL_HOLD;                                          // the next card waits for the bang + pause
          if (tiers[i + 1] === 'normal') plan.push([at - LIGHT_LEAD, () => lightUp(lightFor(flying))]);   // blue as it leaves
        }                                                                  // (a special next card brings its own light)
      } else at += STAGGER_IN;
      card.classList.add('labCardInV758');
    });
    plan.push([lightOff, lightDown]);                                      // last card down (or a pause after the last bang)
    const calm = Math.max(done, quiet + 80);                               // cards can be picked; the light may still glow
    plan.push([calm, () => settle(t, lightOff > calm)]);
    follow(t, cards[0], plan);
  }
  function leave(cards, done) {
    const t = ++token; state.mode = 'out'; state.exits++;
    panel.dataset.labBusy = '1'; lightUp('blue');
    cards.forEach((card, i) => {reset(card); aim(card); card.style.setProperty('--lab-delay', i * STAGGER_OUT + 'ms'); card.classList.add('labCardOutV758');});
    follow(t, cards[0], [[(cards.length - 1) * STAGGER_OUT + DURATION_OUT + 40, done]]);
  }
  function abort() {
    token++; pending = false; afterReroll = false; cardList().forEach(reset);
    if (panel) {panel.dataset.labBusy = '0'; lightOff();}
    state.mode = 'idle';
  }
  function onCards() {
    const cards = cardList(); if (!cards.length || cards.every(card => seen.has(card))) return;
    cards.forEach(card => seen.add(card));
    if (!visible()) {pending = true; return;}
    const delay = afterReroll ? 0 : OPEN_DELAY; afterReroll = false; pending = false;
    enter(cards, delay);
  }
  function onOverlay() {
    if (!visible()) {if (state.mode !== 'idle' || pending || light.on) abort(); return;}
    if (pending) {pending = false; enter(cardList(), OPEN_DELAY);}
  }
  function onRerollClick(event) {
    const button = event.target?.closest?.('#rerollBtn'); if (!button || bypass) return;
    if (state.mode !== 'idle') {event.preventDefault(); event.stopImmediatePropagation(); return;}
    const row = document.getElementById('rerollRow'), count = Number(button.dataset.rerollRemainingV608);
    const cards = cardList();
    if (reduce.matches || button.disabled || row?.hidden || !(count > 0) || !cards.length) return;
    event.preventDefault(); event.stopImmediatePropagation(); state.rerolls++;
    leave(cards, () => {
      afterReroll = true; bypass = true;
      try {button.click();} finally {bypass = false;}
      const now = cardList();
      if (!now.length || now[0] === cards[0]) {afterReroll = false; enter(now, 0);}   // the game kept them: bring them back
    });
  }

  function picture(className, src) {
    const image = new Image(); image.className = className; image.alt = ''; image.decoding = 'async'; image.draggable = false;
    image.setAttribute('aria-hidden', 'true'); image.src = src; return image;
  }
  function install() {
    panel = document.getElementById('levelPanel'); head = panel?.querySelector('.levelHead');
    overlay = document.getElementById('levelOverlay'); cardsEl = document.getElementById('cards');
    if (!panel || !head || !overlay || !cardsEl) throw Error('Upgrade presentation target is missing');
    panel.classList.add('upgradeSceneryV608', 'labLevelV758', 'labLevelV760');
    panel.dataset.labBusy = '0';
    const frame = picture('labFrameV758', art.base), crystal = picture('labCrystalV758', art.crystal);
    canvas = document.createElement('canvas'); canvas.className = 'labLightV760'; canvas.width = LIGHT.w; canvas.height = LIGHT.h; canvas.setAttribute('aria-hidden', 'true');
    paint2d = canvas.getContext('2d');
    panel.prepend(frame, crystal, canvas);
    const footer = document.createElement('div'); footer.className = 'upgradeFooterV608';
    left = document.createElement('span'); left.className = 'labRerollLeftV759'; left.setAttribute('aria-hidden', 'true');
    const shade = document.createElement('i'); shade.className = 'labRerollShadeV758'; shade.setAttribute('aria-hidden', 'true');
    const ad = document.createElement('i'); ad.className = 'labRerollAdV761'; ad.setAttribute('aria-hidden', 'true');   // video mark + AD over the button's lettering
    const plate = document.createElement('i'); plate.className = 'labRerollPlateV761'; plate.setAttribute('aria-hidden', 'true');   // clean glass under the count
    footer.append(plate, left, ad, shade);
    const reroll = document.getElementById('rerollRow'); panel.append(footer); if (reroll) footer.append(reroll);
    for (const image of [frame, crystal]) image.decode?.().catch(() => {});
    warm('blue');
    for (const name of ['back_gold', 'back_fire', 'burst_gold', 'burst_fire', 'reroll_ad', 'reroll_plate']) {const image = new Image(); image.src = art[name];}
    new MutationObserver(sync).observe(overlay, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['data-upgrade-language', 'style', 'hidden', 'disabled']});
    new MutationObserver(onCards).observe(cardsEl, {childList:true});
    new MutationObserver(onOverlay).observe(overlay, {attributes:true, attributeFilter:['style', 'class', 'hidden']});
    overlay.addEventListener('click', onRerollClick, true);
    state.ready = true; state.paints++; panel.dataset.upgradeSceneryReady = 'true'; sync();
    if (cardList().length) onCards();
    return true;
  }
  const ready = new Promise(resolve => {
    const start = () => {try {resolve(install());} catch (error) {state.failures.push(error.message); resolve(false);}};
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
  });
  window.__EVOLVE_UPGRADE_SCENERY_V608__ = {ready, refresh:() => {state.language = ''; sync();}, read:() => ({...state, art, frame:'lab-V763'})};
})();
