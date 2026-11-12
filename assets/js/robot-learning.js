/* Exact toy examples accompanying the article; no simulation dependencies. */
(function () {
  'use strict';
  const sum = (rho, n) => Array.from({length:n}, (_,i) => rho ** i).reduce((a,b) => a+b, 0);
  const trap = (epsilon,n) => Array.from({length:n}, (_,i) => 1-(1-epsilon)**(i+1)).reduce((a,b)=>a+b,0);
  const gainError = (k,n) => Math.abs(k-1.05)*sum(.95,n)/n;
  if (typeof module !== 'undefined') module.exports = {sum,trap,gainError};
  if (typeof document === 'undefined') return;
  const specs = {
    trap: {label:'Per-step error ε',min:0,max:.1,step:.001,value:.01,horizon:60},
    decay: {label:'Contraction factor ρ',min:.5,max:1.1,step:.01,value:.9,horizon:40},
    gain: {label:'Learner gain k',min:.8,max:1.2,step:.01,value:.95,horizon:100}
  };
  document.querySelectorAll('[data-explorer]').forEach((el,index) => {
    const kind=el.dataset.explorer, s=specs[kind];
    let value=s.value, T=s.horizon, frame=T, timer=null;
    const controls=el.querySelector('.il-controls');
    controls.innerHTML=`<label for="il-value-${index}">${s.label}<input id="il-value-${index}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${value}"><output></output></label><label for="il-horizon-${index}">Horizon T<input id="il-horizon-${index}" type="range" min="10" max="100" step="1" value="${T}"><output></output></label><button type="button" data-action="play">Play</button><button type="button" data-action="step">Step</button><button type="button" data-action="reset">Reset</button>`;
    const inputs=controls.querySelectorAll('input'), outputs=controls.querySelectorAll('output');
    const play=controls.querySelector('[data-action="play"]');
    const stop=()=>{clearInterval(timer);timer=null;play.textContent='Play';};
    const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
    function draw(){
      outputs[0].value=value.toFixed(kind==='trap'?3:2); outputs[1].value=T;
      let series, caption, axis;
      if(kind==='trap'){
        series=[{name:'Exact expected cost',color:'#3466cc',f:n=>trap(value,n)},{name:'Union-bound upper bound',color:'#ce692b',dash:true,f:n=>Math.min(n,value*n*(n+1)/2)}];
        caption=`At T = ${T}: expected cost ${fmt(trap(value,T))}; upper bound ${fmt(Math.min(T,value*T*(T+1)/2))}.`;
        axis='Cumulative expected cost';
      } else if(kind==='decay'){
        series=[{name:'Accumulated disturbance',color:'#3466cc',f:n=>sum(value,n)},{name:'Most recent contribution',color:'#ce692b',dash:true,f:n=>n?value**(n-1):0}];
        caption=`Sum of ${T} terms = ${fmt(sum(value,T))}. `+(value<1?`Infinite sum = 1 / (1 − ρ) = ${fmt(1/(1-value))}.`:value===1?'At ρ = 1, the sum equals T.':'At ρ > 1, the sum grows exponentially with T.');
        axis='Disturbance magnitude (unit initial push)';
      } else {
        series=[{name:'Expert: k = 1.05',color:'#3466cc',f:n=>n*Math.log10(.95)},{name:`Learner: k = ${value.toFixed(2)}`,color:'#ce692b',dash:true,f:n=>n*Math.log10(2-value)}];
        caption=`Learner multiplier 2 − k = ${(2-value).toFixed(2)}; ${value>1?'contracting':value===1?'marginal':'expanding'}. Average action error on ${T} expert states: ${fmt(gainError(value,T))}.`;
        axis='log₁₀ (tilt / initial tilt)';
      }
      let all=series.flatMap(line=>Array.from({length:T+1},(_,n)=>line.f(n)));
      const lo=Math.min(0,...all), hi=Math.max(.01,...all), span=hi-lo||1;
      const x=n=>60+560*n/T,y=v=>238-185*(v-lo)/span;
      let svg=`<svg viewBox="0 0 660 300" role="img" aria-label="${axis}. ${caption}"><text x="60" y="20" fill="currentColor">${axis}</text>`;
      for(let i=0;i<=4;i++){const v=lo+span*i/4;svg+=`<line x1="60" x2="620" y1="${y(v)}" y2="${y(v)}" stroke="#ccd3de" stroke-opacity=".55"/><text x="52" y="${y(v)+4}" text-anchor="end" fill="currentColor">${fmt(v)}</text>`;}
      for(let i=0;i<=4;i++){let n=T*i/4;svg+=`<text x="${x(n)}" y="258" text-anchor="middle" fill="currentColor">${fmt(n)}</text>`;}
      series.forEach((line,i)=>{const points=Array.from({length:frame+1},(_,n)=>`${x(n)},${y(line.f(n))}`).join(' ');svg+=`<polyline points="${points}" fill="none" class="il-line-${i}" stroke="${line.color}" stroke-width="2.5" ${line.dash?'stroke-dasharray="6 4"':''}/><circle cx="${x(frame)}" cy="${y(line.f(frame))}" r="4" class="il-dot-${i}" fill="${line.color}"/><text x="${60+i*295}" y="290" class="il-dot-${i}" fill="${line.color}">${line.name}</text>`;});
      svg+='<text x="620" y="275" text-anchor="end" fill="currentColor">Time step</text></svg>';
      el.querySelector('.il-chart').innerHTML=svg;
      el.querySelector('.il-readout').textContent=`Showing step ${frame} of ${T}. ${caption}`;
    }
    inputs[0].addEventListener('input',()=>{stop();value=Number(inputs[0].value);frame=T;draw();});
    inputs[1].addEventListener('input',()=>{stop();T=Number(inputs[1].value);frame=T;draw();});
    play.addEventListener('click',()=>{if(timer){stop();return;} if(frame>=T)frame=0;play.textContent='Pause';timer=setInterval(()=>{frame++;draw();if(frame>=T)stop();},100);});
    controls.querySelector('[data-action="step"]').addEventListener('click',()=>{stop();frame=frame>=T?0:frame+1;draw();});
    controls.querySelector('[data-action="reset"]').addEventListener('click',()=>{stop();frame=0;draw();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop();}).observe(el);
    draw();
  });
})();
