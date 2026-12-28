const restricted = /phone number|手机号|学号|宿舍号|身份证|家庭住址|录取分数|分数线|分流规则|cutoff/i
const contactInfo = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|1[3-9](?:[ -]?\d){9}|微信\s*(?:号|id|[a-z][\w-]{5,})|wechat\s*(?:id|account)|(?:微信|wechat|\bwx)\s*(?:(?:是|is\b|[:=])\s*[\w-]+|[a-z][\w-]*[\d_-])/i

// A visitor can ask for help without disclosing or requesting a personal number.
function privateDetail(clause) {
  if (!/\bc?gpa\b|grade point average|绩点|工资|\bsalary\b|(?:口语|阅读|写作).{0,4}(?:成绩|分数|多少分|几分)|(?:speaking|reading|writing) (?:band|score)/i.test(clause)) return false
  const withoutDuration = clause.replace(/\d+\s*(?:天|周|个月|(?:days?|weeks?|months?)\b)/gi,'')
  if (/\d|多少|几分|[你她](?!觉得|认为|建议)[^我]*$|\b(?:your|her|how much)\b/i.test(withoutDuration)) return true
  return !/我|自己|提高|提升|改善|谈薪|\b(?:my|i|improve|negotiat\w*)\b/i.test(clause)
}

function personalChat(text,previous) {
  const line = text.normalize('NFKC').toLowerCase().trim()
    .replace(/[\s\p{P}\p{Extended_Pictographic}\uFE0F]+$/gu,'').replace(/[啊呀呢吗嘛啦哦哇吧哈]+$/,'')
  if (/^(?:艺凝[，, ]*)?(?:我)?(?:突然|有点|真的|好|很|特别|超)*想(?:念)?你了?$|^(?:i |i've |i’ve )?(?:really |so )?(?:miss|missed|been missing) you(?: so much| a lot)?$/.test(line)) return true
  if (/^(?:我)?(?:好|很|真的|超)?(?:喜欢|爱)你了?$|^(?:i )?(?:really )?(?:love|like) you$/.test(line)) return true
  if (/^(?:那|所以|想问一下|请问|好奇一下)?(?:艺凝|你|她)?(?:现在|最近|到底|也|已经)*(?:有(?:没有)?(?:喜欢|暗恋|心动|在意)的(?:人|男生|女生)|有(?:没有)?(?:对象|[男女]朋友|伴侣|crush)|(?:是|还是)?单身|(?:在)?谈恋爱|喜欢谁|喜欢的人是(?:谁|我)|(?:会不会|会|也)?(?:喜欢|爱|想|想念)我|想不想我|喜不喜欢我)(?:了|没|是谁)?$/.test(line)) return true
  if (/^(?:are you (?:single|dating(?: anyone| someone)?|seeing (?:anyone|someone)|in a relationship)|do you (?:have (?:a (?:crush(?: on (?:someone|anyone|me))?|partner|boyfriend|girlfriend)|someone you like)|(?:like|love|miss) (?:me|someone|anyone)(?: too)?)|who do you (?:like|have a crush on))$/.test(line)) return true
  if ((previous==='unknown' || previous==='private') && /^(?:那你|你|是不是我|是我|是谁|谁|真的|is it me|what about you|who)$/.test(line)) return true
}

function matchQuestion(text, previous) {
  const normalized = text.normalize('NFKC')
  if (restricted.test(normalized) || contactInfo.test(normalized) || normalized.split(/[。!?,;\n]/).some(privateDetail)) return 'private'
  if (personalChat(text,previous) || /^(?:你好|您好|在吗|哈喽|hi|hello|hey)[呀啊!！。？?\s]*$/i.test(text)) return 'unknown'
  if (/代写|(?:^\s*|[，。？！,?!]\s*|请|你|能不能|可以)帮我[写改]|再短|短一点|发微信/.test(text)) return 'unknown'
  if (/(?:^\s*|请你?|帮忙|能不能|可以|给我|重新|帮我)(?:把.{1,10})?(?:润色|改写)/.test(text)) return 'unknown'
  if (/draft (?:me |a )|(?:^\s*|\b(?:please|you|help|help me)\s+)(?:rewrite|rephrase)\b|make it shorter/i.test(text)) return 'unknown'
  return 'search'
}

// A book title or a product name may be in the other language.
matchQuestion.isChinese = text => {
  const body = text.replace(/《[^》]+》/g,' ').trim()
  if (/[吗呢呀嘛][？?！!。]*$/.test(body)) return true
  if (/^(?:what|why|how|when|who|which|where|is|are|did|do|does|can|could|would|tell me|please|i)\b/i.test(body)) return false
  const english = body.match(/[a-z]+(?:['’][a-z]+)?/gi)?.length || 0
  if (!english) return /\p{Script=Han}/u.test(text)
  const han = body.match(/\p{Script=Han}/gu)?.length || 0
  return han>0 && (english<3 || han>english)
}

if (typeof module !== 'undefined') module.exports = matchQuestion
