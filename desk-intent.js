const restricted = /\bc?gpa\b|grade point average|绩点|phone number|salary|手机号|工资|学号|宿舍号|身份证|家庭住址|录取分数|分数线|分流规则|cutoff/i

// Topics alone don't tell us who needs help. Only route clear questions about
// Yining, her work and follow-ups to a personal answer.
function aboutYining(text,previous) {
  // Reading or trying Yining’s work is often just the visitor’s context.
  text = text.replace(/(?:看|读|听|用|照|参考|试)[过了完着]*你的|\b(?:read(?:ing)?|watch(?:ed|ing)?|tried|using|used|following) your\b/gi,'')
  if (/约你|[找跟和]你聊|[跟和请]你喝|可以在.{0,8}见面|怎么联系你|meet (?:you|up with you)|coffee with you|can we grab coffee|could we meet|join your coffee|contact you|get in touch/i.test(text)) return true
  if (/我[该能]|建议|给我.{0,6}意见|你(?:觉得|认为|说|看)我|如果你是我|换作你|怎么办|该不该|要不要|适合我|我(?:现在|自己|最近|也|有点|想|在).{0,45}(?:怕|但|纠结|犹豫|担心|迷茫)/.test(text)) return false
  if (/\b(should I|I should|for me|help me|would you (?!like to)|advice|tips|your (?:take|perspective|opinion on my))\b/i.test(text)) return false
  if (/你(?:当时|当年|之前|以前|是怎么|自己|本人|的|在|做过|有没有|怎么(?!看)|喜欢|想|学|读|写过|考|最近|平时|认识|最|是谁|有|会不会|什么|雅思|听力|去过|一共)|让你|艺凝|\b(?:yining|your|about you|(?:did|do|will|have|are|were) you|you (?:like|dream|built|wrote))\b/i.test(text)) return true
  if (/我|\b(?:I|my|we|our)\b/i.test(text)) return false
  if (/^(?:你(?:认为|觉得|怎么看|如何评价))?(?:南京大学|南大|学校|社科试验班|社会科学实验班|东南大学).{0,4}(?:怎么样|如何|咋样|是什么体验)[？?。！!]*$|如何看待(?:南大|社会科学)|在南大学习的体验|^南大食堂|^(?:仙林|鼓楼)有哪些|what.*(?:like.*(?:nju|nanjing university)|interesting about (?:xianlin|gulou))|studying at nju/i.test(text)) return true
  if (/^雅思(?:总分|听力|成绩)?(?:(?:考了?|是)?(?:几分|多少分?)|总分|成绩|考得怎么样)呢?[？?。！!]*$/.test(text)) return true
  if (/旅行.*回忆|^想去世界各地|^环游世界.*预算|best thing about ai|^(?:一页专注|onepage focus|what is onepage focus|联系方式|自我介绍|mbti|github|coffee chat)\s*(?:怎么用|怎么安装|是什么)?[？?。！!]*$/i.test(text)) return true
  return Boolean(previous && previous!=='advice' && /^(?:那|后来|还有|更具体)?(?:课程|口语|阅读|写作|听力|分数|总分|成绩|结果|什么时候出发|预算多少|下一站|有计划吗|为什么|还有|然后|比如|讲过书吗|怎么用|怎么安装|why|what about (?:speaking|writing|reading|listening)|tell me more)(?:呢|怎么样)?[？?。！!]*$/i.test(text))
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

const featuredCity = /厦门|重庆|\b(?:xiamen|chongqing)\b/i

function matchQuestion(text, previous) {
  if (restricted.test(text) || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|1[3-9](?:[ -]?\d){9}/i.test(text)) return 'private'
  if (/^(?:你|她|雅思|那)?(?:的|当时)?.{0,7}(?:口语|阅读|写作).{0,4}(?:成绩|分数|多少分)|\b(?:your|her) .{0,12}(?:speaking|reading|writing) (?:band|score)/i.test(text) && !/^(?:你(?:觉得|认为|看))?我/.test(text)) return 'private'
  if (personalChat(text,previous) || /^(?:你好|您好|在吗|哈喽|hi|hello|hey)[呀啊!！。？?\s]*$/i.test(text)) return 'unknown'
  if (/帮我写|帮我改|代写|润色|改写|再短|短一点|发微信|draft (?:me |a )|rewrite|rephrase|make it shorter/i.test(text)) return 'unknown'
  // Only the open-ended question can use examples from different cities.
  const trip = text.replace(featuredCity,'').trim().replace(/[啊呀吗呢吧嘛？?！!。~～\s]+$/,'')
  if (previous==='sights' && featuredCity.test(text) && /^(那|what about)?$/i.test(trip)) return 'sights'
  if (/^(?:请问|请|能不能|可以)?你?(?:有什么|有没有|有哪些|有)?(?:给我)?(?:推荐(?:几个|一些|一下|哪些|什么)?的?)?(?:旅游|旅行)?(?:景点|景区|目的地)(?:推荐(?:一下)?|有哪些)?$/.test(trip) ||
      /^(?:(?:what|which) (?:tourist )?(?:attractions|sights|places) (?:do|would) you recommend|(?:any )?(?:sightseeing|travel|tourist attraction) recommendations)$/i.test(trip)) return 'sights'
  if (/景点|景区|值得去|去哪[里儿]?玩|tourist attraction|sightseeing|places? to visit/i.test(text) ||
      /推荐|安利|recommend/i.test(text) && /旅游|旅行|目的地|travel|visit/i.test(text)) return 'advice'
  if (!aboutYining(text,previous)) return 'advice'
  if (/厦门|天津|重庆|川渝|北京|九寨沟|成都|xiamen|chongqing|tianjin|beijing|chengdu|哈贝马斯|金钱心理学|大炮打蚊子|金榜题名|公共空间|纸质书|整理衣|上下文工程|multi-agent/i.test(text)) return 'passage'
  if (/东南大学|复旦|清华|北大|南洋大学|东大|南开大学|southeast university|fudan university/i.test(text)) return 'unknown'
  const campus = /南京大学|南大(?!学(?!习))|你们学校|你的学校|^学校|大学生活|校园生活|\bnju\b|nanjing university|your university|college life/i.test(text)
  if (campus && /图书馆|library/i.test(text)) return 'passage'
  if (campus && /宿舍|住宿|物理系|院系|学费|奖学金|就业率|dorm|housing|tuition|scholarship|department/i.test(text)) return 'unknown'
  const onCampus = campus || ['study','social','njuOpinion','njuLunch','njuCourses','njuFood'].includes(previous)
  if (/午餐会|讲过书|book talk|lunchtime talk/i.test(text) || previous==='njuOpinion' && /分享|脱稿|你呢|你自己|did you|^为什么呢?[?？]?$|^why[?？]?$/i.test(text)) return 'njuLunch'
  if (/食堂|椰子鸡|dining hall|canteen/i.test(text) || onCampus && /吃什么|吃的|好吃|饭菜|伙食|food/i.test(text)) return 'njuFood'
  if (/选课|选了什么课|戏剧人文|昆曲|哪门课|哪些课|喜欢的课/i.test(text) || onCampus && /课程|上过.*课|课呢|遗憾|classes|course/i.test(text)) return 'njuCourses'
  if (/社会科学(?:[实试]验班|大类|专业|分流)|社科(?:[实试]验班|大类|分流)|南大社科|南京大学社科|social sciences?\b/i.test(text)) {
    return 'social'
  }
  if (/what (do you study|are you studying|is your major|did you study)|what[’']s your major|what major|where.*(study|college)|who is yining|who are you|introduce yourself|about yourself|什么专业|专业是|读什么|学什么|哪个学校|哪所大学|哪个大学|哪里.*(读书|上学)|自我介绍|你是谁/i.test(text)) return 'study'
  if (campus && /适合我|适不适合|right for me/i.test(text)) return 'unknown'
  if (/你(?:平时)?[在是](?:哪个校区|仙林还是鼓楼|鼓楼还是仙林|仙林(?:校区)?吗)|(?:which|what) campus (?:are you|do you study)|are you (?:in|at) (?:xianlin or gulou|gulou or xianlin)/i.test(text)) return 'study'
  const specificCampus = /仙林|鼓楼|校友|\b(?:xianlin|gulou|alumni|alumnus|alumnae?)\b/i.test(text)
  if (campus && !specificCampus && /怎么样|咋样|怎么评价|怎么看|如何|体验|感受|印象|感想|评价|值不值得|喜欢|觉得|认为|看法|校园生活|大学生活|think|feel|like|opinion|how (is|was)|life at/i.test(text)) return 'njuOpinion'
  if (previous==='njuOpinion' && /比如|具体|还有呢|举个|多说|tell me more|example/i.test(text)) return 'njuCourses'
  const asksScore = /scor|band|result|grade|\bmarks?\b|what did .*get|how did .*do (on|in)|几分|多少分|总分|考了?多少|分数|成绩|结果|考得怎么样/i.test(text)
  if (previous==='score' && /^(那|你的|what about )?(口语|阅读|写作|speaking|reading|writing)(呢|怎么样)?[？?]?$/i.test(text)) return 'private'
  if (asksScore && /speaking|reading|writing|口语|阅读|写作|作文/i.test(text)) return 'private'
  if (/enfp|mbti|personality type|性格类型/i.test(text)) return 'enfp'
  const travel = /旅行|旅游|环球游|(?:环游|周游|走遍|看看|看遍)(?:全|整个|外面的|更大的|这个)?(?:世界(?!杯)|地球)|去世界各地|\btravel\w*|\b(?:see|seeing|explore|exploring) (?:more of )?the world\b/i.test(text)
  if (/去过多少个?国家|how many countries/i.test(text) ||
      travel && /什么时候|何时|哪天|预算|计划|行程|下一站|去哪|\b(when|where|plans?|budget|itinerary)\b/i.test(text) ||
      previous==='travel' && /^(?:那|你)?(?:什么时候出发|预算多少|下一站|有计划吗)/.test(text)) return 'unknown'
  if (travel && /去过|去没去|到过|在哪|哪[个位座里]|去.{1,8}旅[行游]|(?:travel(?:led|ed)?|been) to\b/i.test(text)) return 'passage'
  if (travel) return 'travel'
  if (/scroll|screen time|phone habit|刷手机|玩手机|屏幕时间/i.test(text)) return 'phone'
  if (/(wait|等).*(AI|GPT|答复|回复|回答)|(AI|GPT).*(wait|等|delay|分心|走神)/i.test(text)) return 'delay'
  if (/talk about|chat about|聊些?什么/i.test(text) || !specificCampus && /\binterests?\b|curious about|兴趣/i.test(text)) return 'topics'
  if (/coffee chat/i.test(text) && /跟进|感谢|之后|结束|心得|follow.up|thank|after|tips/i.test(text)) return 'passage'
  if (/coffee chat|meet up|(?:can|could|shall) we meet\b|(?:meet|chat with) you\b|grab (?:a )?(?:cup|coffee)|(?:get|have) coffee with you/i.test(text)) return 'coffee'
  if (/约聊|约你|约个?咖啡|能约|可以约|见个?面吗|聊一?聊吗|[找和跟]你聊|(?:一起|请你|和你|跟你)喝杯?咖啡/.test(text)) return 'coffee'
  if (specificCampus) return 'passage'
  if (/contribute|collaborat|help (out|with) (the project|onepage)|合作|贡献/i.test(text)) return 'contribute'
  if (/github/i.test(text) && /账号|帐号|用户名|主页|个人|profile|username|handle|account/i.test(text)) return 'passage'
  if (/github|install|download|安装|下载/i.test(text)) return 'install'
  if (/one\s?page|focus|project|extension|bilibili|built|build|demo|video|插件|项目|一页专注|演示|防分心|首页推荐|屏蔽推荐/i.test(text)) {
    if (/why|inspir|motivat|为什么|为啥|初衷/i.test(text)) return 'why'
    if (/how.*work|demo|video|怎么用|演示/i.test(text)) return 'how'
    return 'project'
  }
  if (/hometown|journey|zhangjiagang|jiangsu|where.*from|家乡|江苏|张家港|哪里人/i.test(text)) return 'journey'
  if (/ielts|雅思|how did the exam go|口语|听力|作文|精听/i.test(text) || ['ielts','turn','score','note','writing','speaking','listening','writingPrep'].includes(previous)) {
    if ((asksScore && /ielts|雅思|听力|listening|^那?(分数|总分|成绩|多少分|考了多少|结果)(呢|如何)?[？?]?$/i.test(text)) || /how.*exam go|how did.*do/i.test(text)) return 'score'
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
  if (/going first|before.*ready|prepared|start before|principle|^thoughts$|准备好|先开始|迈出第一步/i.test(text)) return 'note'
  if (/\bbooks?\b|self as method|xiang biao|wu qi|reading|书籍|哪本书|把自己作为方法|推荐.*书|项飙/i.test(text)) return 'book'
  if (/qing dao|qingdao|轻刀快马/i.test(text) && /哪一?期|最喜欢|episode|favou?rite/i.test(text)) return 'passage'
  if (/qing dao|qingdao|轻刀快马/i.test(text)) return 'youth'
  if (/episode|jiayi weng|翁家翌|翁嘉毅|哪一?期/i.test(text)) return 'episode'
  if (/whynot|why not\s?tv|tairan|何泰然/i.test(text)) return 'interviews'
  if (/podcast|播客|picks/i.test(text)) return 'podcast'
  if (/attention|distract|best thing about AI|注意力/i.test(text)) return 'attention'
  if (['project','why','how','install'].includes(previous)) {
    if (/^why\b|inspir|为什么/i.test(text)) return 'why'
    if (/how.*work|怎么用|哪些网站/i.test(text)) return 'how'
  }
  if (/^你(?:都)?写过(?:什么|哪些)(?:文章|博客|随笔)?[吗呢?？]*$|^what have you written[?]?$/i.test(text)) return 'writing'
  if (/contact|e-?mail|reach you|socials|say hello|微信号|小红书账号|抖音号|邮箱|怎么联系|^(xiaohongshu|wechat|douyin|微信|小红书|抖音|公众号)[？?]?$/i.test(text)) return 'contact'
  return 'passage'
}

matchQuestion.cardLines = (id,lines,text) => {
  if (id!=='sights') return lines
  const city = text.match(featuredCity)?.[0].toLowerCase()
  return city ? lines.filter(l=>l.zh.includes(city) || l.en.toLowerCase().includes(city)) : lines
}

if (typeof module !== 'undefined') module.exports = matchQuestion
