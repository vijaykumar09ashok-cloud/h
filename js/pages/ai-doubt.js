// 24/7 AI Doubt Solver — Interactive chat with step-by-step explanations
import { store } from '../store.js';
import { icon } from '../icons.js';
import { solveDoubt, QUICK_DOUBT_PROMPTS } from '../ai-solver.js';
import { esc, uid, timeAgo, renderRichText, copyText, showToast } from '../utils.js';

let activeChatId = null;
let isThinking = false;

export function renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir }) {
  if (!store.state.settings.enableAiSolver && user.role === 'student') {
    container.innerHTML = `
      <div class="card empty-state">
        <div class="empty-state-icon">${icon('sparkles', 24)}</div>
        <h3>AI Doubt Solver is currently paused</h3>
        <p>The institute admin has temporarily disabled the 24/7 AI solver. You can still message your teachers directly!</p>
        <button type="button" class="btn btn-primary" id="go-ask-sir">${icon('message', 16)} Open Ask Sir Inbox</button>
      </div>
    `;
    container.querySelector('#go-ask-sir')?.addEventListener('click', () => navigate('inbox'));
    return;
  }

  const chats = store.getAiChats(user.id);
  if (activeChatId && !chats.some((c) => c.id === activeChatId)) activeChatId = null;
  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  container.innerHTML = `
    <div class="ai-layout">
      <aside class="ai-sidebar">
        <div class="ai-sidebar-head">
          <button type="button" class="btn btn-primary btn-block" id="ai-new-chat">${icon('plus', 16)} New Doubt Chat</button>
        </div>
        <div class="ai-history">
          <div class="nav-section-label" style="padding:6px 8px 4px">Recent Doubts (${chats.length})</div>
          ${chats.length ? chats.map((c) => `
            <div class="ai-hist-item ${c.id === activeChatId ? 'active' : ''}" data-select-chat="${esc(c.id)}" role="button" tabindex="0">
              <div style="min-width:0;flex:1">
                <div class="ai-hist-title">${esc(c.title)}</div>
                <div class="ai-hist-sub">${esc(c.subject || 'General')} • ${timeAgo(c.updatedAt)}</div>
              </div>
              <button type="button" class="btn btn-ghost btn-icon" style="width:26px;height:26px;padding:4px" title="Delete chat" data-del-chat="${esc(c.id)}">${icon('trash', 13)}</button>
            </div>
          `).join('') : `<p style="font-size:0.78rem;color:var(--text-subtle);padding:12px 8px;text-align:center">Your solved doubts will appear here.</p>`}
        </div>
      </aside>

      <section class="ai-main">
        <header class="ai-main-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <div style="width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#4f46e5,#d97706);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">
              ${icon('sparkles', 18)}
            </div>
            <div style="min-width:0">
              <div style="font-weight:800;font-size:0.96rem;display:flex;align-items:center;gap:8px">
                <span>24/7 AI Doubt Solver</span>
                <span class="badge badge-success">● Online</span>
              </div>
              <div style="font-size:0.74rem;color:var(--text-muted)">Instant step-by-step explanations for Physics, Chemistry, Maths &amp; Biology</div>
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="ai-reset-btn">${icon('refresh', 14)} Clear</button>
        </header>

        <div class="ai-messages" id="ai-messages">
          ${activeChat && activeChat.messages.length ? activeChat.messages.map((m, idx) => {
            if (m.role === 'user') {
              return `
                <div class="chat-msg user">
                  <div class="avatar avatar-sm avatar-${esc(user.role)}">${esc((user.name || 'S').slice(0, 2).toUpperCase())}</div>
                  <div class="chat-bubble">${esc(m.text)}</div>
                </div>
              `;
            }
            const prevUserMsg = activeChat.messages[idx - 1]?.text || activeChat.title;
            const copyPayload = `${m.title}\n\n${(m.steps || []).map((s, i) => `Step ${i + 1} - ${s.label}: ${s.body.replace(/\*\*/g, '')}`).join('\n')}\n\nAnswer: ${m.answer}`;
            return `
              <div class="chat-msg ai">
                <div class="avatar avatar-sm" style="background:linear-gradient(135deg,#4f46e5,#d97706)">AI</div>
                <div class="chat-bubble">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                    <strong style="font-size:0.94rem;color:var(--brand)">${esc(m.title)}</strong>
                    <span class="badge badge-brand">${esc(m.subject || 'Concept')}</span>
                  </div>
                  ${(m.steps || []).map((s, sIdx) => `
                    <div class="ai-step">
                      <div class="ai-step-label">Step ${sIdx + 1}: ${esc(s.label)}</div>
                      <div class="rich-doc" style="font-size:0.86rem">${renderRichText(s.body)}</div>
                    </div>
                  `).join('')}
                  <div class="ai-answer-box">✓ Result: ${esc(m.answer)}</div>
                  ${m.tip ? `<div class="ai-tip-box"><strong>💡 Gurukul Tip:</strong> ${renderRichText(m.tip).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}
                  <div class="ai-msg-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-copy-ai="${esc(m.id)}">${icon('copy', 13)} Copy Solution</button>
                    ${user.role === 'student' ? `<button type="button" class="btn btn-soft btn-sm" data-escalate-ai="${esc(m.id)}" data-topic="${esc(prevUserMsg)}" data-subject="${esc(m.subject || 'Physics')}">${icon('message', 13)} Escalate to Ask Sir</button>` : ''}
                  </div>
                  <template id="tpl-${esc(m.id)}">${esc(copyPayload)}</template>
                </div>
              </div>
            `;
          }).join('') : `
            <div class="ai-empty">
              <div class="ai-empty-badge">${icon('sparkles', 28)}</div>
              <h3 style="font-size:1.25rem;font-weight:800;margin-bottom:6px">Stuck on a question? Ask anything 24/7</h3>
              <p style="font-size:0.88rem;color:var(--text-muted)">Type an equation (like <code class="inline-code">2x^2 - 7x + 3 = 0</code> or <code class="inline-code">derivative of 5x^3</code>) or any PCM/B concept for a structured, step-by-step explanation.</p>
              <div class="prompt-grid">
                ${QUICK_DOUBT_PROMPTS.map((p) => `
                  <button type="button" class="prompt-chip" data-quick-prompt="${esc(p.text)}">
                    <span>${esc(p.subject)}</span>
                    ${esc(p.text)}
                  </button>
                `).join('')}
              </div>
            </div>
          `}
          ${isThinking ? `
            <div class="chat-msg ai">
              <div class="avatar avatar-sm" style="background:linear-gradient(135deg,#4f46e5,#d97706)">AI</div>
              <div class="chat-bubble" style="color:var(--text-muted);font-style:italic">
                Breaking down your doubt step by step…
              </div>
            </div>
          ` : ''}
        </div>

        <form class="ai-composer" id="ai-form">
          <textarea id="ai-input" rows="1" placeholder="Type your doubt, equation (e.g. 3x + 7 = 22), or concept question…"></textarea>
          <button type="submit" class="btn btn-primary" ${isThinking ? 'disabled' : ''}>${icon('send', 16)} <span>Solve</span></button>
        </form>
      </section>
    </div>
  `;

  const msgArea = container.querySelector('#ai-messages');
  if (msgArea) msgArea.scrollTop = msgArea.scrollHeight;

  const submitQuestion = (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || isThinking) return;

    const now = new Date().toISOString();
    let chat = store.getAiChats(user.id).find((c) => c.id === activeChatId);
    if (!chat) {
      chat = {
        id: uid('ai_chat'),
        title: text.slice(0, 48) + (text.length > 48 ? '…' : ''),
        subject: 'General',
        updatedAt: now,
        messages: [],
      };
      activeChatId = chat.id;
    }
    chat.messages.push({ id: uid('am'), role: 'user', text, createdAt: now });
    chat.updatedAt = now;
    store.saveAiChat(user.id, chat);

    isThinking = true;
    renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });

    setTimeout(() => {
      const sol = solveDoubt(text);
      chat.subject = sol.subject;
      chat.updatedAt = new Date().toISOString();
      chat.messages.push({
        id: uid('am'),
        role: 'ai',
        ...sol,
        createdAt: new Date().toISOString(),
      });
      store.saveAiChat(user.id, chat);
      isThinking = false;
      renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });
    }, 360);
  };

  container.querySelector('#ai-new-chat')?.addEventListener('click', () => {
    activeChatId = null;
    renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });
  });
  container.querySelector('#ai-reset-btn')?.addEventListener('click', () => {
    activeChatId = null;
    renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });
  });

  container.querySelectorAll('[data-select-chat]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-del-chat]')) return;
      activeChatId = el.dataset.selectChat;
      renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });
    });
  });

  container.querySelectorAll('[data-del-chat]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.delChat;
      store.deleteAiChat(user.id, id);
      if (activeChatId === id) activeChatId = null;
      showToast('Chat deleted', 'info');
      renderAiDoubtPage(container, user, { navigate, openNewDoubtToSir });
    });
  });

  container.querySelectorAll('[data-quick-prompt]').forEach((chip) => {
    chip.addEventListener('click', () => submitQuestion(chip.dataset.quickPrompt));
  });

  container.querySelectorAll('[data-copy-ai]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = container.querySelector(`#tpl-${btn.dataset.copyAi}`);
      if (tpl) copyText(tpl.content.textContent || tpl.textContent, 'Solution copied to clipboard!');
    });
  });

  container.querySelectorAll('[data-escalate-ai]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (openNewDoubtToSir) {
        openNewDoubtToSir({
          subject: btn.dataset.subject,
          topic: btn.dataset.topic.slice(0, 80),
          text: `Hi Sir/Ma'am, I checked this doubt in the AI Doubt Solver and wanted your confirmation:\n\n"${btn.dataset.topic}"`,
        });
      } else {
        navigate('inbox');
      }
    });
  });

  const input = container.querySelector('#ai-input');
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(input.value);
    }
  });
  container.querySelector('#ai-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitQuestion(input.value);
  });
}
