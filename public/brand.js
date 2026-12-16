const choices=[['check','A   ·   Home check'],['door','B   ·   Open door'],['sunrise','C   ·   First light']]
document.querySelector('#options').innerHTML=choices.map(([key,label],i)=>`<section>
<div class="lockup"><h2>${label}</h2><img class="logo" src="${key}-logo.svg" alt="${label} FirstHomeRight logo"></div>
<div class="tab"><img width="16" height="16" src="${key}-favicon.svg" alt="">FirstHomeRight</div>
<div><button type="button" data-choice="${key}" aria-pressed="${i===0}">${i===0?'Previewing':'Preview'}</button>
<small><a href="${key}-logo.svg" download>Logo</a><a href="${key}-favicon.svg" download>Favicon</a></small></div>
</section>`).join('')
for(const button of document.querySelectorAll('button'))button.onclick=()=>{
 document.querySelector('link[rel=icon]').href=button.dataset.choice+'-favicon.svg'
 for(const b of document.querySelectorAll('button')){
  b.setAttribute('aria-pressed',String(b===button))
  b.textContent=b===button?'Previewing':'Preview'
 }
}
