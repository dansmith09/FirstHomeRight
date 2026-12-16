const homeBuyerSite='https://firsthomebuyers.gov.au/'
const programs={
 guarantee:{title:'5% Deposit Scheme',sub:'First home buyers · no lenders mortgage insurance',symbol:'House',url:guaranteeUrl,
  description:'A government guarantee can help you buy with a smaller deposit and avoid lenders mortgage insurance. It doesn’t pay your deposit or reduce your debt.'},
 equity:{title:'Help to Buy',sub:'Shared equity · up to 40% new or 30% existing',symbol:'Landmark',url:homeBuyerSite+'australian-government-help-buy-scheme',
  description:'The government can take an equity share of up to 40% for a new home or 30% for an existing home. It shares changes in value when you sell or buy back its share.'},
 family:{title:'Single parents and guardians',sub:'2% deposit for eligible sole applicants with dependants',symbol:'Users',url:homeBuyerSite+'australian-government-5-percent-deposit-scheme/single-parents',
  description:'A separate pathway under the 5% Deposit Scheme for eligible single parents and single legal guardians applying alone, including some previous owners.'}
}
const capsLink=k=>homeBuyerSite+(k==='equity'?'help-buy-tools-and-resources/help-buy-property-price-caps':'australian-government-5-percent-deposit-scheme/property-price-caps')
function areaSelect(value,optional=false){
 return `<label>Where are you buying?${optional?' (optional)':''}<select name="area">${areas.map(([name],i)=>`<option value="${i}" ${i===value?'selected':''}>${name}</option>`).join('')}</select></label>`
}
function answer(k,label,options=['Yes','No']){
 return `<label>${label}<select name="${k}">${['Not sure yet',...options].map((v,i)=>`<option value="${i}" ${plan[k]===i?'selected':''}>${v}</option>`).join('')}</select></label>`
}
function programForm(kind,inline=false){
 const shared=kind==='equity',family=kind==='family',areaOnly=kind==='location'
 const who=plan.couple?'both applicants':'you'
 const parent=()=>answer('singleParent','Are you a single parent or single legal guardian of a dependent child?',['Single parent','Single legal guardian only','Neither'])
 let extra=''
 if(!areaOnly){
  extra=answer('adults',plan.couple?'Are both applicants 18 or older?':'Are you 18 or older?')+
   answer('residency','Which applies to '+who+'?',plan.couple?['Both Australian citizens','Both citizens or permanent residents, at least one permanent resident','One or both have neither status']:['Australian citizen','Australian permanent resident','Neither'])+
   answer('occupancy','Will this be your main home while using the scheme?')
  if(shared){
   extra+=(!plan.couple?parent():'')+
    `<label>2025–26 taxable income (${plan.couple?'both applicants combined':'your assessment'}, $)<input name="assessed" type="number" inputmode="numeric" min="0" max="20000000" placeholder="Leave blank if unknown" value="${plan.assessed?plan.assessed-1:''}"></label>
    <small>Use the taxable income on ${plan.couple?'both ATO Notices':'your ATO Notice'} of Assessment for the year ended 30 June 2026. Current salary can differ.</small>`+
    answer('ownsNow','Does any applicant own or beneficially own property anywhere in the world?')+
    answer('otherSupport','Would you combine this with a government housing loan, guarantee or another shared equity scheme?')+
    '<small>Exclude grants and stamp duty concessions.</small>'+
    answer('dwelling','What are you planning to buy?',['New home','Existing home'])
  }else if(family)extra+=parent()+answer('otherTitle','Will you have an interest in another property after settlement?')
  else extra+=answer('tenYears','Has any applicant owned property or land in Australia in the last 10 years?')
 }
 const form=`<form class="schemeForm" data-kind="${kind}">
 ${inline?'<h3>Complete your details</h3>':''}
 <p>${plan.couple?'Joint application':'Individual application'} · ${plan.homeSet?money(plan.price)+' target':'Enter your purchase figures below'}. Shared answers update the other scheme checks too.</p>
 ${areaSelect(plan.area)}
 ${!plan.homeSet||areaOnly?`${num('price','Target price',plan.homeSet?plan.price:'',1,1e8)}${num('cash','Cash savings',plan.homeSet?plan.cash:'',0,1e8)}${giftField(plan)}${costField(plan)}`:''}
 ${!areaOnly?link(capsLink(kind),'Check your postcode against the price cap'):''}
 ${extra}${submit('Update my results')}</form>`
 if(inline)return form
 const popup=show(areaOnly?'Purchase details':programs[kind].title,form)
 highlightAnswers(popup.querySelector('form'))
}
function highlightAnswers(form,focus=true){
 let first
 for(const field of form.querySelectorAll('select,input')){
  const pending=field.tagName==='SELECT'?field.value==='0':field.value===''
  field.classList.toggle('unanswered',pending)
  if(pending&&!first)first=field
 }
 if(first&&focus){
  first.focus({preventScroll:true})
  first.closest('label').scrollIntoView({block:'center'})
 }
}
function toggleScheme(button,afterSave=false){
 const panel=document.getElementById(button.getAttribute('aria-controls'))
 const opening=panel.hidden
 button.setAttribute('aria-expanded',String(opening))
 panel.hidden=!opening
 if(!opening)return
 const slot=panel.querySelector('.questions')
 if(slot){
  if(!slot.children.length)slot.innerHTML=programForm(button.dataset.kind,true)
  highlightAnswers(slot.querySelector('form'),!afterSave)
 }else button.scrollIntoView({block:'nearest'})
}
function openCalculator(){
 go('calculator')
 const form=$('#calc')
 const missing=form.elements.eligible.value?[]:[form.querySelector('[name=eligible]')]
 missing.forEach(el=>el.classList.add('unanswered'))
 const field=missing[0]||(!plan.calcSet?form.elements.income:null)
 if(!field)return
 field.classList.add('unanswered')
 field.focus({preventScroll:true})
 field.closest('fieldset,label:not(.answer)').scrollIntoView({block:'center'})

}
async function saveProgram(form){
 const answers=readFields(form)
 // Zero represents unanswered, so a genuine $0 assessment is stored as 1.
 if('assessed' in answers)answers.assessed=answers.assessed===''?0:answers.assessed+1
 const target=form.dataset.kind
 await save({...plan,...answers,homeSet:1},'calc',false)
 const card=document.getElementById('scheme-'+target)
 if(card){
  const button=card.querySelector('.openScheme')
  if(button)toggleScheme(button,true)
  card.scrollIntoView({block:'start'})
  const focusTarget=button||card
  focusTarget.focus({preventScroll:true})
 }else $('#scheme-location').scrollIntoView({block:'start'})
}
function programCard(kind){
 const info=programs[kind],r=schemeCheck(plan,kind)
 const shared=kind==='equity'
 const location=areas[plan.area][0]
 const deposit=plan.homeSet?`${money(r.minimum)} minimum deposit on ${money(plan.price)}, before costs.`:'Add your price to see the minimum deposit.'
 const limit=plan.couple||plan.singleParent?money(incomeLimit(plan)):'$103,000 individual or $165,000 single parent'
 const notes=[
  ...r.issues,
  ...r.review,
  ...(r.shortage?[`Another ${money(r.shortage)} would cover the minimum deposit plus your ${money(plan.costs)} cost allowance.`]:[])
 ]
 const need=r.missing.length>0
 const tint=r.issues.length?'muted':r.missing.length?'pending':r.status==='Potential match'?'match':'pending'
 return `<section class="schemeTile" id="scheme-${kind}" tabindex="-1">
 <button type="button" class="openScheme" data-do="toggle-scheme" data-kind="${kind}" aria-controls="panel-${kind}" aria-expanded="false">
 <em class="blue">${icon(info.symbol,22)}</em>
 <span class="schemeBlurb"><span class="schemeName">${info.title}</span>
 <span class="subtitle">${info.sub}</span></span>
 <span class="status ${tint}">${r.status}</span>${icon('ChevronRight',19)}</button>
 <div class="schemePanel" id="panel-${kind}" hidden>
 ${need?'<div class="questions"></div>':''}
 <div class="schemeFacts">
 <p>${info.description}</p>
 <div class="metrics">${lineText('Minimum deposit',r.percent+'%')}${lineText('Local price cap',r.cap?money(r.cap):'Area needed')}
 ${shared?lineText('Income limit',limit)+(plan.assessed?lineText('Assessed income',money(plan.assessed-1)):''):''}</div>
 <p>${deposit}</p>
 ${r.cap?`<small>${location} · ${link(capsLink(kind),'Verify postcode')}</small>`:''}
 ${shared&&plan.dwelling&&plan.homeSet&&!r.issues.length?`<p>At your price, the maximum government share would be ${money(plan.price*(plan.dwelling===1?.4:.3))}. The approved amount may be lower.</p>`:''}
 ${notes.map(n=>`<p class="warn">${n}</p>`).join('')}
 <div class="schemeEnd">${need?'':btn('scheme-'+kind,'Review answers'+icon('ArrowRight',16),'outline wide')}
 <details><summary>Conditions and official guidance</summary>
 <p>${shared?'Places are limited. Income and property rules, continuing reviews and equity buyback obligations apply. You cannot combine Help to Buy with the deposit guarantee.':'Your lender checks the purchase price and valuation, genuine savings and eligibility for a principal-and-interest owner-occupier loan. Confirm ongoing occupancy and loan term rules.'}</p>
 ${link(info.url,'Read the government guide')}</details>
 ${btn('broker','Speak to a mortgage broker '+icon('ArrowRight',16),'text')}</div>
 </div></div></section>`
}
function lineText(label,value){return `<div class="row line"><span>${label}</span><b>${value}</b></div>`}
function fhssSummary(){
 const answers=plan.couple?[plan.eligible,plan.eligible2]:[plan.eligible]
 const someYes=answers.includes(1)
 const missing=answers.includes(0)||!plan.calcSet
 const status=missing?'More details needed':someYes?(answers.includes(2)?'One potential match':'Potential match'):'Check eligibility'
 return `<section class="fhssLead" ${missing?'data-do="calculator"':''}>
 <div><div class="row"><span class="eyebrow">Tax savings</span><span class="status ${!missing&&someYes?'match':'pending'}">${status}</span></div>
 <h2>First Home Super Saver ${hintButton('fhss')}</h2>
 ${rangeTile()}
 </div>
 <div class="fhssAction"><h2>${icon('PiggyBank',24)}Your next step</h2>
 <p>An adviser can check your contribution limits, release timing and whether FHSS suits your circumstances.</p>
 ${btn('adviser','Speak to a financial adviser '+icon('ArrowRight',16),'primary wide')}
 <p>${missing?'Confirm eligibility '+(plan.couple?'for both buyers in one question.':'for your purchase.')+' Review income and concessional contributions.':'Compare contributions for your target purchase year.'}</p>
 ${btn('calculator',missing?'Check FHSS eligibility':'Adjust FHSS estimate','outline wide')}
</div></section>`
}
function calc(){
 const kinds=['guarantee','equity']
 if(!plan.couple&&plan.singleParent!==3)kinds.push('family')
 const priority=k=>{const r=schemeCheck(plan,k);return r.issues.length?2:r.missing.length?1:0}
 kinds.sort((a,b)=>priority(a)-priority(b))
 return title('Government assistance')+`
 <p class="intro">Here’s what you could qualify for based on your plan. Confirm eligibility with the ATO or a participating lender.</p>
 ${fhssSummary()}
 <div id="scheme-location" tabindex="-1" class="locationBar"><div><h2>Help with buying</h2><p>${plan.area?areas[plan.area][0]:'Choose your purchase area'} · ${plan.homeSet?money(plan.price)+' target':'Price needed'}</p></div>${btn('scheme-location',icon('Pencil',16)+(plan.area?'Edit location':'Add location'),'outline')}</div>
 <p>Speak to a mortgage broker to see which schemes you could use. Help to Buy and the deposit guarantee are alternatives.</p>
 <div class="schemeGrid">${kinds.map(programCard).join('')}</div>
 ${!plan.couple&&plan.singleParent===3?btn('scheme-family','Review single parent or guardian status','quiet back'):''}
 <p>Figures use the 2026–27 federal scheme rules. State grants and transfer duty concessions have separate criteria. ${link('https://moneysmart.gov.au/saving/ways-to-buy-a-home-sooner','Explore state support')}</p>`
}
