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
  let moved = false
  let x = 0, y = 0, frame, wobble

  function translate(dx, dy) {
    x = dx
    y = dy
    item.style.translate = x || y ? `${x}px ${y}px` : ''
  }

  function release(vx, vy) {
    if (stack) {
      place(item, item.offsetLeft + x, item.offsetTop + y)
      translate(0, 0)
    }
    if (reducedMotion.matches) return translate(0, 0)

    wobble = item.firstElementChild.animate([
      {scale:'1'}, {scale:'1.085 .91'}, {scale:'.96 1.045'}, {scale:'1.015 .985'}, {scale:'1'}
    ], {duration:stack ? 350 : 560, easing:'ease-in-out'})
    if (stack) return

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
