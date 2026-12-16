const homeArt=[['home','Family house'],['apartments','City apartment'],['terraces','Terrace homes'],['cabin','Country cabin']]
const scenery=[['garden','Garden'],['city','City'],['beach','Beach'],['mountain','Mountains'],['harbour','Harbour']]
function sceneLayers(art,setting){
 const building=homeArt[art][0],place=scenery[setting][0]
 return setting?`url('/${place}-front.svg'),url('/${building}-building.svg'),url('/${place}-view.svg')`:`url('/${building}.svg')`
}
function artPicker(){
 const group=(title,options,key)=>`<fieldset class="sceneChoices"><legend>${title}</legend><div class="artGrid">${options.map(([file,label],i)=>
  `<button type="button" data-do="${key}-${i}" aria-pressed="false"><img src="/${file}.svg" alt=""><span>${label}</span></button>`).join('')}</div></fieldset>`
 const picker=show('Choose your home image',`<div class="scenePreview" role="img"></div>
 ${group('Home style',homeArt,'art')}
 ${group('Background',scenery.map(([file,label])=>[file+'-view',label]),'setting')}
 ${btn('save-art','Save image','primary wide')}`)
 picker.classList.add('scenePicker')
 picker.addEventListener('close',()=>picker.classList.remove('scenePicker'),{once:true})
 picker.dataset.art=plan.art
 picker.dataset.setting=plan.setting
 updateScene(picker)
}
function updateScene(picker){
 const {art,setting}=picker.dataset
 const preview=picker.querySelector('.scenePreview')
 preview.style.backgroundImage=sceneLayers(+art,+setting)
 preview.setAttribute('aria-label',homeArt[art][1]+' · '+scenery[setting][1])
 for(const button of picker.querySelectorAll('.artGrid button')){
  const [key,index]=button.dataset.do.split('-')
  button.setAttribute('aria-pressed',String(index===picker.dataset[key]))
 }
}
function teamButton(person){
 const req=workspace.requests?.find(r=>r.partner===person.id)
 if(!req)return btn('invite-'+person.id,'Add to my team','primary wide')
 const [label,action]=({pending:['Request sent','Cancel request'],accepted:['On my team','Remove from team'],declined:['Request declined','Dismiss']})[req.state]
 const sharing=workspace.sharing?.partner===person.id&&req.state==='accepted'
 return `${sharing?'<small>Progress sharing is on. Removing this professional will also stop sharing.</small>':''}<div class="teamState"><b>${label}</b>${btn('unlink-'+req.id,action,'quiet')}</div>`
}
function invitePartner(id){
 if(!user)return show('Sign in to add a professional',`<p>Sign in as a buyer, then choose a professional in My Team to review what you want to share.</p>${btn('login','Sign in','primary wide')}${btn('buyer','Create a buyer account','text back')}`)
 const person=people.find(p=>p.id===id)
 const p=JSON.parse(person.profile)
 show('Share my details and contact information',`<form id="teamRequest" data-id="${id}">
 <div class="identity">${portrait(person.name,p)}<div><b>${esc(person.name)}</b><small>${p.type} · ${esc(p.firm)}</small></div></div>
 <p>Your request goes to this professional’s dashboard. It doesn’t grant access to your savings or plan.</p>
 ${input('name','Your name','text',user.name)}${input('email','Contact email','email',user.email)}
 <label>Phone (optional)<input name="phone" type="tel" maxlength="25"></label>
 <label>What would you like help with? (optional)<textarea name="message" rows="3" maxlength="500" placeholder="I’d like to discuss my next steps."></textarea></label>
 <label class="consent"><input type="checkbox" name="permission" required>I agree to share these details with ${esc(person.name)} so they can contact me.</label>
 ${submit('Send request')}</form>`)
}
async function sendTeamRequest(f,b){
 const person=people.find(p=>p.id===Number(f.dataset.id))
 await api('team-request',{...b,partner:person.id,partnerName:person.name,partnerFirm:JSON.parse(person.profile).firm,permission:b.permission==='on'})
 dialog.close();render();notice('Request sent to '+person.name)
}
function inbox(){
 const requests=workspace.requests||[]
 const pending=requests.filter(r=>r.state==='pending')
 const accepted=requests.filter(r=>r.state==='accepted')
 function row(r){
  const c=JSON.parse(r.contact)
  return `<article class="requestRow"><div class="row"><b>${esc(c.name)}</b><small>${new Date(r.sent).toLocaleDateString('en-AU')}</small></div>
   <a href="mailto:${encodeURIComponent(c.email)}">${esc(c.email)}</a>
   ${c.phone?`<a href="tel:${c.phone.replace(/[^+0-9]/g,'')}">${esc(c.phone)}</a>`:''}
   ${c.message?`<p>${esc(c.message)}</p>`:''}
   ${r.state==='pending'?`<div class="actions">${btn('accept-'+r.id,'Accept request')}${btn('reject-'+r.id,'Decline','outline')}</div>`:''}</article>`
 }
 return `<section class="inbox"><h2>${icon('Mail')} Team requests <span class="status ${pending.length?'pending':''}">${pending.length} pending</span></h2>
 <p>Buyers have agreed to be contacted using the details below. Progress sharing is separate.</p>
 ${pending.map(row).join('')||'<small>No new requests.</small>'}
 ${accepted.length?`<details><summary>Accepted connections (${accepted.length})</summary>${accepted.map(row).join('')}</details>`:''}</section>`
}
async function teamAction(a){
 const [action,n]=a.split('-'),id=Number(n)
 if(a==='art')return artPicker()
 if(action==='art'||action==='setting'){
  dialog.dataset[action]=id
  updateScene(dialog)
  return
 }
 if(a==='save-art'){
  const art=Number(dialog.dataset.art),setting=Number(dialog.dataset.setting)
  if(user?.role==='buyer')await save({...plan,art,setting})
  else{Object.assign(plan,{art,setting});dialog.close();render()}
  return
 }
 if(action==='invite')return invitePartner(id)
 if(action==='unlink'){
  await api('team-remove',{id})
  render();notice('Connection removed')
  return
 }
 await api('team-reply',{id,state:action==='accept'?'accepted':'declined'})
 refreshRoster();notice(action==='accept'?'Request accepted':'Request declined')
}
