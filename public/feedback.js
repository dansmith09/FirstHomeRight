// Preserve the form, including when the error is inside another dialog.
function problem(title,message,field=null,retry=false){
 if(document.querySelector('dialog[open] .problem'))return
 const popup=show(title,`<div class="problem"><em class="sand">${icon('Info',25)}</em><p>${esc(message)}</p></div>
 ${btn(retry?'retry-load':'close',retry?'Try again':field?'Review field':'Got it','primary wide')}`)
 popup.setAttribute('role','alertdialog')
 const body=popup.querySelector('.problem p')
 body.id=popup.getAttribute('aria-labelledby')+'-description'
 popup.setAttribute('aria-describedby',body.id)
 popup.querySelector('.primary').focus()
 popup.addEventListener('close',()=>{
  popup.removeAttribute('role')
  popup.removeAttribute('aria-describedby')
  if(!field?.isConnected)return
  field.closest('details')?.setAttribute('open','')
  field.focus({preventScroll:true})
  field.scrollIntoView({block:'center'})
 },{once:true})
}
function fail(e){
 const network=e instanceof TypeError||e instanceof SyntaxError
 problem(network?'Connection interrupted':'Unable to complete that request',
  network?'Check your connection and try again. Your entries are still here.':e.message||'Please check your details and try again.')
}
function validationText(field){
 const v=field.validity
 const name=field.getAttribute('aria-label')||field.labels?.[0]?.firstChild?.textContent.trim()||field.name
 if(field.name==='eligible')return 'Please choose Yes or No for the FHSS eligibility question.'
 if(field.type==='radio')return 'Select Yes or No for the HECS / HELP question for '+(field.name==='hecs2'?'your partner.':'yourself.')
 if(v.badInput)return 'Enter a valid number for “'+name+'”.'
 if(v.valueMissing)return 'Please complete “'+name+'” to continue.'
 if(v.typeMismatch)return field.type==='email'?'Enter a valid email address, such as alex@example.com.':'Enter a full web address beginning with https://.'
 if(v.tooShort)return 'Use at least '+field.minLength+' characters for “'+name+'”.'
 if(v.rangeUnderflow)return '“'+name+'” must be at least '+Number(field.min).toLocaleString('en-AU')+'.'
 if(v.rangeOverflow)return '“'+name+'” must be at most '+Number(field.max).toLocaleString('en-AU')+'.'
 if(v.stepMismatch)return field.step==='0.01'?'Use up to two decimal places for “'+name+'”.':'Use a whole number for “'+name+'”.'
 return 'Check “'+name+'” and try again.'
}
// A single submission can fire one invalid event per field.
document.addEventListener('invalid',event=>{
 event.preventDefault()
 const field=event.target
 field.setAttribute('aria-invalid','true')
 problem('Check your details',validationText(field),field)
},true)
