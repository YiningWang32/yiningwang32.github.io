// Use only the published text. An edited or withdrawn blog passage must not
// survive via a second copy of the same article in the facts file.
function deskSources(posts,cards={}) {
  const excluded = new Set(posts.filter(p=>/本文含\s*AI\s*生成内容/i.test(p.quote)).map(p=>p.url))
  const sources = new Map()
  function add({title,url,quote,platform}) {
    if (!title || !url || !quote?.trim()) return
    sources.set(url+'\n'+quote,{title,url,quote,platform})
  }
  for (const post of posts) {
    if (/(下面|以下)是\s*AI\s*写的/i.test(post.quote)) excluded.add(post.url)
    if (!excluded.has(post.url)) add({...post,platform:'blog'})
  }
  for (const {lines} of Object.values(cards)) {
    for (const line of lines) {
      if (line.platform==='blog' || (line.platform==='wechat' && posts.some(p=>p.title===line.title))) continue
      add(line)
    }
  }
  return [...sources.values()]
}

if (typeof module !== 'undefined') module.exports = deskSources
