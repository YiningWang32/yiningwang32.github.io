const home = document.querySelector('#desk')
const pages = document.querySelector('#pages')
const sections = [...pages.querySelectorAll('section')]
const nav = pages.querySelector('nav')
const title = document.title
const objects = [...home.querySelectorAll('nav a')]
const stack = new URLSearchParams(location.search).get('mode') === 'stack'
let layer = 0

function place(item, x, y) {
  const bounds = item.getBoundingClientRect()
  const percent = (value, size, edge) => Math.max(edge, Math.min(size - edge, value)) / size * 100 + '%'
  item.style.left = percent(x, home.clientWidth, bounds.width / 2 + 4)
  item.style.top = percent(y, home.clientHeight, bounds.height / 2 + 4)
}

function makeDraggable(item) {
  const canStack = stack && home.contains(item)
  let moved = false
  let x = 0, y = 0, frame, wobble

  function translate(dx, dy) {
    x = dx
    y = dy
    item.style.translate = x || y ? `${x}px ${y}px` : ''
  }

  function release(vx, vy) {
    if (canStack) {
      place(item, item.offsetLeft + x, item.offsetTop + y)
      translate(0, 0)
    }
    if (reducedMotion.matches) return translate(0, 0)

    wobble = item.firstElementChild.animate([
      {scale:'1'}, {scale:'1.085 .91'}, {scale:'.96 1.045'}, {scale:'1.015 .985'}, {scale:'1'}
    ], {duration:canStack ? 350 : 560, easing:'ease-in-out'})
    if (canStack) return

    // Damped spring in seconds. Long throws need more damping near the desk edges.
    const dx = x, dy = y
    const damping = 8.6 + Math.min(8, Math.hypot(dx, dy) / 145)
    const start = performance.now()
    function spring(now) {
      const t = Math.max(0, now - start) / 1000
      if (t >= .8) return translate(0, 0)
      const decay = Math.exp(-damping * t)
      const impulse = decay * Math.sin(17 * t) / 17
      const offset = decay * Math.cos(17 * t) + damping * impulse
      translate(dx * offset + vx * impulse, dy * offset + vy * impulse)
      frame = requestAnimationFrame(spring)
    }
    frame = requestAnimationFrame(spring)
  }

  item.draggable = false
  item.onpointerdown = start => {
    if (!start.isPrimary || start.button !== 0) return
    cancelAnimationFrame(frame)
    wobble?.cancel()
    moved = false
    const fromX = x, fromY = y
    let last = start, vx = 0, vy = 0
    item.setPointerCapture(start.pointerId)
    item.onpointermove = event => {
      if (event.pointerId !== start.pointerId) return
      const dx = event.pageX - start.pageX
      const dy = event.pageY - start.pageY
      if (!moved) {
        if (Math.hypot(dx, dy) < 6) return
        moved = true
        item.style.zIndex = ++layer
        item.classList.add('dragging')
      }
      const dt = Math.max(8, event.timeStamp - last.timeStamp)
      const speed = delta => Math.max(-1400, Math.min(1400, 1000 * delta / dt))
      vx = speed(event.pageX - last.pageX)
      vy = speed(event.pageY - last.pageY)
      last = event
      translate(fromX + dx, fromY + dy)
    }
    item.onlostpointercapture = end => {
      if (end.pointerId !== start.pointerId) return
      item.onpointermove = null
      item.classList.remove('dragging')
      if (!moved && !x && !y) return
      if (end.timeStamp - last.timeStamp > 65) vx = vy = 0
      release(vx, vy)
    }
  }
  item.onclick = event => {
    // A drag can end with a click. Keyboard activation has no click count.
    if (moved && event.detail) event.preventDefault()
    moved = false
  }
  item.onkeydown = event => {
    const delta = {ArrowLeft:[-12,0], ArrowRight:[12,0], ArrowUp:[0,-12], ArrowDown:[0,12]}[event.key]
    if (!delta || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    cancelAnimationFrame(frame)
    item.style.zIndex = ++layer
    translate(x + delta[0], y + delta[1])
    release(0, 0)
  }
}

if (stack) new ResizeObserver(() => {
  if (home.hidden) return
  for (const item of objects) {
    if (item.style.left) place(item, item.offsetLeft, item.offsetTop)
  }
}).observe(home)

for (const item of objects) {
  makeDraggable(item)
  const link = document.createElement('a')
  link.href = item.getAttribute('href')
  link.textContent = item.textContent
  nav.append(link)
}

const writing = document.querySelector('#writing')
if (typeof blog !== 'undefined' && blog.length) {
  writing.querySelector('.blank').remove()
  const topics = writing.querySelector('.topics')
  const original = 'it-took-me-almost-a-year-to-take-ielts'
  // The first essay predates the dated index. Use its original publication date.
  const posts = blog.map(post => post.slug === original
    ? {...post,date:post.date || '2026-12-21',category:post.category === 'Essay' ? 'Life' : post.category}
    : post).sort((a,b) => (b.date || '').localeCompare(a.date || ''))
  const stamp = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  let group
  for (const post of posts) {
    const year = post.date?.slice(0,4) || 'Undated'
    if (year !== group?.firstChild.textContent) {
      group = document.createElement('div')
      group.className = 'year'
      const label = document.createElement('h2')
      label.textContent = year
      group.append(label)
      writing.append(group)
    }
    const article = document.createElement('article')
    article.dataset.topic = post.category
    const date = document.createElement('time')
    if (post.date) {
      date.dateTime = post.date
      date.textContent = stamp.format(new Date(post.date))
    }
    const heading = document.createElement('h3')
    const link = document.createElement('a')
    link.href = 'blog/' + post.slug + '/' + (location.protocol === 'file:' ? 'index.html' : '')
    link.textContent = post.title
    if (/\p{Script=Han}/u.test(post.title)) link.lang = 'zh-CN'
    if (post.slug === original) {
      article.className = 'ielts'
      document.querySelector('#going-first .restore a').href = link.getAttribute('href')
    }
    heading.append(link)
    const tag = document.createElement('small')
    tag.textContent = post.category
    article.append(date,heading,tag)
    group.append(article)
  }
  const categories = ['Build','Ideas','Life','Travel'].filter(name => posts.some(post => post.category === name))
  topics.hidden = categories.length < 2
  for (const name of ['All',...categories]) {
    const button = document.createElement('button')
    button.textContent = name
    button.setAttribute('aria-pressed',name === 'All')
    button.onclick = () => {
      for (const item of topics.children) item.setAttribute('aria-pressed',item === button)
      for (const row of writing.querySelectorAll('article')) row.hidden = name !== 'All' && row.dataset.topic !== name
      for (const year of writing.querySelectorAll('.year')) year.hidden = !year.querySelector('article:not([hidden])')
    }
    topics.append(button)
  }
}

function peelNote(note, peeled) {
  note.classList.toggle('peeled', peeled)
  note.title = peeled ? 'Put the note back' : 'Peel off the note'
  note.querySelector('.restore a')?.toggleAttribute('inert', !peeled)
  const button = note.querySelector('button')
  button.setAttribute('aria-label', peeled ? (button.textContent.trim() + ' ' + note.title).trim() : button.dataset.label)
}

for (const note of document.querySelectorAll('.sticky')) {
  const button = note.querySelector('button')
  button.dataset.label = button.getAttribute('aria-label')
  const corner = note.querySelector('.corner')
  let press
  note.onpointerdown = event => { press = event }
  note.addEventListener('click', event => {
    if (event.defaultPrevented || event.target === corner || event.target.closest('a')) return
    // A tap can target the paper after the folded corner disappears on pointerup.
    if (event.detail && press && (press.target === corner || Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >= 6)) return
    peelNote(note, !note.classList.contains('peeled'))
  })

  // Only the folded corner follows the pointer.
  corner.onpointerdown = start => {
    if (!start.isPrimary || start.button !== 0) return
    corner.setPointerCapture(start.pointerId)
    const fold = parseFloat(getComputedStyle(note).getPropertyValue('--peel'))
    let distance = 0
    corner.onpointermove = event => {
      distance = (start.clientX - event.clientX + start.clientY - event.clientY) / (note.offsetWidth + note.offsetHeight)
      if (reducedMotion.matches) return
      note.classList.add('pulling')
      note.style.setProperty('--peel', Math.min(190, fold + Math.max(0, distance) * (200 - fold)) + '%')
    }
    corner.onpointerup = event => {
      const tapped = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 6
      if (tapped || distance > .22) peelNote(note, true)
    }
    corner.onlostpointercapture = () => {
      note.classList.remove('pulling')
      note.style.removeProperty('--peel')
      corner.onpointermove = null
    }
  }
}

const email = document.querySelector('.socials a[href^="mailto:"]').href
const invitation = document.getElementById('invitation')
invitation.onsubmit = event => {
  event.preventDefault()
  const {intro, when, topic} = invitation.elements
  const body = ['About me: ' + intro.value.trim(), 'Availability: ' + when.value.trim(), 'Topic: ' + topic.value.trim()]
  location.href = email + '?subject=Coffee%20chat&body=' + encodeURIComponent(body.join('\r\n\r\n'))
}

const journey = document.querySelector('#journey')
const trail = journey.querySelector('.timeline')
const ink = trail.querySelector('.ink')

function drawJourney() {
  if (journey.hidden) return
  const {top, height} = trail.getBoundingClientRect()
  const finish = Math.max(1, top + scrollY + height - innerHeight)
  const progress = Math.min(1, scrollY / finish)
  ink.style.strokeDashoffset = reducedMotion.matches ? 0 : .86 * (1 - progress)
}

window.addEventListener('scroll', drawJourney, {passive:true})
window.addEventListener('resize', drawJourney)
reducedMotion.addEventListener('change', drawJourney)

function showPage() {
  const target = document.getElementById(location.hash.slice(1))
  if (target?.classList.contains('sticky')) peelNote(target, false)
  const active = target?.closest('#pages > section')
  home.hidden = Boolean(active)
  pages.hidden = !active
  document.body.classList.toggle('reading', Boolean(active))
  for (const section of sections) section.hidden = section !== active
  for (const link of nav.children) {
    if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  const heading = (active || home).querySelector('h1')
  document.title = active ? heading.textContent + ' · ' + title : title
  const focus = active && target !== active ? target : heading
  focus.tabIndex = -1
  focus.focus({preventScroll:true})
  if (focus === heading) window.scrollTo(0, 0)
  else focus.scrollIntoView({block:'center'})
  if (active?.id !== 'projects') document.querySelector('video').pause()
  drawJourney()
  typeLines(active ? [heading] : [heading, home.querySelector('.intro p')])
}

window.addEventListener('hashchange', showPage)
showPage()
