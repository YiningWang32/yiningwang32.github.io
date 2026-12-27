const dialog = document.querySelector('#phonebook')
const field = dialog.querySelector('.question-box input')
const send = dialog.querySelector('.question-box button')
const start = dialog.querySelector('.begin')
const historyList = dialog.querySelector('.transcript')
const follow = dialog.querySelector('.follow')
const restart = dialog.querySelector('.restart')
const endpoint = document.querySelector('meta[name="desk-api"]').content.trim()
const cloud = dialog.querySelector('#use-ai')
const essay = document.querySelector('#writing .ielts a')
const sources = {
  essay:['cassette',essay?.textContent || 'Writing',essay?.href || '#writing'],
  project:['computer','OnePage Focus','#projects'],
  demo:['computer','Watch the demo','#demo'],
  bio:['travel','Meet Yining','#coffee'],
  coffee:['coffee','Plan a coffee chat','#coffee'],
  book:['book','Self as Method','#self-as-method'],
  note:['star','Read the note','#going-first'],
  picks:['headphones','Yining’s picks','#picks'],
  thoughts:['star','Thoughts','#thoughts'],
  journey:['travel','Journey','#journey'],
  socials:['phone','Get in touch','#socials'],
  email:['phone','Email this question to Yining',email]
}
// Opening questions and local answers, also used when the AI is unavailable.
const notes = {
  why:['Why build OnePage Focus?', 'Yining opened Bilibili to look for a probability lecture. A recommended video caught her eye before she even typed anything. By the time she looked up, the afternoon was gone.', 'project', 'how'],
  how:['How does it work?', 'It replaces the feeds on Bilibili and Xiaohongshu with a search box. Once you find your lecture, you can ask the extension to keep you on that tab.', 'demo','why'],
  project:['What projects is she working on?', 'Yining built OnePage Focus, a browser extension that hides distracting feeds while you study. It started with a probability lecture she never got around to searching for.', 'project','why','how'],
  study:['What does she study at NJU?', 'Yining is a second-year information management student at Nanjing University. She’s based on the Xianlin campus.', 'bio','topics','coffee'],
  ielts:['Why wait a year to take IELTS?', 'On her first practice test, Yining got a 5 in listening and a 5.5 in reading. She was afraid of getting a low score. She’d been treating the score she wanted as the minimum she needed just to start.', 'essay', 'turn','score'],
  turn:['What finally got her started?', 'In November, friends encouraged her to give it a try. While planning with AI, she realized how much the fear of a low score was holding her back. She started by practicing listening.', 'essay','score','note'],
  note:['What does “Start before you’re ready” mean to her?', 'Almost a year passed between Yining’s first practice test in January and the real exam on December 19. In her essay she writes that starting was what helped her feel ready.', 'note','turn','score'],
  score:['How did the exam go?', 'Yining took IELTS on December 19 and scored 7.0 overall, with a 7.5 in listening.', 'essay','turn','note'],
  topics:['What could we talk about?', 'She’s curious about AI and product management, education, going global, and switching to tech. She’d also love to hear what you’ve been excited about lately.', 'coffee','coffee','study'],
  coffee:['Can we grab coffee in Xianlin?', 'Yining welcomes students, alumni and people from other fields. Send her a short introduction, a time that works for you, and something you’d like to chat about. She’ll need to confirm the time herself.', 'coffee','topics'],
  book:['What book does she keep coming back to?', 'Self as Method, a conversation between Xiang Biao and Wu Qi. Yining picks it up whenever she feels a little lost. She says it changed how she sees both the world and herself.', 'book','note'],
  journey:['Where is Yining from?', 'She grew up in Zhangjiagang, Jiangsu, and now studies in Nanjing.', 'journey','study'],
  now:['What’s she up to?', document.querySelector('#now span').textContent, 'bio','project','study'],
  install:['How do I install it?', 'Download the ZIP from GitHub, unzip it, and follow the installation guide on the project page.', 'project','how'],
  contribute:['Can I help?', 'Yining would love help hiding recommendations on more sites. You can find the code on the project page or email her.', 'project','install'],
  writing:['What has she written?', essay ? 'Yining wrote about the year between her first IELTS practice test and taking the exam.' : 'Visit Writing for Yining’s latest posts.', 'essay','ielts','score'],
  podcast:['Any podcast recommendations?', 'Yining likes Qing Dao Kuai Ma for conversations about being young and WhynotTV for interviews about AI.', 'picks','episode','book'],
  episode:['Which episode should I try?', 'Try episode 4 of WhynotTV. Yining was struck by how early Jiayi Weng started working through high school math, while he was still in middle school.', 'picks','book'],
  interviews:['Why WhynotTV?', 'Yining likes how Tairan He picks up a detail and connects it to something his guest said earlier. His technical background comes through in the questions he asks.', 'picks','episode'],
  youth:['What’s Qing Dao Kuai Ma about?', document.querySelector('#qing-dao-kuai-ma p').textContent, 'picks','podcast'],
  dots:['What quote does she like?', document.querySelector('#connecting-dots blockquote').textContent + ' — Steve Jobs', 'thoughts','note'],
  attention:['What does she like about AI?', 'Yining used AI to build OnePage Focus so she could find lectures without getting pulled into a feed.', 'thoughts','why','how'],
  curiosity:['What matters most in the age of AI?', 'Curiosity, good judgment and a willingness to get your hands dirty.', 'thoughts','attention'],
  contact:['How can I get in touch?', 'Email Yining or find her on Xiaohongshu, WeChat and Douyin.', 'socials','coffee'],
  unknown:['', 'I couldn’t find that in Yining’s notes. You can ask her directly.', 'email','project','study']
}
const chineseReplies = {
  coffee:'在校同学、校友和各行各业的朋友都欢迎！艺凝平时在南大仙林校区。可以发邮件介绍一下自己、什么时候有空、想聊什么，时间由她本人确认。',
  topics:'她想聊 AI 与产品、教育、出海与国际化，还有转码。',
  study:'艺凝在南京大学读信息管理专业，大二，平时在仙林校区。',
  journey:'艺凝来自江苏张家港，现在在南京大学读书。',
  now:'她正在冲刺期末！',
  project:'艺凝做了「一页专注」，一个帮你在看网课时避开首页推荐的浏览器插件。',
  why:'她本来想在 B 站找概率论网课，一个字还没打，就被推荐视频吸引走了。再抬头时，一下午过去了。',
  how:'它把 B 站和小红书的首页变成搜索框。找到网课后，还可以让插件帮你留在当前标签页。',
  ielts:'第一次雅思模考听力 5 分、阅读 5.5 分。艺凝害怕考得不够好，把理想成绩当成了起点，迟迟不敢开始。',
  turn:'11 月，朋友们鼓励她试一试。和 AI 一起做计划时，她意识到是对分数的担心让她迟迟不敢开始，于是从听力练起。',
  score:'艺凝在 12 月 19 日考了雅思，总分 7.0，听力 7.5。',
  unknown:'这件事在艺凝的笔记里没有提到。可以直接发邮件问她。'
}
let previous
function matchQuestion(text) {
  if (/\bgpa\b|绩点/i.test(text)) return 'unknown'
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
  if (/ielts|雅思|how did the exam go/i.test(text) || ['ielts','turn','score','note','writing'].includes(previous)) {
    if (/scor|band|result|how.*exam go|how did.*do|几分|多少分|成绩|结果/i.test(text)) {
      if (/speaking|reading|writing|口语|阅读|写作/i.test(text)) return 'unknown'
      return 'score'
    }
    if (/when.*(take|sit|exam|test)|exam date|哪天|几月|什么时候|啥时候/i.test(text)) return 'score'
    if (/chang|got her started|next|then|encourag|后来|之后/i.test(text)) return 'turn'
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
  if (/podcast|listen|播客|picks|recommend/i.test(text)) return 'podcast'
  if (/attention|distract|best thing about AI|注意力/i.test(text)) return 'attention'
  if (['project','why','how','install'].includes(previous)) {
    if (/^why\b|inspir|为什么/i.test(text)) return 'why'
    if (/how.*work|怎么用|哪些网站/i.test(text)) return 'how'
  }
  if (/writ(e|ing|ten)|essay|article|blog|\bposts?\b|文章|博客|帖子|笔记|写过/i.test(text)) return 'writing'
  if (/contact|e-?mail|reach you|social|xiaohongshu|wechat|douyin|say hello|微信|小红书|抖音|公众号|邮箱/i.test(text)) return 'contact'
  if (/\bAI\b|人工智能/i.test(text)) return 'attention'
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
  const [text,,source] = notes[id]
  const button = element(container, 'button', '', sources[source][0])
  if (container !== follow) element(button, 'i').setAttribute('aria-hidden','true')
  element(button, 'span', text)
  button.onclick = () => answer(text,id)
}
function localAnswer(text,id) {
  const chinese = /[\u3400-\u9fff]/.test(text)
  if (!/ielts|雅思/i.test(text) && !['coffee','ielts','turn','score','project','why','how'].includes(id)) {
    const query = text.toLowerCase()
    const posts = xhsPosts.filter(post => !post.blog &&
      (query.includes(post.title.toLowerCase()) || post.topics.some(topic => query.includes(topic))))
    if (posts.length) {
      const titles = posts.slice(0,2).map(post => '“' + post.title + '”').join(chinese ? '、' : ' and ')
      return {answer:chinese ? '这里只收录了标题，可以去艺凝的小红书找' + titles + '。' :
        'I only have the titles here. Look for ' + titles + ' on Yining’s Xiaohongshu profile.', source:'socials'}
    }
  }
  const [,reply,source] = notes[id]
  return {answer:chinese && chineseReplies[id] || reply, source}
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

// The model can pick a label, never the destination of a link.
function addSource(turn,ref,mail) {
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
  element(link,'span',label+' ↗')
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
  mail.title = 'Email this question to Yining'
  mail.setAttribute('aria-label', mail.title)
  mail.href = email + '?subject=Ask%20my%20desk&body=' + encodeURIComponent(text)
  element(line,'p',text)
  const area = dialog.querySelector('.pages')
  const response = element(turn,'p','Looking through Yining’s notes…','reply')
  area.scrollTop = area.scrollHeight
  let result
  if (endpoint && cloud.checked) {
    const request = new AbortController()
    pending = request
    updateInput()
    const timeout = setTimeout(() => request.abort(), 20000)
    try {
      const data = await requestAnswer(text,request.signal)
      if (pending !== request) return
      result = data
      recent.push({question:text,answer:data.answer.slice(0,700)})
      if (recent.length > 3) recent.shift()
    } catch {
      if (pending !== request) return
      element(turn,'p','AI unavailable. Using local notes.','hint')
    } finally {
      clearTimeout(timeout)
    }
    pending = null
    updateInput()
  }
  const {answer:reply,source} = result || localAnswer(text,id)
  if (source === 'email') id = 'unknown'
  response.textContent = reply
  addSource(turn,source,mail)
  previous = id
  follow.replaceChildren()
  follow.hidden = false
  for (const key of notes[id].slice(3)) suggest(follow,key)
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
for (const id of ['why','ielts','study','coffee']) suggest(dialog.querySelector('.suggestions'),id)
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
  field.focus()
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
