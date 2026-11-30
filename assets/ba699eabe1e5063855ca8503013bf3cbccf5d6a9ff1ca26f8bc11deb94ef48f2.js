/* CLAUDE V758 (CLAUDE-LEVELUP-LAB-20261130): lab level-up window (user art EVOLVE_LAB_LEVELUP, 11-30).
   The user's empty window is the panel; the game's three cards sit in its screen like the user's example.
   The window opens empty, then the cards come out of the blue emitter one by one, each turning a full turn
   on its way to its slot. Reroll sends card 1, 2, 3 back into the emitter (no turn) and, once all are in,
   brings the new ones out the same way; the emitter throws a hologram beam the whole time. The crystal in
   the top chamber floats on its own layer. Replaces WEB-41 V608 (red scenery) and keeps its DOM contract:
   #levelPanel.upgradeSceneryV608, .upgradeFooterV608 holding #rerollRow, reroll icon/label/count spans,
   window.__EVOLVE_UPGRADE_SCENERY_V608__ {ready, refresh, read}. Presentation only: the game's own
   reroll/choice handlers still decide everything; a reroll click is only held back while cards go in. */
(() => {
  'use strict';
  const art = {"frame": "assets/eae65c3075708888a4bf90e0d2a2bbe87c9e017e33fa7a4ff3c7da66ebac00ab.webp", "crystal": "assets/478c4182de1834de23dcc3d55a97e17e2c23ae38582ab2049704d9dc0a6ef1ba.webp"};
  const STAGGER_IN = 260, DURATION_IN = 620, STAGGER_OUT = 140, DURATION_OUT = 340, OPEN_DELAY = 180;
  const EMITTER_X = 470.5, EMITTER_Y = 1318, ART_W = 941;
  const state = {ready:false, paints:0, language:'', failures:[], mode:'idle', entrances:0, exits:0, rerolls:0};
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  const seen = new WeakSet();
  let panel, head, overlay, cardsEl, token = 0, bypass = false, afterReroll = false, pending = false;

  function syncReroll(language) {
    const button=document.getElementById('rerollBtn'),row=document.getElementById('rerollRow');
    if(panel){const mode=!button||row?.hidden?'none':button.disabled?'off':'on';if(panel.dataset.labReroll!==mode)panel.dataset.labReroll=mode;}
    if(!button)return;
    const decorated=button.querySelector('.upgradeRerollLabelV608');
    const remaining=decorated?button.dataset.rerollRemainingV608:button.textContent.match(/(\d+)\s*$/)?.[1];
    if(remaining===undefined)return;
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
  function aim(card) {
    const box=panel.getBoundingClientRect(),rect=card.getBoundingClientRect(),u=box.width/ART_W;
    card.style.setProperty('--lab-dx',(box.left+EMITTER_X*u-(rect.left+rect.width/2)).toFixed(1)+'px');
    card.style.setProperty('--lab-dy',(box.top+EMITTER_Y*u-(rect.top+rect.height/2)).toFixed(1)+'px');
  }
  function reset(card) {
    card.classList.remove('labCardInV758','labCardOutV758');
    for(const name of ['--lab-dx','--lab-dy','--lab-delay'])card.style.removeProperty(name);
  }
  function settle(t) {
    if(t!==token)return;
    cardList().forEach(reset);panel.dataset.labHolo='off';panel.dataset.labBusy='0';state.mode='idle';
  }
  function enter(cards,delay) {
    const t=++token;state.mode='in';state.entrances++;
    if(reduce.matches||!cards.length){settle(t);return;}
    panel.dataset.labBusy='1';panel.dataset.labHolo='on';
    cards.forEach((card,i)=>{reset(card);aim(card);card.style.setProperty('--lab-delay',delay+i*STAGGER_IN+'ms');card.classList.add('labCardInV758');});
    setTimeout(()=>settle(t),delay+(cards.length-1)*STAGGER_IN+DURATION_IN+80);
  }
  function leave(cards,done) {
    const t=++token;state.mode='out';state.exits++;
    panel.dataset.labBusy='1';panel.dataset.labHolo='on';
    cards.forEach((card,i)=>{reset(card);aim(card);card.style.setProperty('--lab-delay',i*STAGGER_OUT+'ms');card.classList.add('labCardOutV758');});
    setTimeout(()=>{if(t===token)done();},(cards.length-1)*STAGGER_OUT+DURATION_OUT+40);
  }
  function abort() {
    token++;pending=false;afterReroll=false;cardList().forEach(reset);
    if(panel){panel.dataset.labHolo='off';panel.dataset.labBusy='0';}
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
    const row=document.getElementById('rerollRow'),left=Number(button.dataset.rerollRemainingV608);
    const cards=cardList();
    if(reduce.matches||button.disabled||row?.hidden||!(left>0)||!cards.length)return;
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

  function install() {
    panel=document.getElementById('levelPanel');head=panel?.querySelector('.levelHead');
    overlay=document.getElementById('levelOverlay');cardsEl=document.getElementById('cards');
    if(!panel||!head||!overlay||!cardsEl)throw Error('Upgrade presentation target is missing');
    panel.classList.add('upgradeSceneryV608','labLevelV758');panel.dataset.labHolo='off';panel.dataset.labBusy='0';
    const frame=picture('labFrameV758',art.frame),crystal=picture('labCrystalV758',art.crystal);
    const holo=document.createElement('div');holo.className='labHoloV758';holo.setAttribute('aria-hidden','true');
    const beam=bit('labBeamV758');beam.append(bit('labScanV758'),bit('labSparkV758'),bit('labCoreV758'));
    const ns='http://www.w3.org/2000/svg',edges=document.createElementNS(ns,'svg');
    edges.setAttribute('class','labEdgeV758');edges.setAttribute('viewBox','0 0 941 1671');edges.setAttribute('preserveAspectRatio','none');edges.setAttribute('aria-hidden','true');
    edges.innerHTML='<defs><linearGradient id="labEdgeGradV758" gradientUnits="userSpaceOnUse" x1="0" y1="1328" x2="0" y2="470"><stop offset="0" stop-color="#e2faff"/><stop offset=".5" stop-color="#7fd9ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fd9ff" stop-opacity="0"/></linearGradient></defs><path d="M323 1328L120 470M618 1328L821 470"/><path class="labEdgeInnerV758" d="M388 1328L330 470M553 1328L611 470"/>';
    holo.append(bit('labFlareV758'),beam,edges,bit('labRingCoreV758'),bit('labRingV758'),bit('labRingV758 labRingLateV758'));
    panel.prepend(frame,crystal,holo);
    const footer=document.createElement('div');footer.className='upgradeFooterV608';footer.append(bit('labRerollShadeV758'));
    const reroll=document.getElementById('rerollRow');panel.append(footer);if(reroll)footer.append(reroll);
    for(const image of [frame,crystal])image.decode?.().catch(()=>{});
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
  window.__EVOLVE_UPGRADE_SCENERY_V608__={ready,refresh:()=>{state.language='';sync();},read:()=>({...state,art,frame:'lab-V758'})};
})();
