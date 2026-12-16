const apraGuide='https://www.apra.gov.au/news-and-publications/update-apras-macroprudential-settings-november-2026'
const rbaGuide='https://www.rba.gov.au/cash-rate-target-overview.html'
const guidance={
 income:['Which income should I use?', 'Enter each buyer’s yearly pay before tax and before new voluntary concessional contributions. Exclude employer super. We use each person’s income separately, then add their take-home pay. For variable hours or bonuses, try a lower income as well.'],
 savings:['How much am I saving?', 'Use cash available towards your purchase after setting aside your emergency fund. Average several months of deposits, less withdrawals. Keep FHSS money still in super separate so you don’t count it twice.'],
 deposit:['Your deposit target','Your purchase goal includes the deposit and upfront buying costs. The 5% starting point is adjustable. A smaller deposit generally means a larger loan.'],
 costs:['Extra buying costs','The $3,000 starting allowance covers items such as solicitor or conveyancer fees, building and pest inspections and loan origination fees. Check quotes and add transfer duty, moving expenses and other costs for your property.'],
 gift:['Other funds for your home','Add up confirmed gifts, net investment or asset sale proceeds and the net FHSS release you expect from existing eligible contributions. Check availability before committing. Exclude projected tax savings, borrowed money and guarantees. When proceeds reach your savings account, move the amount between fields so it only counts once.'],
 tax:['From salary to take-home pay', 'We apply 2026–27 Australian resident income tax rates and the low income tax offset to each annual salary. We subtract a flat 2% Medicare levy and estimated compulsory HELP repayments, then divide by 12.','The estimate assumes full-year employment before new FHSS contributions. Medicare reductions or surcharge, other offsets, payroll deductions, investment income and tax deductions can change your actual pay. Compare this with your payslip.'],
 hecs:['How HECS affects your pay','Choose Yes for an outstanding HECS-HELP or similar Australian study loan. For 2026–27 we estimate no repayment up to $69,528. Above that, the first band charges 15 cents per dollar over the threshold. On $80,000 that’s about $131 a month. Higher bands apply above $129,717.','We use salary as repayment income and assume enough debt remains for the full compulsory amount. Reportable super, benefits, investment losses and foreign income can affect the actual calculation. Don’t include compulsory repayments in spending again.'],
 spending:['What counts as general spending?', 'We estimate monthly spending as take-home pay minus rent and usual savings. Replace it with actual costs that continue after moving, including groceries, utilities, transport, childcare, insurance, subscriptions and debt repayments. Divide annual bills by 12. Exclude savings, tax, compulsory HELP payments and current rent. Count credit card purchases or repayments once.'],
 rent:['Which housing costs count?', 'Enter the rent or board you’ll stop paying when you move. Use zero if you live rent-free. Put housing payments that continue after purchase under general expenses. We convert weekly rent using 52 weeks divided by 12.'],
 ownership:['Costs beyond the mortgage','Include council and water rates, building insurance, strata fees and maintenance. Add a little room for surprises. Use monthly totals and leave out mortgage repayments, rent and costs already in general expenses.'],
 loan:['How borrowing capacity works','We take the lower of your reported savings and the amount left after current expenses. Then we add rent that ends and subtract ongoing owner costs. This preserves any difference between your usual savings and your theoretical surplus.','We convert the available payment to a principal-and-interest loan using your term and a rate 3 percentage points above the scenario rate. The second reference point is six times gross household income less other debt and credit limits entered. APRA restricts how many high debt-to-income loans banks can issue. It does not set your personal borrowing limit. Lenders apply their own expense, credit and income tests. A broker can check these details.'],
 fhss:['What should I enter for super?', 'Separate the new voluntary concessional contribution you want to model from existing employer and personal concessional contributions. Check your fund statement and ATO records. The annual FHSS limit applies to eligible voluntary contributions. Each buyer has separate limits and eligibility.'],
 expert:['Who should I speak to?', 'Ask an adviser about eligibility, contribution limits, tax and timing before contributing. A broker can check borrowing power, loan costs and pre-approval. Ask about fees and commissions before booking. Your plan isn’t automatically shared.']
}
function hintButton(key){
 return `<button class="hint" type="button" aria-label="${guidance[key][0]}" data-do="hint-${key}">${icon('CircleHelp',18)}</button>`
}
function explain(key){
 const [heading,...paragraphs]=guidance[key]
 const sources={
  tax:['https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents','ATO tax rates'],
  hecs:['https://www.ato.gov.au/Rates/HELP%2C-TSL-and-SFSS-repayment-thresholds-and-rates/','ATO repayment thresholds'],
  loan:[apraGuide,'APRA lending settings'],
  fhss:[ato+'about-fhss-release-amounts','ATO release amounts']
 }
 show(heading,contextHelp(key)+paragraphs.map(t=>`<p>${t}</p>`).join('')+(sources[key]?link(...sources[key]):'')+btn('close','Got it','primary wide'))
}
let budgetDraft,budgetStage
function openBudget(edit=false){
 notice('')
 if(!plan.calcSet)return begin()
 budgetDraft={...plan,rate:(plan.budgetSet?plan.rate:standardRate)/100,living:plan.living+plan.transport+plan.debt+plan.misc,transport:0,debt:0,misc:0,weekly:plan.budgetSet?plan.weeklyRent:1}
 if(plan.budgetSet&&budgetDraft.weekly)budgetDraft.rent=Math.round(plan.rent*12/52)
 if(!plan.budgetSet)Object.assign(budgetDraft,{living:'',rent:'',owner:''})
 budgetStage=!edit&&plan.budgetSet&&confirmed(plan)?3:0
 go('budget')
}
function payView(p){
 const {buyers,takehome}=householdPay(p)
 return `<div class="paybox"><small>Estimated monthly take-home pay</small><strong>${confirmed(p)?money(takehome):'Confirm HECS below'}</strong>
 ${confirmed(p)?`<details><summary>See tax breakdown</summary>${buyers.map((b,i)=>`<h3>${i?'Partner':'You'} · monthly</h3>${[['Before tax',b.gross],['Income tax',b.incomeTax],['Medicare levy',b.medicare],['HECS / HELP',b.help],['Take-home pay',b.net]].map(([label,v])=>line(label,v/12)).join('')}`).join('')}<small>Rounded to whole dollars. Uses a flat 2% Medicare levy.</small></details>`:''}</div>`
}
function line(label,n){return `<div class="row line">${label}<b>${n<0?'−':''}${money(Math.abs(n))}</b></div>`}
function payQuestions(p){
 return `<div id="pay">${payView(p)}</div>${(p.couple?['','2']:['']).map(s=>`<fieldset class="borrower"><legend>${s?'Partner':'You'} · ${money(p['income'+s])} a year</legend><div class="row">Outstanding HECS / HELP debt? ${hintButton('hecs')}</div>
 <div class="pair">${['No','Yes'].map((label,i)=>`<label class="answer"><input type="radio" name="hecs${s}" value="${i+1}" required ${p['hecs'+s]===i+1?'checked':''}>${label}</label>`).join('')}</div></fieldset>`).join('')}
 <small>Based on your saved pay before any new FHSS contributions. Includes a flat 2% Medicare levy.</small>${btn('begin','Update household income','text back')}`
}
function monthlyRent(p){return Math.round(Number(p.rent)*(p.weekly?52/12:1))}
function budget(){
 const p=budgetDraft
 if(budgetStage===3)return capacity()
 const heads=['Your take-home pay','Your current spending','Life after buying']
 const intro=['We’ve brought over your income. Confirm student debt for each buyer.','Enter your household rent or board, then check the spending estimate.','Rent drops out. Allow for the costs of running your new home.']
 let fields
 if(!budgetStage)fields=payQuestions(p)
 if(budgetStage===1)fields=`<div class="row subhead">Housing / rent ${hintButton('rent')}</div>
 <div class="rentrow">${num('rent','Rent or board',p.rent,0,1000000)}
 <label>Frequency<select name="weekly"><option value="0">Monthly</option><option value="1" ${p.weekly?'selected':''}>Weekly</option></select></label></div>
 <small>Include rent that will stop after buying. Enter zero if you live rent-free.</small>
 <div class="row subhead">General expenses ${hintButton('spending')}</div>
 ${num('living','Per month, including bills and debt repayments',p.living,0,5000000)}
 ${btn('fillExpenses','Use calculated amount','text')}
 <div class="paybox"><h3>Does this look right?</h3>
 <p>We estimate expenses from what’s left of your household take-home pay after rent and usual monthly savings. Edit the amount above if your actual spending differs.</p>
 <div id="cashflow" aria-live="polite">${cashflow(p)}</div></div>`
 if(budgetStage===2)fields=`<div class="row subhead">Ongoing housing costs ${hintButton('ownership')}</div>
 ${p.homeSet?btn('onePercent','Use 1% of '+money(p.price)+' a year · '+money(ownerAllowance(p.price))+'/mo','outline costChoice'):'<small>Set a target price in your home plan to use the 1% shortcut.</small>'}
 ${num('owner','Monthly costs excluding the mortgage',p.owner)}
 <small>1% a year is a starting estimate for rates, insurance, strata and upkeep. Check property-specific fees, levies and quotes before buying.</small>
 <div class="paybox">${line('Monthly take-home pay',householdPay(p).takehome)}${line('General expenses',p.living)}${line('Rent ending',monthlyRent(p))}${line('Usual savings',p.monthly)}</div>
 <details class="terms"><summary>Loan settings · ${p.rate}% over ${p.years} years</summary>
 <div class="pair"><label>Interest rate (%)<input name="rate" type="number" step=".01" required min=".01" max="20" value="${p.rate}"></label><label>Term (years)<input name="years" type="number" required min="1" max="40" value="${p.years}"></label></div>
 ${btn('standardRate','Use the RBA rate + 2 percentage points','text')}
 </details>
 <small>Default ${(standardRate/100).toFixed(2)}% · ${link(rbaGuide,'RBA cash rate')} of ${(rbaBasisPoints/100).toFixed(2)}% effective 9 December 2026 plus 2 percentage points. We test repayments at an extra 3 percentage points. ${hintButton('loan')}</small>
 ${num('otherDebt','Other debts and credit limits at purchase ($)',p.otherDebt,0,100000000)}
 <small>For the 6× comparison, enter combined debt limits that will remain, including credit cards. Exclude the proposed mortgage. Zero assumes no other debt.</small>`
 return `<section class="wizard"><div class="scene"><div class="eyebrow">Household budget</div><h2>Before &amp;<br>after buying.</h2></div><form id="budget">
 <div class="row"><b>Step ${budgetStage+1} of 3</b>${btn('home','Exit','quiet')}</div><div class="track"><i style="width:${(budgetStage+1)*100/3}%"></i></div>
 <h1>${heads[budgetStage]}${hintButton(['tax','spending','loan'][budgetStage])}</h1><p>${intro[budgetStage]}</p>${fields}
 ${submit(budgetStage===2?'See borrowing estimate':(budgetStage===1?'Yes, continue':'Continue')+' '+icon('ArrowRight'))}
 ${budgetStage?btn('budgetBack','Back','text back'):''}</form></section>`
}
function cashflow(p){
 const rent=monthlyRent(p),takehome=householdPay(p).takehome
 const left=takehome-p.living-rent
 const implied=spendingEstimate(p,rent)
 return line('Take-home pay',takehome)+line('Monthly rent',rent)+line('Usual savings',p.monthly)+
  line('General expenses',Number(p.living))+line(left<0?'Monthly shortfall':'Left after expenses',left)+
  (p.rent!==''&&implied<0?`<p class="warn">Rent and usual savings exceed pay by ${money(-implied)}. Check your rent frequency and savings, then enter your actual expenses.</p>`:'')
}
function budgetShortcut(action){
 const f=$('#budget')
 const field=f.elements[{onePercent:'owner',fillExpenses:'living',standardRate:'rate'}[action]]
 if(action==='fillExpenses'&&budgetDraft.rent===''){f.elements.rent.focus();return}
 if(action==='onePercent')field.value=ownerAllowance(budgetDraft.price)
 if(action==='standardRate')field.value=standardRate/100
 budgetInput(f,action)
 field.focus()
}
function budgetInput(form,changed){
 const p=Object.assign(budgetDraft,readFields(form))
 if(!budgetStage)$('#pay').innerHTML=payView(p)
 if(budgetStage===1){
  if(['rent','weekly','fillExpenses'].includes(changed)){
   const suggested=spendingEstimate(p,monthlyRent(p))
   p.living=p.rent===''||suggested<0?'':suggested
   form.elements.living.value=p.living
  }
  $('#cashflow').innerHTML=cashflow(p)
 }
 if(budgetStage===2)form.querySelector('summary').textContent='Loan settings · '+p.rate+'% over '+p.years+' years'
}
async function budgetNext(f){
 budgetInput(f)
 if(budgetStage<2){budgetStage++;go('budget');return}
 const {weekly,...p}=budgetDraft
 const next={...p,weeklyRent:weekly,budgetSet:1,rate:Math.round(p.rate*100),rent:monthlyRent(budgetDraft),takehome:householdPay(p).takehome}
 budgetStage=3
 try{await save(next);scrollTo(0,0)}catch(e){budgetStage=2;throw e}
}
function rateScenario(points){
 const normal=budgetFor(plan)
 const scenario=budgetFor({...plan,rate:plan.rate+points*100})
 return `<div class="row"><b>${(plan.rate/100+points).toFixed(2)}% interest</b><small>Illustration only</small></div>
 ${line('Monthly repayment',scenario.repayment)}
 ${line('Extra per month',scenario.repayment-normal.repayment)}
 ${line(scenario.remaining<0?'Monthly shortfall':'Left each month',scenario.remaining)}`
}
function borrowingRange({amount,benchmark}){
 if(!amount||!benchmark)return money(amount)+' budget estimate'
 if(amount===benchmark)return money(amount)
 return money(Math.min(amount,benchmark))+' – '+money(Math.max(amount,benchmark))
}
function capacity(){
 const result=budgetFor(plan)
 const {surplus,expenses,payment,amount,needed,takehome,repayment,remaining,benchmark,grossIncome}=result
 const max=Math.max(1,takehome,expenses+plan.rent,expenses+plan.owner+repayment)
 const chart=(label,housing,loan,left)=>`<h3>${label}</h3><div class="stack">${[expenses,housing,loan,Math.max(0,left)].map(n=>`<i style="width:${100*n/max}%"></i>`).join('')}</div>
 ${line('General expenses',expenses)}${line(loan||label==='After buying'?'Owner costs':'Rent',housing)}${loan?line('Mortgage payment',loan):''}${line(left<0?'Monthly shortfall':'Left each month',left)}`
 return title('Your borrowing estimate',btn('budgetEdit',icon('Pencil',16)+'Edit','outline'))+`<div class="grid">
 <section><h2>Illustrative borrowing capacity ${hintButton('loan')}</h2><div class="rangeTitle loanRange">${borrowingRange(result)}</div>
 <small>Planning comparison only. A lender may offer less than either figure.</small>
 <div class="paybox">${line('Budget-based estimate',amount)}${line('6× income less other debt limits',benchmark)}</div>
 <p>Based on ${money(payment)} per month at ${((plan.rate+300)/100).toFixed(2)}% over ${plan.years} years. The income comparison uses ${money(grossIncome)} gross annual household income and ${money(plan.otherDebt)} in other debt limits.</p>
 ${!amount?'<p class="warn">Your budget has no room for mortgage payments at these settings. The income figure alone cannot establish affordability.</p>':amount>benchmark?'<p class="warn">The budget estimate exceeds the 6× reference point. Ask a broker about your debt level before relying on it.</p>':''}
 <p>The gap can be wide. APRA lets banks make up to 20% of new loans in each relevant category at or above 6× total debt to income. This is a lending threshold, not a personal minimum or maximum. ${link(apraGuide,'APRA guidance')}</p>
 ${plan.homeSet?`<div class="callout">${line('Loan at your deposit goal',needed)}<p>${needed>amount?money(needed-amount)+' above this estimate. Try a lower home price or a larger deposit.':'Within this estimate. Check the figures with a broker.'}</p></div>`:''}
 ${surplus<plan.monthly?'<p class="warn">Your usual savings exceed your calculated surplus. Check your plan before relying on the timeline.</p>':''}
 <p>We use the lower of your usual savings and monthly surplus, add back rent and subtract owner costs. A mortgage broker can review your debts, dependants and credit limits, refine the estimate and guide you through loan options and applications.</p>
 ${btn('broker','Talk to a mortgage broker','primary wide')}${btn('home','Back to my plan','text back')}</section>
 <section><h2>Monthly cash flow ${hintButton('tax')}</h2>${payView(plan)}
 ${chart('Today',plan.rent,0,surplus)}
 ${plan.homeSet?`${chart('After buying',plan.owner,repayment,remaining)}<p>At your target price with a ${money(needed)} loan at ${(plan.rate/100).toFixed(2)}%. The assessment buffer only applies to borrowing capacity.</p>`:''}
 <div class="legend"><span>General</span><span>Housing</span><span>Mortgage</span><span>Left over</span></div>
 ${plan.homeSet&&needed>0?`<div class="callout"><h2>What if rates rise?</h2><p>Try a higher rate on your target loan without changing your plan.</p>
 <div class="rateOptions">${[0,1,2].map(i=>`<button type="button" aria-pressed="${i===1}" data-do="rise-${i}">${i?'+'+i+'%':'Base'}</button>`).join('')}</div>
 <div id="rateResult" aria-live="polite">${rateScenario(1)}</div></div>`:''}</section></div>`
}
