let workspace={},reviewFilter='All',clientsFilter='All'
let referralCode=new URLSearchParams(location.search).get('ref')||''
function clearReferral(){
 if(referralCode)history.replaceState(null,'',location.pathname)
 referralCode=''
 workspace.invitation=null
}
function portrait(name,p){
 return p.photo?`<img class="portrait" alt="" src="${esc(p.photo)}">`:`<span class="portrait">${esc(name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase())}</span>`
}
function profileExtras(p){
 return `<div class="photoField"><div class="photoPreview">${portrait(user?.name||'You',p)}</div>
 <div><label>Profile photo (optional)<input type="file" class="upload" accept="image/jpeg,image/png,image/webp"></label>
 <small>JPEG, PNG or WebP · maximum 8 MB</small>${btn('remove-photo','Remove photo','quiet')}</div>
 <input type="hidden" name="photo" value="${esc(p.photo||'')}"></div>
 <label>About you (optional)<textarea rows="4" maxlength="500" name="bio" placeholder="Who do you help and how do you work with first home buyers?">${esc(p.bio||'')}</textarea></label><small>Up to 500 characters. Leave out private client details.</small>`
}
function displayPhoto(form,data){
 form.elements.photo.value=data
 form.querySelector('.photoPreview').innerHTML=portrait(form.elements.name.value||'You',{photo:data})
}
document.addEventListener('change',async e=>{
 const el=e.target
 if(!el.matches('.upload')||!el.files[0])return
 const f=el.form,file=el.files[0]
 const submit=f.querySelector('.primary')
 submit.disabled=true
 let bitmap
 try{
  if(file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
  bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=320
  const side=Math.min(bitmap.width,bitmap.height),ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,320,320)
  ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,320,320)
  if(el.files[0]===file)displayPhoto(f,canvas.toDataURL('image/jpeg',.8))
 }catch{
  el.value=''
  problem('Check your photo','Choose a readable JPEG, PNG or WebP photo up to 8 MB.',el)
 }finally{bitmap?.close();submit.disabled=false}
})
function inviteInfo(consent=false){
 const pro=workspace.invitation
 if(!pro)return ''
 const p=JSON.parse(pro.profile)
 return `<div class="invitation"><div class="identity">${portrait(pro.name,p)}<div><small>Invited by</small><b>${esc(pro.name)}</b><small>${p.type} · ${esc(p.firm)}</small></div></div>
 ${consent?`<p>When you sign up, ${esc(pro.name)} will join My Team automatically. You can remove them at any time.</p>`:''}
 <p>Sharing is optional. If you agree, ${esc(pro.name)} can see your name, email, deposit percentage, estimated months to goal, stage and milestones for budgeting, FHSS and meetings. They can email you about next steps.</p>
 <small>Your income, dollar amounts, expenses and calculator answers stay private. Stop sharing anytime in Account.</small>
 ${consent?'<label class="consent"><input name="consent" type="checkbox">I agree to share this progress and be contacted by this professional.</label><small>Leave unchecked to keep this connection private. They won’t see your account or contact details.</small>':''}</div>`
}
function referralStart(){
 if(!referralCode||user&&user.role!=='buyer')return
 if(!workspace.invitation){
  clearReferral()
  show('Invitation unavailable','<p>This referral link is inactive. You can continue privately.</p>'+btn('close','Continue','primary wide'))
 }else if(!user){
  auth('buyer')
 }else if(workspace.sharing){
  show('Your sharing settings',sharingPanel()+btn('close','Done','primary wide'))
  clearReferral()
 }else{
  show('Share your progress?',inviteInfo()+btn('grant','Agree to share and be contacted','primary wide')+btn('private','Continue privately','text back'))
 }
}
function sharingPanel(){
 const sh=workspace.sharing
 if(!sh)return '<section class="sharePanel"><h2>Progress sharing</h2><p>Your progress is private. Use an approved professional’s referral link to connect.</p></section>'
 return `<section class="sharePanel"><h2>Progress sharing</h2><p>${sh.status==='approved'?'Sharing with':'Sharing paused pending approval for'} <b>${esc(sh.name)}</b> since ${new Date(sh.consented).toLocaleDateString('en-AU')}.</p>
 <p>While approved, they can see your name, email, deposit percentage, estimated months to goal, stage and milestones, and contact you about your progress.</p>
 ${workspace.requests?.some(r=>r.partner===sh.partner&&r.state==='accepted')?'<small>Stopping progress sharing keeps this professional on My Team. Removing them from My Team also stops sharing.</small>':''}
 ${btn('revoke','Stop sharing','outline')}</section>`
}
function metrics(entries){
 return `<div class="dashStats">${entries.map(([k,n,label])=>`<section><em class="blue">${icon(k)}</em><div><b>${n}</b><small>${label}</small></div></section>`).join('')}</div>`
}
function deskHeader(){
 const admin=user.role==='admin'
 document.body.classList.remove('onboarding')
 $('header').innerHTML=`<div class="wrap row">${brandButton('account')}<span class="tag">${admin?'Administrator':'Professional'}</span>${btn('logout','Sign out','outline')}</div>`
 main.innerHTML=`<div class="desk">${admin?adminDesk():professionalDesk()}</div>`
}
function adminDesk(){
 const {stats}=workspace
 const count=s=>people.filter(u=>u.status===s).length
 const list=people.filter(u=>reviewFilter==='All'||u.status===reviewFilter).sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending'))
 return title('Admin dashboard',btn('refresh','Refresh','outline'))+
 metrics([['Users',stats.buyers,'Home buyers'],['House',stats.onboarded,'Plans set up'],['Wallet',stats.budgets,'Budgets completed'],['Handshake',stats.shared,'Sharing progress']])+
 `<section class="deskIntro"><div class="eyebrow">Professional directory</div><h2>Partner approvals</h2>
 <p>${people.length} total · ${count('pending')} awaiting review · ${count('approved')} approved · ${count('declined')} declined</p>
 <p>${people.filter(u=>JSON.parse(u.profile).type===types[0]).length} financial advisers · ${people.filter(u=>JSON.parse(u.profile).type===types[1]).length} mortgage brokers</p>
 <small>Verify identity, registration, business contacts and meeting link before publishing. Declining or removing a listing ends its referral connections.</small>
 <div class="actions">${['All','pending','approved','declined'].map(v=>btn('reviews-'+v,v==='All'?'All':v[0].toUpperCase()+v.slice(1),v===reviewFilter?'primary':'outline')).join('')}</div></section>
 <div class="grid">${list.map(u=>listing(u,true)).join('')||'<p>No applications in this view.</p>'}</div>`
}
function clientAction(c,broker){
 const met=c.milestones.includes(broker?'metBroker':'metAdviser')
 if(c.percent===null)return 'Waiting for a deposit target'
 if(met)return c.near?'Check whether a follow-up would help':'Meeting recorded'
 if(broker)return c.near?'Offer a borrowing and pre-approval review':'Monitor deposit progress'
 if(c.milestones.includes('determination'))return 'Offer a release timing review'
 return c.near?'Review cash flow and purchase timing':'Offer an FHSS planning conversation'
}
const keyLabels={budgetSet:'Budget completed',metAdviser:'Met adviser',metBroker:'Met broker',contributed:'FHSS contribution',determination:'FHSS determination'}
function clientRow(c,broker){
 return `<article class="client"><div><h3>${esc(c.name)}</h3><small>${esc(c.email)}</small>
 <span class="status ${c.near?'match':'muted'}">${c.stage}</span></div>
 <div><b>${c.percent===null?'Awaiting plan':c.percent+'% funded'}</b><div class="track"><i style="width:${c.percent||0}%"></i></div>
 <small>${c.months===null?'No timeline yet':c.months===0?'Goal reached':c.months+(c.months===1?' month':' months')+' to goal'}</small></div>
 <div><b>${clientAction(c,broker)}</b><small>${c.milestones.map(k=>keyLabels[k]).join(' · ')||'No additional milestones yet'}</small></div>
 <a class="outline" href="mailto:${encodeURIComponent(c.email)}">${icon('Mail',16)} Email</a></article>`
}
function rosterRows(list,broker){
 return list.map(c=>clientRow(c,broker)).join('')||'<p>No clients in this view yet.</p>'
}
function professionalDesk(){
 const p=JSON.parse(user.profile),approved=user.status==='approved',broker=p.type==='Mortgage broker'
 const clients=workspace.clients||[]
 const near=clients.filter(c=>c.near)
 const list=(clientsFilter==='All'?clients:near).slice().sort((a,b)=>Number(b.near)-Number(a.near)||(b.percent||0)-(a.percent||0))
 const profile=`<section class="manage"><div class="identity">${portrait(user.name,p)}<div><h2>${esc(user.name)}</h2><small>${p.type} · ${esc(p.firm)}</small><b>Listing · ${user.status}</b></div></div>
 <details ${approved?'':'open'}><summary>Edit professional profile</summary>
 <p>Resubmitting pauses your listing and dashboard access until approval. Changing your name, firm, licence or profession ends existing connections and resets your link.</p>
 <form id="profile">${input('name','Full name','text',user.name)}${proFields(p)}${submit('Resubmit for review')}</form></details></section>`
 const header=title('Professional dashboard',btn('refresh','Refresh','outline'))
 if(!approved)return header+`<section class="deskIntro"><h2>${user.status==='pending'?'Application under review':'Listing inactive'}</h2><p>Your referral link and client dashboard become available after admin approval.</p></section>`+profile
 return header+metrics([['Users',clients.length,'Sharing clients'],['Target',near.length,'Near or at goal'],['Wallet',clients.filter(c=>c.milestones.includes('budgetSet')).length,'Budget completed'],['Handshake',clients.filter(c=>c.milestones.includes(broker?'metBroker':'metAdviser')).length,'Meeting recorded']])+
 `${inbox()}<section class="deskIntro"><h2>Your referral link</h2><p>Buyers choose whether to share progress and receive your follow-up. Only those who agree appear below.</p>
 <div class="copyRow"><input readonly id="refLink" aria-label="Referral link" value="${esc(location.origin)}/?ref=${workspace.code}">${btn('copyLink','Copy link')}</div>
 ${['127.0.0.1','localhost'].includes(location.hostname)?'<small>Local preview · this link only works on this computer.</small>':''}</section>
 <section class="roster"><h2>Referred clients</h2><p>Near goal means at least 90% funded or six months or less to go. Progress and meetings are self-reported. Refreshed every 30 seconds.</p>
 <div class="actions">${['All','Near goal'].map((v,i)=>btn('clients'+i,v,clientsFilter===v?'primary':'outline')).join('')}</div>
 <div class="clientRows">${rosterRows(list,broker)}</div></section>${profile}`
}
async function deskAction(a){
 if(a==='copyLink'){
  try{await navigator.clipboard.writeText($('#refLink').value);notice('Referral link copied')}
  catch{$('#refLink').select();notice('Link selected. Use Copy to copy it.')}
 }else if(a==='remove-photo'){
  const f=$('.photoField').closest('form')
  f.querySelector('.upload').value=''
  displayPhoto(f,'')
 }else if(a==='refresh'){
  await api('state');restore();render()
 }else if(a.startsWith('reviews-')){
  reviewFilter=a.slice(8);render()
 }else if(a.startsWith('clients')){
  clientsFilter=a==='clients0'?'All':'Near goal';refreshRoster()
  for(const button of document.querySelectorAll('.roster button'))button.className=button.dataset.do===a?'primary':'outline'
 }else if(a==='grant'||a==='revoke'||a==='private'){
  if(a==='grant')await api('share',{ref:referralCode,partnerId:workspace.invitation.id,consent:true})
  if(a==='revoke')await api('revoke')
  clearReferral();dialog.close();render()
  notice(a==='grant'?'Progress sharing enabled':'Your progress is private')
 }else return false
 return true
}

// Replace only the roster and counts so a profile edit in progress is preserved.
function refreshRoster(){
 const preview=document.createElement('template')
 preview.innerHTML=professionalDesk()
 for(const selector of ['.clientRows','.dashStats','.inbox']){
  const old=$(selector),updated=preview.content.querySelector(selector)
  if(old&&updated)old.replaceWith(updated)
 }
}
let checkingRoster=false
async function syncClients(){
 if(checkingRoster||document.hidden||!$('.clientRows')||user?.role!=='professional')return
 const session=user
 checkingRoster=true
 try{
  const r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
  if(!r.ok)throw Error()
  const current=await r.json()
  if(session!==user)return
  if(current.user?.id!==session.id||current.user.status!=='approved'){
   location.reload()
   return
  }
  if(JSON.stringify(workspace.requests)!==JSON.stringify(current.requests)||JSON.stringify(workspace.clients)!==JSON.stringify(current.clients)){
   if(current.requests.some(r=>r.state==='pending'&&!workspace.requests?.some(old=>old.id===r.id)))notice('New team request')
   workspace.requests=current.requests
   workspace.clients=current.clients
   refreshRoster()
  }
 }catch{
  if(user===session&&$('.clientRows')){
   workspace.clients=null
   refreshRoster()
   $('.clientRows').innerHTML='<p>Could not refresh your client list. Check your connection and select Refresh.</p>'
  }
 }finally{checkingRoster=false}
}
setInterval(syncClients,30000)
document.addEventListener('visibilitychange',syncClients)
