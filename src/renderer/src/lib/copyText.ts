/**
 * Put text on the clipboard. Pages on plain http (your own copy, opened from
 * another device) have no `navigator.clipboard`, so there it goes the old way.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Refused (no permission, or the page isn't focused): try the other way.
  }
  const back = document.activeElement
  const box = document.createElement('textarea')
  box.value = text
  box.readOnly = true
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.appendChild(box)
  box.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    box.remove()
    if (back instanceof HTMLElement) back.focus({ preventScroll: true })
  }
}
