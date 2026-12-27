const restricted = /\bc?gpa\b|grade point average|绩点|phone number|salary|手机号|工资|学号|宿舍号|身份证|家庭住址|录取分数|分数线|分流规则|cutoff/i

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
  if (restricted.test(text) || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|1[3-9](?:[ -]?\d){9}/i.test(text)) return 'private'
  if (/^(?:你|她|雅思|那)?(?:的|当时)?.{0,7}(?:口语|阅读|写作).{0,4}(?:成绩|分数|多少分)|\b(?:your|her) .{0,12}(?:speaking|reading|writing) (?:band|score)/i.test(text) && !/^(?:你(?:觉得|认为|看))?我/.test(text)) return 'private'
  if (personalChat(text,previous) || /^(?:你好|您好|在吗|哈喽|hi|hello|hey)[呀啊!！。？?\s]*$/i.test(text)) return 'unknown'
  if (/帮我写|帮我改|代写|润色|改写|再短|短一点|发微信|draft (?:me |a )|rewrite|rephrase|make it shorter/i.test(text)) return 'unknown'
  return 'search'
}

if (typeof module !== 'undefined') module.exports = matchQuestion
