window.__ModuleLoader__.load({
  id: '@local/dsh-side-chat',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    // DSH_LINKS_BEGIN
const linkId='side-chat'
const linkNames={'data-space':'资料空间','translate-excel':'翻译与词汇','code-atlas':'代码全貌解读','side-chat':'侧边聊天','video-to-text':'视频转文字','school-mail':'同济邮箱','github-workbench':'GitHub 工作台','project-memory':'记忆与隐私'}
const linkActions={'data-space':'选择空间保存资料','translate-excel':'翻译正文、字幕与复习生词','code-atlas':'本地阅读代码与调用关系','side-chat':'在当前对话打开讨论草稿','video-to-text':'转写、字幕与课程笔记','school-mail':'收件箱、待办与日程','github-workbench':'仓库、分支与文件','project-memory':'检查共享范围与恢复状态'}
let linkHub
function makeLinkHub(){
  const plugins=new Map(),listeners=new Set()
  let packet,timer,dialog
  function broadcast(){for(const fn of listeners)fn()}
  function clear(){clearTimeout(timer);packet=null;broadcast()}
  function navigate(id){
    const go=plugins.get(id)
    if(!go)throw Error('请先安装并启用'+linkNames[id])
    go()
  }
  function send(source,target,item){
    if(packet?.busy)throw Error('正在接收上一份资料，请稍后再试')
    if(!plugins.has(target))throw Error('请先安装并启用'+linkNames[target])
    if(!item||!item.name||(!item.file&&!item.text?.trim()&&!item.files?.length))throw Error('没有可转交的内容')
    const bytes=item.file?.size??new Blob([item.text||JSON.stringify(item.files)]).size
    if(bytes>12*1024*1024)throw Error('一次最多转交 12 MB，请缩小范围')
    if(!window.confirm([linkNames[source]+' → '+linkNames[target],item.name+' · '+Math.ceil(bytes/1024)+' KB',item.text?.slice(0,180)||'',packet?'将替换尚未接收的内容。':'','仅在当前窗口暂存 2 分钟，目标页确认后才会使用。继续？'].filter(Boolean).join('\n')))return false
    clear()
    packet={source,target,item,until:Date.now()+120000}
    timer=setTimeout(clear,120000)
    broadcast()
    try{navigate(target)}catch(e){clear();throw e}
    return true
  }
  function palette(){
    if(dialog?.open){dialog.close();return}
    const node=(tag,text,css)=>{const el=document.createElement(tag);if(text)el.textContent=text;el.style.cssText=css||'';return el}
    dialog=node('dialog','','margin:auto;width:min(500px,92vw);box-sizing:border-box;overflow:auto;max-height:80vh;border:1px solid var(--dsw-alias-border-l1,#8885);border-radius:17px;padding:18px;background:var(--dsw-alias-bg-base,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 18px 64px #0003;font:14px/1.5 system-ui')
    dialog.setAttribute('aria-label','插件工作台')
    const box=dialog
    const pending=node('div')
    function renderPending(){
      pending.replaceChildren()
      const p=packet
      if(!p)return
      const line=node('div','待接收 · '+linkNames[p.target]+' · '+p.item.name.slice(0,72),'margin:8px 0;font-size:13px;overflow-wrap:anywhere')
      const resume=node('button','打开目标页','background:transparent;border:0;cursor:pointer;color:inherit')
      resume.onclick=()=>{box.close();if(packet===p)navigate(p.target)}
      const discard=node('button','丢弃','background:transparent;border:0;cursor:pointer;color:inherit')
      discard.onclick=()=>{if(packet===p&&!p.busy)clear()}
      line.append(resume,discard);pending.append(line)
    }
    listeners.add(renderPending)
    renderPending()
    box.onclose=()=>{listeners.delete(renderPending);box.remove()}
    const header=node('div','','display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px')
    const close=node('button','×','cursor:pointer;color:inherit;background:transparent;border:0;font-size:20px;line-height:1;border-radius:7px;width:28px;height:28px')
    close.setAttribute('aria-label','关闭')
    close.onclick=()=>box.close()
    header.append(node('strong','插件工作台','font-size:17px;font-weight:600'),close)
    const input=node('input','','box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,#8886);border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:inherit;font:inherit')
    input.placeholder='搜索插件或操作'
    input.setAttribute('aria-label',input.placeholder)
    const list=node('div','','margin:12px -4px 0;max-height:52vh;overflow:auto;padding:2px 4px')
    const icons={
      'data-space':'M3 6h7l2 2h9v12H3z M3 11h18',
      'video-to-text':'M4 4h16v16H4z M10 8l6 4-6 4z',
      'code-atlas':'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16',
      'project-memory':'M4 7l8-4 8 4-8 4z M4 12l8 4 8-4 M4 17l8 4 8-4',
      'side-chat':'M4 4h16v13h-9l-6 4v-4H4z M8 9h8 M8 13h5',
      'school-mail':'M3 5h18v14H3z M3 6l9 7 9-7',
      'github-workbench':'M6 8v8 M6 16c0-6 12-2 12-8 M3.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M15.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3.5 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
      'translate-excel':'M3 6h12 M9 3v3 M6 9l6 7 M13 6Q11 14 3 17 M13 21l4-11 4 11 M15 17h4'
    }
    let current
    function choose(button){
      if(current){current.style.background='transparent';current.lastChild.style.opacity='0'}
      current=button
      if(button){button.style.background='var(--dsw-alias-bg-layer-2,#8882)';button.lastChild.style.opacity='.7'}
    }
    function render(){
      list.replaceChildren()
      for(const [id,name] of Object.entries(linkNames)){
        const active=plugins.has(id)
        if(!(id+name+linkActions[id]).toLowerCase().includes(input.value.trim().toLowerCase()))continue
        const b=node('button','','display:flex;align-items:center;text-align:left;gap:12px;width:100%;padding:9px 12px;border:0;border-radius:9px;background:transparent;color:inherit;cursor:pointer;font:inherit')
        const template=document.createElement('template')
        template.innerHTML='<svg></svg>'
        const svg=template.content.firstChild
        for(const [key,value] of Object.entries({width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true}))svg.setAttribute(key,value)
        const path=document.createElementNS(svg.namespaceURI,'path')
        path.setAttribute('d',icons[id]);svg.append(path)
        const copy=node('span','','flex:1;display:flex;gap:2px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between')
        copy.append(node('span',name,'font-weight:500'),node('span',active?linkActions[id]:'未启用','font-size:12px;color:var(--dsw-alias-label-secondary)'))
        const arrow=node('span','↵','opacity:0')
        arrow.setAttribute('aria-hidden','true')
        b.append(svg,copy,arrow)
        b.disabled=!active
        if(!active){b.style.opacity='.45';b.style.cursor='default'}
        else b.onmouseenter=b.onfocus=()=>choose(b)
        b.onclick=()=>{box.close();try{navigate(id)}catch(e){window.alert(e.message)}}
        list.append(b)
      }
      choose(list.querySelector('button:enabled'))
      if(!list.childElementCount)list.append(node('p','没有匹配的操作','text-align:center;padding:18px;color:var(--dsw-alias-label-secondary)'))
    }
    input.oninput=render
    input.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Enter'){e.preventDefault();current?.click();return}
      if(!['ArrowUp','ArrowDown'].includes(e.key))return
      const items=Array.from(list.querySelectorAll('button:enabled'))
      if(!items.length)return
      e.preventDefault()
      choose(items[(items.indexOf(current)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length])
      current.scrollIntoView({block:'nearest'})
    }
    render()
    box.append(header,input,pending,list,node('small','↑ ↓ 选择　↵ 打开　Esc 关闭','display:block;color:var(--dsw-alias-label-secondary);border-top:1px solid var(--dsw-alias-border-l1);margin-top:10px;padding-top:10px;font-size:12px'))
    const host=document.querySelector('[data-dsh-workbench]')
    if(!host){listeners.delete(renderPending);return}
    host.append(box);box.showModal();input.focus()
  }
  const keyboard=e=>{
    if(e.defaultPrevented||e.repeat||e.isComposing||!(e.metaKey||e.ctrlKey)||!e.shiftKey||e.altKey||e.code!=='KeyK')return
    e.preventDefault();palette()
  }
  return {plugins,listeners,palette,send,clear,peek(id){return packet?.target===id&&packet.until>Date.now()?packet:null},
    register(id,go){
      if(!plugins.size)window.addEventListener('keydown',keyboard)
      plugins.set(id,go);broadcast()
      return ()=>{
        if(plugins.get(id)!==go)return
        plugins.delete(id)
        if(packet?.target===id||packet?.source===id)clear()
        if(!plugins.size){window.removeEventListener('keydown',keyboard);dialog?.close()}
        broadcast()
      }
    }}
}
function registerLinks(ctx){
  if(typeof window==='undefined'||typeof window.addEventListener!=='function'||typeof document==='undefined')return
  linkHub=window[Symbol.for('dsh.local.link.v1')]??=makeLinkHub()
  ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'workbench-'+linkId,order:190},()=>h('div',{'data-dsh-workbench':linkId,style:{display:'contents'}})))
  ctx.effect(()=>linkHub.register(linkId,()=>{
    const layout=ctx.get?.('layout')||ctx.layout
    if(!layout?.selectPanel)throw Error('当前 DSH 不支持切换面板，请通过左栏打开')
    layout.selectPanel(linkId==='side-chat'?null:linkId==='code-atlas'?'code-atlas-0b9e4e01':linkId)
    if(linkId==='side-chat'){
      const right=ctx.get?.('sidebarRight')
      if(right?.openTab)setTimeout(()=>right.openTab('side-chat'),160)
      else window.alert('请在当前主对话的右侧边栏打开「侧边聊天」。')
    }
  }),'插件工作台')
}
const linkStyle={border:'1px solid var(--dsw-alias-border-l1,#8885)',background:'transparent',borderRadius:7,padding:'5px 9px',color:'inherit',font:'inherit',fontSize:12,cursor:'pointer',margin:2}
function linkOut(target,label,read){
  if(!linkHub?.plugins.has(target))return null
  return h('button',{type:'button',style:linkStyle,onClick:async e=>{
    const b=e.currentTarget;b.disabled=true
    try{linkHub.send(linkId,target,await read())}catch(err){window.alert(err.message)}finally{b.disabled=false}
  }},label)
}
function LinkInbox({accept,caption,disabled}){
  const [,tick]=React.useState(0)
  const refresh=()=>tick(x=>x+1)
  const [error,note]=React.useState(''),[busy,setBusy]=React.useState(false)
  React.useEffect(()=>{if(!linkHub)return;linkHub.listeners.add(refresh);refresh();return ()=>linkHub.listeners.delete(refresh)},[])
  const p=linkHub?.peek(linkId)
  React.useEffect(()=>{note('')},[p])
  if(!p)return null
  return h('section',{'aria-label':'待接收资料',style:{flexShrink:0,padding:'8px 12px',fontSize:13,overflowWrap:'anywhere',borderBottom:'1px solid var(--dsw-alias-border-l1,#8885)'}},
    h('strong',null,'来自'+linkNames[p.source]+' · '),p.item.name.slice(0,96),
    h('button',{type:'button',style:linkStyle,disabled:disabled||busy,onClick:async()=>{
      if(linkHub.peek(linkId)!==p||p.busy)return
      p.busy=true;setBusy(true);note('')
      try{await accept(p.item);if(linkHub.peek(linkId)===p)linkHub.clear()}
      catch(e){note(e.message)}finally{setBusy(false);p.busy=false}
    }},caption),h('button',{type:'button',disabled:busy,style:linkStyle,onClick:()=>{if(linkHub.peek(linkId)===p)linkHub.clear()}},'丢弃'),
    error?h('div',{role:'alert'},error):null)
}
// DSH_LINKS_END
function ResourcePanel(){
  const [data,show]=React.useState(null),[note,tell]=React.useState(''),[busy,wait]=React.useState(false)
  const [options,edit]=React.useState({})
  async function request(body){
    wait(true)
    try{
      const result=await (await fetch('/api/plugin-check/dsh-side-chat?manage=1',{cache:'no-store',...(body?{method:'POST',headers:{'content-type':'application/json','x-dsh-local':'1'},body:JSON.stringify(body)}:{})})).json()
      if(!result.ok)throw Error(result.message)
      show(result);edit(result.settings);tell(result.message||'')
    }catch(e){tell(e.message)}finally{wait(false)}
  }
  const button=(text,body)=>h('button',{type:'button',disabled:busy,style:{cursor:'pointer',border:'1px solid var(--dsw-alias-border-l1)',background:'transparent',color:'inherit',borderRadius:7,padding:'5px 9px',margin:3},onClick:()=>request(body)},text)
  const line=(title,r)=>h('p',null,title+' · 输入 '+r.input+' / 输出 '+r.output+' / 估算 '+r.estimated+' · 缓存 '+r.hits+' 次')
  const numeric=(k,label)=>h('label',{key:k,style:{display:'flex',justifyContent:'space-between',marginBlock:6}},label,h('input',{style:{width:100},type:'number',min:0,value:options[k]??0,onChange:e=>edit({...options,[k]:Number(e.target.value)})}))
  const toggle=(k,label)=>h('label',{style:{display:'block'}},h('input',{type:'checkbox',checked:!!options[k],onChange:e=>edit({...options,[k]:e.target.checked})}),label)
  const model=['dsh-code-atlas','dsh-school-mail','dsh-translate-excel','dsh-video-to-text'].includes('dsh-side-chat')
  return h('details',{onToggle:e=>{if(e.target.open&&!data)request()},style:{fontSize:13,marginBlock:12}},
    h('summary',{style:{cursor:'pointer',fontWeight:600}},'用量与本机备份'),
    h('div',{role:'status'},busy?'处理中…':note),
    data?h('div',null,
      h('p',null,'DSH 进程内存 '+data.rss+' MB'+(model||'dsh-side-chat'==='dsh-data-space'?' · 软上限 '+data.memory.mb+' MB':'')),
      model?h('div',null,h('strong',null,'AI 用量 · tokens / UTC'),
        data.broken?h('div',{role:'alert'},'用量记录损坏，已暂停新调用'):null,
        line('今日',data.today),line('本月',data.month),
        data.last?h('p',null,'上次预计输入 '+data.last.input+' · 输出上限 '+data.last.max+(data.last.blocked?' · 预算不足':' · 合计 '+data.last.spent)):null,
        h('small',null,'预算按预计输入和最大输出预留。未报告用量时按字符估算。0 表示不限。'),
        numeric('task','单次任务'),numeric('day','每天'),numeric('month','每月'),
        toggle('economy','低成本模式 · 每次输出最多 2048'),
        toggle('cache','本机内存复用相同请求 · 最长 5 分钟')):null,
      model||'dsh-side-chat'==='dsh-data-space'?numeric('memory','内存软上限 MB · 0 自动'):null,
      'dsh-side-chat'==='dsh-video-to-text'?h('small',null,'设为 1024 MB 或更低启用单任务、单线程模式。'):null,
      model||'dsh-side-chat'==='dsh-data-space'?button('保存设置',{action:'settings',settings:options}):null,button('刷新'),
      data.backups?h('div',null,h('p',null,'每天自动备份 · 保留最近 7 份'),button('立即备份',{action:'backup'}),
        data.backups.map(id=>h('div',{key:id},new Date(Number(id.slice(0,13))).toLocaleString(),button('校验',{action:'verify',id})))):h('small',null,'不备份 GitHub 账号凭据或仓库源码。')):null)
}
function EnvironmentCheck() {
      const dialog = React.useRef(null)
      const [report,setReport] = React.useState(null)
      const [busy,setBusy] = React.useState(false)
      const zh = typeof document === 'undefined' || (document.documentElement.lang || navigator.language || 'zh').startsWith('zh')
      const tr = (a,b) => zh ? a : b
      const title = tr('环境检查','Environment check')
      const labels = {
        storage:tr('DSH 数据目录可写','Writable DSH home'), model:tr('模型服务接口','Model service'),
        sessions:tr('对话服务','Session service'),credentials:tr('凭据服务','Credential service'),
        platform:tr('自动安装平台支持','Runtime platform support'),engine:tr('记忆引擎','Memory engine'),
        video:tr('解码和 OCR','Video decoding and OCR'),speech:tr('语音模块路径','Speech module path'),
        template:tr('Excel 模板','Excel template'),
      }
      const fixes = {
        storage:tr('检查 DSH 数据目录的写入权限。','Check write access to DSH home.'),
        model:tr('在 DSH 设置中启用模型服务。','Enable model services in DSH.'),
        sessions:tr('重新打开主对话。','Reopen the main conversation.'),
        credentials:tr('请在桌面版启用凭据服务。','Enable the desktop credential service.'),
        reveal:tr('请使用系统文件管理器手动打开路径。','Open the path in a file manager.'),
        git:tr('安装 Git 并重启 DSH。没有 Git 时可用 tar 下载源码快照。','Install Git and restart DSH. With tar, a source snapshot is still available.'),
        tar:tr('安装 tar 以使用归档下载。Git 克隆仍可单独使用。','Install tar for archive downloads. Git can clone independently.'),
        platform:tr('请使用支持的系统和处理器。','Use a supported OS and processor.'),
        engine:tr('检查独立引擎是否已启用且为 0.8.9，或重新安装内置版。','Check standalone engine 0.8.9 or reinstall the bundled version.'),
        video:tr('等待自检结束。若失败，在视频页重试安装。','Wait for validation, then retry on the video page if needed.'),
        speech:tr('检查 DSH 安装包中的 sherpa-onnx-node。','Check sherpa-onnx-node in the DSH installation.'),
        template:tr('重新安装插件，已有词汇表请保留。','Reinstall the plugin and keep existing workbooks.'),
      }
      async function check(){
        setBusy(true)
        try {
          const r=await fetch('/api/plugin-check/dsh-side-chat',{cache:'no-store',signal:AbortSignal.timeout(7000)})
          if (!r.ok) throw Error()
          const data=await r.json()
          if (!Array.isArray(data.checks)) throw Error()
          setReport(data)
        }catch{setReport(false)}finally{setBusy(false)}
      }
      const btn={display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,padding:'6px 10px',border:'1px solid var(--dsw-alias-border-l1)',borderRadius:8,background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',font:'inherit',fontSize:13,cursor:'pointer'}
      const muted={color:'var(--dsw-alias-label-secondary)',fontSize:12,lineHeight:1.65,overflowWrap:'anywhere'}
      return h(React.Fragment,null,
        h('span',{className:'panel-utils'},linkHub?h('button',{type:'button',title:'插件工作台','aria-label':'插件工作台',onClick:()=>linkHub.palette(),style:{...btn,padding:6,width:30,height:30,border:0,color:muted.color}},h('svg',{width:17,height:17,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.5,'aria-hidden':true},...[2,11].flatMap(x=>[2,11].map(y=>h('rect',{key:x+'-'+y,x,y,width:6,height:6,rx:1.5}))))):null,
        h('button',{type:'button',title,'aria-label':title,'aria-haspopup':'dialog',style:{...btn,width:30,height:30,padding:0,flex:'none',border:0,color:muted.color},onClick:()=>{dialog.current.showModal();void check()}},
          h('svg',{width:17,height:17,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round','aria-hidden':true},h('circle',{cx:12,cy:12,r:9}),h('path',{d:'M12 11v5M12 7.5v.2'}))),
        ),
    h('dialog',{ref:dialog,'aria-label':title,className:'panel-health',style:{background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',margin:'auto',width:'min(390px,92vw)',maxHeight:'85vh',padding:22,borderRadius:16,border:'1px solid var(--dsw-alias-border-l1)',boxShadow:'0 12px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 13%,transparent)',textAlign:'left',fontSize:14,lineHeight:1.6,overflow:'auto',whiteSpace:'normal'}},
          h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between'}},h('strong',{style:{fontSize:17}},title),h('button',{type:'button',style:btn,onClick:()=>dialog.current.close()},tr('关闭','Close'))),
          h('div',{'aria-live':'polite',style:{margin:'12px 0'}},busy?tr('检查中…','Checking…'):report===false?tr('无法读取状态，请重启 DSH 后重试。','Restart DSH and try again.'):report?h(React.Fragment,null,
            h('p',{style:{...muted,marginBottom:14}},report.id+' '+report.version+' · '+report.system+' '+report.arch+' · Node '+report.node),
            report.checks.map(item=>h('div',{key:item.label,style:{borderTop:'1px solid var(--dsw-alias-border-l1)',padding:'10px 0'}},
              h('div',{style:{display:'flex',justifyContent:'space-between',gap:12}},labels[item.label]||item.label,h('span',{style:{color:item.ok?'var(--dsw-alias-state-success-primary)':'var(--dsw-alias-state-warn-primary)'}},item.ok?tr('通过','OK'):tr('待处理','Check'))),
              !item.ok?h('div',{style:muted},fixes[item.help]):null)),
            h('p',{style:muted},tr('仅检查本机组件与路径。账号、模型调用和网络连接未测试。','Local components and paths only. Accounts, inference and network access are untested.'))):null),
          h(ResourcePanel),h('button',{type:'button',disabled:busy,onClick:check,style:btn},tr('重新检查','Check again'))))
    }

    const NS = 'sideChat'
    const TAB_ID = '@local/dsh-side-chat'
    const TAB_KIND = 'side-chat'
    const GUIDE_ID = 'side-chat'
    const GUIDE_ORDER = 15
    const GUIDE_KIND = 'guide'
    const RESOURCE_PROTOCOL = 'sidechat'
    const ADDRESS_PREFIX = 'dsh-resource://sidechat/session/'
    const CONVERSATION_SLOT = 'sideChat.conversation'
    const CONTEXT_PREF_ENDPOINT = '/api/side-chat/context'

    const STRINGS = {
      zh: {
        tabTitle: '侧边聊天',
        guideTitle: '侧边聊天',
        guideDescription: '沿用当前对话的上下文，在侧栏单独讨论。',
        loadingTitle: '正在准备侧边聊天',
        loadingHint: '正在连接主对话的共享上下文…',
        errorTitle: '暂时无法开启侧边聊天',
        errorNoContext: '请先在主对话中完成一轮交流，再打开侧边聊天。',
        errorMigration: '主对话需要先完成数据升级。请回到主对话打开一次，然后再试。',
        errorSource: '这份对话不能作为侧边聊天的来源。请回到普通主对话后再试。',
        errorOpen: '侧边聊天已创建，但右侧聊天视图未能打开。你可以重试，或在主面板中打开它。',
        errorGeneric: '创建侧边聊天时遇到了问题。请稍后重试。',
        errorDetails: '技术详情',
        retry: '重试',
        backToTools: '返回开始界面',
        openInMain: '在主面板中打开',
        openingConversation: '正在打开侧边聊天…',
        openingConversationFailed: '暂时无法打开这份侧边聊天。',
        injectContextToggle: '注入主对话上下文',
        contextOnNote: '已开启 · 仅显示本侧聊',
        contextOffNote: '未注入 · 仅显示本侧聊',
        contextToggleFailed: '切换失败，请重试',
        sharedStatusHint: '开启后，主对话新增的内容会在侧聊下次发送前同步；关闭后，后续侧聊请求不再注入主对话上下文。侧聊消息始终不会写回主对话。',
      },
      en: {
        tabTitle: 'Side chat',
        guideTitle: 'Side chat from this conversation',
        guideDescription: 'Share this conversation’s context without showing its history',
        loadingTitle: 'Preparing your side chat',
        loadingHint: 'Connecting to the main conversation’s shared context…',
        errorTitle: 'Side chat could not start',
        errorNoContext: 'The main conversation has no context to share yet. Start a conversation in the main chat, then try again.',
        errorMigration: 'The main conversation must finish its data migration first. Open it once in the main chat, then try again.',
        errorSource: 'This conversation cannot be used as the source of a side chat. Return to a regular main conversation and try again.',
        errorOpen: 'The side chat was created, but the sidebar chat view did not open. Retry, or open it in the main panel.',
        errorGeneric: 'Something went wrong while starting the side chat. Please try again.',
        errorDetails: 'Technical details',
        retry: 'Retry',
        backToTools: 'Back to tools',
        openInMain: 'Open in main panel',
        openingConversation: 'Opening this side chat…',
        openingConversationFailed: 'This side chat could not be opened.',
        injectContextToggle: 'Inject main-chat context',
        contextOnNote: 'On · only this side chat is shown',
        contextOffNote: 'Off · side-chat content only',
        contextToggleFailed: 'Could not change this setting. Try again.',
        sharedStatusHint: 'When on, new main-chat context is synchronized before the next side-chat send. When off, later side-chat requests do not receive main-chat context. Side-chat messages are never written to the main conversation.',
      },
    }

    const ERROR_COPY = {
      'session/fork-unavailable': 'errorNoContext',
      'session/migration-required': 'errorMigration',
      'gateway/bad-request': 'errorSource',
      'session/not-found': 'errorSource',
    }

    const CSS = [
      '.dsh-side-chat-root { box-sizing: border-box; display: flex; width: 100%; min-height: 100%; padding: 24px 18px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; text-align: center; }',
      '.dsh-side-chat-view { display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 320px; margin: auto; }',
      '.dsh-side-chat-message { display: flex; flex-direction: column; align-items: center; width: 100%; }',
      '.dsh-side-chat-badge { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; margin-bottom: 16px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }',
      '.dsh-side-chat-root[data-side-chat-state="error"] .dsh-side-chat-badge { color: var(--dsw-alias-state-error-primary); }',
      '.dsh-side-chat-title { margin: 0 0 6px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 22px; }',
      '.dsh-side-chat-copy { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; text-wrap: pretty; }',
      '.dsh-side-chat-spinner { box-sizing: border-box; width: 18px; height: 18px; margin-top: 16px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-label-primary); border-radius: 50%; animation: dsh-side-chat-spin 700ms linear infinite; }',
      '@keyframes dsh-side-chat-spin { to { transform: rotate(360deg); } }',
      '.dsh-side-chat-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 18px; }',
      '.dsh-side-chat-button { box-sizing: border-box; height: 32px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; outline: none; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }',
      '.dsh-side-chat-button:hover { background: var(--dsw-alias-bg-layer-2); }',
      '.dsh-side-chat-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-side-chat-button--primary { border-color: var(--dsw-alias-label-primary); background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); }',
      '.dsh-side-chat-button--primary:hover { background: var(--dsw-alias-label-primary); opacity: 0.86; }',
      '.dsh-side-chat-details { box-sizing: border-box; align-self: stretch; max-width: 100%; margin-top: 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: left; }',
      '.dsh-side-chat-details summary { cursor: pointer; text-align: center; user-select: none; }',
      '.dsh-side-chat-detail-text { box-sizing: border-box; max-height: 120px; margin: 8px 0 0; padding: 8px 10px; overflow: auto; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font: inherit; white-space: pre-wrap; overflow-wrap: anywhere; }',
      '@media (prefers-reduced-motion: reduce) { .dsh-side-chat-spinner { animation: none; } }',
      `
.dsh-side-chat-root{padding:20px 16px;text-align:left;container:side / inline-size}
.dsh-side-chat-view{align-items:stretch;max-width:380px}
.dsh-side-chat-message{align-items:flex-start;gap:8px}
.dsh-side-chat-badge{width:38px;height:38px;border-radius:10px;border:0;margin-bottom:4px}
.dsh-side-chat-title{font-size:16px;line-height:24px;margin:0}
.dsh-side-chat-copy{line-height:1.7}
.dsh-side-chat-actions{justify-content:flex-start;gap:8px;flex-wrap:wrap}
.dsh-side-chat-button{min-height:32px;border-radius:8px}
.dsh-side-chat-details summary{text-align:left}
.dsh-side-chat-detail-text{overflow-wrap:anywhere;white-space:pre-wrap}
@container side (max-width:260px){.dsh-side-chat-button{width:100%}}
/* Panel rhythm uses DSH theme tokens throughout. */
.dsh-side-chat-root {
  font-variant-numeric:tabular-nums;
}
.dsh-side-chat-root .panel-utils{display:inline-flex;align-items:center;gap:1px;flex:none;padding:2px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base))}
.dsh-side-chat-root .panel-utils>button{background:transparent!important;border-radius:8px!important}
.dsh-side-chat-root .panel-utils>button:hover{color:var(--dsw-alias-label-primary)!important;background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,var(--dsw-alias-bg-base))!important}
.dsh-side-chat-root .panel-health{width:min(448px,92vw)!important;max-height:85dvh;overflow:auto;line-height:1.55;overflow-wrap:anywhere;font-size:13px}
.dsh-side-chat-root .panel-health::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent)}
.dsh-side-chat-root .panel-health>div:first-child{padding-bottom:10px}
.dsh-side-chat-root .panel-health>div[aria-live] p:first-child{background:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base));padding:9px 12px;border-radius:8px}
.dsh-side-chat-root .panel-health details{padding-block:8px}
.dsh-side-chat-root .panel-health button:not(:disabled):hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,var(--dsw-alias-bg-base))!important}
.dsh-side-chat-root .panel-health input{max-width:100%;min-width:0}
.dsh-side-chat-root :where(h1,h2,h3){text-wrap:balance;overflow-wrap:anywhere}
.dsh-side-chat-root :where(button,input,textarea,select,a,summary):focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-side-chat-root :where(input[type=text],input[type=password],input[type=search],textarea,select):enabled:hover{border-color:var(--dsw-alias-border-l2)}
.dsh-side-chat-root :where(input,textarea,select){accent-color:var(--dsw-alias-label-primary)}
.dsh-side-chat-root summary::marker{color:var(--dsw-alias-label-secondary);font-size:.85em}
@media (prefers-reduced-motion:no-preference){
  .dsh-side-chat-root :where(button,a,input,textarea,select,summary){transition:background-color .14s,border-color .14s,box-shadow .14s,color .14s}
}
.dsh-side-chat-root .dsh-side-chat-view{gap:16px;min-width:0}
.dsh-side-chat-root .dsh-side-chat-message{gap:10px;padding-block:8px}
.dsh-side-chat-root .dsh-side-chat-badge{width:40px;height:40px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base))}
.dsh-side-chat-root .dsh-side-chat-copy{font-size:13px;line-height:1.75;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dsh-side-chat-root .dsh-side-chat-title{font-weight:600;line-height:1.5}
.dsh-side-chat-root .dsh-side-chat-actions{gap:8px;justify-content:flex-start}
.dsh-side-chat-root .dsh-side-chat-details{border-top:1px solid var(--dsw-alias-border-l1);padding-top:12px;font-size:12.5px}
.dsh-side-chat-root .dsh-side-chat-detail-text{padding:10px 12px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base))}

`,
    ].join('\n')

    const CONVERSATION_CSS = [
      '.dsh-side-chat-conversation { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; }',
      '.dsh-side-chat-conversation-body { display: flex; flex: 1 1 auto; width: 100%; min-width: 0; min-height: 0; }',
      '.dsh-side-chat-context-bar { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 10px; padding: 5px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; text-align: center; }',
      '.dsh-side-chat-context-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }',
      '.dsh-side-chat-context-toggle:disabled { cursor: default; opacity: 0.65; }',
      '.dsh-side-chat-context-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-side-chat-context-switch { box-sizing: border-box; position: relative; display: inline-block; flex: 0 0 auto; width: 24px; height: 14px; border-radius: 999px; background: var(--dsw-alias-border-l2); transition: background 120ms ease; }',
      '.dsh-side-chat-context-switch[data-on="true"] { background: var(--dsw-alias-brand-primary); }',
      '.dsh-side-chat-context-switch-thumb { position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: var(--dsw-alias-bg-base); transition: transform 120ms ease; }',
      '.dsh-side-chat-context-switch[data-on="true"] .dsh-side-chat-context-switch-thumb { transform: translateX(10px); }',
      '.dsh-side-chat-context-note { color: var(--dsw-alias-label-secondary); }',
      '.dsh-side-chat-context-error { color: var(--dsw-alias-state-error-primary); }',
      '@media (prefers-reduced-motion: reduce) { .dsh-side-chat-context-switch, .dsh-side-chat-context-switch-thumb { transition: none; } }',
      // The fork prefix is model context, not side-chat transcript. The host
      // fold removes its rows; this also hides the leftover divider and the
      // runtime-context snapshot rows that carry live main-chat updates.
      '.dsh-side-chat-conversation [data-chat-flow-kind="inherited-history"],',
      '.dsh-side-chat-conversation [data-chat-flow-kind="context"] { display: none !important; }',
      '.dsh-side-chat-resource-status { display: flex; flex: 1 1 auto; flex-direction: column; align-items: center; justify-content: center; width: 100%; min-height: 0; padding: 24px 18px; box-sizing: border-box; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; line-height: 20px; text-align: center; }',
      `
.dsh-side-chat-context-bar{justify-content:flex-start;text-align:left;gap:5px;padding:10px 14px}
.dsh-side-chat-context-toggle{flex:1;justify-content:flex-start;font-weight:500;font-size:13px}
.dsh-side-chat-context-note,.dsh-side-chat-context-error{width:100%;line-height:18px}
.dsh-side-chat-conversation .dsh-side-chat-button{border-radius:8px;min-height:32px}
.dsh-side-chat-conversation .dsh-side-chat-context-bar{border-block:1px solid var(--dsw-alias-border-l1);padding:12px 16px;gap:8px;background:var(--dsw-alias-bg-base)}
.dsh-side-chat-conversation .dsh-side-chat-context-note{line-height:1.6;font-size:12px}
.dsh-side-chat-conversation .dsh-side-chat-context-toggle{gap:9px;min-height:28px}

`,
    ].join('\n')

    /** Small, theme-aware mark for the guide card. */
    function SideChatGlyph({ size = 26, className }) {
      return h('svg', {
        className,
        width: size,
        height: size,
        viewBox: '0 0 28 28',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
      },
        h('path', {
          d: 'M2 8.7A4.2 4.2 0 0 1 6.2 4.5h6.2a4.2 4.2 0 0 1 4.2 4.2v4a4.2 4.2 0 0 1-4.2 4.2H8.4L4.8 19.5v-2.7A4.2 4.2 0 0 1 2 12.7V8.7Z',
          fill: 'currentColor',
          opacity: 0.28,
        }),
        h('path', {
          d: 'M2 8.7A4.2 4.2 0 0 1 6.2 4.5h6.2a4.2 4.2 0 0 1 4.2 4.2v4a4.2 4.2 0 0 1-4.2 4.2H8.4L4.8 19.5v-2.7A4.2 4.2 0 0 1 2 12.7V8.7Z',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('rect', { x: 18.2, y: 11.8, width: 8.2, height: 9.7, rx: 3.2, fill: 'currentColor' }),
        h('path', { d: 'M21.2 20.7 20.2 24l3.8-2.5Z', fill: 'currentColor' }),
      )
    }

    function sideChatAddress(childId) {
      return ADDRESS_PREFIX + encodeURIComponent(childId)
    }

    /** Parse our own resource address into its side child Session id. */
    function parseSideChatAddress(value) {
      let url
      try { url = new URL(value) } catch (_invalidUrl) { return undefined }
      if (url.protocol !== 'dsh-resource:' || url.hostname.toLowerCase() !== RESOURCE_PROTOCOL) return undefined
      const parts = url.pathname.split('/').filter(Boolean)
      if (parts.length !== 2 || parts[0] !== 'session' || url.search !== '') return undefined
      try {
        const id = decodeURIComponent(parts[1])
        return id === '' ? undefined : id
      } catch (_invalidEncoding) {
        return undefined
      }
    }

    function errorCodeOf(error) {
      if (!error || typeof error !== 'object') return undefined
      if (error.rpcError && typeof error.rpcError.code === 'string') return error.rpcError.code
      if (typeof error.code === 'string') return error.code
      if (error.error && typeof error.error.code === 'string') return error.error.code
      return undefined
    }

    function errorCopyKeyOf(error) {
      const code = errorCodeOf(error)
      return code && Object.prototype.hasOwnProperty.call(ERROR_COPY, code) ? ERROR_COPY[code] : 'errorGeneric'
    }

    function errorDetailOf(error) {
      if (!error) return ''
      let detail = ''
      if (typeof error === 'string') detail = error
      else if (error.rpcError && typeof error.rpcError.message === 'string') detail = error.rpcError.code ? error.rpcError.code + ': ' + error.rpcError.message : error.rpcError.message
      else if (typeof error.message === 'string') detail = error.message
      else detail = String(error)
      return detail.slice(0, 600)
    }

    /**
     * The fork boundary is the latest durable main-chat event. The Host closes
     * a running turn with synthetic fork markers; that inherited prefix is
     * hidden in this tab and remains only as model context. Later main events
     * are supplied live by the Host prompt-context provider.
     */
    function latestDurableSeq(sessions, sessionId) {
      try {
        const binding = sessions.binding(sessionId)
        if (!binding || !binding.eventSource) return undefined
        const snapshot = binding.eventSource.getSnapshot()
        const entries = snapshot && Array.isArray(snapshot.entries) ? snapshot.entries : []
        for (let index = entries.length - 1; index >= 0; index -= 1) {
          const entry = entries[index]
          if (entry && entry.type === 'event' && entry.event && typeof entry.event.seq === 'number') {
            return entry.event.seq
          }
        }
      } catch (_unavailable) {
        // A hidden or replaced binding is not required to build the fork request.
      }
      return undefined
    }

    function buildForkOptions(sessionId, atSeq, onCreated) {
      return {
        sessionId,
        ...(atSeq === undefined ? {} : { atSeq }),
        origin: 'side',
        increaseTitle: true,
        ...(onCreated === undefined ? {} : { onCreated }),
      }
    }

    /**
     * Prefer the Host's clean latest-completed-turn boundary. Only when the
     * main has no completed turn yet do we let the Host close the in-flight
     * turn at its latest durable event, so a running first turn never blocks
     * opening a side chat.
     */
    async function forkSideChat(sessions, sessionId, onCreated) {
      try {
        return await sessions.fork(buildForkOptions(sessionId, undefined, onCreated))
      } catch (error) {
        if (errorCodeOf(error) !== 'session/fork-unavailable') throw error
        const atSeq = latestDurableSeq(sessions, sessionId)
        if (atSeq === undefined) throw error
        return await sessions.fork(buildForkOptions(sessionId, atSeq, onCreated))
      }
    }

    function waitForAbort(signal) {
      if (signal.aborted) return Promise.resolve()
      return new Promise((resolve) => {
        signal.addEventListener('abort', () => { resolve() }, { once: true })
      })
    }

    /** Local View for the shared embedded Conversation: always Chat. */
    function FixedChatConversationView(props) {
      return h(React.Fragment, null, props.renderSlot('conversation.session', { view: 'chat' }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        registerLinks(ctx)
        const t = ctx.locale.bind(NS)

        ctx.effect(
          () => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }),
          'side-chat: UI dictionaries',
        )

        ctx.inject(['sidebarRightTabs', 'sessions', 'slots', 'resources'], (scope) => {
          const sidebarRightTabs = scope.get('sidebarRightTabs')
          const sessions = scope.get('sessions')
          const resources = scope.get('resources')
          if (!sidebarRightTabs || !sessions || !resources) return

          const uiWorkspace = scope.get('uiWorkspace')
          const uiConversation = scope.get('uiConversation')
          const openWorkspace = (workspaceId, adopt) => {
            if (uiWorkspace && typeof uiWorkspace.openWorkspace === 'function') return uiWorkspace.openWorkspace(workspaceId, adopt)
            return Promise.resolve()
          }
          const openInMain = uiWorkspace && typeof uiWorkspace.openSession === 'function'
            ? childId => uiWorkspace.openSession(childId)
            : undefined

          // One fork per (source Session, launcher tab, retry attempt). Keeping
          // the promise deduplicates React Strict Mode's setup/cleanup/setup
          // pair and a late remount while the original fork is still pending.
          const launches = new Map()
          function ensureLaunch(sessionId, tabId, attempt) {
            const key = String(sessionId) + '\u0000' + String(tabId) + '\u0000' + String(attempt)
            const existing = launches.get(key)
            if (existing) return existing
            const entry = { childId: undefined, promise: undefined }
            entry.promise = Promise.resolve()
              .then(() => forkSideChat(sessions, sessionId, (childId) => {
                entry.childId = childId
              }))
              .then((childId) => {
                if (typeof childId !== 'string' || childId === '') throw new Error('session fork returned no child session')
                entry.childId = childId
                return childId
              })
            launches.set(key, entry)
            return entry
          }

          function SideChatLauncher(props) {
            const { sessionId, useTabInfo } = props
            const tabInfo = useTabInfo()
            const tab = tabInfo.tab
            const actionsRef = React.useRef(tab.actions)
            actionsRef.current = tab.actions
            const [attempt, setAttempt] = React.useState(0)
            const [problem, setProblem] = React.useState(null)

            React.useEffect(() => {
              let active = true
              const entry = ensureLaunch(sessionId, tab.id, attempt)
              function openChat(childId) {
                try {
                  actionsRef.current.openResource(sideChatAddress(childId), { replaceTab: true })
                } catch (error) {
                  setProblem({ reason: 'open', childId, detail: errorDetailOf(error) })
                }
              }
              entry.promise.then((childId) => {
                if (!active) return
                openChat(childId)
              }, (error) => {
                if (!active) return
                // onCreated reports a child that exists even when fork later
                // rejects (for example, title rename or workspace attachment
                // failed). Open it instead of stranding it or forking again.
                if (entry.childId) {
                  openChat(entry.childId)
                  return
                }
                setProblem({ reason: errorCopyKeyOf(error), detail: errorDetailOf(error) })
              })
              return () => { active = false }
            }, [sessionId, tab.id, attempt])

            function retry() {
              if (problem && problem.childId) {
                try {
                  actionsRef.current.openResource(sideChatAddress(problem.childId), { replaceTab: true })
                  return
                } catch (error) {
                  setProblem({ reason: 'open', childId: problem.childId, detail: errorDetailOf(error) })
                  return
                }
              }
              setProblem(null)
              setAttempt(value => value + 1)
            }

            function backToTools() {
              try {
                actionsRef.current.openTab(GUIDE_KIND, { replaceTab: true })
              } catch (error) {
                setProblem(current => current
                  ? { ...current, detail: errorDetailOf(error) }
                  : { reason: 'errorGeneric', detail: errorDetailOf(error) })
              }
            }

            function openChildInMain() {
              if (!openInMain || !problem || !problem.childId) return
              try {
                openInMain(problem.childId)
              } catch (error) {
                setProblem(current => current
                  ? { ...current, detail: errorDetailOf(error) }
                  : { reason: 'errorGeneric', detail: errorDetailOf(error) })
              }
            }

            const failed = problem !== null
            const state = failed ? 'error' : 'loading'
            const copyKey = failed ? (problem.reason === 'open' ? 'errorOpen' : problem.reason) : 'loadingHint'
            const showOpenInMain = failed && Boolean(problem.childId) && Boolean(openInMain)

            return h('div', { className: 'dsh-side-chat-root', 'data-side-chat-state': state },
              h('style', null, CSS),
              h('div', { className: 'dsh-side-chat-view' }, failed ? h(EnvironmentCheck) : null,
                h('div', {
                  className: 'dsh-side-chat-message',
                  role: failed ? 'alert' : 'status',
                  'aria-live': failed ? 'assertive' : 'polite',
                  ...(failed ? {} : { 'aria-busy': 'true' }),
                },
                  h('div', { className: 'dsh-side-chat-badge' }, h(SideChatGlyph, { size: 30 })),
                  h('div', { className: 'dsh-side-chat-title' }, t(failed ? 'errorTitle' : 'loadingTitle')),
                  h('p', { className: 'dsh-side-chat-copy' }, t(copyKey)),
                  ...(failed ? [] : [h('span', { className: 'dsh-side-chat-spinner', 'aria-hidden': true })]),
                ),
                ...(failed && problem.detail
                  ? [h('details', { className: 'dsh-side-chat-details' },
                      h('summary', null, t('errorDetails')),
                      h('pre', { className: 'dsh-side-chat-detail-text' }, problem.detail),
                    )]
                  : []),
                ...(failed
                  ? [h('div', { className: 'dsh-side-chat-actions' },
                      h('button', {
                        type: 'button',
                        className: 'dsh-side-chat-button dsh-side-chat-button--primary',
                        onClick: retry,
                      }, t('retry')),
                      ...(showOpenInMain
                        ? [h('button', {
                            type: 'button',
                            className: 'dsh-side-chat-button',
                            onClick: openChildInMain,
                          }, t('openInMain'))]
                        : []),
                      h('button', {
                        type: 'button',
                        className: 'dsh-side-chat-button',
                        onClick: backToTools,
                      }, t('backToTools')),
                    )]
                  : []),
              ),
            )
          }

          /** The embedded Conversation occurrence for one side child Session. */
          function SideChatConversationPanel({ sessionId, useSession, useConversation, useSessions, renderFactorySlot }) {
            const session = useSession(value => value)
            const conversation = useConversation(value => value)
            const active = conversation.activeTargets.size > 0
              || (!session.blank && !session.awaitingFirstTurn)
              || session.running
            const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
            const summaryBlank = useSessions(state => state.byId[sessionId]?.blank)
            const settling = shellPhase === 'blank' && session.openState === 'loading' && summaryBlank !== true
            const hero = shellPhase === 'blank' && (session.openState === 'open' || summaryBlank === true)
            const phase = settling ? 'settling' : hero ? 'hero' : 'active'
            return renderFactorySlot('conversation.content', {
              variant: 'embedded',
              phase,
              hero,
              onWorkspaceSelected: openWorkspace,
            }, {
              slots: { views: FixedChatConversationView },
            })
          }

          function SideChatConversationTab(props) {
            const { useTabInfo, useResource, SessionProvider } = props
            const { tab } = useTabInfo()
            const resource = useResource(tab.contentId)
            const reference = resource.value === undefined ? undefined : resource.value.reference
            const foldRef = React.useRef(undefined)
            const [info,show]=React.useState({})
            const [notice,tell]=React.useState('')
            async function details(){
              try{const response=await fetch(CONTEXT_PREF_ENDPOINT+'?details=1&sessionId='+encodeURIComponent(childSessionId))
                if(response.ok)show(await response.json())}catch{tell('无法读取上下文')}
            }
            function draft(text){
              let drafts,conversation
              try{
                const main=sessions.binding(info.parentId)
                conversation=scope.get('conversation')
                const input=conversation.input.for(main.ctx)
                if(['sending','submitting','adjudicating'].includes(input.state.getSnapshot().phase))throw Error()
                drafts=conversation.createDrafts(info.parentId,[new File([text],'侧聊摘录.txt',{type:'text/plain'})],true)
                if(!input.addAttachments(drafts.map(x=>x.id)))throw Error()
                tell('已添加到主对话草稿附件，未发送')
              }catch{if(drafts)conversation.releaseDraftAttachments?.(drafts);tell('请打开主对话，等待输入框空闲')}
            }
            const [contextInjection, setContextInjection] = React.useState(null)
            const [contextSaving, setContextSaving] = React.useState(false)
            const [contextError, setContextError] = React.useState(false)
            React.useLayoutEffect(() => {
              if (reference === undefined || foldRef.current === reference) return
              foldRef.current = reference
              try {
                if (uiConversation && typeof uiConversation.binding === 'function') {
                  uiConversation.binding(reference.sessionId).setInheritedHistoryFolded(true)
                }
              } catch (_foldUnavailable) {
                // The Host still shares the context even if this UI binding cannot fold.
              }
            }, [reference])
            const childSessionId = reference === undefined ? undefined : reference.sessionId
            React.useEffect(() => {
              show({});tell('');setContextInjection(null)
              if (childSessionId === undefined) return undefined
              let cancelled = false
              fetch(`${CONTEXT_PREF_ENDPOINT}?sessionId=${encodeURIComponent(childSessionId)}`, {
                credentials: 'same-origin',
              }).then(response => response.json()).then((data) => {
                if (cancelled) return
                if (data && data.ok === true && typeof data.enabled === 'boolean') setContextInjection(data.enabled)
                else setContextInjection(true)
              }).catch(() => {
                if (!cancelled) setContextError(true)
              })
              return () => { cancelled = true }
            }, [childSessionId])

            async function toggleContextInjection(event,mode,selected=info.selected||[]) {
              if (childSessionId === undefined || contextSaving || contextInjection === null) return
              mode=mode||(contextInjection?'off':'full')
              const next=mode!=='off'
              setContextInjection(next)
              setContextSaving(true)
              setContextError(false)
              try {
                const response = await fetch(CONTEXT_PREF_ENDPOINT, {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ sessionId: childSessionId, enabled: next,mode,selected }),
                })
                const data = await response.json().catch(() => null)
                if (!response.ok || !data || data.ok !== true) throw new Error('context-injection preference rejected')
                await details()
                if (typeof data.enabled === 'boolean') setContextInjection(data.enabled)
              } catch (_requestFailed) {
                setContextInjection(!next)
                setContextError(true)
              } finally {
                setContextSaving(false)
              }
            }

            if (reference === undefined) {
              const loading = resource.status !== 'failed'
              const backToTools = () => {
                try { tab.actions.openTab(GUIDE_KIND, { replaceTab: true }) } catch { /* tab may already be gone */ }
              }
              return h('div', { className: 'dsh-side-chat-conversation', 'aria-busy': loading ? 'true' : undefined },
                h('style', null, CSS + '\n' + CONVERSATION_CSS),
                h('div', { className: 'dsh-side-chat-resource-status', role: loading ? 'status' : 'alert' },
                  h('div', { className: 'dsh-side-chat-resource-message' }, t(loading ? 'openingConversation' : 'openingConversationFailed')),
                  ...(loading ? [] : [h('div', { className: 'dsh-side-chat-actions' },
                    h('button', { type: 'button', className: 'dsh-side-chat-button', onClick: backToTools }, t('backToTools')),
                  )]),
                ),
              )
            }
            const injectionOn = contextInjection === true
            const toggleDisabled = contextInjection === null || contextSaving
            return h('div', { className: 'dsh-side-chat-conversation' },
              h('style', null, CONVERSATION_CSS),
              h('div', {
                className: 'dsh-side-chat-context-bar',
              }, h(EnvironmentCheck),
                h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': injectionOn,
                  className: 'dsh-side-chat-context-toggle',
                  disabled: toggleDisabled,
                  title: t('sharedStatusHint'),
                  onClick: toggleContextInjection,
                },
                  h('span', {
                    className: 'dsh-side-chat-context-switch',
                    'data-on': injectionOn ? 'true' : 'false',
                    'aria-hidden': true,
                  }, h('span', { className: 'dsh-side-chat-context-switch-thumb' })),
                  t('injectContextToggle'),
                ),
                ...(contextInjection === null
                  ? []
                  : [h('span', { className: 'dsh-side-chat-context-note' },
                      t(injectionOn ? 'contextOnNote' : 'contextOffNote'))]),
                ...(contextError
                  ? [h('span', { className: 'dsh-side-chat-context-error', role: 'alert' }, t('contextToggleFailed'))]
                  : []),
              ),
              h(LinkInbox,{caption:'加入此侧聊草稿',disabled:!childSessionId,accept:async item=>{
                const session=childSessionId
                const memory=linkHub.plugins.has('project-memory')
                let boundary='未启用项目记忆'
                if(memory){
                  const r=await fetch('/api/project-memory/scope?sessionId='+encodeURIComponent(session),{cache:'no-store'})
                  if(!r.ok)throw Error('无法核对项目记忆范围')
                  const {scope:policy}=await r.json()
                  if(!policy||policy.locked)throw Error('项目记忆异常，暂不接收')
                  boundary=(policy.projectTitle||'未归属项目')+' · '+(policy.public?'公开记忆':policy.independent?'独立记忆':'共享记忆')
                }
                if(!window.confirm(boundary+'\n确认将 '+item.name+' 加入此侧聊草稿？请勿跨项目传递私有资料。不会自动发送。'))throw Error('已取消')
                const conversation=scope.get('conversation')
                const input=conversation.input.for(sessions.binding(session).ctx)
                if(['sending','submitting','adjudicating'].includes(input.state.getSnapshot().phase))throw Error('请等待侧聊输入框空闲')
                const drafts=conversation.createDrafts(session,[new File([item.text],'讨论内容.txt',{type:'text/plain'})],true)
                try{if(!input.addAttachments(drafts.map(x=>x.id)))throw Error('请先打开侧聊')}
                catch(e){conversation.releaseDraftAttachments?.(drafts);throw e}
              }}),
              h('details',{style:{padding:'4px 10px',maxHeight:230,overflow:'auto'},onToggle:e=>{if(e.currentTarget.open)details()}},
                h('summary',null,'上下文与草稿 · 约 '+(info.tokens??'—')+' tokens（仅新增注入）'),
                h('select',{disabled:contextSaving,value:info.mode||(injectionOn?'full':'off'),onChange:e=>toggleContextInjection(e,e.target.value)},...['独立','轻量','智能','完整'].map((label,i)=>h('option',{key:i,value:['off','light','smart','full'][i]},label))),
                h('button',{onClick:details},'刷新'),h('p',null,'不勾选时按模式自动同步。独立模式保留分叉前历史。'),
                info.items?.map(x=>h('label',{key:x.seq,style:{display:'block'}},h('input',{type:'checkbox',disabled:contextSaving||!injectionOn,checked:info.selected.includes(x.seq),onChange:e=>toggleContextInjection(e,info.mode,e.target.checked?info.selected.concat(x.seq):info.selected.filter(y=>y!==x.seq))}),x.text)),
                info.replies?.map(x=>h('div',{key:x.seq},h('button',{onClick:()=>draft(x.text)},'加入主草稿 · '+x.text.slice(0,28)),
                  linkOut('data-space','保存摘录',()=>({name:'侧聊摘录.txt',text:x.text})),linkOut('translate-excel','翻译摘录',()=>({name:'侧聊摘录.txt',text:x.text})))),notice),
              h('div', { className: 'dsh-side-chat-conversation-body' },
                h(SessionProvider, { session: reference }, props.renderSlot(CONVERSATION_SLOT, {})),
              ),
            )
          }

          function SideChatTab(props) {
            const { tab } = props.useTabInfo()
            if (parseSideChatAddress(tab.contentId) !== undefined) return h(SideChatConversationTab, props)
            return h(SideChatLauncher, props)
          }

          scope.effect(
            () => resources.register({
              protocol: RESOURCE_PROTOCOL,
              async *open(address, { signal }) {
                const childId = parseSideChatAddress(address)
                if (childId === undefined) throw new Error(`invalid side-chat resource address: ${address}`)
                if (signal.aborted) return
                const reference = sessions.retain(childId, {
                  source: 'sidebarChat',
                  facets: { conversation: true },
                  signal,
                })
                try {
                  yield { ok: true, value: { reference } }
                  await waitForAbort(signal)
                } finally {
                  reference.release()
                }
              },
            }),
            'side-chat: conversation resource',
          )

          scope.effect(
            () => sidebarRightTabs.register({
              id: TAB_ID,
              kind: TAB_KIND,
              patterns: [`${ADDRESS_PREFIX}**`],
              priority: 'extension',
              canOpen: address => parseSideChatAddress(address) !== undefined,
              title: (address) => {
                const childId = parseSideChatAddress(address)
                if (childId === undefined) return t('tabTitle')
                const summary = sessions.list.getSnapshot().byId[childId]
                return summary?.displayTitle ?? summary?.title ?? t('tabTitle')
              },
              guide: [{
                id: GUIDE_ID,
                order: GUIDE_ORDER,
                title: () => t('guideTitle'),
                description: () => t('guideDescription'),
                icon: SideChatGlyph,
              }],
            }),
            'side-chat: guide entry and tab type',
          )

          scope.effect(
            () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
              name: 'sidebar.right.pane.tab',
              key: TAB_ID,
              children: { [CONVERSATION_SLOT]: { kind: 'single', scope: 'session' } },
            }, SideChatTab)),
            'side-chat: launcher and conversation tab body',
          )

          scope.effect(
            () => scope.slots.inject(CONVERSATION_SLOT, () => scope.slots.register({
              name: CONVERSATION_SLOT,
            }, SideChatConversationPanel)),
            'side-chat: embedded conversation',
          )
        })
      },
      ...(typeof globalThis !== 'undefined' && globalThis.__DSH_SIDE_CHAT_TEST__ === true
        ? {
            __testing: {
              STRINGS,
              CSS,
              CONVERSATION_CSS,
              TAB_ID,
              TAB_KIND,
              GUIDE_ID,
              GUIDE_ORDER,
              CONVERSATION_SLOT,
              sideChatAddress,
              parseSideChatAddress,
              errorCodeOf,
              errorCopyKeyOf,
              errorDetailOf,
              latestDurableSeq,
              buildForkOptions,
              forkSideChat,
            },
          }
        : {}),
    }
  },
})
