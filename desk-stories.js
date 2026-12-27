// Each memory needs a matching span in the current public catalogue.
// Only the marked phrases link to the article. No model-written continuation.
const deskStories = [
  [/简历|résumé|resume\b/i, /没.{0,5}(成果|东西|可写|能写)|空的|空白|一行|blank|nothing|empty/i,
    '回头看，这一年我没有拿到任何耀眼的成果。',
    '我写【大一复盘】的时候，有一句是“回头看，这一年我没有拿到任何耀眼的成果。”',
    'Looking back on 【my first year】, I wrote that I had nothing particularly impressive to show for it.'],
  [/交换|出国交流|study abroad|studying abroad|exchange semester/i, /实习|internship/i,
    '并不知道每一个选择意味着什么、放弃了什么',
    '我以前把【出国交流、实习】这些选择写在一起，才发现自己说不清，选了一个到底会放弃什么。',
    'When I wrote about 【studying abroad and doing an internship】, I realized I couldn’t say what I’d be giving up with each choice.'],
  [/哲学|philosophy|PPE/i, /选|分流|专业|喜欢|家里|major|parents|choose/i,
    '既然学不了我的白月光PPE专业，我就给自己打造一个吧，所以后来我还选了《哲学问题》。',
    '我当时读不了一直很想读的 PPE，就想，那我给自己搭一个呢？后来我真的【去选了《哲学问题》】。',
    'I couldn’t study PPE, so I tried piecing it together myself. One of the classes I picked was 【Problems of Philosophy】.'],
  [/分流|选.{0,4}专业|major\b/i, /担心|犹豫|热门|喜欢|焦虑|不敢|怕|选错|家里|迷茫|父母|parents|torn/i,
    '不知道自己选择什么专业“最好”',
    '【刚进南大社科的时候】，我也一直想弄清楚，哪个专业才是“最好”的。',
    'When I started in 【social sciences at NJU】, I kept looking for the “best” major.'],
  [/雅思|IELTS/i, /怕|担心|不敢|不够|没准备好|犹豫|推迟|不想报名|afraid|scared|not ready|putting off/i,
    '我老是把理想当成自己的基准线，于是就停滞不前。',
    '我【拖着没去考雅思】的时候，老把想考到的分数，当成了开始备考前就得有的水平。',
    'I 【put off IELTS】 because I kept treating my target score as the score I needed just to start.'],
  [/背单词|词汇|vocabular/i, /忘|欠|坚持|累|多|复习|keep|forget|behind/i,
    '复习20个，新学10个，算是我比较舒服的量',
    '我欠了好多没复习的单词，后来发现，每次【复习 20 个、学 10 个新的】，我反倒能一直背下去。',
    'When my vocabulary reviews piled up, I found I could keep going by 【reviewing 20 words and learning 10 new ones】 at a time.'],
  [/python/i, /线代|线性代数|linear algebra/i,
    '我发现自己没能把线性代数和Python同时学好',
    '我大一下把【线性代数和 Python】放在一起学，结果两门都没学好，这件事我后来还挺遗憾的。',
    'I took 【linear algebra and Python】 together in my first year and struggled with both.'],
  [/\bAI\b|vibe coding|codex/i, /改坏|回滚|版本管理|提交代码|git\b|commit|rollback|broke/i,
    '我有了版本管理意识，知道要让 AI“小步提交”了',
    '我是听完一节课才意识到，得【让 AI “小步提交”】。',
    'It took a class for me to realize I could ask AI to 【make small commits】.']
]

function deskStoryFor(question,history=[]) {
  if (/帮我写|代写|润色|改写|怎么回|发微信|替我选|帮我选|帮我决定|draft|rewrite|rephrase|choose for me/i.test(question)) return
  for (const [topic,concern,proof,zh,en] of deskStories) {
    if (!topic.test(question) || !concern.test(question)) continue
    if (history.some(h=>[zh,en].some(line=>h.answer.includes(line.replace(/[【】]/g,''))))) return
    return {proof,zh,en}
  }
}

// Don't present passages explicitly marked as AI-written as personal views.
deskStoryFor.authored = posts => {
  const excluded = new Set(posts.filter(p=>/本文含\s*AI\s*生成内容/i.test(p.quote)).map(p=>p.url))
  return posts.filter(p=>{
    if (/(下面|以下)是\s*AI\s*写的/i.test(p.quote)) excluded.add(p.url)
    return !excluded.has(p.url)
  })
}

// Remove quoted speech before splitting sentences, including quotes that started
// in the previous chunk. Keep short inline phrases such as “过线”.
deskStoryFor.excerpts = quote => quote.replace(/^[^“”]*”/u,'\n')
  .replace(/“[^”]*[。！？!?][^”]*(?:”|$)/gu,'\n')
  .split(/\n|(?<=[。！!][”’]?)|(?<=\.)\s+/u)
  .map(s=>s.trim()).filter(s=>s.length>=6 && s.length<=220 && /[。！.!][”’]?$/.test(s) &&
    (s.match(/“/g)||[]).length===(s.match(/”/g)||[]).length &&
    !/^[“”]|https?:|www\.|@|[<>]|\d{7,}|电话号|住址|绩点|\bgpa\b/i.test(s))

if (typeof module !== 'undefined') module.exports = deskStoryFor
