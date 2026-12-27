const dialog = document.querySelector('#phonebook')
const field = dialog.querySelector('.question-box textarea')
const send = dialog.querySelector('.question-box button')
const start = dialog.querySelector('.begin')
const historyList = dialog.querySelector('.transcript')
const follow = dialog.querySelector('.follow')
const restart = dialog.querySelector('.restart')
const endpoint = location.protocol === 'file:' ? '' : document.querySelector('meta[name="desk-api"]').content.trim()
if (endpoint) {
  dialog.querySelector('.mast>div>p').hidden = true
  dialog.querySelector('.mast details').hidden = false
  field.setAttribute('aria-describedby','ai-note')
}
const essay = document.querySelector('#writing .ielts a')
const sources = {
  essay:['cassette',essay?.textContent || 'Writing',essay?.href || '#writing'],
  project:['computer','OnePage Focus','#projects'],
  demo:['computer','Watch the demo','#demo'],
  bio:['travel','About me','#coffee'],
  coffee:['coffee','Plan a coffee chat','#coffee'],
  book:['book','Self as Method','#self-as-method'],
  note:['star','Read the note','#going-first'],
  picks:['headphones','My picks','#picks'],
  thoughts:['star','Thoughts','#thoughts'],
  journey:['travel','Journey','#journey'],
  socials:['phone','Get in touch','#socials'],
  email:['phone','Email me this question',email]
}
// Prompts and suggested follow-ups only. The page and Worker share the same evidence.
const facts = typeof deskFacts === 'undefined' ? {} : deskFacts
const archive = typeof deskPassages === 'undefined' ? [] : deskPassages
const articleLinks = new Map([...document.querySelectorAll('#writing h3 a')].map(a => [a.textContent,a.href]))
const notes = {
  why:['Why did you build OnePage Focus?', 'how','delay'],
  how:['How does it work?', 'why','install'],
  project:['What are you building?', 'why','how'],
  study:['What do you study at NJU?', 'njuOpinion','social'],
  njuOpinion:['What’s it like to study at NJU?', 'njuLunch','njuCourses','njuFood'],
  njuLunch:['Did you give a book talk too?', 'njuCourses','njuFood'],
  njuCourses:['Which classes stood out to you?', 'social','njuFood'],
  njuFood:['What’s your favorite dining hall dish?', 'njuLunch','njuCourses'],
  social:['What was your first year in social sciences like?', 'njuCourses','study'],
  ielts:['', 'turn','score'],
  turn:['How did you start preparing?', 'score','note','listening'],
  note:['What does “Start before you’re ready” mean to you?', 'turn','score'],
  score:['How did the exam go?', 'turn','note','speaking'],
  topics:['What could we talk about?', 'coffee','study'],
  coffee:['Can we grab coffee in Xianlin?', 'topics'],
  book:['Which book do you keep revisiting?', 'note'],
  journey:['Where are you from?', 'study','travel'],
  now:['What are you up to?', 'project','study'],
  install:['How do I install it?', 'how'],
  contribute:['Can I help?', 'install'],
  writing:['What have you written?', 'book','social'],
  podcast:['Any podcast recommendations?', 'episode','book'],
  episode:['Which episode should I try?', 'book'],
  interviews:['Why WhynotTV?', 'episode'],
  youth:['What’s Qing Dao Kuai Ma about?', 'podcast'],
  dots:['What’s a quote you like?', 'note','travel'],
  attention:['What do you like about AI?', 'why','how','phone'],
  curiosity:['What matters most in the age of AI?', 'attention','enfp'],
  contact:['How can I get in touch?', 'coffee'],
  speaking:['How did you practice IELTS speaking?', 'listening','writingPrep'],
  listening:['How did you practice IELTS listening?', 'speaking','writingPrep'],
  writingPrep:['How did you prepare for IELTS writing?', 'speaking','score'],
  delay:['What distracted you while you waited for AI?', 'why','how'],
  enfp:['What’s your personality type?', 'curiosity'],
  travel:['Why do you like to travel?', 'dots'],
  phone:['How do you feel about scrolling on your phone?', 'attention'],
  passage:[''],
  advice:[''],
  unknown:['', 'njuOpinion','why']
}
const zhPrompts = {
  njuOpinion:'你觉得南大怎么样？',njuLunch:'你自己也在午餐会上讲过书吗？',
  njuCourses:'选课有什么惊喜和遗憾？',njuFood:'南大食堂你最爱吃什么？',
  social:'在南大读社科是什么体验？',study:'你在南大学什么？',
  why:'为什么会做「一页专注」？',how:'这个插件怎么用？',install:'怎么安装？',
  delay:'等 AI 回复的时候，你会分心吗？',coffee:'可以约你喝咖啡吗？',topics:'我们可以聊些什么？',
  book:'哪本书你会反复读？',attention:'你最喜欢 AI 的哪一点？',phone:'你怎么看待自己刷手机这件事？',
  score:'后来雅思考得怎么样？',turn:'你是怎么开始备考的？',speaking:'你是怎么练口语的？',
  listening:'听力怎么练？',writingPrep:'写作呢？',note:'为什么说要先开始？',
  enfp:'你的 MBTI 是什么？',curiosity:'AI 时代，你觉得什么最重要？',travel:'为什么喜欢旅行？',
  dots:'你喜欢哪句话？',project:'你最近做了什么？',podcast:'有没有推荐的播客？'
}
let previous, lastContext = ''
function element(parent, tag, text = '', name = '') {
  const node = document.createElement(tag)
  node.className = name
  node.textContent = text
  parent.append(node)
  return node
}
function suggest(id,chinese) {
  const text = chinese ? zhPrompts[id] : notes[id][0]
  if (!text || !facts[id]?.lines.length) return
  const button = element(follow,'button',text)
  button.onclick = event => {
    answer(text,id)
    if (!event.detail) {
      const reply = historyList.lastElementChild.querySelector('.reply')
      reply.tabIndex = -1
      reply.focus({preventScroll:true})
    }
  }
}
function localAnswer(text,id) {
  const chinese = /\p{Script=Han}/u.test(text)
  const fact = facts[id]
  if (id==='passage' && archive.length) {
    const [hit] = searchWriting(archive,text,lastContext)
    if (hit?.score>=1) {
      const answer = (chinese ? '我在《'+hit.title+'》里写过：\n' : 'Here’s a passage from my post “'+hit.title+'”:\n') + hit.quote
      return {answer,source:'writing',citations:[{...hit,sentence:answer}]}
    }
  }
  if (!fact?.lines.length) return {
    answer:chinese ? '我没找到能回答这个问题的原文。可以直接发邮件问我。' : 'I couldn’t find a passage that answers this. You can email me directly.',
    source:'email'
  }
  const citations = fact.lines.map(({en,zh,title,url,platform,quote}) => ({
    sentence:chinese ? zh : en,title,url,platform,quote
  }))
  return {answer:citations.map(line => line.sentence).join(chinese ? '' : ' '),source:fact.source,citations}
}

// Keep only consecutive cloud replies. Local questions stay in the browser.
const recent = []
let pending
async function requestAnswer(question, signal, topic) {
  const response = await fetch(endpoint, {
    method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
    credentials:'omit', referrerPolicy:'no-referrer', signal,
    body:JSON.stringify({question,history:recent,topic})
  })
  if (!response.ok) throw Error(response.headers.get('X-Desk-Limit') || 'Unavailable')
  const data = await response.json()
  if (typeof data?.answer !== 'string' || !data.answer.trim() || data.answer.length > 700) throw Error('No answer')
  return data
}

// The Worker looks up source URLs in Yining’s catalogue. Check them again here.
function citationURL(raw,title) {
  const site = 'https://yiningwang32.github.io'
  if (typeof raw !== 'string' || !/^(https:\/\/|#|\/blog\/)/.test(raw) || /[\s\\]/.test(raw)) return
  let url
  try { url = new URL(raw,site) } catch { return }
  if (url.username || url.password) return
  const {origin,pathname,search,hash} = url
  if (origin === site) {
    if ((pathname === '/' || pathname === '/index.html') && !search && hash) return hash
    if (pathname.startsWith('/blog/') && !search && !hash && articleLinks.has(title)) return articleLinks.get(title)
    if (pathname.startsWith('/blog/') || raw.startsWith('https://')) return url.href
  }
  if (origin === 'https://mp.weixin.qq.com' && (/^\/s\/[^/]/.test(pathname) || (pathname === '/s' && search))) return articleLinks.get(title) || url.href
  if (origin === 'https://www.xiaohongshu.com' && /^\/(explore|discovery\/item|user\/profile)\/[^/]/.test(pathname)) return url.href
  if (origin === 'https://xhslink.cn' && pathname.length > 1) return url.href
}
function cite(parent,label,href,title) {
  const link = element(parent,'a',label,'citation')
  link.href = href
  link.title = title
  if (href.startsWith('#')) link.onclick = closeDesk
  else { link.target = '_blank'; link.rel = 'noopener noreferrer' }
}
// Only paragraphs, bullet points and emphasis. Model text never becomes HTML.
function replyBlocks(parent,text) {
  let list
  for (const line of text.trim().split(/\n+/)) {
    const bullet = /^-\s+/.test(line)
    if (!bullet) list = null
    else if (!list) list = element(parent,'ul')
    const block = list ? element(list,'li') : element(parent,'p')
    const parts = line.replace(/^-\s+/,'').split(/\*\*([^*]+)\*\*/g)
    parts.forEach((part,i)=>i%2 ? element(block,'strong',part) : block.append(part))
  }
}
function inlineSource(response,sentence,title,label,href) {
  const text = sentence.trim().replace(/^-\s+/,'').replace(/\*\*([^*]+)\*\*/g,'$1')
  if (!text) return false
  for (const block of response.querySelectorAll('p,li')) {
    const at = block.textContent.indexOf(text)
    if (at < 0) continue
    const mentioned = [title,label].find(name=>text.includes(name)) || (text.length<=56 && !/[。！？.!?]$/.test(text) ? text : null)
    let offset = at + (mentioned ? text.indexOf(mentioned) : text.replace(/[。！？.!?]$/,'').length)
    const walker = document.createTreeWalker(block,NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (offset > node.length || (mentioned && offset===node.length)) { offset -= node.length; continue }
      if (mentioned && !node.data.startsWith(mentioned,offset)) return false
      const rest = node.splitText(offset)
      const fragment = document.createDocumentFragment()
      if (mentioned) rest.deleteData(0,mentioned.length)
      else fragment.append(response.lang ? '（见《' : ' (see ')
      cite(fragment,mentioned===text ? text : label,href,title)
      if (!mentioned) fragment.append(response.lang ? '》）' : ')')
      rest.before(fragment)
      return true
    }
  }
  return false
}
function replySources(turn,answer,citations,chinese,response) {
  const grouped = new Map()
  for (const {url,title,quote,sentence,anchor} of citations) {
    const href = citationURL(url,title)
    if (!href || !title || !quote) continue
    if (!grouped.has(href)) grouped.set(href,{title,quotes:new Set(),sentences:[]})
    const group = grouped.get(href)
    group.quotes.add(quote)
    if (typeof sentence==='string') group.sentences.push(typeof anchor==='string' && anchor && sentence.includes(anchor) ? anchor : sentence)
  }
  for (const [href,{title,quotes,sentences}] of grouped) {
    const label = title.replace(/^(?:\d+#\s*|0\d\s*|\d{2}\s+)/,'') || title
    const inline = response && sentences.some(s=>inlineSource(response,s,title,label,href))
    const displayed = [...quotes].every(q=>answer.includes(q))
    if (inline && displayed) continue
    const row = element(turn,'div','','references')
    if (!inline) cite(row,label+(href.startsWith('#')?' →':' ↗'),href,title)
    if (displayed) continue
    const details = element(row,'details')
    element(details,'summary',chinese ? '看原文' : 'Excerpt').title = label
    element(details,'blockquote',[...quotes].join('\n\n'))
    details.ontoggle = () => { if (details.open) row.scrollIntoView({block:'nearest'}) }
  }
}
function showReply(turn,response,answer,citations,source) {
  if (source==='advice') {
    response.replaceChildren()
    element(response,'small',response.lang ? 'AI 建议' : 'AI suggestion','advice-label')
    replyBlocks(response,answer)
    if (Array.isArray(citations)) replySources(turn,answer,citations,response.lang,response)
    return
  }
  response.textContent = answer
  if (!Array.isArray(citations) || !citations.length) return
  // Keep the original text if the sentences don’t line up with the answer.
  let rest = answer
  const parts = []
  for (const item of citations) {
    const line = typeof item?.sentence === 'string' && item.sentence.trim()
    if (!line || !rest.trimStart().startsWith(line)) return
    const end = rest.indexOf(line) + line.length
    parts.push({text:rest.slice(0,end),href:citationURL(item.url,item.title),title:item.title,quote:item.quote})
    rest = rest.slice(end)
  }
  if (rest.trim()) return
  if (source==='writing' || source==='social') {
    response.replaceChildren()
    replyBlocks(response,answer)
    replySources(turn,answer,citations,response.lang)
    return
  }
  const primary = sources[source]?.[2]
  if (primary && parts.every(part => part.href === primary)) return
  response.textContent = ''
  const refs = new Map()
  for (const {text,href,title,quote} of parts) {
    response.append(text)
    if (!href || typeof title !== 'string' || !title.trim()) continue
    if (!refs.has(href)) {
      const label = '[' + (refs.size + 1) + ']'
      refs.set(href,{label,title})
      if (href !== primary) cite(turn,label + ' ' + title,href,title)
    }
    const ref = refs.get(href)
    cite(response,ref.label,href,typeof quote === 'string' && quote.trim() ? quote : ref.title)
  }
  response.append(rest)
  return refs.get(primary)?.label
}

// The model can pick a label, never the destination of a link.
function addSource(turn,ref,mail,number) {
  if (typeof ref !== 'string' || !Object.hasOwn(sources,ref)) return
  const link = element(turn,'a','','source')
  const [icon,label,href] = sources[ref]
  if (ref === 'email') {
    link.href = mail.href
    link.textContent = (turn.querySelector('.reply').lang ? '发邮件问我' : label)+' ↗'
    return
  }
  link.href = href
  link.classList.add(icon)
  element(link,'i').setAttribute('aria-hidden','true')
  element(link,'span',(number ? number + ' ' : '') + label+' ↗')
  if (href.startsWith('#')) link.onclick = event => {
    closeDesk()
    if (ref === 'coffee') {
      event.preventDefault()
      const invite = document.querySelector('.invite details')
      invite.open = true
      if (location.hash === '#coffee' || location.hash === '#invitation') invite.scrollIntoView({block:'center'})
      else location.hash = '#invitation'
    }
  }
  else { link.target = '_blank'; link.rel = 'noopener' }
}
function updateInput() {
  send.disabled = Boolean(pending) || !field.value.trim()
  field.style.height = 'auto'
  if (field.value) field.style.height = field.scrollHeight+'px'
}
function cancelAnswer() {
  if (!pending) return
  pending.abort()
  pending = null
  historyList.lastElementChild.remove()
  start.hidden = Boolean(historyList.childElementCount)
  restart.hidden = !start.hidden
  follow.hidden = false
  updateInput()
}
async function answer(text,id) {
  if (pending) return
  const chinese = /\p{Script=Han}/u.test(text)
  let result = matchQuestion.chatReply(id,chinese ? 'zh' : 'en')
  if (!result && !['private','unknown','advice'].includes(id) && !facts[id]?.lines.length) id = 'passage'
  start.hidden = true
  restart.hidden = false
  follow.hidden = true
  const turn = element(historyList,'div','','turn')
  const line = element(turn,'div','','outgoing')
  const mail = element(line,'a','✉')
  mail.title = 'Email me this question'
  mail.setAttribute('aria-label', mail.title)
  mail.href = email + '?subject=Ask%20me%20anything&body=' + encodeURIComponent(text)
  element(line,'p',text)
  const area = dialog.querySelector('.pages')
  const response = element(turn,'div',chinese ? '让我想想…' : 'Let me think…','reply')
  if (chinese) response.lang = 'zh-CN'
  area.scrollTop = area.scrollHeight
  const online = id==='passage' || id==='advice'
  if (!online) recent.length = 0
  if (endpoint && online) {
    const request = new AbortController()
    pending = request
    updateInput()
    const timeout = setTimeout(() => request.abort(), 20000)
    try {
      const topic = id==='advice' && facts[previous] && /^(那我|我也|如果是我|what about me|how about me)/i.test(text) ? previous : undefined
      const data = await requestAnswer(text,request.signal,topic)
      if (pending !== request) return
      const verified = c => p => p.url===c.url && p.title===c.title && p.quote===c.quote
      if (data.id==='advice' && id==='advice' && Array.isArray(data.citations)) {
        const citations = data.citations.filter(c=>archive.some(verified(c)) || Object.values(facts).some(f=>f.lines.some(verified(c))))
        result = {answer:data.answer,source:'advice',citations}
      } else if (data.id==='passage' && Array.isArray(data.citations) && data.citations.length &&
          data.citations.every(c=>archive.some(verified(c))) &&
          data.citations.map(c=>c.sentence).join(chinese?'':' ')===data.answer) {
        id = 'passage'
        result = {...data,source:'writing'}
      } else {
        if (Object.hasOwn(facts,data.id) && Object.hasOwn(notes,data.id)) id = data.id
        else if (data.id==='unknown') id = 'unknown'
        result = localAnswer(text,id)
      }
      recent.push({question:text,answer:result.answer.slice(0,700)})
      if (recent.length > 3) recent.shift()
    } catch (error) {
      if (pending !== request) return
      let message = chinese ? 'AI 暂时不可用，请稍后再试。' : 'AI is unavailable right now. Try again later.'
      if (error.message==='burst') message = chinese ? '提问有点快，过一分钟再试。' : 'Please wait a minute before asking again.'
      if (error.message==='daily') message = chinese ? '今天的全站 AI 问答次数已用完，北京时间早上 8 点恢复。' : 'The site’s daily AI limit resets at 08:00 Beijing time.'
      if (id==='advice') result = {answer:message,source:'email'}
      else element(turn,'p',message,'hint')
    } finally {
      clearTimeout(timeout)
    }
    pending = null
    updateInput()
  }
  const {answer:reply,source,citations} = result || localAnswer(text,id)
  if (source === 'email') id = 'unknown'
  const number = showReply(turn,response,reply,citations,source)
  if (source!=='social' && source!=='advice') addSource(turn,source,mail,number)
  previous = id
  lastContext = source==='email' || source==='chat' ? '' : text+' '+(citations?.[0]?.title || '')+' '+reply
  follow.replaceChildren()
  if (source==='chat') return
  follow.hidden = false
  for (const key of notes[id].slice(1)) suggest(key,chinese)
  area.scrollTop = turn.offsetTop - area.offsetTop - 10
}
function closeDesk() {
  cancelAnswer()
  dialog.close()
}
const dial = document.querySelector('.dial')
if (matchMedia('(pointer:coarse)').matches) field.removeAttribute('autofocus')
dial.onclick = () => dialog.showModal()
dialog.querySelector('.close').onclick = closeDesk
dialog.onclick = e => {if (e.target === dialog) closeDesk()}
dialog.oncancel = cancelAnswer
restart.onclick = () => {
  cancelAnswer()
  recent.length = 0
  historyList.replaceChildren()
  follow.replaceChildren()
  previous = undefined
  lastContext = ''
  restart.hidden = true
  start.hidden = false
  field.value = ''
  updateInput()
  field.focus({preventScroll:true})
}
field.oninput = updateInput
field.onkeydown = event => {
  if (event.key==='Enter' && !event.shiftKey && !event.isComposing && event.keyCode!==229) {
    event.preventDefault()
    if (!send.disabled) field.form.requestSubmit()
  }
}
field.form.onsubmit = e => {
  e.preventDefault()
  const text = field.value.trim()
  if (!text || pending) return
  field.value = ''
  updateInput()
  answer(text,matchQuestion(text,previous))
  field.focus({preventScroll:true})
}
function openFromLink() {
  if (location.hash === '#hello' && !dialog.open) dial.click()
}
window.addEventListener('hashchange',openFromLink)
openFromLink()
