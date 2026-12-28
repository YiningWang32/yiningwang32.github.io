const dialog = document.querySelector('#phonebook')
const field = dialog.querySelector('.question-box textarea')
const send = dialog.querySelector('.question-box button')
const historyList = dialog.querySelector('.transcript')
const restart = dialog.querySelector('.restart')
const endpoint = location.protocol === 'file:' ? '' : document.querySelector('meta[name="desk-api"]').content.trim()
if (endpoint) {
  dialog.querySelector('.mast>div>p').hidden = true
  dialog.querySelector('.mast details').hidden = false
  field.setAttribute('aria-describedby','ai-note')
}
const catalogue = typeof deskSources==='function' && typeof deskPassages!=='undefined' && typeof deskFacts!=='undefined'
  ? deskSources(deskPassages,deskFacts) : []
const articleLinks = new Map([...document.querySelectorAll('#writing h3 a')].map(a => [a.textContent,a]))
let previous
function element(parent, tag, text = '', name = '') {
  const node = document.createElement(tag)
  node.className = name
  node.textContent = text
  parent.append(node)
  return node
}
// Only successful searches enter the short conversation history.
const recent = []
let pending
// Share only the retry time between tabs. Never store the questions or replay them.
const resetKey = 'desk-ai-resumes-at-v2'
let resumeAt = 0
function dailyLimitActive() {
  try { resumeAt = Number(localStorage.getItem(resetKey)) || resumeAt } catch {}
  const remaining = resumeAt - Date.now()
  return remaining > 0 && remaining <= 86400000
}
async function requestAnswer(question, signal) {
  const response = await fetch(endpoint, {
    method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
    credentials:'omit', referrerPolicy:'no-referrer', signal,
    body:JSON.stringify({question,history:recent})
  })
  if (!response.ok) {
    const limit = response.headers.get('X-Desk-Limit')
    if (response.status===429 && (limit==='daily' || limit==='ai-daily')) {
      const seconds = Number(response.headers.get('Retry-After'))
      const now = Date.now()
      resumeAt = now + (seconds>0 && seconds<=86400 ? seconds*1000 : 86400000 - now%86400000)
      try { localStorage.setItem(resetKey,String(resumeAt)) } catch {}
      return null
    }
    throw Error(limit || 'Unavailable')
  }
  const data = await response.json()
  if (typeof data?.answer !== 'string' || !data.answer.trim() || data.answer.length > 700) throw Error('No answer')
  return data
}

// Resolve only published destinations from the local catalogue.
function citationURL({url,title,platform}) {
  const site = 'https://yiningwang32.github.io/'
  if (typeof url !== 'string' || !title) return
  if (platform==='blog') {
    const link = articleLinks.get(title)
    if (link && site+link.getAttribute('href').replace(/index\.html$/,'')===url) return link.href
  }
  if (platform==='wechat' && /^https:\/\/mp\.weixin\.qq\.com\/s\/[\w-]+$/.test(url)) return url
  if ((platform==='site' || platform==='video') && url.startsWith(site+'#')) {
    const hash = url.slice(site.length)
    if (document.getElementById(hash.slice(1))?.closest('#pages > section')) return hash
  }
}

// The Worker checks meaning. Here every sentence needs a full, published source.
function verifiedCitation(c) {
  if (typeof c?.sentence!=='string' || !c.sentence.trim() || !citationURL(c)) return false
  const {sentence,quote,anchor,title,url,platform} = c
  if (!catalogue.some(p=>p.title===title && p.url===url && p.platform===platform && p.quote===quote)) return false
  return anchor===undefined || (typeof anchor==='string' && anchor.trim() && !/[\r\n]/.test(anchor) &&
    sentence.includes(anchor) && (quote.includes(anchor) || title.includes(anchor)))
}

function verifiedReply(data,chinese) {
  const {id,source,answer,citations} = data
  if (id==='grounded' && source==='writing' && Array.isArray(citations) &&
      citations.length>=1 && citations.length<=3 && citations.every(verifiedCitation) &&
      citations.map(c=>c.sentence).join(chinese ? '' : ' ')===answer) return data
}

function cite(parent,label,href,title,quotes) {
  const link = element(parent,'a',label,'citation')
  link.href = href
  link.title = title
  if (href.startsWith('#')) link.onclick = () => {
    const target = document.getElementById(href.slice(1))
    if (href==='#coffee' && quotes.some(q=>q.includes('Plan a coffee chat'))) target.querySelector('details').open = true
    if (target.classList.contains('sticky')) {
      const reveal = () => peelNote(target,quotes.some(q=>target.querySelector('.restore').textContent.includes(q)))
      if (location.hash===href) reveal()
      else window.addEventListener('hashchange',reveal,{once:true})
    }
  }
  else { link.target = '_blank'; link.rel = 'noopener noreferrer' }
}

function showWriting(turn,response,text,chinese) {
  const matches = typeof searchWriting==='function' && searchWriting.related
    ? searchWriting.related(catalogue,text,deskFacts).filter(citationURL) : []
  response.classList.add('limit')
  response.textContent = chinese ? '今天的 AI 额度已用完，已切换到原文搜索。' : 'AI has reached its daily limit. I’ve switched to searching my writing.'
  if (!matches.length) {
    const prompt = element(turn,'p',chinese ? '没找到相关原文。试试换个关键词，或翻翻我的' : 'No matches. Try another keyword or browse my ')
    const link = element(prompt,'a',chinese ? '博客 →' : 'blog →')
    link.href = '#writing'
  }
  for (const source of matches) {
    const {title,quote} = source
    const href = citationURL(source)
    const row = element(turn,'div','','references match')
    cite(row,title+(href.startsWith('#')?' →':' ↗'),href,title,[quote])
    element(row,'blockquote',searchWriting.excerpt(source,text))
  }
}

// Render only the verified sentences. A link wraps existing text or sits below the answer.
function showReply(turn,response,{answer,citations}) {
  const grouped = new Map()
  response.replaceChildren()
  for (const [i,c] of citations.entries()) {
    const {title,quote,sentence,anchor} = c
    if (i && !response.lang) response.append(' ')
    const href = citationURL(c)
    if (!grouped.has(href)) grouped.set(href,{title,quotes:new Set()})
    const group = grouped.get(href)
    group.quotes.add(quote)
    if (anchor && !group.inline) {
      const at = sentence.indexOf(anchor)
      response.append(sentence.slice(0,at))
      cite(response,anchor,href,title,[quote])
      response.append(sentence.slice(at+anchor.length))
      group.inline = true
    } else response.append(sentence)
  }
  for (const [href,{title,quotes,inline}] of grouped) {
    const label = title.replace(/^(?:\d+#\s*|0\d\s*|\d{2}\s+)/,'') || title
    const displayed = [...quotes].every(q=>answer.includes(q))
    if (inline && displayed) continue
    const row = element(turn,'div','','references')
    if (!inline) cite(row,label+(href.startsWith('#')?' →':' ↗'),href,title,[...quotes])
    if (displayed) continue
    const details = element(row,'details')
    element(details,'summary',response.lang ? '看原文' : 'Excerpt').title = label
    element(details,'blockquote',[...quotes].join('\n\n'))
    details.ontoggle = () => { if (details.open) row.scrollIntoView({block:'nearest'}) }
  }
}
function updateInput() {
  field.setCustomValidity('')
  send.disabled = Boolean(pending) || !field.value.trim()
  field.style.height = 'auto'
  if (field.value) field.style.height = field.scrollHeight+'px'
}
function cancelAnswer() {
  if (!pending) return
  pending.abort()
  pending = null
  historyList.lastElementChild.remove()
  restart.hidden = !historyList.childElementCount
  updateInput()
}
function smallTalk(text) {
  const line = text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}~\uFE0F]+/gu,'')
  if (/^(?:你好|您好|嗨+|哈[喽啰咯]|在吗)[呀啊哇]*[👋😊]*$/u.test(line)) return '嗨～'
  if (/^(?:hi+|hello+|hey+)[👋😊]*$/u.test(line)) return 'Hey! 👋'
  if (/^(?:哈{2,}[😂🤣]*|[😂🤣]+)$/u.test(line)) return '哈哈哈'
  if (/^(?:(?:ha){2,}|lol+)[😂🤣]*$/u.test(line)) return 'Haha 😄'
}

async function answer(text,id) {
  if (pending) return
  const chinese = matchQuestion.isChinese(text)
  let result
  let interrupted = false
  let message = chinese ? '这个我没找到能引用的原文，先不答啦。' : 'I don’t have a source for that, so I’ll pass.'
  restart.hidden = false
  const turn = element(historyList,'div','','turn')
  const line = element(turn,'div','','outgoing')
  const area = dialog.querySelector('.pages')
  const greeting = smallTalk(text)
  if (greeting) {
    element(line,'p',text)
    element(turn,'div',greeting,'reply').lang = chinese ? 'zh-CN' : 'en'
    area.scrollTop = area.scrollHeight
    return
  }
  const mail = element(line,'a','✉')
  mail.title = 'Email me this question'
  mail.setAttribute('aria-label', mail.title)
  mail.href = email + '?subject=Ask%20me%20anything&body=' + encodeURIComponent(text)
  element(line,'p',text)
  const response = element(turn,'div',chinese ? '让我想想…' : 'Let me think…','reply')
  if (chinese) response.lang = 'zh-CN'
  area.scrollTop = area.scrollHeight
  let localSearch = id==='search' && dailyLimitActive()
  const tryAI = id==='search' && !localSearch
  if (tryAI && !endpoint) {
    message = chinese ? '本地预览无法检索原文，请打开在线网站再试。' : 'Search is unavailable in this preview. Please try the live site.'
  } else if (tryAI && navigator.onLine===false) {
    interrupted = true
    message = chinese ? '现在离线，联网后再试吧。' : 'You’re offline. Please reconnect and try again.'
  } else if (tryAI) {
    const request = new AbortController()
    pending = request
    updateInput()
    const timeout = setTimeout(() => request.abort(), 35000)
    try {
      const data = await requestAnswer(text,request.signal)
      if (pending !== request) return
      if (data===null) localSearch = true
      else result = verifiedReply(data,chinese)
      if (result) {
        recent.push({question:text,answer:result.answer})
        if (recent.length > 3) recent.shift()
      }
    } catch (error) {
      if (pending !== request) return
      interrupted = true
      message = chinese ? '暂时查不到原文，稍后再试吧。' : 'I can’t check my writing right now. Please try again later.'
      if (error.message==='burst') message = chinese ? '提问有点快，过一分钟再试。' : 'Please wait a minute before asking again.'
    } finally {
      clearTimeout(timeout)
    }
    pending = null
    updateInput()
  }
  if (localSearch) showWriting(turn,response,text,chinese)
  else if (result) showReply(turn,response,result)
  else response.textContent = message
  if (!interrupted) {
    if (!result) recent.length = 0
    previous = result ? 'search' : (id==='private' ? 'private' : 'unknown')
  }
  area.scrollTop = turn.offsetTop - area.offsetTop - 10
}
const dial = document.querySelector('.dial')
const mast = dialog.querySelector('.mast')
mast.onpointerdown = start => {
  if (!start.isPrimary || start.button !== 0 || start.target.closest('button,details')) return
  const resize = start.target.closest('.resize')
  const box = dialog.getBoundingClientRect()
  const gap = parseFloat(getComputedStyle(dialog).getPropertyValue('--gap'))
  const right = innerWidth - box.right, bottom = innerHeight - box.bottom
  mast.setPointerCapture(start.pointerId)
  mast.onpointermove = event => {
    if (event.pointerId !== start.pointerId) return
    const dx = start.clientX - event.clientX, dy = start.clientY - event.clientY
    // Keep the opposite corner fixed even after the viewport clipped a drag.
    dialog.style.setProperty('--right',(resize ? right : right+dx)+'px')
    dialog.style.setProperty('--bottom',(resize ? bottom : bottom+dy)+'px')
    if (resize) {
      dialog.style.setProperty('--width',Math.max(320,Math.min(600,box.right-gap,box.width+dx))+'px')
      dialog.style.setProperty('--height',Math.max(300,Math.min(640,box.bottom-gap,box.height+dy))+'px')
    }
  }
  mast.onlostpointercapture = () => { mast.onpointermove = null }
}
if (matchMedia('(pointer:coarse)').matches) field.removeAttribute('autofocus')
// Keep the conversation in this tab when a link would load another page.
const pageLinks = document.querySelectorAll('main a[href]:not([target],[href^="#"],[href^="mailto:"])')
dial.onclick = () => {
  dialog.show()
  for (const link of pageLinks) link.target = '_blank'
}
function closeDesk() {
  cancelAnswer()
  dialog.close()
  for (const link of pageLinks) link.removeAttribute('target')
}
dialog.querySelector('.close').onclick = closeDesk
window.addEventListener('keydown',event => {
  if (dialog.open && event.key==='Escape' && !event.isComposing && !event.defaultPrevented) closeDesk()
})
restart.onclick = () => {
  cancelAnswer()
  recent.length = 0
  historyList.replaceChildren()
  previous = undefined
  restart.hidden = true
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
  if (!catalogue.length || typeof matchQuestion!=='function' || typeof matchQuestion.isChinese!=='function' || typeof blog==='undefined' || typeof email!=='string') {
    field.setCustomValidity(/\p{Script=Han}/u.test(text) ? '问答没有加载完整，请先复制问题，再刷新页面。' : 'Chat didn’t load completely. Copy your question and reload the page.')
    field.reportValidity()
    return
  }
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
