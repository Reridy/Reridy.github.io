(()=>{
const KEY='hakgyesan.achievement.v1';
const $=id=>document.getElementById(id);
const itemsEl=$('acItems');if(!itemsEl)return;
const fmt=x=>Number.isFinite(x)?(Math.round(x*100)/100).toFixed(2).replace(/\.?0+$/,''):'-';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const track=(name,p={})=>{if(typeof window.gtag==='function')window.gtag('event',name,{calculator:'achievement',...p})};
const PRESET_ITEMS=[{name:'중간고사',score:'',max:100,weight:35},{name:'기말고사',score:'',max:100,weight:35},{name:'수행평가',score:'',max:100,weight:30}];
const PRESET_DIST=[{name:'공통국어1',credit:4,level:''},{name:'공통수학1',credit:4,level:''},{name:'공통영어1',credit:4,level:''},{name:'통합과학1',credit:4,level:''},{name:'과학탐구실험1',credit:1,level:''}];
const DEF={5:[90,80,70,60],3:[80,60]};
const clone=x=>JSON.parse(JSON.stringify(x));
let state={mode:5,items:clone(PRESET_ITEMS),cuts:{5:DEF[5].slice(),3:DEF[3].slice()},dist:clone(PRESET_DIST)};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.items)&&Array.isArray(s.dist)&&s.cuts)state={...state,...s}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}};
const letters=m=>m===3?['A','B','C']:['A','B','C','D','E'];
const cutsOf=()=>state.cuts[state.mode].map(Number);
function levelOf(p){const c=cutsOf(),L=letters(state.mode);for(let i=0;i<c.length;i++)if(p>=c[i]-1e-9)return L[i];return L[L.length-1]}
function renderCuts(){const L=letters(state.mode);$('acCuts').innerHTML=state.cuts[state.mode].map((v,i)=>`<div class="field"><label for="acCut${i}">${L[i]} 최소 성취율(%)</label><input id="acCut${i}" data-cut="${i}" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${esc(v)}"></div>`).join('')}
function renderItems(){itemsEl.innerHTML=state.items.map((r,i)=>`<tr data-i="${i}"><td><input aria-label="평가 항목" data-k="name" value="${esc(r.name||'')}" placeholder="예: 수행평가"></td><td><input aria-label="받은 점수" data-k="score" type="number" min="0" step="0.1" inputmode="decimal" value="${esc(r.score??'')}" placeholder="아직 안 봤으면 비우기"></td><td><input aria-label="만점" data-k="max" type="number" min="1" step="0.1" inputmode="decimal" value="${esc(r.max??'')}"></td><td><input aria-label="반영비율" data-k="weight" type="number" min="0" step="0.1" inputmode="decimal" value="${esc(r.weight??'')}"></td><td><button type="button" class="ac-del" data-del="${i}" aria-label="이 항목 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></td></tr>`).join('')}
function renderDist(){const opts=[['','선택'],['A','A'],['B','B'],['C','C'],['D','D'],['E','E']];$('acDist').innerHTML=state.dist.map((r,i)=>`<tr data-i="${i}"><td><input aria-label="과목명" data-k="name" value="${esc(r.name||'')}" placeholder="과목명"></td><td><input aria-label="학점" data-k="credit" type="number" min="0.5" step="0.5" inputmode="decimal" value="${esc(r.credit??'')}"></td><td><select aria-label="성취도" data-k="level">${opts.map(([v,t])=>`<option value="${v}"${v===r.level?' selected':''}>${t}</option>`).join('')}</select></td><td><button type="button" class="ac-del" data-ddel="${i}" aria-label="이 과목 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></td></tr>`).join('')}
function render(){$('acMode').value=String(state.mode);renderCuts();renderItems();renderDist();calc();calcDist()}
function calc(){
  const out=$('result'),c=cutsOf(),L=letters(state.mode);
  for(let i=0;i<c.length;i++){if(!Number.isFinite(c[i])||c[i]<0||c[i]>100||(i&&c[i]>=c[i-1]))return out.innerHTML='<span class="bad">성취도 기준 점수는 0~100 사이에서 A가 가장 크도록 입력해 주세요.</span>'}
  const bad=[];let wsum=0,earned=0,restW=0;const empty=[];
  state.items.forEach((r,i)=>{const w=Number(r.weight),m=Number(r.max),has=r.score!==''&&r.score!=null,s=Number(r.score);
    if(!Number.isFinite(w)||w<=0||!Number.isFinite(m)||m<=0||(has&&(!Number.isFinite(s)||s<0||s>m))){bad.push(i+1);return}
    wsum+=w;if(has)earned+=s/m*w;else{restW+=w;empty.push(r)}});
  if(bad.length)return out.innerHTML=`<span class="bad">${bad.join(', ')}번째 항목의 점수·만점·반영비율을 확인해 주세요.</span>`;
  if(!state.items.length)return out.innerHTML='평가 항목을 하나 이상 넣어 주세요.';
  if(Math.abs(wsum-100)>0.01)return out.innerHTML=`<span class="bad">반영비율 합이 ${fmt(wsum)}%입니다. 100%가 되도록 맞춰 주세요.</span>`;
  if(restW===0){
    const p=earned,lv=levelOf(p),idx=L.indexOf(lv);
    let tip=idx===0?'가장 높은 성취도입니다.':`${L[idx-1]}까지 성취율 <b>${fmt(c[idx-1]-p)}%p</b>가 더 필요했습니다.`;
    if(idx<c.length)tip+=p-c[idx]<0.005?` ${lv} 기준(${fmt(c[idx])}%)에 딱 걸쳐 있으니 학교의 반올림 방식을 확인해 보세요.`:` ${lv} 기준(${fmt(c[idx])}%)보다 ${fmt(p-c[idx])}%p 높습니다.`;
    const warn=p<40?'<p class="result-tip bad">성취율 40% 미만입니다. 공통과목은 학업성취율 40% 이상이어야 이수로 인정되므로 보충지도 대상이 될 수 있습니다.</p>':'';
    out.innerHTML=`<div class="result-lead">성취율 <strong>${fmt(p)}%</strong> → 성취도 <strong>${lv}</strong></div><p class="result-tip">${tip}</p>${warn}`;
    return;
  }
  const one=empty.length===1?empty[0]:null,maxP=earned+restW;
  const need=t=>{const r=(t-earned)/restW*100;if(r<=0)return'<span>이미 확보</span>';if(r>100+1e-9)return'<span class="bad">불가능</span>';return one?`<b>${fmt(r/100*Number(one.max))}점</b> / ${fmt(Number(one.max))}점`:`평균 <b>${fmt(r)}%</b>`};
  const rows=c.map((t,i)=>`<tr><td>${L[i]} (${fmt(t)}% 이상)</td><td>${need(t)}</td></tr>`).join('')+`<tr><td>이수 기준 (40% 이상)</td><td>${need(40)}</td></tr>`;
  out.innerHTML=`<div class="result-lead">지금까지 확보한 성취율 <strong>${fmt(earned)}%</strong></div><p class="small">남은 반영비율 ${fmt(restW)}% · 남은 평가를 모두 만점 받으면 최대 ${fmt(maxP)}% (${levelOf(maxP)})</p><table class="table ac-need"><tr><th>목표 성취도</th><th>${one?esc(one.name||'남은 평가')+'에서 필요한 점수':'남은 평가에서 필요한 득점률'}</th></tr>${rows}</table>`;
}
function calcDist(){
  const out=$('acDistOut'),L=['A','B','C','D','E'];const cnt={A:0,B:0,C:0,D:0,E:0},cr={A:0,B:0,C:0,D:0,E:0};let n=0,cs=0;const bad=[];
  state.dist.forEach((r,i)=>{if(!r.level)return;const c=Number(r.credit);if(!Number.isFinite(c)||c<=0){bad.push(i+1);return}cnt[r.level]++;cr[r.level]+=c;n++;cs+=c});
  if(bad.length)return out.innerHTML=`<span class="bad">${bad.join(', ')}번째 줄의 학점을 확인해 주세요.</span>`;
  if(!n)return out.innerHTML='성취도를 고른 과목이 아직 없습니다.';
  const pct=(a,b)=>fmt(a/b*100)+'%';
  out.innerHTML=`<div class="result-lead">성취도 A 비율 <strong>${pct(cnt.A,n)}</strong> <span class="small">(과목 수 기준)</span></div><div class="result-grid"><span>학점 반영 A 비율 <b>${pct(cr.A,cs)}</b></span><span>B 이상 <b>${pct(cnt.A+cnt.B,n)}</b></span><span>C 이상 <b>${pct(cnt.A+cnt.B+cnt.C,n)}</b></span></div><p class="small">${L.filter(l=>cnt[l]).map(l=>`${l} ${cnt[l]}과목`).join(' · ')} · 총 ${n}과목 ${fmt(cs)}학점</p>`;
}
function bindRows(el,list,after){const h=e=>{const tr=e.target.closest('tr'),k=e.target.dataset.k;if(!tr||!k)return;state[list][tr.dataset.i][k]=e.target.value;save();after()};el.addEventListener('input',h);el.addEventListener('change',h)}
bindRows(itemsEl,'items',calc);bindRows($('acDist'),'dist',calcDist);
itemsEl.addEventListener('click',e=>{const b=e.target.closest('[data-del]'),d=b&&b.dataset.del;if(d==null)return;state.items.splice(Number(d),1);save();renderItems();calc()});
$('acDist').addEventListener('click',e=>{const b=e.target.closest('[data-ddel]'),d=b&&b.dataset.ddel;if(d==null)return;state.dist.splice(Number(d),1);save();renderDist();calcDist()});
$('acCuts').addEventListener('input',e=>{const i=e.target.dataset.cut;if(i==null)return;state.cuts[state.mode][i]=e.target.value;save();calc()});
$('acMode').addEventListener('change',e=>{state.mode=Number(e.target.value)===3?3:5;save();render();track('achievement_mode',{mode:state.mode})});
$('acCutReset').addEventListener('click',()=>{state.cuts[state.mode]=DEF[state.mode].slice();save();renderCuts();calc()});
$('acAdd').addEventListener('click',()=>{state.items.push({name:'',score:'',max:100,weight:''});save();renderItems();calc()});
$('acReset').addEventListener('click',()=>{if(!confirm('평가 항목을 예시(중간 35% · 기말 35% · 수행 30%)로 되돌릴까요?'))return;state.items=clone(PRESET_ITEMS);save();renderItems();calc()});
$('acDistAdd').addEventListener('click',()=>{const last=state.dist[state.dist.length-1];state.dist.push({name:'',credit:last?last.credit:4,level:''});save();renderDist();calcDist();track('achievement_add_subject')});
let tracked=false;$('acCalc').addEventListener('click',()=>{calc();if(!tracked){track('calculator_result',{result_type:'achievement'});tracked=true}});
render();
})();
