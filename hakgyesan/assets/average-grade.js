(()=>{
const KEY='hakgyesan.averageGrade.v1';
const SEMS=['1-1','1-2','2-1','2-2','3-1','3-2'];
const GROUPS=[['kor','국어'],['eng','영어'],['math','수학'],['soc','사회(역사·도덕 포함)'],['sci','과학'],['hist','한국사'],['etc','기타']];
const PRESET=[['1-1','공통국어1','kor',4],['1-1','공통영어1','eng',4],['1-1','공통수학1','math',4],['1-1','통합사회1','soc',4],['1-1','통합과학1','sci',4],['1-1','한국사1','hist',3]];
const $=id=>document.getElementById(id);
const rowsEl=$('agRows');if(!rowsEl)return;
const fmt=x=>Number.isFinite(x)?(Math.round(x*100)/100).toFixed(2):'-';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const track=(name,p={})=>{if(typeof window.gtag==='function')window.gtag('event',name,{calculator:'average-grade',...p})};
let state={system:5,rows:[]};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&Array.isArray(saved.rows))state=saved}catch(e){}
if(!state.rows.length)state.rows=PRESET.map(([sem,name,group,credit])=>({sem,name,group,credit,grade:''}));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}};
function opt(list,val){return list.map(([v,t])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${t}</option>`).join('')}
function render(){
  $('agSystem').value=String(state.system);
  const gradeOpts=[['','성취도만(제외)'],...Array.from({length:state.system},(_,i)=>[i+1,`${i+1}등급`])];
  rowsEl.innerHTML=state.rows.map((r,i)=>`<tr data-i="${i}"><td><select aria-label="학기" data-k="sem">${opt(SEMS.map(s=>[s,s]),r.sem)}</select></td><td><input aria-label="과목명" data-k="name" value="${esc(r.name||'')}" placeholder="과목명"></td><td><select aria-label="교과" data-k="group">${opt(GROUPS,r.group)}</select></td><td><input aria-label="학점" data-k="credit" type="number" min="0.5" step="0.5" inputmode="decimal" value="${esc(r.credit??'')}"></td><td><select aria-label="석차등급" data-k="grade">${opt(gradeOpts,r.grade)}</select></td><td><button type="button" class="ag-del" data-del="${i}" aria-label="이 과목 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></td></tr>`).join('');
  calc();
}
function wavg(list){let s=0,c=0;for(const r of list){s+=r.grade*r.credit;c+=r.credit}return{avg:c?s/c:NaN,credits:c,count:list.length}}
function calc(){
  const valid=[],bad=[];
  state.rows.forEach((r,i)=>{const g=Number(r.grade),c=Number(r.credit);if(r.grade===''||r.grade==null)return;if(!Number.isFinite(c)||c<=0||!Number.isInteger(g)||g<1||g>state.system){bad.push(i+1);return}valid.push({...r,grade:g,credit:c})});
  const out=$('result');
  if(bad.length){out.innerHTML=`<span class="bad">${bad.join(', ')}번째 줄의 학점 또는 등급을 확인해 주세요.</span>`;return}
  if(!valid.length){out.innerHTML='석차등급이 있는 과목을 하나 이상 입력해 주세요.';$('agTargetOut').textContent='';return}
  const all=wavg(valid),pick=g=>wavg(valid.filter(r=>g.includes(r.group)));
  const kem=pick(['kor','eng','math']),kems=pick(['kor','eng','math','soc','sci']),kemsh=pick(['kor','eng','math','soc','sci','hist']);
  const bySem=SEMS.map(s=>[s,wavg(valid.filter(r=>r.sem===s))]).filter(([,v])=>v.count);
  const line=(label,v)=>v.count?`<span>${label} <b>${fmt(v.avg)}</b></span>`:'';
  out.innerHTML=`<div class="result-lead">전체 평균 <strong>${fmt(all.avg)}등급</strong></div><p class="small">${all.count}과목 · ${all.credits}학점 반영 (석차등급 없는 과목 제외)</p><div class="result-grid">${line('국영수',kem)}${line('국영수사과',kems)}${line('국영수사과+한국사',kemsh)}</div>${bySem.length>1?`<div class="result-grid">${bySem.map(([s,v])=>line(s+'학기',v)).join('')}</div>`:''}`;
  // target
  const t=Number($('agTarget').value),rest=Number($('agRest').value),to=$('agTargetOut');
  if($('agTarget').value&&$('agRest').value){
    if(!Number.isFinite(t)||t<1||t>state.system||!Number.isFinite(rest)||rest<=0){to.innerHTML='<span class="bad">목표 등급과 남은 학점을 확인해 주세요.</span>'}
    else{const need=(t*(all.credits+rest)-all.avg*all.credits)/rest;
      to.innerHTML=need<1?`<span class="bad">남은 ${rest}학점을 모두 1등급으로 받아도 평균 ${fmt((all.avg*all.credits+rest)/(all.credits+rest))}등급이라 목표에 닿기 어렵습니다.</span>`:need>=state.system?`남은 학점을 모두 ${state.system}등급으로 받아도 목표 ${fmt(t)}등급 안에 들어옵니다.`:`목표 ${fmt(t)}등급이 되려면 남은 ${rest}학점에서 평균 <strong>${fmt(need)}등급</strong> 이내가 필요합니다.`}
  }else to.textContent='';
}
rowsEl.addEventListener('input',e=>{const tr=e.target.closest('tr'),k=e.target.dataset.k;if(!tr||!k)return;state.rows[tr.dataset.i][k]=e.target.value;save();calc()});
rowsEl.addEventListener('change',e=>{const tr=e.target.closest('tr'),k=e.target.dataset.k;if(!tr||!k)return;state.rows[tr.dataset.i][k]=e.target.value;save();calc()});
rowsEl.addEventListener('click',e=>{const b=e.target.closest('[data-del]'),d=b&&b.dataset.del;if(d==null)return;state.rows.splice(Number(d),1);save();render()});
$('agAdd').addEventListener('click',()=>{const last=state.rows[state.rows.length-1];state.rows.push({sem:last?last.sem:'1-1',name:'',group:'etc',credit:last?last.credit:4,grade:''});save();render();track('average_grade_add_row')});
$('agSystem').addEventListener('change',e=>{state.system=Number(e.target.value)===9?9:5;state.rows.forEach(r=>{if(Number(r.grade)>state.system)r.grade=''});save();render();track('average_grade_system',{system:state.system})});
$('agReset').addEventListener('click',()=>{if(!confirm('입력한 과목을 모두 지우고 예시로 되돌릴까요?'))return;state={system:state.system,rows:PRESET.map(([sem,name,group,credit])=>({sem,name,group,credit,grade:''}))};save();render()});
['agTarget','agRest'].forEach(id=>$(id).addEventListener('input',calc));
let tracked=false;$('agCalc').addEventListener('click',()=>{calc();if(!tracked){track('calculator_result',{result_type:'average_grade'});tracked=true}});
render();
})();
