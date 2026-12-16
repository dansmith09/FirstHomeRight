const sample={homeSet:0,calcSet:0,price:750000,percent:5,cash:24300,costs:3000,monthly:2000,income:95000,other:11400,sacrifice:15000,current:0,prior:0,eligible:0}
function tax(n){
 return Math.max(0,n-18200)*.15+Math.max(0,n-45000)*.15+Math.max(0,n-135000)*.07+Math.max(0,n-190000)*.08
}
function funds(p){return Number(p.cash)+Number(p.gift||0)}
// The general super cap is a check on feasibility. Only FHSS limits and the
// model's income floor reduce an illustrated contribution.
const generalCap=32500
function projectedContribution(requested,current,prior,income){
 return Math.max(0,Math.min(requested,15000-current,50000-prior-current,income-45000))
}
function capCheck(amount,other,income){
 const room=Math.max(0,generalCap-other)
 return {room,shortfall:amount?Math.max(0,other+amount-generalCap):0,division293:amount>0&&income+other>250000}
}
function fhssTax(income,year=0){
 // All modelled incomes are at least $45,000. The first taxable band falls
 // from 15% to 14% in July 2027, a $268 reduction above that band.
 const lito=Math.max(0,325-(income-45000)*.015)
 return tax(income)-(year?268:0)-lito+income*.02
}
function estimate(p){
 const goal=p.price*p.percent/100+p.costs,gap=Math.max(0,goal-funds(p)),months=gap?Math.ceil(gap/p.monthly):0
 const amount=p.eligible===2?0:projectedContribution(p.sacrifice,p.current,p.prior,p.income)
 const avoided=amount?fhssTax(p.income)-fhssTax(p.income-amount):0
 const net=amount-avoided
 const gross=amount*.85
 const release=gross-Math.max(0,fhssTax(p.income+gross,1)-fhssTax(p.income,1)-.3*gross)
 return {goal,gap,months,amount,net,release,benefit:Math.round(release-net),blocked:!amount,...capCheck(amount,p.other,p.income)}
}
if(typeof module!=='undefined')module.exports={sample,estimate,tax,projectedContribution,capCheck,fhssTax}
