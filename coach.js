const el=id=>document.getElementById(id)
const days=['周一','周二','周三','周四','周五']
const titles=document.querySelectorAll('#library section h2')
const calendarDay=()=> (new Date().getDay()+6)%7
let day=Math.min(calendarDay(),5)
days.concat('休息日').forEach((d,i)=>el('weekday').add(new Option(d,i)))
el('weekday').value=day
el('weekday').onchange=()=>{day=Number(el('weekday').value);renderHome()}
function text(id,s){if(el(id).textContent!==String(s))el(id).textContent=s}
function show(screen){
 const libraryVisible=screen==='library'
 if(libraryVisible||!el('library').hidden){
  document.querySelectorAll('#library video').forEach(video=>playClip(video,libraryVisible))
 }
 for(const id of ['home','library','session','report'])el(id).hidden=id!==screen
 window.scrollTo(0,0)
}
function menu(){
 if(day===5)return []
 return Array.from({length:perDay},(_,i)=>prescription(day*perDay+i))
}
function showRecord(){
 const {id,count,high,low}=menu()[index]
 let label=[57,64].includes(id)?'记录重量与步数':'记录重量与次数'
 try{
  const rows=JSON.parse(localStorage.getItem(scoped('lunch-log-v1-'+id))||'[]').filter(r=>r.day===day)
  const last=rows[0]
  if(last){
   const current=last.date===today()
   const full=r=>r.weight===last.weight&&r.reps.length===count&&r.reps.every(n=>n>=high)
   let next=[57,64].includes(id)?'同重补步数':'同重补次数'
   if(last.reps.some(n=>n<low))next='检查重量和休息'
   else if(full(last))next=last.weight===0?'保持动作质量':assisted(id)?'余力足可减一档助力':'若末组余力 ≥ 2 次，可加一档'
   else if(last.reps.length!==count)next='按本次组数练习'
   label=(current?'今日':'上次')+(assisted(id)?'助力 ':' ')+last.weight+' kg × '+last.reps.join('/')+' · '+(current?'编辑':next)
  }
 }catch{}
 text('logMove',label)
}
el('logMove').onclick=()=>{
 const slot=perDay*day+index
 const card=document.querySelectorAll('#library figure')[slot]
 const log=card.querySelector('details')
 const dialog=el('record')
 const resume=playing
 playClip(demo,false)
 text('recordTitle',moves[menu()[index].id][0])
 log.open=true
 dialog.append(log)
 dialog.onclose=()=>{
  log.open=false
  card.append(log)
  showRecord()
  playClip(demo,resume)
 }
 dialog.showModal()
}
el('closeRecord').onclick=()=>el('record').close()
function renderHome(){
 const list=menu()
 const date=new Date()
 text('dateLabel',date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'}))
 el('bench').hidden=!list.length||mode==='machines'||(mode==='mixed'&&day===1)
 text('bench',noBench?'有训练凳，恢复用凳动作':'没有训练凳，换成无凳动作')
 text('theme',titles[day]?.textContent.slice(3)||'今天好好休息')
 text('volume',list.length?'约 40 分钟 · 必练 10 组 · 选练 2 组':'下一次训练 · 周一 '+titles[0].textContent.slice(3))
 el('menu').replaceChildren()
 list.forEach((a,i)=>{
  const li=document.createElement('li')
  if(a.optional)li.className='optional'
  const button=document.createElement('button')
  button.innerHTML='<b><small>'+tiers[a.id]+'</small>'+moves[a.id][0]+'</b><span>'+a.plan+'</span>'
  if(a.optional)button.setAttribute('aria-label','选练 '+button.textContent)
  button.onclick=()=>openMove(i)
  li.append(button)
  el('menu').append(li)
 })
 text('start',day===5?'查看周一计划':day===calendarDay()?'开始今日训练':'开始'+days[day]+'训练')
 let warm='先逐级加重热身。主项 4 组都做满 6 次且仍有 2 次余力，下次加一档。'
 if(!list.length)warm='也可以从右上角选择其他训练日。'
 else if([21,26].includes(list[0].id))warm='先热身。自重动作可用助力，避免摆动借力。'
 else if(mode==='dumbbells'&&noBench&&[1,3].includes(day))warm='今天用较轻重量练动作，保留 3 次余力，疲劳时跳过选练。'
 text('warm',warm)
}
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{show('home');renderHome()})
el('bench').onclick=()=>{
 noBench=!noBench
 saveSetting(scoped('lunch-no-bench'),noBench?'1':'0')
 renderPlan()
}
el('libraryBtn').onclick=()=>show('library')
const demo=el('demo')
let index,playing
function openMove(i){
 const {id,plan,rest,optional}=menu()[i]
 index=i
 show('session')
 playing=setClip(demo,id,profile)
 el('toggle').hidden=el('reminder').hidden=!playing
 el('instructions').hidden=playing
 if(!playing){
  const [,assist,steps,mistake]=coaching.get(id)
  text('assist',assist)
  text('steps',steps)
  text('mistake',mistake)
 }
 playClip(demo,playing)
 text('current',days[day]+(optional?' · 选练':' · 必练 '+(i+1)+' / '+requiredMoves))
 text('exercise',moves[id][0])
 text('targets',tiers[id]+' 级 · '+coaching.get(id)[0])
 text('set',plan+' · 休 '+rest)
 showRecord()
 text('cue',moves[id][1])
 text('toggle','暂停')
 el('prev').disabled=i===0
 el('extra').hidden=i!==requiredMoves-1
 text('advance',i>=requiredMoves-1?'完成':'下一个')
}
el('start').onclick=()=>{
 if(day===5){day=0;el('weekday').value=0;renderHome();return}
 openMove(0)
}
el('toggle').onclick=()=>{
 playing=!playing
 playClip(demo,playing)
 text('toggle',playing?'暂停':'播放')
}
el('quit').onclick=()=>{
 playClip(demo,false)
 show('home')
}
el('prev').onclick=()=>openMove(index-1)
el('extra').onclick=()=>openMove(requiredMoves)
el('advance').onclick=()=>index>=requiredMoves-1?el('quit').click():openMove(index+1)
el('historyBtn').onclick=()=>report()
const recordsKey=()=>scoped('lunch-sessions-v1')
function records(){
 const data=JSON.parse(localStorage.getItem(recordsKey())||'[]')
 if(!Array.isArray(data))throw Error()
 return data
}
function storeSession(record){
 try{
  const rows=records()
  const i=rows.findIndex(r=>r.id===record.id)
  if(i<0)rows.unshift(record)
  else rows[i]=record
  localStorage.setItem(recordsKey(),JSON.stringify(rows))
  return true
 }catch{return false}
}
function report(saved=true){
 show('report')
 const list=el('logList')
 list.replaceChildren()
 text('saveNote',saved?'数据仅保存在此浏览器。':'未保存，请检查浏览器存储设置。')
 const heading=s=>{const h=document.createElement('h2');h.textContent=s;list.append(h)}
 let rows=[]
 try{
  rows=records()
  const history=[]
  for(const name of [profile,'']){
   const suffix=name?'-'+name:''
   const prefix=name?'':'原通用 · '
   if(!name)for(const r of JSON.parse(localStorage.getItem('lunch-sessions-v1')||'[]')){
    for(const set of r.sets)history.push([r.date,prefix+moves[set.id][0],set.reps+' 次'])
   }
   moves.forEach(([title],id)=>{
    const logs=JSON.parse(localStorage.getItem('lunch-log-v1-'+id+suffix)||'[]')
    for(const r of logs)history.push([r.date,prefix+title,(assisted(id)?'助力 ':'')+r.weight+' kg · '+r.reps.join(' / ')+([57,64].includes(id)?' 步':' 次')])
   })
  }
  if(!rows.length&&!history.length){show('library');return}
  let date
  for(const [when,label,value] of history.sort((a,b)=>b[0].localeCompare(a[0]))){
   if(date!==when){date=when;heading(date)}
   const line=document.createElement('p')
   line.textContent=label+'　'+value
   list.append(line)
  }
 }catch{text('saveNote','无法读取本地记录。')}

 for(const row of rows){
  heading(row.date+' · '+days[row.day])
  if(!row.sets.length)heading('未记录任何组')
  for(const set of row.sets){
   const item=document.createElement('article')
   item.className='item'
   item.innerHTML='<b></b><span></span><button>修改</button>'
   item.querySelector('b').textContent=moves[set.id][0]
   item.querySelector('span').textContent='第 '+set.number+' 组 · '+([50,53].includes(set.id)?'每侧 ':'')+set.reps+' 次'
   item.querySelector('button').onclick=()=>{
    const input=el('actual')
    input.value=set.reps
    el('edit').showModal()
    el('applyEdit').onclick=()=>{
     if(!input.value||!input.reportValidity())return
     set.reps=Number(input.value)
     el('edit').close()
     report(storeSession(row))
    }
   }
   list.append(item)
  }
 }
 {
  const manual=document.createElement('button')
  manual.textContent='查看或填写重量记录'
  manual.onclick=()=>show('library')
  list.append(manual)
 }
}
el('cancelEdit').onclick=()=>el('edit').close()
