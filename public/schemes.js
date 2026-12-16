// Official 2026–27 price tables. Stable selection IDs are stored in buyer plans.
// [area, guarantee cap in thousands, Help to Buy cap in thousands]
const areas=[
 ['Choose a purchase area',0,0],
 ['NSW · Sydney',1500,1300],['NSW · Central Coast',1500,1300],['NSW · Coffs Harbour–Grafton',1500,1300],
 ['NSW · Illawarra',1500,1300],['NSW · Mid North Coast',1500,1300],['NSW · Newcastle and Lake Macquarie',1500,1300],
 ['NSW · Richmond–Tweed',1500,1300],['NSW · Other areas',800,800],
 ['VIC · Melbourne',950,950],['VIC · Geelong',950,950],['VIC · Other areas',650,650],
 ['QLD · Brisbane',1000,1000],['QLD · Gold Coast',1000,1000],['QLD · Sunshine Coast',1000,1000],['QLD · Other areas',700,700],
 ['WA · Perth',850,850],['WA · Other areas',600,600],['SA · Adelaide',900,900],['SA · Other areas',500,500],
 ['TAS · Hobart',700,700],['TAS · Other areas',550,550],['ACT',1000,1000],
 ['NT · Darwin',750,600],['NT · Other areas',600,600],['Jervis Bay Territory or Norfolk Island',550,550],
 ['Christmas Island or Cocos (Keeling) Islands',400,400]
]
const assistanceLimits={area:areas.length-1,adults:2,residency:3,occupancy:2,tenYears:2,singleParent:3,otherTitle:2,
 ownsNow:2,otherSupport:2,dwelling:2,assessed:20000001}
function schemeCheck(p,kind){
 const shared=kind==='equity',family=kind==='family'
 const cap=areas[p.area||0][shared?2:1]*1000
 const percent=kind==='guarantee'?5:2
 const minimum=Math.ceil(p.price*percent/100)
 const missing=[],issues=[],review=[]
 if(!p.homeSet)missing.push('home price and savings')
 if(!cap)missing.push('purchase area')
 else if(p.homeSet&&p.price>cap)issues.push('Your price exceeds the local cap.')
 if(!p.adults)missing.push('age')
 else if(p.adults===2)issues.push('Applicants must be at least 18.')
 if(!p.residency)missing.push('residency')
 else if(shared&&p.residency!==1)issues.push('Every applicant must be an Australian citizen.')
 else if(p.residency===3)issues.push('Applicants need Australian citizenship or permanent residency.')
 if(!p.occupancy)missing.push('occupancy')
 else if(p.occupancy===2)issues.push('You must live in the property.')
 if(family){
  if(p.couple)issues.push('This pathway requires a sole application.')
  if(!p.singleParent)missing.push('parent or guardian status')
  else if(p.singleParent===3)issues.push('This pathway is for single parents or single legal guardians with dependent children.')
  if(!p.otherTitle)missing.push('other property at settlement')
  else if(p.otherTitle===1)issues.push('You must have no other property interest after settlement.')
 }else if(shared){
  if(!p.couple&&!p.singleParent)missing.push('single parent status')
  if(!p.assessed)missing.push('2025–26 taxable income')
  else if((p.couple||p.singleParent||p.assessed-1>165000)&&p.assessed-1>incomeLimit(p))issues.push('Your assessed income exceeds the applicable limit.')
  if(!p.ownsNow)missing.push('current ownership')
  else if(p.ownsNow===1){
   if(!p.couple&&(!p.singleParent||p.singleParent===1))review.push('Ask about the limited single-parent exception for joint ownership.')
   else issues.push('Existing property ownership is generally excluded.')
  }
  if(!p.otherSupport)missing.push('other assistance')
  else if(p.otherSupport===1)issues.push('A government guarantee, loan or other shared equity support cannot be combined with this scheme.')
  if(!p.dwelling)missing.push('new or existing home')
 }else{
  if(!p.tenYears)missing.push('10-year ownership history')
  else if(p.tenYears===1)issues.push('Australian property ownership in the past 10 years generally rules out this pathway.')
 }
 const shortage=p.homeSet?Math.max(0,minimum+p.costs-p.cash-(p.gift||0)):0
 if(p.homeSet&&p.cash<minimum&&(p.gift||0)>0)review.push('Check whether the lender will accept your other funds as deposit evidence.')
 const status=issues.length?'Unlikely match':missing.length?'More details needed':shortage?'Still saving':review.length?'Check with a broker':'Potential match'
 return {status,missing,issues,review,shortage,minimum,percent,cap}
}
function incomeLimit(p){return p.couple||p.singleParent===1?165000:103000}
if(typeof module!=='undefined')module.exports={assistanceLimits,schemeCheck}
