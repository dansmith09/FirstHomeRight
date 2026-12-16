const guaranteeUrl='https://firsthomebuyers.gov.au/australian-government-5-percent-deposit-scheme/first-home-buyers'
function giftField(p){
 return `<div class="row subhead">Other available funds ${hintButton('gift')}</div>${num('gift','Other money and assets for this purchase',p.gift,0,1e8)}<small>Include confirmed gifts, investments or assets you’ll sell, and available FHSS release funds. Use what you expect to have after fees and tax. Exclude cash counted above, future contributions, loans and pledged equity.</small>`
}
function costField(p){
 return `<div class="row subhead">Extra buying costs ${hintButton('costs')}</div>${num('costs','Upfront allowance',p.costs,0,1e7)}<small>Include legal fees, inspections, loan fees and any transfer duty.</small>`
}
function guarantee(p){
 return `<h3>Australian Government 5% Deposit Scheme</h3><p>${p.price?'5% of '+money(p.price)+' is '+money(p.price*.05)+'. ':''}Eligible buyers who will live in the home may qualify with a 5% deposit and avoid lenders mortgage insurance. The guarantee supports the lender. It doesn’t pay your deposit or reduce your loan.</p>
 <p>Check citizenship or permanent residency, age, previous ownership, local price caps and ongoing occupancy requirements. A participating lender must approve the loan and confirm which savings qualify.</p>${link(guaranteeUrl,'Check scheme eligibility')}`
}
function teamGuide(){
 const adviser=`<section><details class="guide"><summary><span><em class="mint">${icon('MessageCircle')}</em>Financial planning ${icon('ChevronRight',18)}</span><small>Plan FHSS contributions, cash flow and insurance. An adviser can also help with investments, super and retirement planning.</small></summary>
 <p>${plan.calcSet?'Bring your FHSS illustration and ask how it fits your '+money(plan.monthly)+' monthly savings plan.':'Ask an adviser whether FHSS suits your plans.'}</p>
 <h3>Contributions and implementation</h3><p>Plan the amount, payroll or personal contributions, timing and release steps. Map cash flow before settlement and once repayments begin.</p>
 <h3>Beyond your first home</h3><p>Ask about managing debt, investing for longer-term goals, reviewing your super and planning for retirement. Check which services the adviser offers and what they charge.</p>
 <h3>Protecting your household</h3><p>Review life and total and permanent disability (TPD) insurance, including existing cover in super. ${plan.couple?'Could either of you manage the mortgage on one income if the other died or became permanently disabled?':'For couples, consider how each partner would manage the mortgage if the other died or became permanently disabled.'}</p>
 ${link('https://moneysmart.gov.au/how-life-insurance-works/total-and-permanent-disability-tpd-insurance','Understand TPD cover')}</details></section>`
 const broker=`<section><details class="guide"><summary><span><em class="sand">${icon('KeyRound')}</em>Mortgage broking ${icon('ChevronRight',18)}</span><small>Estimate borrowing power and compare loan options. Check deposit requirements and government schemes.</small></summary>
 <p>${plan.homeSet?'For a '+money(plan.price)+' home, your plan has '+money(funds(plan))+' available, including '+money(plan.gift)+' in other funds. ':''}Ask about your borrowing capacity, pre-approval and deposit evidence.</p>
 <h3>Family assistance</h3><p>A confirmed gift can add to your cash. Parents may instead offer property equity as security for a limited guarantee. It doesn’t increase available cash. A guarantor could have to repay debt and risk their property. Ask about limits and release conditions and seek independent legal advice.</p>
 ${link('https://moneysmart.gov.au/saving/ways-to-buy-a-home-sooner','Family support and state schemes')}
 <details><summary>Government guarantees and shared equity</summary>${guarantee(plan.homeSet?plan:{})}
 <h3>Help to Buy</h3><p>Eligible buyers may buy with a minimum 2% deposit and a government equity share. Check income and price limits, availability and ongoing obligations. Compare it separately from the guarantee.</p>
 ${link('https://firsthomebuyers.gov.au/australian-government-help-buy-scheme','Explore Help to Buy')}
 <p>Ask about state grants and transfer duty concessions for your location and property type.</p></details></details></section>`
 return `<div class="guides ${filter==='All'?'grid':''}">${filter===types[0]?adviser:filter===types[1]?broker:adviser+broker}</div>`
}
function currentInputs(){
 const form=$('dialog[open] #edit')||$('#wizard')||$('#budget')||$('#calc')
 const p={...plan,...($('#wizard')?draft:$('#budget')?budgetDraft:{}),...(form?unpackEligibility(readFields(form),plan.couple):{})}
 if($('#budget')){
  p.rent=monthlyRent(p)
  p.rate=Math.round(p.rate*100)
 }
 for(const k in p)if(p[k]===''||!Number.isFinite(p[k]))p[k]=0
 return p
}
function contextHelp(key){
 const p=currentInputs()
 const {goal,gap,months}=estimate(p)
 const {buyers,takehome}=householdPay(p)
 const {expenses,surplus,payment,amount,benchmark}=budgetFor(p)
 const row=(label,n)=>line(label,n)
 const totalIncome=p.income+(p.couple?p.income2:0)
 const exampleLabel=example&&!$('#wizard')&&!$('dialog[open] #edit')&&!$('#calc')?'Example figures':'Your figures'
 const fhss=plannedForecast(p).people.map((x,i)=>row((i?'Partner':'You')+' · modelled contributions',x.total)+row('Estimated extra savings',x.benefit)).join('')
 const details={
  income:row('Annual pay entered',totalIncome)+row('Household buyers',p.couple?2:1).replace('$',''),
  savings:row('Own savings',p.cash)+row('Other available funds',p.gift)+row('Monthly savings',p.monthly),
  gift:row('Own savings',p.cash)+row('Other available funds',p.gift)+row('Total available',funds(p)),
  costs:row('Buying costs entered',p.costs)+row('Deposit and costs',goal),
  deposit:row('Home price',p.price)+row(p.percent+'% deposit',p.price*p.percent/100)+row('Buying costs',p.costs)+row('Total goal',goal)+row('Your savings',p.cash)+row('Other available funds',p.gift)+row('Still needed',gap)+(gap&&isFinite(months)?`<p>At ${money(p.monthly)} a month, about ${months} more months.</p>`:''),
  tax:row('Gross pay per month',totalIncome/12)+row('Estimated monthly take-home',takehome),
  hecs:buyers.map((b,i)=>row((i?'Partner':'You')+' · annual income',b.gross)+row('Monthly HELP if outstanding',compulsoryHelp(b.gross)/12)).join(''),
  spending:row('Take-home pay',takehome)+row('General spending',expenses)+row('Rent per month',p.rent)+row('Left per month',surplus),
  rent:row('Monthly rent',p.rent)+row('Weekly equivalent',p.rent*12/52),
  ownership:row('Rent ending each month',p.rent)+row('Owner costs per month',p.owner)+row('Available for repayment',payment),
  loan:row('Monthly payment budget',payment)+row('Budget estimate',amount)+row('6× income less debt limits',benchmark)+`<p>${p.years} years at ${((p.rate+300)/100).toFixed(2)}% including the buffer.</p>`,
  fhss,expert:row('Target home',p.price)+row('Available funds',funds(p))+row('Still needed for goal',gap)
 }
 return `<div class="paybox"><b>${exampleLabel}</b>${details[key]}${key==='tax'&&!confirmed(p)?'<small>Unanswered HECS questions assume no repayment.</small>':''}</div>${key==='deposit'?guarantee(p):''}`
}
function depositBadges(){
 const next=(Math.floor(plan.best/5)+1)*5
 const needed=Math.ceil(estimate(plan).goal*next/100-funds(plan))
 return `<section class="levels"><h2>Deposit milestones</h2><p>${next>100?'All 20 milestones unlocked.':money(Math.max(0,needed))+' to unlock '+next+'% of your goal.'}</p>
 <div class="levelgrid">${Array.from({length:20},(_,i)=>{
 const n=(i+1)*5
 return `<div class="${n<=plan.best?'done':n===next?'next':''}">${icon(n<=plan.best?'CircleCheck':n===next?'Flag':'LockKeyhole',16)}${n}%</div>`
 }).join('')}</div></section>`
}
let checkShown=''
function checkIn(){
 if(document.hidden||page!=='home'||user?.role!=='buyer'||!plan.homeSet||!plan.onboarded||dialog.open)return
 const id=user.id+'-'+plan.checkedAt
 const age=Date.now()-(plan.checkedAt||0)
 if(age<=14*86400000||checkShown===id)return
 checkShown=id
 show('Time for a savings check-in',`<p>${plan.checkedAt?'It’s been '+Math.floor(age/86400000)+' days since you confirmed your position.':'This plan has no recorded check-in date.'} Update or confirm the amounts below to refresh your progress.</p>
 <div class="paybox">${line('Own savings',plan.cash)}${line('Other available funds',plan.gift)}${line('Monthly savings',plan.monthly)}</div>
 ${btn('edit','Review my savings','primary wide')}${btn('close','Later','text back')}`)
}
document.addEventListener('visibilitychange',checkIn)
setInterval(checkIn,60000)
function celebrate(first,unlocked){
 document.querySelector('.celebrate')?.remove()
 notice('')
 const card=document.createElement('aside')
 card.className='celebrate'
 card.setAttribute('role','status')
 const highest=unlocked.filter(m=>typeof m[3]==='number').at(-1)
 const particles=Array.from({length:28},(_,i)=>`<i style="--angle:${i*137}deg;--radius:${75+i%6*15}px;--delay:${i%7*.05}s;--color:${['#ffbc4a','#20bf9e','#508eff','#f68aae'][i%4]}"></i>`).join('')
 card.innerHTML=`<div class="burst">${particles}<em>${icon('Trophy',40)}</em></div><h2>${first?'Your plan is ready!':'New milestone!'}</h2><p>${highest?highest[1]+' · ':''}${unlocked.length?unlocked.length+' achievement'+(unlocked.length===1?'':'s')+' unlocked':'Welcome to FirstHomeRight'}</p>`
 document.body.append(card)
 setTimeout(()=>card.remove(),3400)
}
