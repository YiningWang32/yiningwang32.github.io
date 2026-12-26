const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

// Leave the full text in the layout while the visible copy catches up.
let typingTimer
function typeLines(lines) {
  clearTimeout(typingTimer)
  for (const line of document.querySelectorAll('[data-typed]')) delete line.dataset.typed
  if (reducedMotion.matches) return
  for (const line of lines) line.dataset.typed = ''

  function typeNext() {
    const line = lines[0]
    if (!line) return
    if (reducedMotion.matches) {
      for (const rest of lines) delete rest.dataset.typed
      return
    }
    if (line.dataset.typed === line.textContent) {
      delete line.dataset.typed
      lines.shift()
      return typeNext()
    }
    const letter = line.textContent[line.dataset.typed.length]
    line.dataset.typed += letter
    const done = line.dataset.typed === line.textContent
    typingTimer = setTimeout(typeNext, done ? 310 : ' ，'.includes(letter) ? 180 : 90)
  }
  typingTimer = setTimeout(typeNext, 90)
}
