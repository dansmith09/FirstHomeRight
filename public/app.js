const $=s=>document.querySelector(s), main=$('main'),dialog=$('dialog')
const icon=(k,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const money=n=>'$'+Math.round(n).toLocaleString('en-AU')
const btn=(a,t,c='primary')=>`<button ${a==='about'?'aria-label="How the estimates work"':a==='close'?'aria-label="Close"':''} type="button" data-do="${a}" class="${c}">${t}</button>`
const ato='https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/withdrawing-and-using-your-super/early-access-to-super/first-home-super-saver-scheme/'
const link=(url,t)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t} ${icon('ExternalLink',15)}</a>`
let user,people=[],page='home',filter='All',plan={...defaults,...sample},example=true,timer
function notice(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)}
async function api(action,b={}){
 if(referralCode&&['state','login'].includes(action))b.ref=referralCode
 const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 const j=await r.json()
 if(!r.ok)throw Error(j.error)
 user=j.user;people=j.people;workspace=j
}
function restore(){example=!user?.plan;plan={...defaults,...(example?sample:JSON.parse(user.plan))};page=user&&user.role!=='buyer'?'account':user?.role==='buyer'&&!plan.onboarded?'welcome':'home'}
function show(t,body){
 const dialog=$('dialog').open?document.body.appendChild(document.createElement('dialog')):$('dialog')
 if(dialog!==$('dialog'))dialog.addEventListener('close',()=>dialog.remove(),{once:true})
 dialog.removeAttribute('role')
 dialog.removeAttribute('aria-describedby')
 dialog.innerHTML=`<div class="row"><h2>${t}</h2>${btn('close',icon('X'),'close')}</div>${body}`
 dialog.querySelector('h2').id='dialog-title'+document.querySelectorAll('dialog').length
 dialog.setAttribute('aria-labelledby',dialog.querySelector('h2').id)
 dialog.querySelector('.close').setAttribute('aria-label','Close window')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 return dialog
}
const brandButton=action=>btn(action,'<img src="/check-logo.svg" width="220" height="44" alt="FirstHomeRight">','brand')
const tabs=[['home','House','Overview'],['calc','Landmark','Assistance'],['experts','Users','My Team']]
function render(){
 if(user&&user.role!=='buyer')return deskHeader()
 if(page==='welcome'&&!draft)return begin()
 const links=user?.role==='buyer'?[...tabs,['achievements','Trophy','Achievements']]:tabs
 document.body.classList.toggle('onboarding',page==='welcome'||(page==='budget'&&budgetStage<3))

 $('header').innerHTML=`<div class="wrap row">${brandButton('home')}<nav>${links.map(([a,k,t])=>btn(a,icon(k)+t,page===a||(page==='calculator'&&a==='calc')?'active':'')).join('')}</nav>${user?btn('account',icon('UserRound',18)+'Account','outline'):'<div class="entry">'+btn('login','Sign in','text')+btn('buyer','Get started')+'</div>'}</div>`
 main.innerHTML=({home,calc,calculator,experts,account,welcome,reveal,achievements,budget}[page])()+`<footer>General information only. Estimates are in AUD and don’t guarantee eligibility or loan approval. ${btn('about','How it works','text')}</footer>`
 animate();queueMicrotask(checkIn)
}
function title(t,action=''){return `<div class="row title"><h1>${t}</h1>${action}</div>`}
function exampleTag(){return !(page==='calculator'?plan.calcSet:plan.homeSet)?'<span class="tag">Example plan</span>':''}
function home(){
 const {goal,gap,months}=estimate(plan),pct=Math.min(100,Math.floor(funds(plan)/goal*100))
 const near=plan.homeSet&&(months<=6||pct>=90)
 const steps=[
 ['SlidersHorizontal','Personalise your plan','Set your home price, deposit and savings.','edit','blue'],
 ['MessageCircle','Talk to a financial adviser','Discuss whether FHSS suits you.','adviser','mint'],
 ['KeyRound',near?'Ready to speak with a broker?':'Talk to a mortgage broker',near?'Check borrowing power and pre-approval.':'Explore borrowing power as you get closer.','broker','sand']]
 if(near)steps.splice(1,0,steps.pop())
 return title('My home plan '+exampleTag())+`
 ${user?.role==='buyer'&&!plan.onboarded?btn('begin','Finish setting up my plan '+icon('ArrowRight'),'primary resume'):''}
 <section class="hero ${plan.setting?'landscape':''}" style="--scene:${sceneLayers(plan.art,plan.setting)}"><button type="button" data-do="art" class="artEdit" aria-label="Change home image">${icon('Pencil',17)}</button><div class="heroText"><div class="eyebrow">Deposit progress ${hintButton('deposit')}</div>
 <div class="amount">${count(funds(plan))} <span>of ${money(goal)}</span></div>
 <div class="track marked"><i style="width:${pct}%"></i></div>
 <div class="row progress"><strong>${pct}% funded</strong><span>${gap?money(gap)+' to go':'Goal reached'}</span></div>${plan.gift?'<small>'+money(plan.cash)+' savings + '+money(plan.gift)+' other funds</small>':''}</div>
 <div class="stats">${[['House','Home price',money(plan.price)],['Target','Deposit goal',plan.percent+'%'],['CalendarDays','Time to goal',!gap?'Reached':!isFinite(months)?'No savings':months+' mo']].map(([k,l,v])=>`<div>${icon(k)}<div><small>${l}</small><b>${v}</b></div></div>`).join('')}</div></section>
 <div class="planActions">${btn('addSavings',icon('PiggyBank',17)+'Add savings')}${btn('edit',icon('Pencil',16)+'Edit plan','outline')}</div>
 <div class="grid"><section><h2><em class="mint">${icon('TrendingUp',23)}</em>Potential FHSS benefit ${hintButton('fhss')}</h2>
 ${rangeTile()}
 ${btn('adviser','Speak to a financial adviser '+icon('ArrowRight',18),'primary wide')}
 ${btn('calc','Explore government assistance','text back')}</section>
 <section><h2>Your next steps</h2><div class="steps">${steps.map(([k,t,d,a,c],i)=>btn(a,`<em class="${c}">${icon(plan.homeSet&&!i?'CircleCheck':k,22)}</em><div><b>${plan.homeSet&&!i?'Update your savings':t}</b><small>${plan.homeSet&&!i?'Keep your deposit progress up to date.':d}</small></div>${icon('ChevronRight',19)}`,'step')).join('')}</div>
 ${btn('experts','View My Team '+icon('ArrowRight',17),'text')}</section></div>
 ${journeyCard()}
 ${!user&&example?btn('buyer','Create my personalised plan '+icon('ArrowRight'),'outline wide'):''}
 ${!user&&!example?btn('login','Sign in to save this plan','outline wide'):''}`
}
function comparison(){
 const years=plan.purchaseYears
 const result=plannedForecast(plan)
 const {people,total,saved,gross,releaseTax,benefit}=result
 const net=total-saved,release=gross-releaseTax
 if(!total)return `<h3>Check your circumstances</h3><p>${people.every(x=>x.reason==='Eligibility needs review')?'We’ve paused this estimate. Ask an adviser about individual eligibility.':'Check your contribution amounts, income and remaining FHSS limits.'}</p>`
 return `<div class="gain">${benefit>0?'+':''}${count(benefit)} <span>estimated extra savings</span></div>
 <p>${money(total)} in voluntary concessional contributions over ${years} financial year${years===1?'':'s'}. Release requested in FY ${fy(years-1)}.</p>
 ${[['Regular savings',net,''],['With FHSS',release,'green']].map(([t,n,c])=>`<div class="bar"><div class="row"><span>${t}</span><b>${money(n)}</b></div><div class="track"><i class="${c}" style="width:${n/Math.max(release,net)*100}%"></i></div></div>`).join('')}
 ${plan.couple?people.map((x,i)=>x.total?line((i?'Partner':'You')+' · net benefit',x.benefit):`<p>${i?'Partner':'You'} · excluded from estimate</p>`).join(''):''}
 <div class="paybox">${people[0].rows.map((_,i)=>line(fy(i)+' contributions',people.reduce((sum,x)=>sum+x.rows[i].amount,0))).join('')}</div>
 <p>Saving the same amount from take-home pay gives ${money(net)}. FHSS leaves ${money(gross)} after contributions tax, less ${money(releaseTax)} estimated release tax. Excludes deemed earnings.</p>`
}
const field=(k,t,min,max)=>`<label>${t}<input type="number" inputmode="numeric" required name="${k}" value="${plan[k]}" min="${min}" max="${max}"></label>`
function addSavings(){
 const popup=show('Add savings',`<form id="addSavings">
 ${!plan.homeSet?'<p>This is an example plan. To start with your own balances, choose Edit balances or other funds below.</p>':''}
 <p>Enter the extra cash you’ve saved since your last update. Your usual monthly savings will stay the same.</p>
 ${num('increase','New savings','',1,1e8-plan.cash)}
 <div class="paybox" id="updatedTotal" aria-live="polite"></div>
 ${submit('Add to my savings')}
 ${btn('edit','Edit balances or other funds','text back')}</form>`)
 const input=popup.querySelector('[name=increase]')
 input.oninput=()=>{
  const amount=input.validity.valid?Number(input.value):0
  popup.querySelector('#updatedTotal').innerHTML=line('Current cash savings',plan.cash)+line('New cash balance',plan.cash+amount)+line('Other available funds',plan.gift)+line('Total towards home',funds(plan)+amount)
 }
 input.oninput()
 input.focus()
}
function edit(){
 show('Edit home plan',`<form id="edit"><p>Enter whole dollars. Include only money available for your purchase.</p>
 ${field('cash','Cash savings ($)',0,1e8)}${giftField(plan)}${field('monthly','Monthly savings after tax ($)',0,1e6)}
 ${field('price','Target home price ($)',1,1e8)}<div class="row subhead">Target deposit (%) ${hintButton('deposit')}</div><input aria-label="Target deposit percentage" name="percent" type="number" required value="${plan.percent}" min="1" max="100">${costField(plan)}
 ${submit('Update plan')}</form>`)
}
const submit=t=>`<button class="primary wide">${t}</button>`
function unpackEligibility(data,couple){
 const {onlyBuyer,...fields}=data
 if(!couple||fields.eligible===undefined)return fields
 if(Number(fields.eligible)===1)return {...fields,eligible:1,eligible2:1}
 return {...fields,eligible:Number(onlyBuyer)===1?1:2,eligible2:Number(onlyBuyer)===2?1:2}
}
function eligibilityField(){
 const selected=plan.couple?(plan.eligible===1&&plan.eligible2===1?1:[plan.eligible,plan.eligible2].includes(2)?2:0):plan.eligible
 return `<fieldset class="duration eligibility"><legend>Do all of these apply to ${plan.couple?'you and your partner':'you'}?</legend>
 <ul><li>At least 18 when requesting a determination.</li><li>Never owned Australian property, including land.</li><li>No previous successful FHSS release request.</li><li>Plan to live in the home for at least six of the first 12 months once practical.</li></ul>
 <div class="choices">${['Yes','No'].map((t,i)=>`<label class="answer"><input type="radio" name="eligible" required value="${i+1}" ${selected===i+1?'checked':''}>${t}</label>`).join('')}</div>
 ${plan.couple?`<div id="individualBuyer" ${selected===2?'':'hidden'}><p>One buyer can still qualify. If all conditions apply to one of you, include that buyer only.</p>
 <div class="choices">${['Only me','Only my partner'].map((t,i)=>`<label class="answer"><input type="radio" name="onlyBuyer" value="${i+1}" ${selected===2&&(i?plan.eligible2:plan.eligible)===1?'checked':''}>${t}</label>`).join('')}</div>
 <label class="answer"><input type="radio" name="onlyBuyer" value="0" ${![plan.eligible,plan.eligible2].includes(1)?'checked':''}>Neither</label></div>`:''}
 <small>Ask the ATO about hardship exceptions if you previously owned property.</small></fieldset>`
}
function scheduleFields(suffix,amounts,years){
 return amounts.slice(0,years).map((v,i)=>num(contributionKeys[i]+suffix,'FY '+fy(i)+' · new concessional contribution',v,0,15000)).join('')
}
function updateSchedule(form,amounts=null){
 const years=Number(form.elements.purchaseYears.value)
 form.querySelectorAll('.contributionInputs').forEach((el,i)=>{
  el.innerHTML=scheduleFields(i?'2':'',amounts?.[i]||contributionSchedules[years-1],years)
 })
}
function buyerFields(suffix){
 const values=individual(plan,suffix)
 const field=(k,t,min,max)=>`<label>${t}<input type="number" inputmode="numeric" required name="${k+suffix}" value="${values[k]}" min="${min}" max="${max}"></label>`
 return `${field('income','Taxable income before the proposed contribution ($)',0,1e7)}
 <div class="contributionInputs">${scheduleFields(suffix,plannedAmounts(plan)[suffix?1:0],plan.purchaseYears)}</div>
 ${btn('maximum'+suffix,'Restore suggested amounts','text')}
 ${field('other','Employer and other concessional contributions this year ($)',0,1e7)}
 <p>Include contributions across all funds, excluding the new contribution for this year. Open the tax breakdown to check for potential cap shortfalls.</p>
 ${field('current','Eligible FHSS contributions already made this year ($)',0,15000)}${field('prior','Eligible contributions in earlier years ($)',0,50000)}
 `
}
function calculator(){
 return title('FHSS calculator',btn('calc','Back to assistance','outline'))+`<div class="grid"><section><h2>Could FHSS work for you?${hintButton('fhss')}</h2><p>Compare saving in cash with making concessional contributions and requesting release in your purchase year.</p>
 <form id="calc">${eligibilityField()}
 <label>Target financial year of purchase<select name="purchaseYears">${contributionSchedules.map((_,i)=>`<option value="${i+1}" ${plan.purchaseYears===i+1?'selected':''}>FY ${fy(i)} · ${i+1} year${i?'s':''}</option>`).join('')}</select></label>
 <small>Changing the year resets both the timing and suggested amounts. Adjust each year below or explore the tax breakdown.</small>
 ${btn('fhssInfo','Model contributions and release tax '+icon('ChevronRight',16),'text')}
 <p>You can use salary sacrifice or make personal super contributions and claim a tax deduction. Confirm deduction requirements with your fund.</p>
 ${plan.couple?'<h3>Your details</h3>':''}${buyerFields('')}${plan.couple?'<hr><h3>Partner’s details</h3>'+buyerFields('2'):''}
 ${submit('Calculate benefit')}</form></section><section id="result"><h2>Estimated comparison</h2>${comparison()}
 ${btn('fhssInfo','Explore contributions and release tax','text')}${btn('calc','Compare government schemes','outline wide')}<hr><h3>Before contributing</h3><p>Check your eligibility, contribution room and timing with a financial adviser. Super access is restricted.</p>${btn('adviser','Find a financial adviser '+icon('ArrowRight'),'primary wide')}</section></div>`
}
function about(){show('How the estimates work',`${contextHelp('deposit')}${contextHelp('fhss')}<h3>Deposit timeline</h3><p>Home price × deposit percentage plus buying costs, less cash savings and other available funds. Months are rounded up at a constant monthly saving rate. This excludes interest, price changes and any future FHSS benefit. A broker prompt appears within six months or at 90% saved. This is a planning guide only.</p>
<h3>First Home Super Saver</h3><p>Eligible voluntary contributions are limited to $15,000 per financial year and $50,000 overall per person. Employer contributions don’t count towards FHSS but use part of the $32,500 general concessional cap for 2026–27.</p>
<p>We compare new pre-tax contributions only. We apply 15% contributions tax and estimate release tax using the increase in income tax plus a 2% Medicare levy, less a 30% offset, floored at zero. The calculator assumes release in your selected purchase year at unchanged income. The range on the home screen includes a contribution in the release year.</p>
<p>We include the low income tax offset but exclude associated earnings, cash interest, fees, unverified cap adjustments, Division 293, debt repayments and individual levy rules. These may materially change the result. Existing contributions affect limits only.</p>
${btn('fhssInfo','Explore contributions and release tax','text')}<h3>Plan ahead</h3><p>Check your fund allows release. Seek an ATO determination before ownership transfers, ideally before signing. Check release and notification deadlines before committing. If the purchase falls through, recontribution or extra tax may apply.</p>
<p>${link(ato+'eligibility-for-the-fhss-scheme','ATO eligibility')} · ${link(ato+'about-fhss-release-amounts','Release amounts')} · ${link('https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/contributions-caps','Super caps')} · ${link('https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents','Tax rates')}</p>`)}
const types=['Financial adviser','Mortgage broker']
function listing(u,admin=false){
 const p=JSON.parse(u.profile)
 return `<section><div class="eyebrow">${p.type}${admin?' · '+u.status:''}</div><div class="identity">${portrait(u.name,p)}<div><h2>${esc(u.name)}</h2><small>${esc(p.firm)} · ${esc(p.licence)}</small></div></div>${p.bio?`<p class="bio">${esc(p.bio)}</p>`:''}
 <p><a href="mailto:${encodeURIComponent(u.email)}">${icon('Mail',17)} ${esc(u.email)}</a></p><p><a href="tel:${p.phone.replace(/[^+0-9]/g,'')}">${icon('Phone',17)} ${p.phone}</a></p>
 ${link(p.link,'Book a meeting')}${!admin?teamButton(u):''}${admin?`<p>${esc(p.link)}</p><div class="actions">${u.status!=='approved'?btn('approve'+u.id,'Approve'):''}${u.status!=='declined'?btn('decline'+u.id,u.status==='approved'?'Remove listing':'Decline','outline'):''}</div>`:''}</section>`
}
function experts(){
 const team=new Set(workspace.requests?.filter(r=>r.state==='accepted').map(r=>r.partner))
 const list=people.filter(u=>u.status==='approved'&&(filter==='All'||JSON.parse(u.profile).type===filter))
 list.sort((a,b)=>Number(team.has(b.id))-Number(team.has(a.id)))
 return title('My Team '+hintButton('expert'))+`<p>Plan your next conversation with an adviser or broker.</p>
 <div class="actions">${['All',...types].map((t,i)=>btn('filter'+i,t+(i?'s':''),filter===t?'primary':'outline')).join('')}</div>
 ${teamGuide()}
 <h2 class="approvedTitle">Approved professionals</h2>
 ${list.length?'<div class="grid">'+list.map(u=>listing(u)).join('')+'</div>':'<section><h2>No approved '+(filter==='All'?'partners':filter.toLowerCase()+'s')+' yet</h2><p>Contact details and meeting links will appear here after review.</p>'+link('https://moneysmart.gov.au/financial-advice/choosing-a-financial-adviser','Choosing a financial adviser')+'<br><br>'+link('https://moneysmart.gov.au/home-loans/using-a-mortgage-broker','Using a mortgage broker')+'</section>'}
 <p>Check credentials and fees independently. Booking opens a partner site. Only progress you agree to share through a referral is visible to that professional.</p>
 ${!user?btn('pro','Apply as a professional','quiet'):''}`
}
const input=(k,t,type='text',v='')=>`<label>${t}<input required type="${type}" name="${k}" value="${esc(v)}" maxlength="${type==='url'?499:150}" ${k==='password'?'minlength="12"':''}></label>`
function proFields(p={}){
 return `<label>Profession<select name="type">${types.map(t=>`<option ${t===p.type?'selected':''}>${t}</option>`).join('')}</select></label>
 ${input('firm','Business name','text',p.firm)}${input('licence','Licence or representative number','text',p.licence)}${input('phone','Business phone','tel',p.phone)}${input('link','Meeting link (https://…)','url',p.link)}
 ${profileExtras(p)}
 <p>After admin approval, all listing details including your sign-in email will be public. Use a business address.</p>`
}
function auth(mode){
 const login=mode==='login',pro=mode==='pro'
 show(login?'Sign in':pro?'Partner application':'Create buyer account',`
 <p>${login?'For home buyers, professionals and the administrator.':pro?'Apply for a listing in the expert directory.':'Save your home plan and calculator results.'}</p>
 <form id="${mode}">${login?'':input('name','Full name')}${input('email','Email','email')}${input('password','Password (12+ characters)','password')}${pro?proFields():''}
 ${mode==='buyer'?inviteInfo(true):''}
 ${submit(login?'Sign in':pro?'Submit for review':'Create account')}</form>
 <div class="links">${login?btn('buyer','Create buyer account','text')+btn('pro','Apply as a professional','quiet'):btn('login','Already registered? Sign in','text')}</div>`)
}
function signOutButton(){
 return `<button type="button" data-do="logout" class="signOut" aria-label="Sign out" title="Sign out">${icon('LogOut',21)}</button>`
}
function account(){
 if(!user)return home()
 const body=`<section><h2>${esc(user.name)}</h2><p>${user.plan?'Your plan is saved. Updates save automatically.':'Edit the example to save your own plan.'}</p>${btn('home','View plan')}${btn('begin','Update household details','text back')}</section>${journeyCard()}${sharingPanel()}`
 return title('Account',signOutButton())+'<p>'+esc(user.email)+'</p>'+body
}
async function save(next,destination=page,confirmPosition=false){
 const first=next.onboarded&&!plan.onboarded
 if(next.homeSet)next.best=Math.max(next.best,Math.min(100,Math.floor(funds(next)*100/estimate(next).goal)))
 const unlocked=milestones.filter(m=>earned(next,m[3])&&!earned(plan,m[3]))

 if(user?.role==='buyer'){
  await api('save',{...next,confirmPosition})
  next.checkedAt=JSON.parse(user.plan).checkedAt
 }
 plan=next;example=false;dialog.close();page=destination;render()
 if(destination==='welcome')return
 if(user?.role==='buyer'&&(first||unlocked.length)){
  if(first||confirmPosition)return celebrate(first,unlocked)

  notice('★ '+(unlocked.length>1?unlocked.length+' achievements unlocked':unlocked[0][1]+' unlocked'))
  $('#toast').animate?.(matchMedia('(prefers-reduced-motion: reduce)').matches?[]:[{opacity:0,marginBottom:'-15px'},{opacity:1,marginBottom:'6px'},{marginBottom:'0'}],430)
  return
 }
 notice(user?.role==='buyer'?'Plan saved':'Updated for this visit')
}

document.addEventListener('input',e=>{
 const field=e.target
 if(field.form?.classList.contains('schemeForm'))highlightAnswers(field.form,false)
 if(field.form?.id==='calc'){
  if(field.name==='purchaseYears')updateSchedule(field.form)
  if(field.name==='eligible'){
   field.form.querySelectorAll('[name=eligible]').forEach(el=>el.classList.remove('unanswered'))
   if($('#individualBuyer'))$('#individualBuyer').hidden=field.value!=='2'
  }
  field.classList.remove('unanswered')
 }
 if(field.validity?.valid){
  field.removeAttribute('aria-invalid')
  if(field.type==='radio')for(const radio of field.form.elements[field.name])radio.removeAttribute('aria-invalid')
 }
 if(field.form?.id==='budget')budgetInput(field.form,field.name)
 if(e.target.form?.id==='calc')$('#result').innerHTML='<h2>Update your estimate</h2><p>Select Calculate benefit to compare your new figures.</p>'
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target,id=f.id,b=Object.fromEntries(new FormData(f))
 const button=f.querySelector('.primary');button.disabled=true
 try{
  if(id==='addSavings')return await save({...plan,cash:plan.cash+Number(b.increase)},'home',true)
  if(id==='teamRequest')return await sendTeamRequest(f,b)
  if(f.classList.contains('schemeForm'))return await saveProgram(f)
  if(id==='wizard')return await advance(f)
  if(id==='budget')return await budgetNext(f)
  if(['edit','calc'].includes(id)){
   const next={...plan,[id==='edit'?'homeSet':'calcSet']:1}
   const fields=id==='calc'?unpackEligibility(b,plan.couple):b
   for(const k in fields)next[k]=Number(fields[k])
   await save(next,page,id==='edit')
   if(id==='calc')$('#result').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
   return
  }
  if(id==='profile')await api('profile',b)
  else{
   const previous=example?null:plan
   if(id==='buyer'){
    b.consent=b.consent==='on'
    if(workspace.invitation&&referralCode){b.ref=referralCode;b.partnerId=workspace.invitation.id}
   }
   await api(id==='login'?'login':'register',{...b,role:id==='pro'?'professional':'buyer'})
   if(id!=='login'||user.role!=='buyer')clearReferral()
   notice('');draft=null;restore()
   if(previous&&user.role==='buyer'&&!user.plan)await save(previous,previous.onboarded?'home':'welcome')
  }
  dialog.close();render();scrollTo(0,0)
  if(id==='login')referralStart()
 }catch(err){fail(err)}finally{button.disabled=false}
})
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-do]')?.dataset.do
 if(!a)return
 try{
  if(a==='art'||a==='save-art'||/^(art|setting|invite|accept|reject|unlink)-/.test(a))return await teamAction(a)
  if(a==='fhssInfo'||a==='hint-fhss')return forecastModal()
  if(['copyLink','remove-photo','refresh','grant','revoke','private'].includes(a)||a.startsWith('reviews-')||a.startsWith('clients'))return await deskAction(a)
  if(a==='retry-load'){e.target.closest('dialog')?.close();return loadPlan()}
  if(a==='toggle-scheme')return toggleScheme(e.target.closest('button'))
  if(a==='calculator')return openCalculator()
  if(a==='maximum'||a==='maximum2'){
   const suffix=a==='maximum'?'':'2'
   const form=$('#calc'),years=Number(form.elements.purchaseYears.value)
   contributionSchedules[years-1].forEach((v,i)=>form.elements[contributionKeys[i]+suffix].value=v)
   const field=form.elements['sacrifice'+suffix]
   field.dispatchEvent(new Event('input',{bubbles:true}))
   field.focus()
   return
  }
  if(a.startsWith('scheme-'))return programForm(a.slice(7))
  if(a.startsWith('rise-')){
   document.querySelectorAll('.rateOptions button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do===a)))
   $('#rateResult').innerHTML=rateScenario(Number(a.at(-1)))
   return
  }
  if(a.startsWith('hint-'))return explain(a.slice(5))
  if(a==='budget'||a==='budgetEdit')return openBudget(a==='budgetEdit')
  if(a==='onePercent'||a==='fillExpenses'||a==='standardRate')return budgetShortcut(a)
  if(a==='budgetBack'){budgetInput($('#budget'));budgetStage--;return go('budget')}
  if(a==='begin')return begin()
  if(a==='back'||a.startsWith('choose')){
   Object.assign(draft,readFields($('#wizard')))
   if(a==='back')stage--;else draft.couple=Number(a.at(-1))
   return go('welcome')
  }
  if(a.startsWith('lifetime-'))return await markLifetime(a.slice(9))
  if(a.startsWith('year-'))return await markYear(a)
  if(a.startsWith('mark-')){
   const key=a.slice(5)
   if(key==='contributed'&&plan.contributed&&(plan.annualBuyer||plan.annualPartner||plan.lifetimeBuyer||plan.lifetimePartner))return problem('Contribution recorded','Undo your optional contribution badges first if you haven’t made an eligible contribution.')
   if(manual.includes(key))await save({...plan,[key]:1-plan[key]})
   return
  }
  if(a==='close')return e.target.closest('dialog').close()
  if(a==='about')return about()
  if(a==='addSavings')return addSavings()
  if(a==='edit'){dialog.close();return edit()}
  if(['pro','buyer','login'].includes(a)){dialog.close();return auth(a)}
  if(a==='logout'){await api('logout');clearReferral();reviewFilter='All';clientsFilter='All';budgetDraft=null;notice('');draft=null;restore()}
  else if(/^approve|^decline/.test(a)){
   const u=people.find(u=>u.id===Number(a.slice(7)))
   await api('review',{...u,status:a.startsWith('approve')?'approved':'declined'})
   notice('Listing updated');render();return
  }else if(a.startsWith('filter'))filter=['All',...types][Number(a.at(-1))]
  else if(['adviser','broker','experts'].includes(a)){
   for(const popup of document.querySelectorAll('dialog[open]'))popup.close()
   await api('state');filter=a==='experts'?'All':types[Number(a==='broker')];page='experts'
  }else{
   if(a==='account'||a==='achievements'){
    const before=workspace.badges||[]
    await api('state')
    if(!user){restore();render();return auth('login')}
    const added=workspace.badges?.filter(role=>!before.includes(role))
    if(added?.length)notice(added.join(' and ')+' added to your team')
   }
   page=a
  }
  render();scrollTo(0,0)
 }catch(err){fail(err)}
})
async function loadPlan(){
 try{await api('state');restore();render();referralStart()}
 catch{
  main.innerHTML='<section class="narrow"><h2>Unable to load your plan</h2><p>Check your connection and try again.</p>'+btn('retry-load','Try again')+'</section>'
  problem('Unable to load your plan','Check your connection and try again.',null,true)
 }
}
loadPlan()
