// A score below 1 is a lead for the model, not a passage to quote on its own.
function searchWriting(passages, question, context = '') {
  const normalize = s => s.normalize('NFKC').toLowerCase()
    .replace(/南大(?!学)/g,/南洋大学|新加坡/.test(s) ? '南洋大学' : '南京大学')
    .replace(/\bnanjing university\b|\bnju\b/g,'南京大学')
    .replace(/\bxiamen\b/g,'厦门').replace(/\bbeijing\b|京城/g,'北京')
    .replace(/\btianjin\b|津门/g,'天津').replace(/\bchongqing\b/g,'重庆').replace(/\bchengdu\b/g,'成都')
    .replace(/\bhabermas\b/g,'哈贝马斯').replace(/\bpublic (?:space|sphere)\b/g,'公共空间')
    .replace(/\bpsychology of money\b/g,'金钱心理学').replace(/\b(?:closet|wardrobe)\b/g,'衣柜')
    .replace(/\b(?:organize|organise|tidy)\b/g,'整理')
  const terms = normalize(question)
    .replace(/你们|我们|你好|您好|能不能|可不可以|请问|觉得|认为|看待|评价|想知道|说说|聊聊|谈谈|有没有|可以|看过|读过|去过|听过|怎么看|怎么样|怎么|如何|为什么|什么|哪些|哪里|哪个|印象.{0,2}深|喜欢|旅行|游记|当时|后来|然后|那边|那里|这个|那个|还有|[你我他的了是呢吧吗呀啊么请想问在去有很最那还说里]/g,' ')
    .replace(/\b(?:an?|the|your?|my|yours|yining|hi|hello|hey|how|what|where|when|why|who|which|is|it|its|was|are|were|did|do|can|could|would|tell|me|more|please|of|to|from|and|about|in|on|at|with|for|that|this|think|feel|like|have|had|read|trip|travel|visit|visited|then)\b/g,' ')
    .match(/[\p{Script=Han}]{2,}|[a-z][a-z\d+#]{1,}/gu) || []
  const follow = context && /^(那|还|然后|后来|具体|比如|能展开|what about|and |then|tell me more|how about)|那里|这本书|那本书|\b(it|there|that)\b|^(为什么|why)[?？]*$/i.test(question)
  if (!terms.length && !follow) return []
  const hints = follow ? normalize(context.slice(-350)) : ''
  const grams = new Set()
  for (const t of terms) {
    if (/^[a-z]/.test(t) || t==='南京大学') grams.add(t)
    else for (let i=1;i<t.length;i++) grams.add(t.slice(i-1,i+1))
  }
  const records = passages.map(p => {
    const title = normalize(p.title)
    const quote = normalize(p.quote)
    return {p,title,quote,text:title+' '+quote}
  })
  // Short follow-ups may refer to a place, a title, or a sentence just quoted.
  const relatedUrls = new Set()
  if (hints) {
    const phrases = hints.match(/[\p{Script=Han}]{6}|[a-z]{6,}/gu) || []
    for (const {p,title,quote} of records) {
      const names = title.replace(/游记|小记|旅行|笔记/g,'').match(/[\p{Script=Han}]{2}|[a-z]{3,}/gu) || []
      if (hints.includes(title) || names.some(w=>hints.includes(w)) || phrases.some(w=>quote.includes(w))) relatedUrls.add(p.url)
    }
  }
  const tokens = []
  for (const word of grams) {
    const matches = s => s.includes(word) && (!/^[a-z]/.test(word) || s.match(/[a-z][a-z\d+#]*/g)?.includes(word))
    const count = records.filter(r => matches(r.text)).length
    tokens.push({matches,weight:1+Math.log((1+records.length)/(1+count))})
  }
  const total = tokens.reduce((sum,t)=>sum+t.weight,0)
  const recall = /印象|难忘|感受|怎么样|喜欢|how was|memorable/i.test(question)
  const broad = grams.size===1 && (grams.has('南京大学') || grams.has('ai'))
  const results = []
  for (const {p,title,quote,text} of records) {
    let hit=0, body=0, head=0
    for (const {matches,weight} of tokens) {
      if (!matches(text)) continue
      hit+=weight
      if (matches(quote)) body+=weight
      if (matches(title)) head+=weight
    }
    const related = relatedUrls.has(p.url)
    if (total ? hit/total<.32 : !related) continue
    const exact = terms.some(t=>t.length>2 && quote.includes(t))
    let score = total ? (hit*.6+body*.45+head*.22)/total : .15
    if (exact) score+=.22
    if (related) score+=.18
    if (recall && /印象|难忘|至今|快乐|喜欢|遗憾|特别好/.test(quote)) score+=.13
    if (broad) score*=.5
    if (!body || hit/total<.8 || (grams.size===1 && !head && !exact && !related) ||
        (recall && !head && !/喜欢|印象|觉得|难忘|感受|至今|遗憾|特别好/.test(quote))) score=Math.min(score,.85)
    results.push({...p,score})
  }
  return results.sort((a,b)=>b.score-a.score).slice(0,5)
}

if (typeof module !== 'undefined') module.exports = searchWriting
