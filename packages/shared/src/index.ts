export function svg<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string> = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

export function createLayer(name: string) {
  const layer = svg('svg', { 'aria-hidden': 'true', 'data-tour': name })
  Object.assign(layer.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', overflow: 'hidden', display: 'block',
  })
  return layer
}
