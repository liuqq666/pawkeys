(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const qa = sel => Array.from(document.querySelectorAll(sel));
  const checks = qa('input[name="chars"]'), range = $('length'), value = $('password');
  const cats = {blue:document.querySelector('.actor.blue'),silver:document.querySelector('.actor.silver')};
  const mobile = matchMedia('(max-aspect-ratio:10999/10000)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const assignIcon = (id,icon,label) => {
    $(id).querySelector('use').setAttribute('href','#i-'+icon);
    if (label) {$(id).title=label; $(id).setAttribute('aria-label',label)}
  };
  let secret='', bits=0, visible=true, audioOn=true, copyTimeout, toastTimer, lastFocus, revision=0;
  let frameId, typing=false, audio, sample;
  function toast(message){
    clearTimeout(toastTimer);
    $('toast').textContent=message;
    $('toast').classList.add('show');
    toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1750);
  }
  function prepareSound(){
    if(!audioOn) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if(!Audio) return;
      if(!audio){
        audio=new Audio();
        sample=audio.createBuffer(1,Math.floor(.065*audio.sampleRate),audio.sampleRate);
        const data=sample.getChannelData(0);
        let seed=107;
        for(let i=0;i<data.length;i++){
          const t=i/audio.sampleRate;
          seed=(seed*16807)%2147483647;
          const grain=seed/1073741824-1;
          data[i]=(.22*grain+.34*Math.sin(t*4916)+.18*Math.sin(t*8250))*Math.exp(-t*142)+
            (t>.019 ? (.13*grain+.17*Math.sin(t*1843))*Math.exp(-(t-.019)*101) : 0);
        }
      }
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    }catch(_){}
  }
  function clickSound(i=0,level=.32){
    if(!audioOn||!audio||!sample||audio.state!=='running')return;
    const source=audio.createBufferSource(),gain=audio.createGain();
    source.buffer=sample;source.playbackRate.value=[1,.84,1.13,.93,1.04,.99][i%6];
    gain.gain.value=level;source.connect(gain);gain.connect(audio.destination);source.start();
  }
  function fit(){
    if(!secret)return;
    const w=$('readout').clientWidth,h=$('readout').clientHeight;
    let size=0;
    for(let rows=1;rows<=4;rows++){
      const chars=Math.ceil(secret.length/rows);
      const possible=Math.min(w/((chars+.4)*.654),h/(rows*1.20));
      if(rows===1||possible>size*1.17)size=possible;
    }
    value.style.fontSize=Math.max(11,Math.floor(Math.min(size,w*(mobile.matches ? .089 : .081))*10)/10)+'px';
  }
  function paint(){
    value.textContent='';
    const fragment=document.createDocumentFragment();
    for (const char of secret){
      const span=document.createElement('span');
      span.textContent=visible?char:'•';
      if(visible)span.className=/[0-9]/.test(char)?'digit':/[A-Za-z]/.test(char)?'':'sym';
      fragment.appendChild(span);
    }
    value.appendChild(fragment);
    fit();
  }
  function showCount(n){
    const children=value.children;
    for(let i=0;i<children.length;i++){
      children[i].classList.toggle('pending',i>=n);
      children[i].classList.toggle('cursor',i===n && n<children.length);
    }
  }
  function pose(id,n){
    const el=cats[id];
    if(el.dataset.f===String(n))return;
    el.dataset.f=n;
    if(id==='silver'&&n)el.style.setProperty('--ear',[0,34,32,30,28,24,20,18,13,8][n]+'%');
    el.style.visibility=n===0?'hidden':'visible';
    if(n)el.style.backgroundPosition=((n-1)%3*50)+'% '+(Math.floor((n-1)/3)*50)+'%';
  }
  function stop(){
    cancelAnimationFrame(frameId);
    pose('silver',0);pose('blue',0);
    if(typing)showCount(secret.length);
    typing=false;
  }
  // Individual exposure timings keep the anticipation, weight shift, and release distinct.
  const silver=[[0,1],[82,2],[159,3],[214,4],[270,5],[320,6],[393,7],[470,8],[534,9],[633,8],[700,7],[752,6],[804,5],[865,6],[918,7],[962,8],[1035,9],[1155,8],[1220,7],[1270,6],[1325,5],[1395,4],[1480,3],[1555,2],[1650,1],[1730,0]];
  const blue=[[0,1],[85,2],[197,3],[277,4],[364,5],[506,6],[589,7],[647,8],[710,9],[798,8],[866,7],[926,8],[998,9],[1129,8],[1217,7],[1292,6],[1380,5],[1514,4],[1613,3],[1735,2],[1860,1],[1910,0]];
  function play(who){
    prepareSound();
    if(reduced.matches){clickSound();return}
    typing=true;showCount(0);
    const first=performance.now(),solo=who!=='both',delay=solo?0:245;
    const taps=who==='blue'?[646,694,751,796,932,988,1040,1110]:
      (solo?[319,378,441,502,603,858,939,1005,1080]:[319,374,431,500,570,621,858,914,962,1008,1054,1158,1220,1284,1354]);
    let i=0,bi=0,si=0;
    function step(now){
      const t=now-first;
      if(who!=='blue')while(si<silver.length&&silver[si][0]<=t)pose('silver',silver[si++][1]);
      if(who!=='silver')while(bi<blue.length&&blue[bi][0]+delay<=t)pose('blue',blue[bi++][1]);
      if(i<taps.length&&taps[i]<=t){
        do{i++}while(i<taps.length&&taps[i]<=t);
        clickSound(i,.29+.07*(i%3));
        showCount(Math.ceil(secret.length*i/taps.length));
      }
      if(t<1950+delay)frameId=requestAnimationFrame(step);
      else stop();
    }
    frameId=requestAnimationFrame(step);
  }
  function copyReset(){
    clearTimeout(copyTimeout);
    $('copy').classList.remove('copied');
    $('copy').querySelector('span').textContent='复制';
    assignIcon('copy','copy');
  }
  const active=()=>checks.filter(el=>el.checked).map(el=>el.value);
  function generate(who){
    stop();copyReset();revision++;
    const enabled=active(),length=+range.value,skip=$('skip').checked;
    $('count').textContent=length;
    document.querySelector('.rail').style.setProperty('--ratio',(length-8)/56);
    try {
      secret=window.CatKeys.generate(length,enabled,skip);
      bits=window.CatKeys.entropy(length,enabled,skip);
    }catch(_){
      secret='';value.className='bad';
      value.textContent='无法安全生成密码，请更新浏览器后再试';
      $('copy').disabled=$('reveal').disabled=true;
      $('strength').hidden=true;
      return;
    }
    $('copy').disabled=$('reveal').disabled=false;
    $('strength').hidden=false;
    value.className='';
    const strength=bits<45?1:bits<65?2:bits<90?3:4;
    $('strength').dataset.level=strength;
    $('rating').textContent=['','较弱','一般','强','很强'][strength];
    $('strength').setAttribute('aria-label','密码强度'+$('rating').textContent+'，查看详情');
    paint();
    if(who)play(who);
  }
  function dialog(panel,title){
    stop();
    lastFocus=document.activeElement;
    $('dialog-title').textContent=title;
    for(const id of ['manual','details','guide'])$(id).hidden=id!==panel;
    $('overlay').hidden=false;
    $('app').inert=true;
    $('close').focus({preventScroll:true});
  }
  function close(){
    $('manual-value').value='';
    $('overlay').hidden=true;$('app').inert=false;
    if(lastFocus)lastFocus.focus({preventScroll:true});
  }
  function legacyCopy(text){
    const input=document.createElement('textarea');
    input.value=text;input.readOnly=true;
    input.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px;pointer-events:none;';
    document.body.appendChild(input);
    const prev=document.activeElement;
    let copied=false;
    try{input.focus();input.select();input.setSelectionRange(0,text.length);copied=document.execCommand('copy')}catch(_){}
    input.value='';input.remove();
    if(prev)prev.focus({preventScroll:true});
    return copied;
  }
  async function copy(){
    if(!secret)return;
    stop();
    const text=secret,rev=revision;
    let copied=false;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      try{await navigator.clipboard.writeText(text);copied=true}catch(_){}
    }
    if(rev!==revision)return;
    if(!copied)copied=legacyCopy(text);
    if(!copied){
      dialog('manual','手动复制');
      $('manual-value').value=secret;
      $('manual-value').focus();$('manual-value').select();return;
    }
    clearTimeout(copyTimeout);
    $('copy').classList.add('copied');assignIcon('copy','check');
    $('copy').querySelector('span').textContent='已复制';
    copyTimeout=setTimeout(copyReset,1800);
  }
  $('copy').onclick=copy;
  $('reveal').onclick=()=>{
    if(!secret)return;
    stop();visible=!visible;paint();
    assignIcon('reveal',visible?'eye':'hidden',visible?'隐藏密码':'显示密码');
  };
  $('sound').onclick=()=>{
    audioOn=!audioOn;
    assignIcon('sound',audioOn?'sound':'muted',audioOn?'关闭音效':'开启音效');
    $('sound').setAttribute('aria-pressed',String(audioOn));
    if(audioOn){prepareSound();clickSound(3)}
  };
  $('help').onclick=()=>dialog('guide','喵爪密码');
  $('strength').onclick=()=>{
    $('estimation').textContent='按当前选项计算，随机性约为 '+Math.floor(bits)+' 比特。';
    dialog('details','密码强度 · '+$('rating').textContent);
  };
  $('strong').onclick=()=>{range.value=20;checks.forEach(box=>box.checked=true);close();generate('both')};
  $('close').onclick=close;
  $('overlay').onclick=e=>{if(e.target===$('overlay'))close()};
  document.addEventListener('keydown',e=>{
    if(!$('overlay').hidden){
      if(e.key==='Escape')close();
      if(e.key==='Tab'){
        const list=qa('.sheet button, .sheet input, .sheet textarea').filter(el=>el.offsetWidth>0);
        const first=list[0],last=list[list.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
    }else if(e.key==='Enter'&&e.target===document.body&&!e.repeat)generate('both');
  });
  for(const id of ['generate','keys','silver','blue'])$(id).onclick=()=>generate(id==='blue'||id==='silver'?id:'both');
  range.oninput=()=>generate();
  range.onchange=()=>{if(+$('count').textContent!==+range.value)generate()};
  checks.forEach(box=>box.onchange=()=>{
    if(!active().length){box.checked=true;toast('请至少保留一种字符');return}
    prepareSound();clickSound(1,.19);generate();
  });
  $('skip').onchange=()=>generate();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  if(window.ResizeObserver)new ResizeObserver(fit).observe($('readout'));
  window.addEventListener('resize',fit);
  window.addEventListener('pagehide',()=>{
    stop();revision++;secret='';value.textContent='';$('manual-value').value='';
    if(!$('overlay').hidden)close();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)generate()});
  generate();
})();
