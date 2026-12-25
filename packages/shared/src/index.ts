/**
 * Create an unattached element in the SVG namespace.
 * @param name - SVG tag name, such as `path` or `circle`.
 * @param attributes - Initial attribute names and string values.
 * @returns The SVG element with the supplied attributes.
 */
export function svg<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string> = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

/**
 * Create a fixed SVG layer that spans the viewport and ignores pointer events by default.
 * @param name - Identifier stored in the layer's `data-tour` attribute.
 * @returns An unattached SVG element hidden from assistive technology.
 */
export function createLayer(name: string) {
  const layer = svg('svg', { 'aria-hidden': 'true', 'data-tour': name })
  Object.assign(layer.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', overflow: 'hidden', display: 'block',
  })
  return layer
}
