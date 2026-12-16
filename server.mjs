import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {createInterface} from 'node:readline/promises'
const dir=process.env.DATA_DIR||'data'
mkdirSync(dir,{recursive:true,mode:0o700})
const db=new DatabaseSync(dir+'/nest.db')
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,pass TEXT,role TEXT,name TEXT,profile TEXT,status TEXT,plan TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expiry INTEGER);
CREATE TABLE IF NOT EXISTS partners(uid INTEGER PRIMARY KEY,code TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS referrals(buyer INTEGER PRIMARY KEY,partner INTEGER NOT NULL,consented INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS team_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT,buyer INTEGER NOT NULL,partner INTEGER NOT NULL,
 contact TEXT,state TEXT NOT NULL,sent INTEGER NOT NULL,UNIQUE(buyer,partner));
CREATE TABLE IF NOT EXISTS team_badges(buyer INTEGER,profession TEXT,PRIMARY KEY(buyer,profession));
INSERT OR IGNORE INTO team_badges
 SELECT buyer,json_extract(profile,'$.type') FROM team_requests JOIN users ON partner=users.id WHERE state='accepted';
CREATE TRIGGER IF NOT EXISTS earn_team_badge AFTER UPDATE OF state ON team_requests
 WHEN NEW.state='accepted' BEGIN
 INSERT OR IGNORE INTO team_badges VALUES(NEW.buyer,(SELECT json_extract(profile,'$.type') FROM users WHERE id=NEW.partner));
 END;
CREATE TRIGGER IF NOT EXISTS referral_team_badge AFTER INSERT ON team_requests
 WHEN NEW.state='accepted' BEGIN
 INSERT OR IGNORE INTO team_badges VALUES(NEW.buyer,(SELECT json_extract(profile,'$.type') FROM users WHERE id=NEW.partner));
 END;
CREATE TRIGGER IF NOT EXISTS stop_team_sharing AFTER DELETE ON team_requests
 WHEN OLD.state='accepted' BEGIN
 DELETE FROM referrals WHERE buyer=OLD.buyer AND partner=OLD.partner;
 END;
CREATE INDEX IF NOT EXISTS team_inbox ON team_requests(partner,state);
CREATE INDEX IF NOT EXISTS referred_by ON referrals(partner)`)
const sql=q=>db.prepare(q), token=()=>randomBytes(32).toString('hex'),hash=s=>createHash('sha256').update(s).digest('hex')
const derive=async(p,s)=> (await promisify(scrypt)(p,s,64,{N:32768,maxmem:67108864})).toString('hex')
const password=async p=>{let s=token();return s+':'+await derive(p,s)}
const check=(ok,msg='Invalid request')=>{if(!ok)throw new Error(msg)}
function credentials(b){
 check(typeof b.email==='string'&&/^\S+@[^\s@]+\.\w+$/.test(b.email)&&b.email.length<=200,'Enter a valid email')
 check(typeof b.password==='string'&&b.password.length>=12&&b.password.length<=200,'Use 12–200 characters for your password')
 return b.email.toLowerCase()
}
if(process.argv[2]==='admin'){
 const rl=createInterface({input:process.stdin,output:process.stdout})
 const email=(await rl.question('Admin email: ')).trim().toLowerCase()
 const p=token().slice(0,24)
 credentials({email,password:p})
 check(!sql("SELECT id FROM users WHERE role='admin' OR email=?").get(email),'Admin or email already exists')
 sql("INSERT INTO users(email,pass,role,name) VALUES(?,?,'admin','Admin')").run(email,await password(p))
 console.log('Save this generated password in your password manager:',p)
 rl.close()
 process.exit()
}
import model from './public/model.js'
function partnerCode(id){
 const found=sql('SELECT code FROM partners WHERE uid=?').get(id)
 if(found)return found.code
 const code=token().slice(0,32)
 sql('INSERT INTO partners VALUES(?,?)').run(id,code)
 return code
}
function referrer(code){
 if(typeof code!=='string'||!/^[0-9a-f]{32}$/.test(code))return null
 return sql("SELECT id,name,profile FROM users JOIN partners ON uid=id WHERE code=? AND role='professional' AND status='approved'").get(code)||null
}
function allowSharing(id,b){
 check(b.consent===true,'Please confirm that you want to share your progress.')
 const partner=referrer(b.ref)
 check(partner&&partner.id===b.partnerId,'This referral is unavailable. You can continue privately.')
 check(sql('INSERT OR IGNORE INTO referrals VALUES(?,?,?)').run(id,partner.id,Date.now()).changes,'Stop existing sharing in Account before connecting another professional.')
}
function progress({name,email,plan}){
 const p=JSON.parse(plan||'{}')
 const started=!!p.homeSet
 const {goal,gap,months}=started?model.estimate(p):{}
 const percent=started?Math.min(100,Math.floor((goal-gap)*100/goal)):null
 const near=started&&(months<=6||percent>=90)
 const stage=!started?'Getting started':!gap?'Deposit goal reached':near?'Approaching goal':p.budgetSet?'Budget mapped':'Saving for deposit'
 return {name,email,stage,percent,months:Number.isFinite(months)?months:null,near,
  milestones:['budgetSet','metAdviser','contributed','determination','metBroker'].filter(k=>p[k]===1)}
}
function dashboard(u){
 if(u?.role==='admin'){
  const stats=sql(`SELECT count(*) AS buyers,
    count(CASE WHEN json_extract(plan,'$.onboarded')=1 THEN 1 END) AS onboarded,
    count(CASE WHEN json_extract(plan,'$.budgetSet')=1 THEN 1 END) AS budgets
    FROM users WHERE role='buyer'`).get()
  stats.shared=sql("SELECT count(*) AS n FROM referrals JOIN users ON id=partner WHERE status='approved'").get().n
  return {stats}
 }
 if(u?.role==='professional'&&u.status==='approved'){
  const clients=sql("SELECT name,email,plan FROM users JOIN referrals ON buyer=id WHERE partner=? AND role='buyer' ORDER BY consented DESC").all(u.id).map(progress)
  const requests=sql("SELECT id,state,sent,contact FROM team_requests WHERE partner=? AND contact IS NOT NULL AND state IN ('pending','accepted') ORDER BY state DESC,sent DESC").all(u.id)
  return {code:partnerCode(u.id),clients,requests}
 }
 if(u?.role==='buyer'){
  const requests=sql("SELECT id,partner,state,sent FROM team_requests WHERE buyer=?").all(u.id)
  const badges=sql('SELECT profession FROM team_badges WHERE buyer=?').all(u.id).map(row=>row.profession)
  return {badges,requests,sharing:sql('SELECT partner,name,status,consented FROM referrals JOIN users ON partner=id WHERE buyer=?').get(u.id)||null}
 }
 return {}
}
const attempts=new Map()
const secure=process.env.HTTPS==='1'
const cookie=(v,t)=>'nest='+v+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+t+(secure?'; Secure':'')
const clean=(b,k)=>{check(typeof b[k]==='string'&&b[k].trim()&&b[k].length<=150,'Check '+k);return b[k].trim()}
function profile(b){
 const {type,phone,link}=b
 check(['Financial adviser','Mortgage broker'].includes(type)&&/^\+?[\d ()-]{8,25}$/.test(phone),'Check professional type and phone')
 check(typeof link==='string'&&link.length<500&&/^https:\/\//i.test(link)&&URL.canParse(link)&&!new URL(link).username,'Provide an HTTPS meeting link')
 const {bio='',photo=''}=b
 check(typeof bio==='string'&&bio.length<=500,'Keep the introduction under 500 characters.')
 check(typeof photo==='string'&&photo.length<=110000&&(!photo||/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(photo)),'Choose a smaller JPEG, PNG or WebP photo.')
 return JSON.stringify({type,phone,link,bio:bio.trim(),photo,firm:clean(b,'firm'),licence:clean(b,'licence')})
}
import household from './public/household.js'
const limits={...Object.fromEntries(Object.entries(household.extraLimits).map(([k,v])=>[k,[['rate','years','purchaseYears'].includes(k)?1:0,v]])),homeSet:[0,1],calcSet:[0,1],price:[1,1e8],percent:[1,100],cash:[0,1e8],monthly:[0,1e6],costs:[0,1e7],income:[0,1e7],other:[0,1e7],sacrifice:[0,15000],prior:[0,50000],current:[0,15000],eligible:[0,2]}
async function api(req,res){
 check(req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host))
 let raw=''
 req.setEncoding('utf8')
 for await(const part of req){raw+=part;check(raw.length<=135000)}
 const b=JSON.parse(raw),action=req.url.slice(5)
 const sid=hash(req.headers.cookie?.match(/(?:^|; )nest=(\w+)/)?.[1]||'')
 let u=sql('SELECT users.* FROM users JOIN sessions ON users.id=uid WHERE token=? AND expiry>?').get(sid,Date.now())
 if(['login','register'].includes(action)){
  const ip=req.socket.remoteAddress,now=Date.now()
  let recent=(attempts.get(ip)||[]).filter(t=>now-t<60000)
  check(recent.length<20,'Too many attempts. Wait a minute.')
  attempts.set(ip,[...recent,now])
  const email=credentials(b)
  if(action==='register'){
   check(['buyer','professional'].includes(b.role))
   const pro=b.role==='professional'
   const pass=await password(b.password)
   db.exec('BEGIN IMMEDIATE')
   try{
    const created=sql('INSERT OR IGNORE INTO users(email,pass,role,name,profile,status) VALUES(?,?,?,?,?,?)').run(email,pass,b.role,clean(b,'name'),pro?profile(b):null,pro?'pending':null)
    check(created.changes,'Email unavailable. Try signing in.')
    if(!pro){
     const partner=referrer(b.ref)
     if(b.consent===true)allowSharing(created.lastInsertRowid,b)
     // A referral adds a buyer-side team member. Only the consented roster exposes the buyer.
     if(partner&&partner.id===b.partnerId){
      sql("INSERT INTO team_requests(buyer,partner,contact,state,sent) VALUES(?,?,NULL,'accepted',?)").run(created.lastInsertRowid,partner.id,now)
     }
    }
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');throw e}
  }
  u=sql('SELECT * FROM users WHERE email=?').get(email)
  const [salt,key]=(u?.pass||'dummy:').split(':')
  const actual=await derive(b.password,salt)
  check(key&&timingSafeEqual(Buffer.from(key),Buffer.from(actual)),'Check your email and password.')
  const id=token()
  sql('DELETE FROM sessions WHERE expiry<=? OR token=?').run(now,sid)
  sql('INSERT INTO sessions VALUES(?,?,?)').run(hash(id),u.id,now+604800000)
  res.setHeader('Set-Cookie',cookie(id,604800))
 }else if(action==='logout'){
  sql('DELETE FROM sessions WHERE token=?').run(sid)
  res.setHeader('Set-Cookie',cookie('',0));u=null
 }else if(action==='save'){
  check(u?.role==='buyer','Sign in as a buyer.')
  let plan={}
  for(const [k,v] of Object.entries(household.defaults)) b[k]??=JSON.parse(u.plan||"{}")[k]??v
  for(let [k,[min,max]] of Object.entries(limits)){check(Number.isInteger(b[k])&&b[k]>=min&&b[k]<=max);plan[k]=b[k]}
  for(const years of [plan.annualBuyer,plan.annualPartner]){
   check(years.toString(2).split('1').length<=4,'At most three full $15,000 years can count towards one $50,000 lifetime limit.')
   check(household.annualYears.every((start,i)=>!(years&(1<<i))||start<=household.australianFY()),'Only record contributions in a financial year that has started.')
  }
  const previous=JSON.parse(u.plan||'{}')
  const checked=b.confirmPosition===true||(!previous.onboarded&&plan.onboarded)
  plan.checkedAt=checked?Date.now():previous.checkedAt||0
  u.plan=JSON.stringify(plan)
  sql('UPDATE users SET plan=? WHERE id=?').run(u.plan,u.id)
 }else if(action==='team-request'){
  check(u?.role==='buyer'&&b.permission===true,'Confirm permission to share these contact details.')
  const partner=sql("SELECT * FROM users WHERE id=? AND role='professional' AND status='approved'").get(b.partner)
  check(partner&&partner.name===b.partnerName&&JSON.parse(partner.profile).firm===b.partnerFirm,'The listing has changed. Refresh My Team and try again.')
  const email=clean(b,'email')
  check(/^[^\s@]+@[^\s@]+\.\w+$/.test(email),'Enter a valid contact email.')
  const phone=b.phone?.trim()||'',message=b.message?.trim()||''
  check(!phone||/^\+?[\d ()-]{8,25}$/.test(phone),'Check the phone number or leave it blank.')
  check(message.length<=500,'Keep your message to 500 characters.')
  const contact=JSON.stringify({name:clean(b,'name'),email,phone,message})
  check(sql("INSERT OR IGNORE INTO team_requests(buyer,partner,contact,state,sent) VALUES(?,?,?,'pending',?)").run(u.id,partner.id,contact,Date.now()).changes,'You have already contacted this professional.')
 }else if(action==='team-reply'){
  check(u?.role==='professional'&&u.status==='approved'&&['accepted','declined'].includes(b.state))
  check(sql("UPDATE team_requests SET state=?, contact=CASE WHEN ?='declined' THEN NULL ELSE contact END WHERE partner=? AND id=? AND state='pending'").run(b.state,b.state,u.id,b.id).changes,'This request is no longer pending.')
 }else if(action==='team-remove'){
  check(u?.role==='buyer')
  check(sql('DELETE FROM team_requests WHERE buyer=? AND id=?').run(u.id,b.id).changes,'This request is no longer available.')
 }else if(action==='share'){
  check(u?.role==='buyer')
  allowSharing(u.id,b)
 }else if(action==='revoke'){
  check(u?.role==='buyer')
  sql('DELETE FROM referrals WHERE buyer=?').run(u.id)
 }else if(action==='profile'){
  check(u?.role==='professional')
  const old=JSON.parse(u.profile)
  const name=clean(b,'name')
  const updated=profile(b)
  if(name!==u.name||['firm','type','licence'].some(k=>old[k]!==JSON.parse(updated)[k])){
   sql('DELETE FROM referrals WHERE partner=?').run(u.id)
   sql('DELETE FROM partners WHERE uid=?').run(u.id)
   sql('DELETE FROM team_requests WHERE partner=?').run(u.id)
  }
  u.profile=updated;u.name=name;u.status='pending'
  sql("UPDATE users SET name=?,profile=?,status='pending' WHERE id=?").run(u.name,u.profile,u.id)
 }else if(action==='review'){
  check(u?.role==='admin'&&['approved','declined'].includes(b.status))
  check(sql("UPDATE users SET status=? WHERE id=? AND role='professional' AND profile=? AND name=?").run(b.status,b.id,b.profile,b.name).changes,'Listing changed. Refresh to review.')
  if(b.status==='declined'){
   sql('DELETE FROM referrals WHERE partner=?').run(b.id)
   sql('DELETE FROM partners WHERE uid=?').run(b.id)
   sql('DELETE FROM team_requests WHERE partner=?').run(b.id)
  }
 }else check(action==='state')
 const people=sql("SELECT id,name,email,profile,status FROM users WHERE role='professional' AND (status='approved' OR ?=1) ORDER BY id DESC").all(Number(u?.role==='admin'))
 if(u)delete u.pass
 const invitation=(action==='state'||action==='login')&&(!u||u.role==='buyer')?referrer(b.ref):null
 return {user:u||null,people:u?.role==='professional'?[]:people,invitation,...dashboard(u)}
}
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}
createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cache-Control','no-store')
 try{
  if(req.url.startsWith('/api/')){
   res.setHeader('Content-Type','application/json')
   res.end(JSON.stringify(await api(req,res)))
  }else{
   const path=req.url.split('?')[0]
   const file=path==='/'?'index.html':path.slice(1)
   const type=mime[file.split('.').pop()]
   check(/^[\w-]+\.\w+$/.test(file)&&type)
   res.setHeader('Content-Type',type);res.end(readFileSync('public/'+file))
  }
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.code?'Request failed':e.message}))}
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('FirstHomeRight running'))
