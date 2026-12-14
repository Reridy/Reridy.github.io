(()=>{
const KEY='hakgyesan.gpa.v1';
const $=id=>document.getElementById(id);
const rowsEl=$('gpRows');if(!rowsEl)return;
const fmt=(x,d=2)=>Number.isFinite(x)?(Math.round(x*10**d)/10**d).toFixed(d):'-';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const track=(name,p={})=>{if(typeof window.gtag==='function')window.gtag('event',name,{calculator:'gpa',...p})};
const SCALES={
 '4.5':[['A+',4.5],['A0',4.0],['B+',3.5],['B0',3.0],['C+',2.5],['C0',2.0],['D+',1.5],['D0',1.0],['F',0]],
 '4.3':[['A+',4.3],['A0',4.0],['A-',3.7],['B+',3.3],['B0',3.0],['B-',2.7],['C+',2.3],['C0',2.0],['C-',1.7],['D+',1.3],['D0',1.0],['D-',0.7],['F',0]]};
const SEMS=['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','계절'];
const PRESET=[['1-1','대학글쓰기',3,'',false],['1-1','미적분학',3,'',false],['1-1','전공기초',3,'',true],['1-1','교양영어',2,'',false]];
const mk=([sem,name,credit,grade,major])=>({sem,name,credit,grade,major});
let state={scale:'4.5',rows:PRESET.map(mk)};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.rows)&&SCALES[s.scale])state=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}};
const pts=g=>{const f=SCALES[state.scale].find(([k])=>k===g);return f?f[1]:null};
const maxOf=()=>Number(state.scale);
function render(){
  $('gpScale').value=state.scale;
  const gopts=[['','선택'],...SCALES[state.scale].map(([k,v])=>[k,`${k} (${v})`]),['P','P (Pass)'],['NP','NP (Non-pass)']];
  const o=(list,val)=>list.map(([v,t])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${t}</option>`).join('');
  rowsEl.innerHTML=state.rows.map((r,i)=>`<tr data-i="${i}"><td><select aria-label="학기" data-k="sem">${o(SEMS.map(s=>[s,s]),r.sem)}</select></td><td><input aria-label="과목명" data-k="name" value="${esc(r.name||'')}" placeholder="과목명"></td><td><input aria-label="학점" data-k="credit" type="number" min="0.5" step="0.5" inputmode="decimal" value="${esc(r.credit??'')}"></td><td><select aria-label="성적" data-k="grade">${o(gopts,r.grade)}</select></td><td class="gp-major"><input aria-label="전공 과목" data-k="major" type="checkbox"${r.major?' checked':''}></td><td><button type="button" class="gp-del" data-del="${i}" aria-label="이 과목 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></td></tr>`).join('');
  calc();
}
function avg(list){let s=0,c=0;for(const r of list){s+=r.p*r.credit;c+=r.credit}return{gpa:c?s/c:NaN,credits:c,count:list.length}}
function calc(){
  const out=$('result'),graded=[],bad=[];let pass=0,earned=0;
  state.rows.forEach((r,i)=>{if(!r.grade)return;const c=Number(r.credit);if(!Number.isFinite(c)||c<=0){bad.push(i+1);return}
    if(r.grade==='P'){pass+=c;earned+=c;return}if(r.grade==='NP')return;
    const p=pts(r.grade);if(p==null){bad.push(i+1);return}graded.push({...r,p,credit:c});if(r.grade!=='F')earned+=c});
  if(bad.length){out.innerHTML=`<span class="bad">${bad.join(', ')}번째 줄의 학점 또는 성적을 확인해 주세요.</span>`;$('gpTargetOut').textContent='';return}
  if(!graded.length){out.innerHTML=pass?`P 과목만 있습니다. 취득 학점 ${pass}학점 (평점 계산에서 제외)`:'성적을 고른 과목이 아직 없습니다.';$('gpTargetOut').textContent='';return}
  const all=avg(graded),maj=avg(graded.filter(r=>r.major)),max=maxOf();
  const bySem=SEMS.map(s=>[s,avg(graded.filter(r=>r.sem===s))]).filter(([,v])=>v.count);
  const alt=max===4.5?4.3:4.5,last=bySem.length?bySem[bySem.length-1][0]:'';
  const row=(k,v)=>`<div class="gp-row"><dt>${k}</dt><span class="dots" aria-hidden="true"></span><dd>${v}</dd></div>`;
  const pctW=x=>Math.max(0,Math.min(100,x/max*100)).toFixed(1);
  out.innerHTML=`<div class="gp-sheet"><div class="gp-top"><span class="gp-cap">전체 평점 평균</span><span class="gp-big">${fmt(all.gpa)}<small>/ ${max}</small></span></div><div class="gp-meter" role="img" aria-label="만점 대비 ${fmt(all.gpa/max*100,1)}%"><i style="width:${pctW(all.gpa)}%"></i></div><dl class="gp-rows">${maj.count?row('전공 평점',fmt(maj.gpa)):''}${row('평점 반영 학점',all.credits+'학점')}${row('취득 학점',earned+'학점'+(pass?` (P ${pass}학점 포함)`:''))}${row(alt+' 만점 환산',fmt(all.gpa/max*alt))}${row('4.0 만점 환산',fmt(all.gpa/max*4))}${row('100점 환산',fmt(all.gpa/max*100,1))}</dl>${bySem.length>1?`<div class="gp-semlist">${bySem.map(([s,v])=>`<div class="gp-sem${s===last?' is-last':''}"><span>${s}</span><span class="bar"><i style="width:${pctW(v.gpa)}%"></i></span><b>${fmt(v.gpa)}</b></div>`).join('')}</div>`:''}</div>`;
  const t=Number($('gpTarget').value),rest=Number($('gpRest').value),to=$('gpTargetOut');
  if($('gpTarget').value&&$('gpRest').value){
    if(!Number.isFinite(t)||t<0||t>max||!Number.isFinite(rest)||rest<=0)to.innerHTML='<span class="bad">목표 평점과 남은 학점을 확인해 주세요.</span>';
    else{const need=(t*(all.credits+rest)-all.gpa*all.credits)/rest;
      to.innerHTML=need>max?`<span class="bad">남은 ${rest}학점을 모두 A+로 받아도 평균이 ${fmt((all.gpa*all.credits+max*rest)/(all.credits+rest))}에 그쳐 목표에 닿기 어렵습니다.</span>`:need<=0?'남은 과목 성적과 관계없이 목표 이상입니다.':`목표 ${fmt(t)}가 되려면 남은 ${rest}학점에서 평균 <strong>${fmt(need)}</strong> 이상이 필요합니다.`}
  }else to.textContent='';
}
const h=e=>{const tr=e.target.closest('tr'),k=e.target.dataset.k;if(!tr||!k)return;state.rows[tr.dataset.i][k]=e.target.type==='checkbox'?e.target.checked:e.target.value;save();calc()};
rowsEl.addEventListener('input',h);rowsEl.addEventListener('change',h);
rowsEl.addEventListener('click',e=>{const b=e.target.closest('[data-del]');const d=b&&b.dataset.del;if(d==null)return;state.rows.splice(Number(d),1);save();render()});
$('gpAdd').addEventListener('click',()=>{const last=state.rows[state.rows.length-1];state.rows.push({sem:last?last.sem:'1-1',name:'',credit:last?last.credit:3,grade:'',major:false});save();render();track('gpa_add_row')});
$('gpScale').addEventListener('change',e=>{state.scale=SCALES[e.target.value]?e.target.value:'4.5';state.rows.forEach(r=>{if(r.grade&&r.grade!=='P'&&r.grade!=='NP'&&pts(r.grade)==null)r.grade=''});save();render();track('gpa_scale',{scale:state.scale})});
$('gpReset').addEventListener('click',()=>{if(!confirm('입력한 과목을 모두 지우고 예시로 되돌릴까요?'))return;state={scale:state.scale,rows:PRESET.map(mk)};save();render()});
['gpTarget','gpRest'].forEach(id=>$(id).addEventListener('input',calc));
// converter
function conv(){const v=Number($('cvVal').value),from=Number($('cvFrom').value),o=$('cvOut');if($('cvVal').value===''){o.textContent='';return}
  if(!Number.isFinite(v)||v<0||v>from){o.innerHTML=`<span class="bad">0~${from} 사이 값을 넣어 주세요.</span>`;return}
  o.innerHTML=`<dl class="gp-rows">${[4.5,4.3,4.0,100].filter(t=>t!==from).map(t=>`<div class="gp-row"><dt>${t===100?'100점':t.toFixed(1)+' 만점'}</dt><span class="dots" aria-hidden="true"></span><dd>${fmt(v/from*t,t===100?1:2)}</dd></div>`).join('')}</dl><p class="gp-note">단순 비례 환산값입니다. 회사·대학원마다 자체 환산표를 쓰는 경우가 많습니다.</p>`}
['cvVal','cvFrom'].forEach(id=>{$(id).addEventListener('input',conv);$(id).addEventListener('change',conv)});
let tracked=false;$('gpCalc').addEventListener('click',()=>{calc();if(!tracked){track('calculator_result',{result_type:'gpa'});tracked=true}});
render();conv();
})();
