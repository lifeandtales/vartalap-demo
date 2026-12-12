const systemReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paneSlide;
let tabSwipe;
let sentEntrance;

function canAnimateInterface() {
  return typeof Element.prototype.animate === 'function' &&
    !systemReducedMotion.matches && !state.preferences['Reduce motion'] && !document.hidden;
}

function slidePhonePane(pane, direction) {
  paneSlide?.cancel();
  if (!isPhoneLayout() || !canAnimateInterface()) return;
  paneSlide = pane.animate([
    {transform: 'translateX(' + direction * 100 + '%)'},
    {transform: 'translateX(0)'}
  ], {duration: 235, easing: 'cubic-bezier(.22,.75,.24,1)'});
}

function canSwipeTabs() {
  return isPhoneLayout() && !workspace.hidden && !state.mobileDetail &&
    !state.selecting && !dialog.open && !mainMenu.open;
}

sidebar.addEventListener('pointerdown', event => {
  tabSwipe = null;
  if (event.pointerType !== 'touch' || !event.isPrimary || !canSwipeTabs() ||
      event.target.closest('.filters, input, textarea, select, [contenteditable]')) return;
  const {clientX: x, clientY: y, pointerId} = event;
  // Leave the OS's edge-back gesture alone.
  if (x < 18 || x > document.documentElement.clientWidth - 18) return;
  tabSwipe = {pointerId, x, y, tab: state.tab};
});

window.addEventListener('pointercancel', event => {
  if (tabSwipe?.pointerId === event.pointerId) tabSwipe = null;
});

window.addEventListener('pointerup', event => {
  if (tabSwipe?.pointerId !== event.pointerId) return;
  const {x, y, tab} = tabSwipe;
  tabSwipe = null;
  if (!canSwipeTabs() || tab !== state.tab || isLongPressRelease()) return;
  const dx = event.clientX - x;
  const dy = event.clientY - y;
  if (Math.abs(dx) < 58 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
  const index = tabs.findIndex(([key]) => key === tab);
  const next = index >= 0 && tabs[index - Math.sign(dx)];
  suppressChatClickUntil = performance.now() + 350;
  if (next) openTab(next[0]);
});

function stageSentMessage(chat, source, message = state.chats[chat].messages.at(-1)) {
  if (!source?.getClientRects().length || !canAnimateInterface()) return;
  sentEntrance = {
    chat,
    message,
    origin: source.getBoundingClientRect().top,
    waitingSince: performance.now()
  };
}

function animateSentMessage() {
  const entrance = sentEntrance;
  if (!entrance) return;
  const {chat, message, origin, waitingSince} = entrance;
  const index = state.chats[chat]?.messages.indexOf(message);
  const row = detail.querySelector('.message.sent[data-message="' + index + '"]');
  if (!row || row.dataset.chatId !== chat || !canAnimateInterface()) {
    sentEntrance = null;
    return;
  }
  const bubble = row.closest('.media-album') || row;
  const duration = 245;
  const start = () => {
    delete bubble.dataset.waitingForEntrance;
    if (sentEntrance !== entrance || !bubble.isConnected || !canAnimateInterface()) return;
    const now = performance.now();
    entrance.startedAt ??= now;
    entrance.distance ??= Math.max(18, Math.min(260, origin - bubble.getBoundingClientRect().top - 8));
    const elapsed = now - entrance.startedAt;
    if (elapsed >= duration) {
      sentEntrance = null;
      return;
    }
    const animation = bubble.animate([
      {transform: 'translateY(' + entrance.distance + 'px) scale(.94)', opacity: 0},
      {transform: 'translateY(0) scale(1)', opacity: 1}
    ], {duration, easing: 'cubic-bezier(.19,.72,.26,1)'});
    animation.currentTime = elapsed;
    animation.onfinish = () => {
      if (sentEntrance === entrance && bubble.isConnected) sentEntrance = null;
    };
  };
  const preview = bubble.querySelector('.chat-media[data-media-kind="image"] .chat-media-preview');
  const wait = 240 - (performance.now() - waitingSince);
  if (!entrance.startedAt && preview?.getAttribute('aria-busy') === 'true' && wait > 0) {
    bubble.dataset.waitingForEntrance = '';
    const ready = () => {
      observer.disconnect();
      clearTimeout(timeout);
      start();
    };
    const observer = new MutationObserver(ready);
    const timeout = setTimeout(ready, wait);
    observer.observe(preview, {attributeFilter: ['aria-busy']});
  } else start();
}
