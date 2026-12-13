(function () {
  const FN = window.DOC1_API_URL || 'http://localhost:5001/chat';
  const btn = document.createElement('button');
  btn.textContent = 'Doc1';
  btn.style.cssText = 'position:fixed;bottom:20px;right:20px;width:60px;height:60px;border-radius:50%;border:none;background:#2563eb;color:#fff;font-weight:bold;cursor:pointer;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.2)';
  document.body.appendChild(btn);

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;bottom:90px;right:20px;width:320px;max-height:420px;background:#fff;border:1px solid #ddd;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.15);display:none;flex-direction:column;z-index:9999;font-family:sans-serif';
  box.innerHTML = '<div style="padding:10px;font-weight:bold;border-bottom:1px solid #eee;display:flex;justify-content:space-between"><span>Doc1 Triage</span><button id="d1close" style="border:none;background:none;cursor:pointer">✕</button></div><div id="d1msgs" style="flex:1;overflow:auto;padding:10px;font-size:14px"></div><div style="display:flex;border-top:1px solid #eee"><input id="d1in" style="flex:1;border:none;padding:10px" placeholder="Describe symptoms..."><button id="d1send" style="padding:10px 14px">Send</button></div>';
  document.body.appendChild(box);

  const msgs = box.querySelector('#d1msgs');
  const inp = box.querySelector('#d1in');
  const sendBtn = box.querySelector('#d1send');
  const closeBtn = box.querySelector('#d1close');
  const history = [];

  function toggle() { box.style.display = box.style.display === 'none' ? 'flex' : 'none'; }
  btn.addEventListener('click', toggle);
  closeBtn.addEventListener('click', () => { box.style.display = 'none'; });

  async function send() {
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    msgs.innerHTML += `<div><b>You:</b> ${text}</div>`;
    history.push({ role: 'user', content: text });
    try {
      const res = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history }) });
      const data = await res.json();
      const reply = data.reply || data.error || 'Error';
      history.push({ role: 'assistant', content: reply });
      msgs.innerHTML += `<div><b>Doc1:</b> ${reply}</div>`;
    } catch (e) {
      msgs.innerHTML += `<div><b>Doc1:</b> Unable to reach triage service.</div>`;
      console.error('Doc1 error:', e);
    }
    msgs.scrollTop = msgs.scrollHeight;
  }
  sendBtn.addEventListener('click', send);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
})();
