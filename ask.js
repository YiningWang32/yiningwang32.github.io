const dialog = document.querySelector('#phonebook')
const field = dialog.querySelector('.question-box textarea')
const send = dialog.querySelector('.question-box button')
const start = dialog.querySelector('.begin')
const historyList = dialog.querySelector('.transcript')
const restart = dialog.querySelector('.restart')
const endpoint = location.protocol === 'file:' ? '' : document.querySelector('meta[name="desk-api"]').content.trim()
if (endpoint) {
  dialog.querySelector('.mast>div>p').hidden = true
  dialog.querySelector('.mast details').hidden = false
  field.setAttribute('aria-describedby','ai-note')
}
const facts = typeof deskFacts === 'undefined' ? {} : deskFacts
const archive = typeof deskPassages === 'undefined' ? [] : deskStoryFor.authored(deskPassages)
const articleLinks = new Map([...document.querySelectorAll('#writing h3 a')].map(a => [a.textContent,a]))
let previous
function element(parent, tag, text = '', name = '') {
  const node = document.createElement(tag)
  node.className = name
  node.textContent = text
  parent.append(node)
  return node
}
// Keep only consecutive cloud replies. Local questions stay in the browser.
const recent = []
let pending
async function requestAnswer(question, signal) {
  const response = await fetch(endpoint, {
    method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
    credentials:'omit', referrerPolicy:'no-referrer', signal,
    body:JSON.stringify({question,history:recent})
  })
  if (!response.ok) throw Error(response.headers.get('X-Desk-Limit') || 'Unavailable')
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

function localAnswer(id,chinese,question) {
  const card = Object.hasOwn(facts,id) && facts[id]
  if (!card?.lines?.length) return
  const citations = matchQuestion.cardLines(id,card.lines,question).map(({en,zh,title,url,platform,quote}) => ({
    sentence:chinese ? zh : en,title,url,platform,quote
  }))
  if (!citations.length || !citations.every(c=>c.sentence?.trim() && c.quote?.trim() && citationURL(c))) return
  return {id,answer:citations.map(c=>c.sentence).join(chinese ? '' : ' '),source:card.source,citations}
}

function supportedPassage(c,chinese,story) {
  if (c.platform!=='blog' || !archive.some(p=>p.url===c.url && p.title===c.title && p.quote===c.quote)) return false
  const {sentence,quote,anchor} = c
  if (anchor!==undefined && (typeof anchor!=='string' || !anchor.trim() || !sentence.includes(anchor))) return false
  if (story && quote.includes(story.proof)) {
    const line = chinese ? story.zh : story.en
    if (sentence===line.replace(/[【】]/g,'')) return anchor===line.match(/【(.+?)】/)?.[1]
  }
  return window.deskStoryFor?.excerpts(quote).some(line=>
    sentence===(!chinese && /\p{Script=Han}/u.test(line) ? 'I wrote, “'+line+'”' : line))
}

function verifiedReply(data,chinese,question) {
  const {id,source,answer,citations} = data
  if (typeof id!=='string' || !Array.isArray(citations) || !citations.length ||
      !citations.every(c=>typeof c?.sentence==='string' && c.sentence.trim() && citationURL(c)) ||
      citations.map(c=>c.sentence).join(chinese ? '' : ' ')!==answer) return
  if (id==='passage' && source==='writing') {
    const story = window.deskStoryFor?.(question,recent)
    if (citations.length<=2 && citations.every(c=>supportedPassage(c,chinese,story))) return data
    return
  }
  const card = localAnswer(id,chinese,question)
  if (card && source===card.source && card.citations.length===citations.length &&
      citations.every((c,i)=>Object.entries(card.citations[i]).every(([key,value])=>c[key]===value))) return card
}

function cite(parent,label,href,title,quotes) {
  const link = element(parent,'a',label,'citation')
  link.href = href
  link.title = title
  if (href.startsWith('#')) link.onclick = () => {
    closeDesk()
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
  updateInput()
}
async function answer(text,id) {
  if (pending) return
  const chinese = /\p{Script=Han}/u.test(text)
  let result = localAnswer(id,chinese,text)
  let message = chinese ? '这个我没找到能引用的原文，先不答啦。' : 'I don’t have a source for that, so I’ll pass.'
  start.hidden = true
  restart.hidden = false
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
      const data = await requestAnswer(text,request.signal)
      if (pending !== request) return
      result = verifiedReply(data,chinese,text)
      if (result) {
        recent.push({question:text,answer:result.answer})
        if (recent.length > 3) recent.shift()
      }
    } catch (error) {
      if (pending !== request) return
      message = chinese ? '暂时查不到原文，稍后再试吧。' : 'I can’t check my writing right now. Please try again later.'
      if (error.message==='burst') message = chinese ? '提问有点快，过一分钟再试。' : 'Please wait a minute before asking again.'
      if (error.message==='daily') message = chinese ? '今天的全站 AI 问答次数已用完，北京时间早上 8 点恢复。' : 'The site’s daily AI limit resets at 08:00 Beijing time.'
    } finally {
      clearTimeout(timeout)
    }
    pending = null
    updateInput()
  }
  if (result) showReply(turn,response,result)
  else {
    recent.length = 0
    response.textContent = message
  }
  previous = result?.id || (id==='private' ? 'private' : 'unknown')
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
  previous = undefined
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
