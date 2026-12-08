const CALLOUTS = {
  NOTE: { label: '注记', className: 'callout-note' },
  TIP: { label: '小贴士', className: 'callout-tip' },
  IMPORTANT: { label: '重要', className: 'callout-important' },
  WARNING: { label: '注意', className: 'callout-warning' },
  CAUTION: { label: '小心', className: 'callout-caution' },
};

function element(tagName, properties, children) {
  return { type: 'element', tagName, properties, children };
}

function transformBlockquote(node, ctx) {
  const firstIndex = node.children.findIndex(
    (child) => child.type === 'element' && child.tagName === 'p',
  );
  if (firstIndex === -1) return;
  const first = node.children[firstIndex];
  const firstText = first.children.find((child) => child.type === 'text');
  if (!firstText || first.children[0] !== firstText) return;

  const match = firstText.value.match(
    /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]+))?(?:\n|$)/i,
  );
  if (!match) return;

  const config = CALLOUTS[match[1].toUpperCase()];
  const title = match[2]?.trim() || config.label;
  const remaining = firstText.value.slice(match[0].length);
  const titleNode = element('p', { className: ['callout-title'] }, [
    { type: 'text', value: title },
  ]);

  ctx.setField(node, 'tagName', 'aside');
  ctx.setProperty(node, 'className', ['callout', config.className]);
  ctx.setProperty(node, 'ariaLabel', title);

  if (remaining) {
    ctx.setField(firstText, 'value', remaining);
    ctx.insertChildAt(node, firstIndex, titleNode);
    return;
  }

  ctx.removeChildAt(first, 0);
  if (first.children.length > 0) {
    ctx.insertChildAt(node, firstIndex, titleNode);
  } else {
    ctx.removeChildAt(node, firstIndex);
    ctx.insertChildAt(node, firstIndex, titleNode);
  }
}

function transformLink(node, ctx) {
  const href = node.properties?.href;
  if (typeof href !== 'string' || !/^https?:\/\//i.test(href)) return;
  const existingClass = Array.isArray(node.properties?.className)
    ? node.properties.className
    : [];
  ctx.setProperty(node, 'target', '_blank');
  ctx.setProperty(node, 'rel', ['noopener', 'noreferrer']);
  ctx.setProperty(node, 'className', [...new Set([...existingClass, 'external-link'])]);
  ctx.appendChild(
    node,
    element('span', { className: ['visually-hidden'] }, [
      { type: 'text', value: '（在新窗口打开）' },
    ]),
  );
}

/**
 * Local Sätteri HAST plugin: GitHub-style callouts and safer external links.
 * The plugin itself has no third-party code; it only uses Astro's Markdown pipeline API.
 */
export default function satteriCallouts() {
  return {
    name: 'ciciyuan-callouts',
    element: {
      filter: ['blockquote', 'a'],
      visit(node, ctx) {
        if (node.tagName === 'blockquote') transformBlockquote(node, ctx);
        if (node.tagName === 'a') transformLink(node, ctx);
      },
    },
  };
}
