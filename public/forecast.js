const fy=i=>`${2026+i}–${27+i}`
const contributionSchedules=[[15000],[15000,15000],[15000,15000,15000],[5000,15000,15000,15000]]
const contributionKeys=['sacrifice','fyB','fyC','fyD']
function plannedAmounts(p){
 return (p.couple?['','2']:['']).map(s=>contributionKeys.map(k=>p[k+s]??15000))
}
function plannedForecast(p){
 return fhssForecast(p,p.purchaseYears||1,plannedAmounts(p))
}
function fhssForecast(plan,years=4,custom=null){
 const model=typeof module==='undefined'?{projectedContribution,capCheck,fhssTax}:require('./model.js')
 const people=(plan.couple?['','2']:['']).map((suffix,index)=>{
  const read=k=>plan[k+suffix]||0
  const income=read('income')
  const reason=read('eligible')===2?'Eligibility needs review':income<=45000?'Income outside model':null
  let remaining=Math.max(0,50000-read('current')-read('prior'))
  const rows=[]
  let total=0,saved=0
  const taxes=model.fhssTax
  for(let i=0;i<years;i++){
   const requested=custom?.[index]?.[i]??contributionSchedules[years-1][i]
   const amount=reason?0:model.projectedContribution(requested,i?0:read('current'),i?50000-remaining:read('prior'),income)
   const avoided=taxes(income,i)-taxes(income-amount,i)
   rows.push({amount,avoided,requested,...model.capCheck(amount,read('other'),income)})
   total+=amount
   remaining-=amount
   saved+=avoided
  }
  const base=income-rows.at(-1).amount
  const gross=total*.85
  const beforeOffset=taxes(base+gross,years-1)-taxes(base,years-1)
  const releaseTax=Math.max(0,beforeOffset-gross*.30)
  const benefit=saved-total*.15-releaseTax
  return {rows,total,saved,base,gross,beforeOffset,releaseTax,benefit,reason,unknown:!read('eligible')}
 })
 const sum=k=>people.reduce((v,p)=>v+p[k],0)
 return {people,total:sum('total'),saved:sum('saved'),releaseTax:sum('releaseTax'),gross:sum('gross'),benefit:Math.round(sum('benefit'))}
}
if(typeof module!=='undefined')module.exports={fhssForecast,forecastRange}
const capGuide='https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/growing-and-keeping-track-of-your-super/caps-limits-and-tax-on-super-contributions/concessional-contributions-cap'
function capNotice(groups){
 const notes=[]
 groups.forEach((rows,i)=>{
  const who=groups.length===1?'':i?'Partner · ':'You · '
  const short=rows.filter(r=>r.shortfall>0)
  if(short.length){
   const amounts=rows.map((r,j)=>r.shortfall?fy(j)+' '+money(r.shortfall):'').filter(Boolean)
   notes.push(`<p><b>${who}${money(Math.max(...short.map(r=>r.amount)))} scenario</b> · ${money(short[0].room)} of ordinary annual cap room. Extra room needed by year — ${amounts.join(', ')}.</p>`)
  }
  if(rows.some(r=>r.division293))notes.push(`<p><b>${who}High income</b> · Division 293 may impose extra tax. This estimate excludes it and could overstate your saving.</p>`)
 })
 if(!notes.length)return ''
 return `<div class="capCheck"><b>Check before contributing</b>
 ${notes.join('')}
 ${groups.some(g=>g.some(r=>r.shortfall))?`<p>Carry-forward may help if your total super balance was below $500,000 on the previous 30 June and you have unused cap amounts from the past five financial years. A financial adviser can check your ATO records, expiry dates and eligibility for each year.</p>${link(capGuide,'ATO carry-forward rules')}`:''}
 ${btn('adviser','Speak to an advisor '+icon('ArrowRight',16),'text')}</div>`
}
function forecastRange(p){
 const scenarios=contributionSchedules.map((_,i)=>fhssForecast(p,i+1))
 const benefits=scenarios.map(s=>s.benefit)
 return {scenarios,min:Math.min(...benefits),max:Math.max(...benefits),available:scenarios.some(s=>s.total>0)}
}
function rangeTitle({min,max,available}){
 if(!available)return 'Check your details'
 return min===max?money(min):money(min)+' – '+money(max)
}
function rangeTile(){
 const range=forecastRange(plan)
 const low=range.scenarios[0],high=range.scenarios.at(-1)
 const max=plan.couple?100000:50000
 const title=rangeTitle(range)
 const label=plan.calcSet?'Estimated net tax benefit':'Example net tax benefit'
 return `<div class="rangeTitle">${title}</div><small>${label} · ${plan.couple?'combined':'one buyer'}</small>
 ${[low,high].map((v,i)=>`<div class="bar"><div class="row"><span>${i?'Four years':'This financial year'}</span><b>${money(v.total)} contributed</b></div><div class="track"><i class="${i?'green':''}" style="width:${100*v.total/max}%"></i></div></div>`).join('')}
 ${btn('fhssInfo','Explore release years and tax '+icon('ChevronRight',16),'text')}`
}
function forecastModal(){
 const settings=currentInputs()
 const calculatorForm=$('#calc')
 const initialYears=calculatorForm?settings.purchaseYears:4
 const modal=show('First Home Super Saver',`<p>Compare voluntary concessional contributions with saving the same amount in cash after tax. Try different years without changing your plan.</p>
 <fieldset class="duration"><legend>How many financial years will you contribute?</legend>
 <div class="rateOptions">${contributionSchedules.map((_,i)=>`<button type="button" data-duration="${i+1}" aria-pressed="${i===3}">${i+1} ${i?'years':'year'}</button>`).join('')}</div></fieldset>
 <div id="releaseTiming"></div>
 <details class="timing" ${calculatorForm?'hidden':''}><summary>Purchase timing</summary>
 <label>Expected purchase year<select id="purchaseYear"></select></label>
 <small>The release request is in your final contribution year. Check ATO deadlines and obtain a determination before ownership transfers.</small></details>
 <label>Annual concessional contributions<select id="fundMode"><option value="max">Use the suggested schedule</option><option value="custom">Set amounts by person and year</option></select></label>
 <div id="contributions"></div><div id="forecastResults" aria-live="polite"></div>
 <h3>How the tax saving works</h3><p>Eligible concessional contributions can be made through salary sacrifice or personal contributions for which you claim a tax deduction. For a personal deduction, lodge a valid notice of intent and obtain your fund’s acknowledgement before requesting release. Both methods can reduce taxable income, although the timing of your cash flow differs. We compare the income tax and Medicare levy avoided with 15% contributions tax inside super. Of each $15,000 contributed, $12,750 is potentially releasable before release tax.</p>
 <h3>What happens at withdrawal?</h3><p>The assessable release is added to income in the year you request it, even if the money arrives later. We start with income less that year’s concessional contribution, add the accumulated 85% and apply progressive rates plus a 2% Medicare levy. A 30% offset on the assessable release reduces the extra tax. The ATO withholds an estimate and your tax return reconciles it.</p>
 <p>Other exclusions include bank interest, prior release balances, income changes, individual levy adjustments, excess contribution consequences, Division 293 and other personal tax effects. Previous eligible deposits reduce available limits only.</p>
 <p>We assume each contribution reaches super before the release request, unchanged other super contributions, a $32,500 general cap for the 2026–27 check and the same benchmark for future years and resident rates including the low income offset and legislated July 2027 rate change. The model keeps taxable income after contributions at or above $45,000. It assumes enough cap room. Carry-forward does not increase the $15,000 annual or $50,000 lifetime FHSS limits.</p>
 <p>${link(ato+'about-fhss-release-amounts','ATO release rules')} · ${link(ato+'when-you-want-to-release-your-fhss-amount/step-5-completing-your-tax-return','ATO tax return guidance')}</p>
 ${btn('close','Done','primary wide')}`)
 const purchase=modal.querySelector('#purchaseYear'),mode=modal.querySelector('#fundMode')
 let years=4
 const fields=modal.querySelector('#contributions'),output=modal.querySelector('#forecastResults')
 const amounts=calculatorForm?plannedAmounts(settings):[settings.sacrifice,settings.sacrifice2].map(n=>Array(4).fill(n??15000))
 if(calculatorForm&&amounts.some(a=>contributionSchedules[initialYears-1].some((v,i)=>v!==a[i])))mode.value='custom'
 function renderForecast(){
  const result=fhssForecast(settings,years,mode.value==='max'?null:amounts)
  const annual=result.people[0].rows.map((_,i)=>result.people.map(p=>p.rows[i]))
  const peak=Math.max(...annual.map(rows=>rows.reduce((n,r)=>n+r.amount-r.avoided,0)))
  output.innerHTML=`<div class="paybox"><small>Estimated net benefit · release in FY ${fy(years-1)}</small><strong>${money(result.benefit)}</strong>
  ${line('Total concessional contributions',result.total)}${line('Less contributions tax',result.total*.15)}${line('Releasable before release tax',result.gross)}${line('Less estimated release tax',result.releaseTax)}${line('Estimated cash after tax',result.gross-result.releaseTax)}</div>
  ${result.people.some(person=>person.rows.some(r=>r.requested>r.amount))?'<p class="warn">Eligibility, previous contributions or the $45,000 income floor reduce the contributions shown.</p>':''}
  <div class="earningsNote">${icon('Info',18)}<div><b>Deemed earnings aren’t included</b><small>The ATO also includes associated earnings in the eligible release. Those earnings are assessable, so your final cash and tax may differ.</small></div></div>
  <h3>How the net benefit adds up</h3>
  ${line('Income tax and levy avoided',result.saved)}${line('Less contributions tax',result.total*.15)}${line('Less estimated release tax',result.releaseTax)}${line('Estimated net tax benefit',result.benefit)}
  ${capNotice(result.people.map(p=>p.rows))}
  ${peak>settings.monthly*12?'<p class="warn">At least one year exceeds your current savings budget. Try smaller contributions.</p>':''}
  <h3>Contributions by financial year</h3>
  <div class="annual"><b>Year</b><b>You</b>${settings.couple?'<b>Partner</b>':''}<b>Tax saved¹</b>
  ${annual.map((rows,i)=>`<span>${fy(i)}</span>${rows.map(r=>'<span>'+money(r.amount)+'</span>').join('')}<span>${money(rows.reduce((n,r)=>n+r.avoided-r.amount*.15,0))}</span>`).join('')}</div>
  <small>¹ After contributions tax, before release tax. Existing FHSS contributions and the model’s income floor can reduce these amounts. The general super cap is checked separately.</small>
  ${result.people.map((p,i)=>`<h3>${i?'Partner':'You'} · release year</h3>${p.reason?`<p>${p.reason}. Excluded from this illustration.</p>`:`
  ${p.unknown?'<small>Assumes eligibility. Confirm before contributing.</small>':''}
  ${line('Concessional contributions',p.total)}${line('Income tax and levy avoided',p.saved)}${line('Contributions tax',p.total*.15)}
  ${line('Income after contribution',p.base)}${line('Assessable release',p.gross)}${line('Income including release',p.base+p.gross)}${line('Extra tax before offset',p.beforeOffset)}${line('30% tax offset',p.gross*.30)}${line('Estimated release tax',p.releaseTax)}${line('Net tax benefit',p.benefit)}`}`).join('')}`
  output.querySelector('.annual').style.gridTemplateColumns='repeat('+(settings.couple?4:3)+',minmax(0,1fr))'
 }
 function renderFields(){
  fields.innerHTML=mode.value==='max'?'':Array.from({length:years},(_,i)=>`<div class="customYear"><b>${fy(i)}</b>${amounts.slice(0,settings.couple?2:1).map((a,j)=>`<label>${j?'Partner':'You'} ($)<input type="number" min="0" max="15000" inputmode="numeric" data-i="${i}" data-j="${j}" value="${a[i]}"></label>`).join('')}</div>`).join('')
  renderForecast()
 }
 function setDuration(n){
  years=n
  for(const b of modal.querySelectorAll('[data-duration]'))b.setAttribute('aria-pressed',String(Number(b.dataset.duration)===years))
  modal.querySelector('#releaseTiming').innerHTML=`<b>Release in FY ${fy(years-1)}</b><small>Starting in FY ${fy(0)} · ${settings.couple?'per buyer':'one buyer'}</small>`
  purchase.innerHTML=[years-1,years].map(i=>`<option value="${i}">FY ${fy(i)}</option>`).join('')
  renderFields()
 }
 modal.querySelectorAll('[data-duration]').forEach(b=>b.onclick=()=>setDuration(Number(b.dataset.duration)))
 mode.onchange=renderFields
 fields.oninput=e=>{
  const el=e.target
  amounts[el.dataset.j][el.dataset.i]=Math.min(15000,Math.max(0,Math.floor(Number(el.value))))
  renderForecast()
 }
 fields.onchange=e=>{e.target.value=amounts[e.target.dataset.j][e.target.dataset.i]}
 setDuration(initialYears)
 if(calculatorForm){
  const apply=document.createElement('button')
  apply.type='button'
  apply.className='outline wide'
  apply.textContent='Use these contributions in calculator'
  fields.after(apply)
  apply.onclick=()=>{
   calculatorForm.elements.purchaseYears.value=years
   calculatorForm.elements.purchaseYears.dispatchEvent(new Event('input',{bubbles:true}))
   if(mode.value==='custom')updateSchedule(calculatorForm,amounts)
   modal.close()
   calculatorForm.elements.purchaseYears.focus()
  }
 }
}
