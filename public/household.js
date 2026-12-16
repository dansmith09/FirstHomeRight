const annualYears=[2026,2027,2028,2029,2030]
function australianFY(){
 const parts=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',year:'numeric',month:'numeric'}).formatToParts(new Date())
 const part=k=>Number(parts.find(p=>p.type===k).value)
 return part('year')-Number(part('month')<7)
}
// Basis points. RBA published target effective 9 December 2026.
const rbaBasisPoints=485
const standardRate=rbaBasisPoints+200
const extraLimits={
 purchaseYears:4,lifetimeBuyer:1,lifetimePartner:1,
 fyB:15000,fyC:15000,fyD:15000,fyB2:15000,fyC2:15000,fyD2:15000,
 conveyancer:1,inspected:1,contractReviewed:1,offerMade:1,offerAccepted:1,financeApproved:1,settled:1,otherDebt:1e8,
 annualBuyer:31,annualPartner:31,withdrawn:1,capacityConfirmed:1,preApproval:1,discussedSchemes:1,advicePlan:1,implementedPlan:1,
 ...(typeof module==='undefined'?assistanceLimits:require('./schemes.js').assistanceLimits),
 art:3,setting:4,gift:1e8,weeklyRent:1,couple:1,income2:1e7,other2:1e7,sacrifice2:15000,current2:15000,prior2:50000,eligible2:2,
 budgetSet:1,hecs:2,hecs2:2,takehome:2e6,rent:5e6,living:5e6,transport:1e6,debt:1e6,misc:1e6,owner:1e6,rate:2000,years:40,
 metAdviser:1,metBroker:1,contributed:1,determination:1,best:100,onboarded:1
}
const defaults={...Object.fromEntries(Object.keys(extraLimits).map(k=>[k,0])),rate:standardRate,years:30,purchaseYears:1,fyB:15000,fyC:15000,fyD:15000,fyB2:15000,fyC2:15000,fyD2:15000,sacrifice2:15000}
const personKeys=['income','other','sacrifice','current','prior','eligible']
function individual(p,suffix){
 return {...p,...Object.fromEntries(personKeys.map(k=>[k,p[k+suffix]]))}
}
function compulsoryHelp(n){
 if(n<=69528)return 0
 if(n<=129717)return (n-69528)*.15
 if(n<=186050)return 9028+(n-129717)*.17
 return n/10
}
function incomeParts(gross,hecs){
 const calcTax=typeof module==='undefined'?tax:require('./model.js').tax
 const offset=gross<=37500?700:gross<=45000?700-(gross-37500)*.05:Math.max(0,325-(gross-45000)*.015)
 const incomeTax=Math.max(0,calcTax(gross)-offset)
 const medicare=gross*.02
 const help=hecs===2?compulsoryHelp(gross):0
 const net=gross-incomeTax-medicare-help
 return {gross,incomeTax,medicare,help,net}
}
function householdPay(p){
 const buyers=(p.couple?['','2']:['']).map(s=>incomeParts(p['income'+s],p['hecs'+s]))
 const takehome=Math.round(buyers.reduce((sum,b)=>sum+b.net,0)/12)
 return {buyers,takehome}
}
function confirmed(p){return !!(p.hecs&&(!p.couple||p.hecs2))}
function spendingEstimate(p,monthlyRent){
 return householdPay(p).takehome-monthlyRent-p.monthly
}
function ownerAllowance(price){return Math.round(price*.01/12)}
function budgetFor(p){
 const {takehome}=householdPay(p)
 const expenses=p.living+p.transport+p.debt+p.misc
 const surplus=takehome-expenses-p.rent
 const payment=Math.max(0,Math.min(surplus,p.monthly)+p.rent-p.owner)
 const r=(p.rate+300)/120000
 const amount=Math.floor(payment*(1-(1+r)**(-12*p.years))/r)
 const needed=Math.max(0,p.price-Math.max(p.price*p.percent/100,p.cash+(p.gift||0)-p.costs))
 const base=p.rate/120000
 const repayment=Math.ceil(needed*base/(1-(1+base)**(-12*p.years)))
 const grossIncome=p.income+(p.couple?p.income2:0)
 const benchmark=Math.max(0,6*grossIncome-(p.otherDebt||0))
 return {surplus,expenses,payment,amount,benchmark,grossIncome,needed,takehome,repayment,remaining:takehome-expenses-p.owner-repayment}
}
if(typeof module!=='undefined')module.exports={standardRate,spendingEstimate,ownerAllowance,annualYears,australianFY,defaults,extraLimits,budgetFor,compulsoryHelp,incomeParts,householdPay}
