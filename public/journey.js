let draft,stage=0
function begin(){
 draft={...plan}
 if(!plan.homeSet)Object.assign(draft,{cash:'',monthly:'',price:''})
 if(!plan.calcSet)draft.income=''
 if(!plan.couple)draft.income2=''
 stage=0;go('welcome')
}
function go(where){page=where;render();scrollTo(0,0)}
function num(k,label,value,min=0,max=1e6,hint='0'){
 return `<label>${label}<div class="currency"><span>$</span><input type="number" required inputmode="numeric" name="${k}" min="${min}" max="${max}" placeholder="${hint}" value="${value}"></div></label>`
}
function welcome(){
 const name=esc(user.name.split(' ')[0])
 const heads=['Who’s buying?', 'Your savings so far', 'Picture your first home']
 const copy=[`Welcome, ${name}. We’ll build a personal plan in three short steps.`,'Use household totals. Keep your cash savings separate from other funds for your home.','A rough target is fine. You can adjust these numbers anytime.']
 const fields=[
 `<div class="choices">${['Just me','With a partner'].map((t,i)=>btn('choose'+i,icon(i?'Users':'UserRound',30)+t+(draft.couple===i?icon('CircleCheck',17):''),'choice '+(draft.couple===i?'selected':''))).join('')}</div>
 ${num('income','Your annual income before tax',draft.income,0,1e7,'95,000')}
 ${draft.couple?num('income2','Partner’s annual income before tax',draft.income2,0,1e7,'75,000'):''}
 <small>Exclude employer super. ${plan.budgetSet?'Changing household type resets your budget. ':''}${draft.couple?'Use your partner’s figures only with permission. FHSS eligibility is individual.':''}</small>`,
 `<div class="miniArt">${icon('PiggyBank',48)}</div>${num('cash','Cash savings',draft.cash,0,1e8,'25,000')}${giftField(draft)}${num('monthly','How much do you save each month?',draft.monthly,0,1e6,'2,000')}<small>Use your usual monthly savings after rent and bills, before any new voluntary concessional contributions.</small>`,
 `${areaSelect(draft.area,true)}${num('price','Target home price',draft.price,1,1e8,'750,000')}<div class="row subhead">Target deposit (%) ${hintButton('deposit')}</div><label aria-label="Target deposit percentage"><input aria-label="Target deposit percentage" name="percent" type="number" inputmode="numeric" min="1" max="100" required value="${draft.percent}"></label>
 ${costField(draft)}`]
 return `<section class="wizard"><div class="scene"><div class="eyebrow">Your first home</div><h2>Small steps.<br>Big plans.</h2></div><form id="wizard">
 <div class="row"><b>Step ${stage+1} of 3</b>${btn('home','Finish later','quiet')}</div><div class="track"><i style="width:${(stage+1)*100/3}%"></i></div>
 <h1>${heads[stage]}${stage===2?'':hintButton(['income','savings'][stage])}</h1><p>${copy[stage]}</p>${fields[stage]}
 ${submit(stage===2?'See my estimate ':'Continue '+icon('ArrowRight'))}
 ${stage?btn('back','Back','text back'):''}</form></section>`
}
function readFields(f){
 return Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v===''?'':Number(v)]))
}
async function advance(f){
 Object.assign(draft,readFields(f))
 if(stage<2){stage++;go('welcome');return}
 if(!draft.couple)for(const k of personKeys)draft[k+'2']=defaults[k+'2']
 for(const s of draft.couple?['','2']:['']){
  if(!plan.calcSet||draft['income'+s]!==plan['income'+s]||(s&&!plan.couple)){
   const income=draft['income'+s]
   draft['other'+s]=Math.round(income*.12)
   draft['sacrifice'+s]=Math.min(contributionSchedules[draft.purchaseYears-1][0],Math.max(0,income-45000))
  }
 }
 const next={...draft,calcSet:1,homeSet:1,onboarded:1}
 if(next.couple!==plan.couple){
  for(const k of Object.keys(assistanceLimits))if(!['area','dwelling'].includes(k))next[k]=0
  for(const k of ['annualPartner','lifetimePartner','budgetSet','hecs2','otherDebt','takehome','rent','living','transport','debt','misc','owner'])next[k]=0
 }
 if(!plan.onboarded&&!peopleEstimates(next).some(x=>x.shortfall)){
  // Size the illustration to the household's cash savings budget.
  const targets=peopleEstimates(next).map(x=>x.blocked?0:x.amount)
  const apply=factor=>targets.forEach((target,i)=>next[i?'sacrifice2':'sacrifice']=Math.floor(target*factor))
  let lo=0,hi=1
  for(let i=0;i<24;i++){
   const scale=i?(lo+hi)/2:1
   apply(scale)
   const cost=peopleEstimates(next).reduce((v,e)=>v+e.net,0)
   if(cost<=next.monthly*12){lo=scale;if(scale===1)break}
   else hi=scale
  }
  apply(lo)
 }
 await save(next,'reveal');scrollTo(0,0)
}
function peopleEstimates(p){return (p.couple?['','2']:['']).map(s=>estimate(individual(p,s)))}
function snapshotBenefit(){
 const range=forecastRange(plan)
 if(!range.available)return '<p>We couldn’t estimate a benefit from new contributions. Check your eligibility, income and remaining FHSS limits.</p>'
 return `<div class="rangeTitle">${rangeTitle(range)}</div>
 <small>Estimated net tax benefit${plan.couple?' for both buyers combined':''}</small>
 <p>Your potential benefit depends on when you plan to buy and how many financial years you contribute before requesting a release.</p>
 ${range.scenarios.map(({benefit},i)=>`<div class="snapshotYear"><span>${i+1} year${i?'s':''}</span><div class="track"><i style="width:${100*Math.max(0,benefit)/Math.max(1,range.max)}%"></i></div><b>${money(benefit)}</b></div>`).join('')}
 <small>These examples assume up to $15,000 per buyer each year and $50,000 in total per buyer. They assume eligibility and enough contribution room. Your savings budget may support less.</small>`
}
function reveal(){
 const {goal,gap}=estimate(plan)
 return `<section class="summary"><h1>Your first home snapshot</h1>
 <p>${money(plan.income+plan.income2)} annual household income · ${money(funds(plan))} available${plan.gift?' including '+money(plan.gift)+' in other funds':''}</p>
 <div class="track"><i style="width:${Math.min(100,funds(plan)*100/goal)}%"></i></div>
 <p class="snapshotGoal">${gap?`<strong>${money(gap)} to go</strong> of your ${money(goal)} deposit and costs target`:`You’ve reached your <strong>${money(goal)}</strong> deposit and costs target`}</p><hr>
 <h2>First Home Super Saver (FHSS) ${hintButton('fhss')}</h2>
 ${snapshotBenefit()}
 ${btn('fhssInfo','Explore release years and tax '+icon('ChevronRight',16),'text')}
 ${btn('calc','Check government assistance','outline wide')}
 <div class="callout"><h2>${icon('Calculator')}How much could you borrow?</h2><p>Add rent and living costs for an optional borrowing estimate.</p>${btn('budget','Break down my budget','primary wide')}</div>
 ${btn('home','View my plan '+icon('ArrowRight'),'text back')}</section>`
}
const groups=[
 ['Your home plan','House',[
  ['Target','Deposit target','Set your price and savings goal.','homeSet','edit'],
  ['Calculator','Super curious','Explore your FHSS estimate.','calcSet','calc'],
  ['Wallet','Budget mapped','Estimate borrowing capacity from your budget.','budgetSet','budget'],
  ['MessageCircle','Conveyancer contacted','Speak to a conveyancer or solicitor about the purchase process.','conveyancer'],
  ['House','Property inspected','Visit a potential home and review the inspection reports.','inspected'],
  ['BookOpen','Contract reviewed','Discuss the contract and conditions with your conveyancer.','contractReviewed'],
  ['Pencil','Offer made','Submit an offer on your chosen home.','offerMade'],
  ['Handshake','Offer accepted','Receive confirmation that the seller accepted your offer.','offerAccepted'],
  ['BadgeCheck','Finance approved','Receive formal loan approval.','financeApproved'],
  ['KeyRound','Settlement complete','Complete settlement and collect your keys.','settled']
 ]],
 ['First Home Super Saver','PiggyBank',[
  ['Coins','First contribution','Make your first eligible voluntary contribution.','contributed','fhssInfo'],
  ['BadgeCheck','Determination received','Obtain an FHSS determination from the ATO.','determination','about'],
  ['Landmark','Withdrawal received','Receive your released FHSS funds.','withdrawn','fhssInfo']
 ]],
 ['Mortgage broker','KeyRound',[
  ['Users','Broker on my team','Add a broker through My Team.','teamBroker','broker'],
  ['Handshake','Initial broker meeting','Discuss your price range and timing.','metBroker','broker'],
  ['Calculator','Borrowing capacity','Get a borrowing estimate from your broker.','capacityConfirmed','budget'],
  ['Landmark','Government assistance','Discuss applicable schemes with your broker.','discussedSchemes','calc'],
  ['BadgeCheck','Pre-approval received','Receive loan pre-approval from a lender.','preApproval','broker']
 ]],
 ['Financial adviser','MessageCircle',[
  ['Users','Adviser on my team','Add a financial adviser through My Team.','teamAdviser','adviser'],
  ['MessageCircle','Initial advice session','Meet your adviser to discuss your goals.','metAdviser','adviser'],
  ['BookOpen','Plan in place','Agree on a financial plan with your adviser.','advicePlan','adviser'],
  ['CircleCheck','Plan in action','Start putting the agreed steps into practice.','implementedPlan','adviser']
 ]]
]
const milestones=[...groups.flatMap(g=>g[2]),...Array.from({length:20},(_,i)=>['Trophy',(i+1)*5+'% funded','Deposit milestone',(i+1)*5,'edit'])]
const manual=['conveyancer','inspected','contractReviewed','offerMade','offerAccepted','financeApproved','settled','metAdviser','metBroker','contributed','determination','withdrawn','capacityConfirmed','preApproval','discussedSchemes','advicePlan','implementedPlan']
const teamRoles={teamAdviser:'Financial adviser',teamBroker:'Mortgage broker'}
function earned(p,key){
 if(teamRoles[key])return workspace.badges?.includes(teamRoles[key])||false
 return typeof key==='number'?p.best>=key:!!p[key]
}
function score(p){return milestones.filter(m=>earned(p,m[3])).length}
function journeyCard(){
 if(user?.role!=='buyer')return ''
 return `<div class="grid journey">${btn('achievements',`<em class="sand">${icon('Trophy')}</em><div><b>Achievements</b><small>${score(plan)} of ${milestones.length} unlocked</small></div>${icon('ChevronRight')}`,'tile')}
 ${btn('budget',`<em class="mint">${icon('Landmark')}</em><div><b>Borrowing capacity</b><small>${plan.budgetSet&&confirmed(plan)?borrowingRange(budgetFor(plan)):'Check your take-home pay'}</small></div>${icon('ChevronRight')}`,'tile')}</div>`
}
function annualBadges(){
 const countYears=n=>n.toString(2).split('1').length-1
 const row=(label,key)=>`<div class="row annualLabel"><b>${label}</b><small>${countYears(plan[key])} full year${countYears(plan[key])===1?'':'s'} recorded</small></div>
 <div class="yearGrid">${annualYears.map((start,i)=>{
  const done=!!(plan[key]&(1<<i)),future=start>australianFY()
  const label=fy(i)
  return `<button class="yearBadge ${done?'done':''}" type="button" data-do="year-${key}-${i}" aria-pressed="${done}" ${future?'disabled':''}>
   ${icon(done?'CircleCheck':future?'Clock3':'CalendarDays',18)}<b>${label}</b><small>${done?'Recorded':future?'Upcoming':'Record'}</small></button>`
 }).join('')}</div>
 ${lifetimeBadge(label,key==='annualBuyer'?'lifetimeBuyer':'lifetimePartner')}`
 return `<div class="bonus"><div class="row"><h3>Get the most out of the strategy</h3><span class="tag">Optional</span></div>
 <p>Record a year only after the fund receives $15,000 in eligible contributions for that person. The $50,000 lifetime limit allows at most three full years, with up to $5,000 left after those three.</p>
 ${row('You','annualBuyer')}${plan.couple?row('Partner','annualPartner'):''}
 <small>These bonus badges don’t affect your completion score or calculator. Tap any recorded badge to undo it.</small></div>`
}
function lifetimeBadge(label,key){
 const done=!!plan[key]
 return `<button type="button" class="yearBadge lifetime ${done?'done':''}" data-do="lifetime-${key}" aria-pressed="${done}">
 ${icon(done?'CircleCheck':'Trophy',22)}<span>Reach the scheme’s maximum limit of $50,000<small>${label} · ${done?'Recorded · Undo':'Record once eligible contributions total $50,000'}</small></span></button>`
}
async function markLifetime(key){
 if(key!=='lifetimeBuyer'&&!(plan.couple&&key==='lifetimePartner'))return
 const recording=!plan[key]
 await save({...plan,[key]:Number(recording),contributed:recording?1:plan.contributed})
 if(recording)celebrate(false,[['Trophy','Lifetime FHSS limit','',key]])
}
async function markYear(action){
 const [,key,index]=action.split('-')
 if(!['annualBuyer','annualPartner'].includes(key)||!annualYears[index]||annualYears[index]>australianFY())return
 const updated=plan[key]^(1<<index)
 const recording=updated>plan[key]
 const next={...plan,[key]:updated}
 if(recording)next.contributed=1
 await save(next)
 if(recording){
  notice('')
  celebrate(false,[['Trophy',fy(index)+' bonus','',key]])
 }
}
function badgeGroup([name,symbol,items]){
 const total=items.filter(m=>earned(plan,m[3])).length
 const labels={adviser:'Find adviser',broker:'Find broker',calc:'Assistance',budget:'Estimate',edit:'Set target',about:'Learn more',fhssInfo:'FHSS guide'}
 return `<section class="pathGroup"><div class="row"><h2>${icon(symbol,22)}${name}</h2><b>${total} / ${items.length}</b></div>
 <div class="track"><i style="width:${total/items.length*100}%"></i></div><div class="stepsGrid">
 ${items.map(([k,t,d,key,action])=>{
  const done=earned(plan,key)
  const pending=teamRoles[key]&&workspace.requests?.some(r=>r.state==='pending'&&people.some(u=>u.id===r.partner&&JSON.parse(u.profile).type===teamRoles[key]))
  const auto=!!teamRoles[key]
  return `<article data-step="${key}" class="journeyStep ${done?'done':''}"><div class="row"><em>${icon(k,21)}</em>${icon(done?'CircleCheck':'LockKeyhole',16)}</div>
   <h3>${t}</h3><small>${pending&&!done?'Request sent. Waiting for acceptance.':auto&&done?'Team request accepted.':d}</small>
   <div class="actions">${manual.includes(key)?btn('mark-'+key,done?'Undo':'Mark complete',done?'quiet':'outline'):''}${!done&&action?btn(action,pending?'My Team':labels[action],'text'):''}</div></article>`
 }).join('')}</div>${symbol==='PiggyBank'?annualBadges():''}</section>`
}
function achievements(){
 const n=score(plan)
 return title('Achievements',btn('home','My plan','outline'))+`<section class="medal"><em>${icon('Trophy',36)}</em><div><h2>${n} of ${milestones.length} milestones unlocked</h2><div class="track"><i style="width:${100*n/milestones.length}%"></i></div>Best deposit progress · ${plan.best}%</div></section>
 ${depositBadges()}<p>Deposit milestones use your best percentage. Team badges unlock on acceptance. Mark other real-world steps yourself, only when they suit your plans.</p>${groups.map(badgeGroup).join('')}`
}
function count(n){return `<span class="number" data-count="${Math.round(n)}">${money(n)}</span>`}
function animate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(const el of main.querySelectorAll('[data-count]')){
  const start=performance.now()
  function tick(now){
   if(!el.isConnected)return
   const t=Math.min(1,Math.max(0,(now-start)/750))
   el.textContent=money(Number(el.dataset.count)*(1-(1-t)**4))
   if(t<1)requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 }
}
