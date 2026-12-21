import { getInitialTab, getPreview } from './detail-utils.js';

const inboxSelect = document.getElementById('inboxSelect');
const copyBtn = document.getElementById('copyBtn');
const refreshBtn = document.getElementById('refreshBtn');
const newBtn = document.getElementById('newBtn');
const deleteBtn = document.getElementById('deleteBtn');
const newBox = document.getElementById('newBox');
const createCustomBtn = document.getElementById('createCustomBtn');
const createRandomBtn = document.getElementById('createRandomBtn');
const localPartInput = document.getElementById('localPartInput');
const domainSelect = document.getElementById('domainSelect');
const currentInbox = document.getElementById('currentInbox');
const messageCount = document.getElementById('messageCount');
const messageList = document.getElementById('messageList');
const messageDetail = document.getElementById('messageDetail');
const detailFrom = document.getElementById('detailFrom');
const detailTo = document.getElementById('detailTo');
const detailSubject = document.getElementById('detailSubject');
const detailReceived = document.getElementById('detailReceived');
const detailText = document.getElementById('detailText');
const detailHtml = document.getElementById('detailHtml');
const detailHtmlFrame = document.getElementById('detailHtmlFrame');
const tabText = document.getElementById('tabText');
const tabHtml = document.getElementById('tabHtml');
const closeDetailBtn = document.getElementById('closeDetailBtn');
const appTitle = document.getElementById('appTitle');
const appSubtitle = document.getElementById('appSubtitle');

let appConfig = {
  appName: 'Mailbin',
  mailDomain: 'example.com',
  webHost: 'mailbin.example.com'
};

const SESSION_KEY = 'mailbin_session_id';
let sessionId = localStorage.getItem(SESSION_KEY) || '';
let currentMessages = [];
let selectedMessageId = null;

async function fetchJson(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (sessionId) {
    headers['x-session-id'] = sessionId;
  }

  const res = await fetch(url, {
    ...options,
    headers
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function createEmptyState(icon, title, sub) {
  const wrap = document.createElement('div');
  wrap.className = 'empty-state';

  const iconEl = document.createElement('div');
  iconEl.className = 'icon';
  iconEl.textContent = icon;

  const titleEl = document.createElement('div');
  titleEl.className = 'title';
  titleEl.textContent = title;

  const subEl = document.createElement('div');
  subEl.className = 'sub';
  subEl.textContent = sub;

  wrap.append(iconEl, titleEl, subEl);
  return wrap;
}

async function loadConfig() {
  appConfig = await fetchJson('/api/config', { headers: {} });
  document.title = appConfig.appName;
  appTitle.textContent = appConfig.appName;
  appSubtitle.textContent = `Disposable inbox for ${appConfig.mailDomain}`;
  localPartInput.placeholder = `username atau kosongkan untuk random @${appConfig.mailDomain}`;

  // Populate domain selector
  const domains = appConfig.mailDomains || [appConfig.mailDomain];
  domainSelect.innerHTML = '';
  domains.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = `@${d}`;
    domainSelect.appendChild(opt);
  });
  if (domains.length <= 1) domainSelect.style.display = 'none';
}

async function ensureSession() {
  const payload = await fetchJson('/api/session');
  sessionId = payload.sessionId;
  localStorage.setItem(SESSION_KEY, sessionId);
}

async function loadInboxes(selectedAddress) {
  const inboxes = await fetchJson('/api/inboxes');
  inboxSelect.innerHTML = '';

  if (!inboxes.length) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Belum ada inbox';
    inboxSelect.appendChild(opt);
    currentInbox.textContent = 'No inbox selected';
    messageCount.textContent = '0 messages';
    closeDetail();
    messageList.replaceChildren(
      createEmptyState('📬', 'No inboxes yet', 'Click New to create a disposable email address.')
    );
    return;
  }

  inboxes.forEach((inbox) => {
    const opt = document.createElement('option');
    opt.value = inbox.address;
    opt.textContent = inbox.address;
    inboxSelect.appendChild(opt);
  });

  inboxSelect.value = selectedAddress && inboxes.some((x) => x.address === selectedAddress)
    ? selectedAddress
    : inboxes[0].address;

  await loadMessages();
}

function renderMessageList(messages) {
  messageList.replaceChildren();

  messages.forEach((msg) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'message-item';

    const meta = document.createElement('div');
    meta.className = 'message-meta';
    meta.textContent = `From: ${msg.from_address} • ${new Date(msg.received_at).toLocaleString()}`;

    const subject = document.createElement('strong');
    subject.textContent = msg.subject || '(no subject)';

    const preview = document.createElement('div');
    preview.className = 'message-preview';
    preview.textContent = getPreview(msg.body, msg.html_body);

    btn.append(meta, subject, preview);
    btn.addEventListener('click', () => openDetail(msg));
    messageList.appendChild(btn);
  });
}

function showTab(tab) {
  const isHtml = tab === 'html' && !tabHtml.classList.contains('hidden');
  tabText.classList.toggle('active', !isHtml);
  tabHtml.classList.toggle('active', isHtml);
  tabText.setAttribute('aria-selected', String(!isHtml));
  tabHtml.setAttribute('aria-selected', String(isHtml));
  detailText.classList.toggle('hidden', isHtml);
  detailHtml.classList.toggle('hidden', !isHtml);
}

function renderDetail(msg) {
  detailFrom.textContent = msg.from_address || '(unknown)';
  detailTo.textContent = msg.inbox_address || '';
  detailSubject.textContent = msg.subject || '(no subject)';
  detailReceived.textContent = new Date(msg.received_at).toLocaleString();

  detailText.textContent = (msg.body || '').trim() || '(no text body)';

  const htmlBody = msg.html_body || '';
  detailHtmlFrame.srcdoc = htmlBody;
  tabHtml.classList.toggle('hidden', !htmlBody.trim());

  showTab(getInitialTab(msg.body, htmlBody));
}

function openDetail(msg) {
  selectedMessageId = msg.id;
  renderDetail(msg);
  messageList.classList.add('hidden');
  messageDetail.classList.remove('hidden');
}

function closeDetail() {
  selectedMessageId = null;
  messageDetail.classList.add('hidden');
  messageList.classList.remove('hidden');
  detailHtmlFrame.srcdoc = '';
}

async function loadMessages() {
  const address = inboxSelect.value;
  if (!address) return;
  currentInbox.textContent = address;
  const messages = await fetchJson(`/api/inboxes/${encodeURIComponent(address)}/messages`);
  currentMessages = messages;
  messageCount.textContent = `${messages.length} messages`;

  if (!messages.length) {
    closeDetail();
    messageList.replaceChildren(
      createEmptyState('✉️', 'Inbox empty', 'Emails sent to this address will appear here.')
    );
    return;
  }

  renderMessageList(messages);

  if (selectedMessageId) {
    const selected = messages.find((m) => m.id === selectedMessageId);
    if (selected) renderDetail(selected);
    else closeDetail();
  }
}

function showToast(text) {
  const tc = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  tc.appendChild(el);
  setTimeout(() => { el.classList.add('fadeout'); setTimeout(() => el.remove(), 200); }, 1800);
}

copyBtn.addEventListener('click', async () => {
  if (!inboxSelect.value) return;
  await navigator.clipboard.writeText(inboxSelect.value);
  showToast('📋 Copied to clipboard');
});

refreshBtn.addEventListener('click', loadMessages);
newBtn.addEventListener('click', () => newBox.classList.toggle('hidden'));
inboxSelect.addEventListener('change', () => {
  closeDetail();
  loadMessages();
});
closeDetailBtn.addEventListener('click', closeDetail);
tabText.addEventListener('click', () => showTab('text'));
tabHtml.addEventListener('click', () => showTab('html'));

deleteBtn.addEventListener('click', async () => {
  if (!inboxSelect.value) return;
  if (!confirm(`Delete inbox ${inboxSelect.value}?`)) return;
  const target = inboxSelect.value;
  await fetchJson(`/api/inboxes/${encodeURIComponent(target)}`, { method: 'DELETE' });
  closeDetail();
  await loadInboxes();
});

createCustomBtn.addEventListener('click', async () => {
  const localPart = localPartInput.value.trim();
  const domain = domainSelect.value;
  const inbox = await fetchJson('/api/inboxes', {
    method: 'POST',
    body: JSON.stringify({ localPart, domain })
  });
  localPartInput.value = '';
  closeDetail();
  await loadInboxes(inbox.address);
});

createRandomBtn.addEventListener('click', async () => {
  const domain = domainSelect.value;
  const inbox = await fetchJson('/api/inboxes', {
    method: 'POST',
    body: JSON.stringify({ domain })
  });
  localPartInput.value = '';
  closeDetail();
  await loadInboxes(inbox.address);
});

Promise.all([loadConfig(), ensureSession()]).then(() => loadInboxes()).catch((err) => {
  console.error(err);
  messageList.replaceChildren(
    createEmptyState('⚠️', 'Connection error', err.message)
  );
});
