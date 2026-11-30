/* CLAUDE V759 (CLAUDE-LEVELUP-LAB2-20261130): lab level-up window, second art set (user 11-30 13:07).
   Frame = the user's image 3 (remaining rerolls on the plate above "다시 뽑기") with image 1's ordinary
   light in the emitter. The window opens empty; the cards come out of the emitter one at a time, each
   turning a full turn on its way to its slot. Before a legendary card the emitter switches to image 2's
   light (mythic: image 3's), moving, for about a second; that card turns gold (mythic: orange) while it
   spins. Reroll sends card 1, 2, 3 back into the emitter (no turn) and brings the new ones out the same
   way. Same DOM contract as WEB-41 V608: #levelPanel.upgradeSceneryV608, .upgradeFooterV608 holding
   #rerollRow, reroll icon/label/count spans, window.__EVOLVE_UPGRADE_SCENERY_V608__ {ready, refresh, read}.
   Presentation only: the game's own reroll/choice handlers decide everything; a reroll click is only held
   back while cards go in. */
(() => {
  'use strict';
  const art = {"base": "assets/0dacc44e68f864263a72bc241fd85560e454bcb8ddc061b4d18a688044d581a8.webp", "crystal": "assets/fabddc9d7abfca11780b1dacf591fcf5aba3178e5b5096b3ab32899ad2ebff25.webp", "legend": "assets/ae0a08592833e57ef141c31a0eb101fd20592bc4eb3cf5d1e84b0cba8b77ea31.webp", "myth": "assets/c57e3d9648085ef12b992adfd15546eaaa601084944889772c9d1377e02da620.webp"};
  const STAGGER_IN = 340, DURATION_IN = 800, DURATION_SPECIAL = 900, SPECIAL_PAUSE = 1000, OPEN_DELAY = 200;
  const STAGGER_OUT = 140, DURATION_OUT = 340;
  const EMITTER_X = 492, EMITTER_Y = 1238, ART_W = 982;
  const state = {ready:false, paints:0, language:'', failures:[], mode:'idle', tier:'normal', entrances:0, exits:0, rerolls:0, specials:0};
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  const seen = new WeakSet();
  let panel, head, overlay, cardsEl, left, token = 0, bypass = false, afterReroll = false, pending = false;

  function syncReroll(language) {
    const button=document.getElementById('rerollBtn'),row=document.getElementById('rerollRow');
    if(panel){const mode=!button||row?.hidden?'none':button.disabled?'off':'on';if(panel.dataset.labReroll!==mode)panel.dataset.labReroll=mode;}
    if(!button)return;
    const decorated=button.querySelector('.upgradeRerollLabelV608');
    const remaining=decorated?button.dataset.rerollRemainingV608:button.textContent.match(/(\d+)\s*$/)?.[1];
    if(remaining===undefined)return;
    if(left&&left.textContent!==remaining)left.textContent=remaining;
    const key=language+':'+remaining;
    if(decorated&&button.dataset.rerollPresentationV608===key)return;
    const label=language==='en'?'REROLL':'다시 뽑기';
    button.innerHTML=`<span class="upgradeRerollIconV608" aria-hidden="true"></span><span class="upgradeRerollLabelV608">${label}</span><span class="upgradeRerollCountV608" aria-hidden="true">${remaining}</span>`;
    button.dataset.rerollRemainingV608=remaining;button.dataset.rerollPresentationV608=key;
    button.setAttribute('data-i18n-ignore','');
    button.setAttribute('aria-label',language==='en'?`Reroll, ${remaining} remaining`:`다시 뽑기, 남은 ${remaining}회`);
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

  /* ---- cards in / out of the emitter ---- */
  const visible=()=>!!overlay&&getComputedStyle(overlay).display!=='none';
  const cardList=()=>cardsEl?[...cardsEl.children].filter(node=>node.matches('button.card')):[];
  const tierOf=card=>{const grade=card.dataset.grade||card.dataset.rarity||'';return grade==='mythic'?'myth':grade==='legendary'?'legend':'normal';};
  function setTier(tier){state.tier=tier;if(panel.dataset.labTier!==tier)panel.dataset.labTier=tier;}
  function later(t,ms,fn){setTimeout(()=>{if(t===token)fn();},ms);}
  function aim(card) {
    const box=panel.getBoundingClientRect(),rect=card.getBoundingClientRect(),u=box.width/ART_W;
    card.style.setProperty('--lab-dx',(box.left+EMITTER_X*u-(rect.left+rect.width/2)).toFixed(1)+'px');
    card.style.setProperty('--lab-dy',(box.top+EMITTER_Y*u-(rect.top+rect.height/2)).toFixed(1)+'px');
  }
  function reset(card) {
    card.classList.remove('labCardInV758','labCardOutV758');delete card.dataset.labTier;
    for(const name of ['--lab-dx','--lab-dy','--lab-delay','--lab-dur'])card.style.removeProperty(name);
  }
  function settle(t) {
    if(t!==token)return;
    cardList().forEach(reset);setTier('normal');panel.dataset.labHolo='off';panel.dataset.labBusy='0';state.mode='idle';
  }
  function enter(cards,delay) {
    const t=++token;state.mode='in';state.entrances++;
    if(reduce.matches||!cards.length){settle(t);return;}
    panel.dataset.labBusy='1';panel.dataset.labHolo='on';setTier('normal');
    let at=delay,landed=delay;
    cards.forEach(card=>{
      reset(card);aim(card);
      const tier=tierOf(card),special=tier!=='normal',duration=special?DURATION_SPECIAL:DURATION_IN;
      if(special){
        at=Math.max(at,landed-120);                                    // the card before it is (almost) in place
        later(t,at,()=>setTier(tier));at+=SPECIAL_PAUSE;state.specials++;   // its light, about a second, then the card
        later(t,at+duration,()=>setTier('normal'));
      }
      card.dataset.labTier=tier;
      card.style.setProperty('--lab-delay',at+'ms');card.style.setProperty('--lab-dur',duration+'ms');
      card.classList.add('labCardInV758');
      landed=at+duration;at+=special?duration+60:STAGGER_IN;
    });
    later(t,landed+80,()=>settle(t));
  }
  function leave(cards,done) {
    const t=++token;state.mode='out';state.exits++;
    panel.dataset.labBusy='1';panel.dataset.labHolo='on';setTier('normal');
    cards.forEach((card,i)=>{reset(card);aim(card);card.style.setProperty('--lab-delay',i*STAGGER_OUT+'ms');card.classList.add('labCardOutV758');});
    later(t,(cards.length-1)*STAGGER_OUT+DURATION_OUT+40,done);
  }
  function abort() {
    token++;pending=false;afterReroll=false;cardList().forEach(reset);
    if(panel){panel.dataset.labHolo='off';panel.dataset.labBusy='0';setTier('normal');}
    state.mode='idle';
  }
  function onCards() {
    const cards=cardList();if(!cards.length||cards.every(card=>seen.has(card)))return;
    cards.forEach(card=>seen.add(card));
    if(!visible()){pending=true;return;}
    const delay=afterReroll?0:OPEN_DELAY;afterReroll=false;pending=false;
    enter(cards,delay);
  }
  function onOverlay() {
    if(!visible()){if(state.mode!=='idle'||pending)abort();return;}
    if(pending){pending=false;enter(cardList(),OPEN_DELAY);}
  }
  function onRerollClick(event) {
    const button=event.target?.closest?.('#rerollBtn');if(!button||bypass)return;
    if(state.mode!=='idle'){event.preventDefault();event.stopImmediatePropagation();return;}
    const row=document.getElementById('rerollRow'),count=Number(button.dataset.rerollRemainingV608);
    const cards=cardList();
    if(reduce.matches||button.disabled||row?.hidden||!(count>0)||!cards.length)return;
    event.preventDefault();event.stopImmediatePropagation();state.rerolls++;
    leave(cards,()=>{
      afterReroll=true;bypass=true;
      try{button.click();}finally{bypass=false;}
      const now=cardList();
      if(!now.length||now[0]===cards[0]){afterReroll=false;enter(now,0);}   // the game kept them: bring them back
    });
  }

  function picture(className,src) {
    const image=new Image();image.className=className;image.alt='';image.decoding='async';image.draggable=false;
    image.setAttribute('aria-hidden','true');image.src=src;return image;
  }
  function bit(className) {const node=document.createElement('i');node.className=className;node.setAttribute('aria-hidden','true');return node;}
  function svg(className,body) {
    const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
    node.setAttribute('class',className);node.setAttribute('viewBox','0 0 982 1602');node.setAttribute('preserveAspectRatio','none');node.setAttribute('aria-hidden','true');
    node.innerHTML=body;return node;
  }

  function install() {
    panel=document.getElementById('levelPanel');head=panel?.querySelector('.levelHead');
    overlay=document.getElementById('levelOverlay');cardsEl=document.getElementById('cards');
    if(!panel||!head||!overlay||!cardsEl)throw Error('Upgrade presentation target is missing');
    panel.classList.add('upgradeSceneryV608','labLevelV758','labLevelV759');
    panel.dataset.labHolo='off';panel.dataset.labBusy='0';panel.dataset.labTier='normal';
    const pictures=[];
    const pic=(className,src)=>{const image=picture(className,src);pictures.push(image);return image;};
    const frame=pic('labFrameV758',art.base),crystal=pic('labCrystalV758',art.crystal);
    const tierLayer=tier=>{const box=document.createElement('div');box.className='labTierV759';box.dataset.tier=tier;box.append(pic('labTierImgV759',art[tier]),pic('labTierSurgeV759',art[tier]),bit('labTierSparkV759'));return box;};
    const holo=document.createElement('div');holo.className='labHoloV758';holo.setAttribute('aria-hidden','true');
    const beam=bit('labBeamV758');beam.append(bit('labScanV758'),bit('labSparkV758'),bit('labCoreV758'));
    const edges=svg('labEdgeV758','<defs><linearGradient id="labEdgeGradV759" gradientUnits="userSpaceOnUse" x1="0" y1="1242" x2="0" y2="520"><stop offset="0"/><stop offset=".5"/><stop offset="1"/></linearGradient></defs><path d="M400 1242L120 520M584 1242L864 520"/><path class="labEdgeInnerV758" d="M446 1242L330 520M538 1242L654 520"/>');
    const orbits=svg('labOrbitV759','<ellipse class="labOrbitAV759" cx="492" cy="1145" rx="300" ry="54" transform="rotate(-7 492 1145)" pathLength="1000"/><ellipse class="labOrbitBV759" cx="492" cy="1190" rx="235" ry="40" transform="rotate(6 492 1190)" pathLength="1000"/>');
    holo.append(bit('labFlareV758'),tierLayer('legend'),tierLayer('myth'),orbits,beam,edges,bit('labRingCoreV758'),bit('labRingV758'),bit('labRingV758 labRingLateV758'));
    panel.prepend(frame,crystal,holo);
    const footer=document.createElement('div');footer.className='upgradeFooterV608';
    left=document.createElement('span');left.className='labRerollLeftV759';left.setAttribute('aria-hidden','true');
    footer.append(left,bit('labRerollShadeV758'));
    const reroll=document.getElementById('rerollRow');panel.append(footer);if(reroll)footer.append(reroll);
    for(const image of pictures)image.decode?.().catch(()=>{});
    new MutationObserver(sync).observe(overlay,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-upgrade-language','style','hidden','disabled']});
    new MutationObserver(onCards).observe(cardsEl,{childList:true});
    new MutationObserver(onOverlay).observe(overlay,{attributes:true,attributeFilter:['style','class','hidden']});
    overlay.addEventListener('click',onRerollClick,true);
    state.ready=true;state.paints++;panel.dataset.upgradeSceneryReady='true';sync();
    if(cardList().length)onCards();
    return true;
  }
  const ready=new Promise(resolve=>{
    const start=()=>{try{resolve(install());}catch(error){state.failures.push(error.message);resolve(false);}};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  });
  window.__EVOLVE_UPGRADE_SCENERY_V608__={ready,refresh:()=>{state.language='';sync();},read:()=>({...state,art,frame:'lab-V759'})};
})();
