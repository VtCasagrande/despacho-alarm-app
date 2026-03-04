(function () {
  const intervalEl = document.getElementById('interval');
  const notifyAtrasadoEl = document.getElementById('notifyAtrasado');
  const testNotifBtn = document.getElementById('testNotif');
  const saveBtn = document.getElementById('save');
  const statusEl = document.getElementById('status');

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  const versionEl = document.getElementById('version');
  const checkUpdatesBtn = document.getElementById('checkUpdates');

  if (window.api.getAppVersion) {
    window.api.getAppVersion().then(function (v) {
      if (versionEl) versionEl.textContent = v || '1.0.0';
    }).catch(function () { if (versionEl) versionEl.textContent = '—'; });
  } else if (versionEl) versionEl.textContent = '—';

  if (checkUpdatesBtn) {
    checkUpdatesBtn.addEventListener('click', function () {
      checkUpdatesBtn.disabled = true;
      if (!window.api.checkForUpdates) {
        setStatus('Verificação de atualizações não disponível.');
        checkUpdatesBtn.disabled = false;
        return;
      }
      window.api.checkForUpdates().then(function (r) {
        setStatus(r.message || (r.updateAvailable ? 'Atualização disponível: ' + r.version : 'Nenhuma atualização.'));
        checkUpdatesBtn.disabled = false;
      }).catch(function () {
        setStatus('Erro ao verificar atualizações.');
        checkUpdatesBtn.disabled = false;
      });
    });
  }

  window.api.getSettings().then(function (s) {
    intervalEl.value = s.intervalSeconds || 60;
    notifyAtrasadoEl.checked = !!s.notifyAtrasado;
    setStatus('Alterações são salvas ao clicar em Salvar.');
  }).catch(function () {
    setStatus('Erro ao carregar configurações.');
  });

  const testPopupBtn = document.getElementById('testPopup');
  testNotifBtn.addEventListener('click', function () {
    window.api.testNotification();
    setStatus('Notificação de teste enviada.');
  });
  testPopupBtn.addEventListener('click', function () {
    window.api.testAlertPopup();
    setStatus('Popup de teste exibido.');
  });

  saveBtn.addEventListener('click', async function () {
    const interval = Math.max(15, Math.min(300, parseInt(intervalEl.value, 10) || 60));
    const notifyAtrasado = notifyAtrasadoEl.checked;
    try {
      await window.api.setSettings({ intervalSeconds: interval, notifyAtrasado });
      setStatus('Configurações salvas.');
    } catch (e) {
      setStatus('Erro ao salvar.');
    }
  });
})();
