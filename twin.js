const chat = document.querySelector('.chat')
const chatStatus = chat.querySelector('#chat-status')
const currentStatus = document.querySelector('#now span').textContent
const noteStatus = chatStatus.textContent
const conversation = chat.querySelector('#conversation')
const form = chat.querySelector('form')
const question = form.querySelector('input')
const prompts = chat.querySelector('.prompts')
const options = {expectedOutputs:[{type:'text', languages:['en']}]}
let live = false
let model

function message(text, type) {
  const bubble = document.createElement('p')
  bubble.className = type
  bubble.textContent = text
  conversation.append(bubble)
  conversation.scrollTop = conversation.scrollHeight
  return bubble
}

// Link only to destinations chosen for the site, never to model-generated URLs.
function addSources(bubble, links) {
  if (!links?.length) return
  const sources = document.createElement('span')
  sources.className = 'sources'
  for (const [title, href] of links) {
    const link = document.createElement('a')
    link.href = href
    const external = href.startsWith('https:')
    link.textContent = title
    if (external) {
      link.target = '_blank'
      link.rel = 'noopener'
    }
    sources.append(link)
  }
  bubble.append(sources)
  conversation.scrollTop = conversation.scrollHeight
}

// Extra details from Yining’s demo, essay and podcast post, shared by both chat modes.
const stories = {
  intro: 'I’m Yining Wang. I’m from Zhangjiagang, Jiangsu, and I study at Nanjing University.',
  attention: 'For me, the best thing about AI is that I can use it to reclaim my attention. I used it to build OnePage Focus so I could get to a lecture without getting pulled into a feed.',
  whyFocus: 'During finals, I’d ask ChatGPT a question, then drift to another tab while I waited. On Bilibili, I once lost an afternoon before I even found my probability lecture. That’s why I built OnePage Focus.',
  howFocus: 'OnePage Focus hides the feeds on Bilibili and Xiaohongshu so I can go straight to search. If I turn on “Focus on this tab,” switching tabs brings me right back until I click “End focus.”',
  install: 'Download the ZIP from GitHub, unzip it and follow the steps in the README. The demo shows how I use it during finals.',
  contribute: 'I’d love help hiding recommendations on more sites. You can find the code on GitHub or email me.',
  slack: 'I borrowed the idea of “slack” from the book Scarcity. If I spend my entire AI allowance on my to-do list, there’s nothing left for a strange little idea I want to try just because I’m curious.',
  interviews: 'I’d start with WhynotTV. I love how calm Tairan He is, and you can hear his technical background in his follow-ups. He’ll catch a detail and connect it to something his guest said earlier.',
  episode: 'I’d start with episode 4 of WhynotTV. I was struck by how early Jiayi Weng thought about investing in his future. He was already working through high school math in middle school.'
}

function findNote(text) {
  const writing = ['All writing','/blog/']
  const focus = ['OnePage Focus transcript','/blog/onepage-focus/']
  const podcast = ['My WhynotTV post','/blog/whynottv/']
  const profile = ['Xiaohongshu · @N1ng',document.querySelector('.socials a[href*="xhslink.cn"]').href]
  const chinese = /[\u3400-\u9fff]/.test(text)
  if (/coffee|grab a cup|make friends|alumn|xianlin|gulou|咖啡|约聊|交朋友|校友|仙林|鼓楼|约个?时间聊/i.test(text)) {
    return {text:chinese ? '在校同学、校友和各行各业的朋友都欢迎！我在南大仙林校区，可以发邮件告诉我你是谁、什么时候有空、想聊什么。' : 'I’m on NJU’s Xianlin campus. Students, alumni and friends from every field are welcome. Tell me a little about yourself, when you’re free and what you’d like to chat about.', links:[['Chat','#coffee'],['Email me',email]], exact:true}
  }
  if (/^now\b|you (up to|working on|busy with|doing (now|lately|these days))|final exams?|(?:最近|现在).*(忙|做|干|准备)|近况|期末考试/i.test(text)) {
    return {text:chinese ? '正在冲刺期末！' : currentStatus, links:[['Now','#now']], exact:true}
  }
  if (/what (are you|is yining) (most |currently )?curious about|your interests|what.*(chat|talk) about|感兴趣|兴趣|好奇什么|对什么好奇|聊什么/i.test(text)) {
    const interests = [...document.querySelectorAll('#interests li')].map(li => li.textContent).join('. ') + '.'
    return {text:chinese ? '我对 AI 产品、设计、跨境电商和产品出海感兴趣。也可以聊专业选择、教育社会学、跨文化交流、自媒体、信息源、文科生转码、vibe coding 和日常 AI 工作流。' : interests, links:[['Chat','#coffee']], exact:true}
  }
  if (/astra ultra|cannon|mosquito|token|slack|scarcity|大炮|蚊子|余闲|稀缺|公众号.*(文章|写)|wechat.*(post|essay|article)/i.test(text)) {
    return {text:stories.slack, links:[['Astra Ultra','/blog/astra-ultra/'], ['English excerpt','#writing'], ['WeChat edition',document.querySelector('.original').href]]}
  }
  const query = text.toLowerCase()
  const posts = xhsPosts.filter(post => !post.blog && (query.includes(post.title.toLowerCase()) || post.topics.some(topic => query.includes(topic))))
  if (posts.length) {
    const titles = posts.slice(0,2).map(post => '“' + post.title + '”').join(' and ')
    return {text:'I have the title' + (posts.length > 1 ? 's' : '') + ' but no full text here. Look for ' + titles + ' on my Xiaohongshu profile.', links:[profile], exact:true}
  }
  if (/episode|jiayi weng|翁家翌|翁嘉毅|哪一?期/i.test(text) && !/qing dao|轻刀快马/i.test(text)) {
    return {text:stories.episode, links:[podcast,['WhynotTV #4','https://www.youtube.com/watch?v=I0DrcsDf3Os'], ['My pick','#whynottv']]}
  }
  const picks = [
    [/\bbooks?\b|reading|xiang biao|wu qi|self as method|把自己作为方法|推荐.*书/i, 'self-as-method', 'https://link.springer.com/book/10.1007/978-981-19-4953-1'],
    [/qing dao|qingdao|轻刀快马/i, 'qing-dao-kuai-ma'],
    [/whynot|why not\s?tv|tairan|何泰然/i, 'whynottv']
  ]
  let matches = /scarcity|稀缺/i.test(text) ? [] : picks.filter(([pattern]) => pattern.test(text))
  if (!matches.length && /podcast|listen|播客/i.test(text)) {
    if (/\bAI\b|tech|技术|人工智能/i.test(text)) matches = [picks[2]]
    else if (/youth|young people|青年/i.test(text)) matches = [picks[1]]
    else matches = picks.slice(1,3)
  }
  if (!matches.length && /picks|recommend|favorites?/i.test(text)) matches = picks
  if (matches.length) {
    const links = matches.map(([, id, url]) => {
      const title = document.querySelector('#' + id + ' h2')
      return [title.textContent, url || title.querySelector('a').href]
    })
    if (matches.some(([, id]) => id === 'whynottv')) links.push(podcast)
    links.push(['See my picks', matches.length === 1 ? '#' + matches[0][1] : '#picks'])
    if (matches.length === 1) {
      const id = matches[0][1]
      const reason = id === 'whynottv' ? stories.interviews : document.querySelector('#' + id + ' p').textContent
      return {text:reason, links}
    }
    const summary = matches.length === 2 && matches[0] === picks[1] && matches[1] === picks[2]
      ? 'For conversations about being young, I’d pick Qing Dao Kuai Ma. For AI, I’d start with WhynotTV. I love how Tairan He keeps digging into one detail at a time.'
      : 'I’ve picked a book and two podcasts. Ask me about any of them.'
    return {text:summary, links, exact:true}
  }
  const contribute = /contribute|collaborat|help (out|with) (the project|onepage)|合作|贡献/i.test(text)
  const install = /github|install|download|安装|下载/i.test(text)
  if (contribute || install || /one\s?page|focus|extension|project|built|build|bilibili|demo|video|演示|项目|一页专注|插件|防分心|首页推荐|屏蔽推荐/i.test(text)) {
    const github = ['GitHub & setup',document.querySelector('#projects a').href]
    const links = [['Watch the demo','#demo'], focus, ['OnePage Focus','#projects'], github]
    if (contribute) {
      return {text:stories.contribute, links:[github, ['Email me',email]]}
    }
    if (install) return {text:stories.install, links}
    if (/demo|video|演示/i.test(text)) return {text:document.querySelector('#demo figcaption').textContent, links, exact:true}
    const why = /why|inspir|motivat|为什么|为啥|初衷/i.test(text)
    return {text:why ? stories.whyFocus : stories.howFocus, links}
  }
  if (/writ(e|ing|ten)|essay|article|blog|\bposts?\b|公众号|文章|博客|帖子|笔记|写过|小红书.*(发|写)/i.test(text)) {
    const links = blog.map(article => [article.title,'/blog/' + article.slug + '/'])
    return {text:'I write in Chinese, with a short English summary for each piece. Here’s a selection.', links:[writing,...links,profile], exact:true}
  }
  if (/contact|e-?mail|reach you|social|xiaohongshu|wechat|douyin|say hello|微信|小红书|抖音|邮箱/i.test(text)) {
    const links = [...document.querySelectorAll('.socials a')].map(a => [a.firstChild.textContent.trim(), a.href])
    return {text:'Douyin · ' + document.querySelector('.socials div span').textContent, links, exact:true}
  }
  const thought = [
    [/steve jobs|quote|dots/i, 'connecting-dots'],
    [/attention|distract|best thing about AI|注意力/i, 'attention'],
    [/curiosity|judg(e)?ment|hands dirty|matters most|skills|好奇心|判断力|实践能力|重要的能力/i, 'curiosity'],
    [/going first|ready|prepared|start|principle|^thoughts$|准备好|先开始/i, 'going-first']
  ].find(([pattern]) => pattern.test(text))
  if (/who are you|who is yining|about yourself|introduce yourself|你是谁|自我介绍|介绍.*自己/i.test(text) ||
      /university|college|hometown|journey|nanjing|zhangjiagang|jiangsu|\bnju\b|where.*(study|from|school)|学校|大学|家乡|江苏|南京|张家港|哪里.*(上学|读书)|哪里人/i.test(text)) {
    return {text:stories.intro, links:[['Journey','#journey'], ['Nanjing University',document.querySelector('.timeline a').href]]}
  }
  if (thought?.[1] === 'attention' || (!thought && /\bAI\b/i.test(text))) {
    return {text:stories.attention, links:[['My thought','#attention'], focus, ['OnePage Focus','#projects'], ['Watch the demo','#demo']]}
  }
  if (thought) {
    const note = document.getElementById(thought[1])
    const links = [['Read the note','#' + note.id]]
    const source = note.querySelector('a')
    if (source) links.push(['Stanford speech',source.href])
    const body = [...note.querySelectorAll('p, blockquote, li')].map(item => item.textContent).join(' · ')
    return {text:body, links}
  }
}

function showNote(note) {
  if (!note) return message('I couldn’t find that in my notes. You can email me using the link on your question.', 'note')
  addSources(message(note.text, 'note'), note.links)
}

async function ask(text) {
  const bubble = message(text, 'question')
  addSources(bubble, [[/[\u3400-\u9fff]/.test(text) ? '把这条问题发邮件给艺凝' : 'Email Yining this question', email + '?subject=Ask%20my%20desk&body=' + encodeURIComponent(text)]])
  const note = findNote(text)
  if (!live || note?.exact) return showNote(note)
  const answer = message('Thinking…', 'reply')
  const buttons = chat.querySelectorAll('button')
  for (const button of buttons) button.disabled = true
  try {
    if (!model) {
      const pages = [...document.querySelectorAll('#pages section:not(#coffee)')].map(section => section.textContent.trim())
      pages.push(currentStatus)
      const bio = [...pages, ...blog.map(a=>a.title + '\n' + a.summary), ...Object.values(stories)].join('\n')
      answer.textContent = 'Starting on-device AI…'
      model = await LanguageModel.create({
        ...options,
        initialPrompts:[{role:'system',content:`You are Yining Wang’s AI twin on her website. Speak in first person, in one to three conversational English sentences. Use only these notes about Yining. If something is missing, say you don’t know. Never invent personal information or reasons for recommendations, make commitments, or claim to be the real Yining. Respond in plain text without links.\n${bio}`}],
        monitor(m) {
          m.addEventListener('downloadprogress', event => {
            answer.textContent = 'Loading on-device AI… ' + Math.round(100 * event.loaded) + '%'
          })
        }
      })
    }
    const stream = model.promptStreaming(text)
    answer.textContent = ''
    for await (const chunk of stream) {
      answer.append(chunk)
      conversation.scrollTop = conversation.scrollHeight
    }
    addSources(answer, note?.links)
  } catch {
    answer.remove()
    model?.destroy()
    model = null
    live = false
    chatStatus.textContent = noteStatus
    showNote(note)
  } finally {
    for (const button of buttons) button.disabled = false
  }
}

prompts.onclick = event => {
  const button = event.target.closest('button')
  if (button) ask(button.textContent)
}
form.onsubmit = event => {
  event.preventDefault()
  const text = question.value.trim()
  if (!text || form.querySelector('button').disabled) return
  question.value = ''
  ask(text)
}

async function checkAI() {
  if (chat.closest('section').hidden) return
  window.removeEventListener('hashchange', checkAI)
  if (!window.LanguageModel) return
  const state = await LanguageModel.availability(options).catch(() => 'unavailable')
  if (state === 'unavailable') return
  live = true
  chatStatus.textContent = 'On-device AI can make mistakes.'
  if (state !== 'available') {
    chatStatus.textContent += ' The first AI reply requires a large model download on this device.'
  }
}
window.addEventListener('hashchange', checkAI)
checkAI()
