const allowedTags = new Set([
  'p', 'br', 'hr', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'h2', 'h3', 'h4', 'a',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);
const omittedTags = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template']);

export function sanitizeRichText(value) {
  const source = document.createElement('template');
  source.innerHTML = String(value ?? '');
  const output = document.createElement('div');

  function append(node, parent) {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(document.createTextNode(node.data));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    const tag = node.localName;
    if (omittedTags.has(tag)) return;
    const element = allowedTags.has(tag) ? document.createElement(tag) : null;
    if (element?.localName === 'a') {
      const href = node.getAttribute('href');
      if (href) {
        try {
          const url = new URL(href, document.baseURI);
          if (['http:', 'https:', 'mailto:'].includes(url.protocol)) element.setAttribute('href', url.href);
        } catch {
          // Keep the link text when the URL is invalid.
        }
      }
    }
    for (const child of node.childNodes) append(child, element ?? parent);
    if (element) parent.append(element);
  }

  for (const node of source.content.childNodes) append(node, output);
  return output.innerHTML;
}
