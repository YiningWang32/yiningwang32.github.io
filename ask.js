const dialog = document.querySelector('#phonebook')
const field = dialog.querySelector('.question-box input')
const send = dialog.querySelector('.question-box button')
const start = dialog.querySelector('.begin')
const historyList = dialog.querySelector('.transcript')
const follow = dialog.querySelector('.follow')
const restart = dialog.querySelector('.restart')
const endpoint = location.protocol === 'file:' ? '' : document.querySelector('meta[name="desk-api"]').content.trim()
const cloud = dialog.querySelector('#use-ai')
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
const articleLinks = new Map([...document.querySelectorAll('#writing h3 a')].map(a => [a.textContent,a.href]))
const socialArticle = facts.social?.lines.at(-1)
if (socialArticle) sources.social = ['book',socialArticle.title,citationURL(socialArticle.url,socialArticle.title)]
const notes = {
  why:['Why did you build OnePage Focus?', 'how','delay'],
  how:['How does it work?', 'why','install'],
  project:['What are you building?', 'why','how'],
  study:['What do you study at NJU?', 'social','coffee'],
  social:['What was it like studying social sciences at NJU?', 'study','topics'],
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
  unknown:['', 'project','study']
}
let previous
function matchQuestion(text) {
  if (/\bc?gpa\b|grade point average|绩点|phone number|salary|手机号|工资/i.test(text)) return 'unknown'
  if (/社会科学(?:[实试]验班|大类|专业|分流)|社科(?:[实试]验班|大类|分流)|南大社科|南京大学社科|social sciences?\b/i.test(text)) {
    return /分数|录取|名额|政策|排名|招生|分流规则|cutoff|admission|quota/i.test(text) ? 'unknown' : 'social'
  }
  const asksScore = /scor|band|result|grade|\bmarks?\b|what did .*get|how did .*do (on|in)|几分|多少分|考了?多少|分数|成绩|结果|考得怎么样/i.test(text)
  if (asksScore && /speaking|reading|writing|口语|阅读|写作|作文/i.test(text)) return 'unknown'
  if (/enfp|mbti|personality type|性格类型/i.test(text)) return 'enfp'
  if (/travel|旅行|旅游/i.test(text)) return 'travel'
  if (/scroll|screen time|phone habit|刷手机|玩手机|屏幕时间/i.test(text)) return 'phone'
  if (/(wait|等).*(AI|GPT|答复|回复|回答)|(AI|GPT).*(wait|等|delay|分心|走神)/i.test(text)) return 'delay'
  if (/talk about|chat about|interests?|curious about|聊什么|兴趣|感兴趣/i.test(text)) return 'topics'
  if (/coffee|meet up|grab a cup|make friends|alumn|xianlin|gulou|约聊|咖啡|交朋友|校友|仙林|鼓楼/i.test(text)) return 'coffee'
  if (/contribute|collaborat|help (out|with) (the project|onepage)|合作|贡献/i.test(text)) return 'contribute'
  if (/github|install|download|安装|下载/i.test(text)) return 'install'
  if (/one\s?page|focus|project|extension|bilibili|built|build|demo|video|插件|项目|一页专注|演示|防分心|首页推荐|屏蔽推荐/i.test(text)) {
    if (/why|inspir|motivat|为什么|为啥|初衷/i.test(text)) return 'why'
    if (/how.*work|demo|video|怎么用|演示/i.test(text)) return 'how'
    return 'project'
  }
  if (/hometown|journey|zhangjiagang|jiangsu|where.*from|家乡|江苏|张家港|哪里人/i.test(text)) return 'journey'
  if (/where.*study|what.*study|what.*major|who is yining|who are you|university|college|nanjing|\bnju\b|introduce yourself|about yourself|专业|读什么|学校|大学|哪里.*(读书|上学)|南京|自我介绍|你是谁/i.test(text)) return 'study'
  if (/ielts|雅思|how did the exam go|口语|听力|作文|精听/i.test(text) || ['ielts','turn','score','note','writing','speaking','listening','writingPrep'].includes(previous)) {
    if (asksScore || /how.*exam go|how did.*do/i.test(text)) return 'score'
    if (/speaking|口语|英语角/i.test(text)) return 'speaking'
    if (/listening|听力|精听/i.test(text)) return 'listening'
    if (/writing|作文|写作/i.test(text)) return 'writingPrep'
    if (/when.*(take|sit|exam|test)|exam date|哪天|几月|什么时候|啥时候/i.test(text)) return 'score'
    if (/chang|got you started|next|then|encourag|后来|之后/i.test(text)) return 'turn'
    if (/ielts|雅思|^why\b|^为什么[？?]?$/i.test(text)) return 'ielts'
  }
  if (/^now\b|you (up to|working on|busy with|doing (now|lately|these days))|final exams?|(?:最近|现在).*(忙|做|干|准备)|近况|期末考试/i.test(text)) return 'now'
  if (/steve jobs|quote|dots|乔布斯|名言/i.test(text)) return 'dots'
  if (/curiosity|judg(e)?ment|hands dirty|matters most|skills|好奇心|判断力|实践能力|什么最重要/i.test(text)) return 'curiosity'
  if (/going first|ready|prepared|start|principle|^thoughts$|准备好|先开始|迈出第一步/i.test(text)) return 'note'
  if (/\bbooks?\b|self as method|xiang biao|wu qi|reading|书籍|哪本书|把自己作为方法|推荐.*书|项飙/i.test(text)) return 'book'
  if (/qing dao|qingdao|轻刀快马/i.test(text)) return 'youth'
  if (/episode|jiayi weng|翁家翌|翁嘉毅|哪一?期/i.test(text)) return 'episode'
  if (/whynot|why not\s?tv|tairan|何泰然/i.test(text)) return 'interviews'
  if (/podcast|播客|picks/i.test(text)) return 'podcast'
  if (/attention|distract|best thing about AI|注意力/i.test(text)) return 'attention'
  if (['project','why','how','install'].includes(previous)) {
    if (/^why\b|inspir|为什么/i.test(text)) return 'why'
    if (/how.*work|怎么用|哪些网站/i.test(text)) return 'how'
  }
  if (/writ(e|ing|ten)|essay|article|blog|\bposts?\b|文章|博客|帖子|笔记|写过/i.test(text)) return 'writing'
  if (/contact|e-?mail|reach you|socials|say hello|微信号|小红书账号|抖音号|邮箱|怎么联系|^(xiaohongshu|wechat|douyin|微信|小红书|抖音|公众号)[？?]?$/i.test(text)) return 'contact'
  return 'unknown'
}
function element(parent, tag, text = '', name = '') {
  const node = document.createElement(tag)
  node.className = name
  node.textContent = text
  parent.append(node)
  return node
}
function suggest(container, id) {
  const [text] = notes[id]
  const button = element(container, 'button', '', sources[facts[id]?.source]?.[0] || 'star')
  if (container !== follow) element(button, 'i').setAttribute('aria-hidden','true')
  element(button, 'span', text)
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
  if (!fact?.lines.length) return {
    answer:chinese ? '我没找到能回答这个问题的原文。可以直接发邮件问我。' : 'I couldn’t find a passage that answers this. You can email me directly.',
    source:'email'
  }
  const citations = fact.lines.map(({en,zh,title,url,platform,quote}) => ({
    sentence:chinese ? zh : en,title,url,platform,quote
  }))
  return {answer:citations.map(line => line.sentence).join(chinese ? '' : ' '),source:fact.source,citations}
}

// Only successful AI exchanges from the current opt-in can be shared again.
const recent = []
let pending
async function requestAnswer(question, signal) {
  const response = await fetch(endpoint, {
    method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
    credentials:'omit', referrerPolicy:'no-referrer', signal,
    body:JSON.stringify({question,history:recent})
  })
  if (!response.ok) throw Error('Unavailable')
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
    if (pathname.startsWith('/blog/') && !search && !hash && essay?.pathname?.replace(/index\.html$/,'').endsWith(pathname)) return essay.href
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
function showReply(turn,response,answer,citations,source) {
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
    link.textContent = label+' ↗'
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
  const response = element(turn,'p','Looking through my writing…','reply')
  if (/\p{Script=Han}/u.test(text)) response.lang = 'zh-CN'
  area.scrollTop = area.scrollHeight
  let result
  if (endpoint && cloud.checked && id !== 'social') {
    const request = new AbortController()
    pending = request
    updateInput()
    const timeout = setTimeout(() => request.abort(), 20000)
    try {
      const data = await requestAnswer(text,request.signal)
      if (pending !== request) return
      // Older Workers returned third-person prose. Use only a known card ID.
      if (typeof data.id === 'string' && Object.hasOwn(notes,data.id)) id = data.id
      result = localAnswer(text,id)
      recent.push({question:text,answer:result.answer.slice(0,700)})
      if (recent.length > 3) recent.shift()
    } catch {
      if (pending !== request) return
      element(turn,'p','AI is unavailable. I’ll use the notes on this page.','hint')
    } finally {
      clearTimeout(timeout)
    }
    pending = null
    updateInput()
  }
  const {answer:reply,source,citations} = result || localAnswer(text,id)
  if (source === 'email') id = 'unknown'
  const number = showReply(turn,response,reply,citations,source)
  addSource(turn,source,mail,number)
  previous = id
  follow.replaceChildren()
  follow.hidden = false
  for (const key of notes[id].slice(1)) if (facts[key]) suggest(follow,key)
  if (historyList.childElementCount > 3) historyList.firstElementChild.remove()
  area.scrollTop = turn.offsetTop - area.offsetTop - 10
}
function closeDesk() {
  cancelAnswer()
  dialog.close()
}
cloud.checked = false
dialog.querySelector('.ai-choice').hidden = !endpoint
cloud.onchange = () => {
  cancelAnswer()
  recent.length = 0
}
for (const id of ['why','study','book','coffee']) suggest(dialog.querySelector('.suggestions'),id)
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
  restart.hidden = true
  start.hidden = false
  field.value = ''
  send.disabled = true
  start.querySelector('button').focus({preventScroll:true})
}
field.oninput = updateInput
field.form.onsubmit = e => {
  e.preventDefault()
  const text = field.value.trim()
  if (!text || pending) return
  field.value = ''
  send.disabled = true
  answer(text,matchQuestion(text))
  field.focus({preventScroll:true})
}
function openFromLink() {
  if (location.hash === '#hello' && !dialog.open) dial.click()
}
window.addEventListener('hashchange',openFromLink)
openFromLink()
