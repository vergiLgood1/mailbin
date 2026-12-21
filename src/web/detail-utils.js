export function getInitialTab(body, htmlBody) {
  const hasText = Boolean((body || '').trim());
  const hasHtml = Boolean((htmlBody || '').trim());
  return !hasText && hasHtml ? 'html' : 'text';
}

export function getPreview(body, htmlBody, maxLength = 160) {
  let text = (body || '').trim();
  if (!text) {
    text = (htmlBody || '')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  if (!text) return '(no content)';
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}
