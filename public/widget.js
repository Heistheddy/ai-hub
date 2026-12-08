(function () {
  if (typeof window === 'undefined' || window.__AI_HUB_WIDGET_LOADED__) return;
  window.__AI_HUB_WIDGET_LOADED__ = true;

  var script = document.currentScript || document.querySelector('script[data-project]');
  if (!script) return;

  var scriptUrl = new URL(script.src, window.location.href);
  var apiBase = script.getAttribute('data-api-base') || scriptUrl.origin;
  var projectId = script.getAttribute('data-project') || 'hennixx-wash';
  var title = script.getAttribute('data-title') || (projectId === 'bwitty' ? 'Bwitty Support' : 'Hennixx Wash AI');
  var accent = script.getAttribute('data-color') || (projectId === 'bwitty' ? '#0ea5e9' : '#4f46e5');
  var greeting =
    script.getAttribute('data-greeting') ||
    'Hi! Ask me about pricing, services, policies, or your order status.';

  var host = document.createElement('div');
  host.id = 'ai-hub-widget-root';
  document.body.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });
  var history = [];
  var isOpen = false;
  var isSending = false;

  shadow.innerHTML =
    '<style>' +
    '*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}' +
    '.launcher{position:fixed;right:20px;bottom:20px;z-index:999999;width:56px;height:56px;border-radius:999px;border:none;cursor:pointer;color:#fff;background:' + accent + ';box-shadow:0 12px 28px rgba(15,23,42,.25);display:flex;align-items:center;justify-content:center;font-size:22px;transition:transform .2s ease;}' +
    '.launcher:hover{transform:translateY(-2px) scale(1.04);}' +
    '.panel{position:fixed;right:20px;bottom:88px;z-index:999999;width:min(380px,calc(100vw - 28px));height:min(540px,calc(100vh - 110px));background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,.25);border-radius:18px;box-shadow:0 24px 60px rgba(2,6,23,.45);display:none;flex-direction:column;overflow:hidden;}' +
    '.panel.open{display:flex;}' +
    '.head{padding:14px 16px;background:' + accent + ';color:#fff;display:flex;align-items:center;justify-content:space-between;}' +
    '.head h3{margin:0;font-size:15px;font-weight:700;}' +
    '.head p{margin:2px 0 0;font-size:11px;opacity:.85;}' +
    '.close{background:rgba(255,255,255,.18);border:none;color:#fff;width:28px;height:28px;border-radius:8px;cursor:pointer;font-size:16px;}' +
    '.msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#0b1120;}' +
    '.msg{max-width:85%;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.45;white-space:pre-wrap;word-break:break-word;}' +
    '.msg.bot{align-self:flex-start;background:#1e293b;color:#e2e8f0;border-bottom-left-radius:4px;}' +
    '.msg.user{align-self:flex-end;background:' + accent + ';color:#fff;border-bottom-right-radius:4px;}' +
    '.form{display:flex;gap:8px;padding:12px;background:#0f172a;border-top:1px solid rgba(148,163,184,.2);}' +
    '.input{flex:1;background:#1e293b;border:1px solid rgba(148,163,184,.25);color:#f8fafc;border-radius:10px;padding:9px 12px;font-size:13px;outline:none;}' +
    '.send{background:' + accent + ';border:none;color:#fff;border-radius:10px;padding:0 14px;font-size:13px;font-weight:600;cursor:pointer;}' +
    '.send:disabled{opacity:.55;cursor:not-allowed;}' +
    '</style>' +
    '<button class="launcher" aria-label="Open AI Assistant">💬</button>' +
    '<div class="panel" role="dialog" aria-label="' + title + '">' +
    '  <div class="head">' +
    '    <div><h3>' + title + '</h3><p>Powered by AI Hub</p></div>' +
    '    <button class="close" aria-label="Close">×</button>' +
    '  </div>' +
    '  <div class="msgs"></div>' +
    '  <form class="form">' +
    '    <input class="input" type="text" placeholder="Type your question..." />' +
    '    <button class="send" type="submit">Send</button>' +
    '  </form>' +
    '</div>';

  var launcher = shadow.querySelector('.launcher');
  var panel = shadow.querySelector('.panel');
  var closeBtn = shadow.querySelector('.close');
  var msgs = shadow.querySelector('.msgs');
  var form = shadow.querySelector('.form');
  var input = shadow.querySelector('.input');
  var sendBtn = shadow.querySelector('.send');

  function appendMsg(role, text) {
    var div = document.createElement('div');
    div.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
    div.textContent = text;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  appendMsg('bot', greeting);

  function toggle() {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    if (isOpen) input.focus();
  }

  launcher.addEventListener('click', toggle);
  closeBtn.addEventListener('click', toggle);

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || isSending) return;

    isSending = true;
    sendBtn.disabled = true;
    input.value = '';
    appendMsg('user', text);
    var thinking = appendMsg('bot', 'Thinking...');

    try {
      var dynamicCfg = window.__AI_HUB_CONFIG__ || {};
      var headers = { 'Content-Type': 'application/json' };
      if (dynamicCfg.authToken) {
        headers['Authorization'] = 'Bearer ' + dynamicCfg.authToken;
      }

      var res = await fetch(apiBase + '/api/chat', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          projectId: dynamicCfg.projectId || projectId,
          mode: dynamicCfg.mode || script.getAttribute('data-mode') || 'customer',
          message: text,
          history: history,
        }),
      });

      var data = await res.json();
      if (!res.ok) {
        thinking.textContent = data.error || 'Could not reach assistant.';
      } else {
        thinking.textContent = data.reply;
        history.push({ role: 'user', content: text });
        history.push({ role: 'assistant', content: data.reply });
      }
    } catch (err) {
      thinking.textContent = 'Connection error. Please try again.';
    } finally {
      isSending = false;
      sendBtn.disabled = false;
      input.focus();
    }
  });
})();
