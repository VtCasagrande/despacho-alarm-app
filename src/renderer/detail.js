(function () {
  const listEl = document.getElementById('list');
  const statusEl = document.getElementById('status');
  const syncEl = document.getElementById('sync');
  const btnRefresh = document.getElementById('btnRefresh');
  const btnSettings = document.getElementById('btnSettings');
  const btnQuit = document.getElementById('btnQuit');

  function formatTime(str) {
    if (!str) return '—';
    if (str.includes('T')) return new Date(str).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return str;
  }

  function statusClass(min) {
    if (min <= 0) return 'atrasado';
    if (min <= 30) return 'agora';
    return 'pendente';
  }

  function render(data, lastSync, isOffline) {
    statusEl.textContent = isOffline ? 'Offline' : 'Conectado';
    statusEl.className = 'status ' + (isOffline ? 'offline' : 'connected');
    syncEl.textContent = lastSync ? 'Última sync: ' + lastSync.toLocaleString('pt-BR') : '';

    if (!data || data.length === 0) {
      listEl.innerHTML = '<div class="empty">Nenhum marketplace ou aguardando dados.</div>';
      return;
    }

    listEl.innerHTML = data.map(function (item) {
      const despacho = formatTime(item.horario_despacho);
      const alarme = formatTime(item.horario_alarme);
      const min = item.minutos_restantes;
      const status = min <= 0 ? 'atrasado' : min <= 30 ? 'agora' : 'pendente';
      const meta = 'Despacho ' + despacho + (alarme !== '—' ? ' · Alarme ' + alarme : '') + ' · ' + (min <= 0 ? 'atrasado' : min + ' min');
      return (
        '<div class="item">' +
        '<div><div class="name">' + escapeHtml(item.nome) + '</div><div class="meta">' + escapeHtml(meta) + '</div></div>' +
        '<span class="badge ' + status + '">' + escapeHtml(status) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  window.api.onData(function (payload) {
    const lastSync = payload.lastSync ? new Date(payload.lastSync) : null;
    render(payload.data || [], lastSync, payload.isOffline);
  });

  btnRefresh.addEventListener('click', async function () {
    if (!window.api || !window.api.refreshNow) return;
    btnRefresh.disabled = true;
    btnRefresh.textContent = 'Atualizando...';
    try {
      await window.api.refreshNow();
    } finally {
      btnRefresh.disabled = false;
      btnRefresh.textContent = 'Atualizar';
    }
  });
  btnSettings.addEventListener('click', function () {
    if (window.api && window.api.openSettings) window.api.openSettings();
  });
  btnQuit.addEventListener('click', function () {
    if (window.api && window.api.quit) window.api.quit();
  });
})();
