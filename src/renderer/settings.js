(function () {
  const intervalEl = document.getElementById('interval');
  const notifyAtrasadoEl = document.getElementById('notifyAtrasado');
  const testNotifBtn = document.getElementById('testNotif');
  const saveBtn = document.getElementById('save');
  const statusEl = document.getElementById('status');
  const panelGeneral = document.getElementById('panelGeneral');
  const panelEan = document.getElementById('panelEan');
  const tabBtns = document.querySelectorAll('.tab');

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function showSection(section) {
    const isEan = section === 'ean';
    if (panelGeneral) panelGeneral.classList.toggle('active', !isEan);
    if (panelEan) panelEan.classList.toggle('active', isEan);
    tabBtns.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-section') === section);
    });
    if (isEan && document.getElementById('eanInput')) {
      document.getElementById('eanInput').focus();
    }
  }

  if (location.hash === '#ean') showSection('ean');
  if (window.api.onShowSection) {
    window.api.onShowSection(function (section) { showSection(section); });
  }
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      showSection(btn.getAttribute('data-section') || 'general');
    });
  });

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

  const chooseTrayIconBtn = document.getElementById('chooseTrayIcon');
  if (chooseTrayIconBtn && window.api.chooseTrayIcon) {
    chooseTrayIconBtn.addEventListener('click', function () {
      window.api.chooseTrayIcon().then(function (r) {
        setStatus(r.ok ? 'Ícone do tray atualizado.' : (r.error || 'Erro ao escolher ícone.'));
      }).catch(function () {
        setStatus('Erro ao escolher ícone.');
      });
    });
  }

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

  const eanInput = document.getElementById('eanInput');
  const btnSendEan = document.getElementById('btnSendEan');
  const messageEan = document.getElementById('messageEan');
  if (eanInput && btnSendEan && messageEan && window.api.submitEan) {
    function setMessageEan(text, type) {
      messageEan.textContent = text || '';
      messageEan.className = type === 'success' ? 'success' : type === 'error' ? 'error' : '';
    }
    async function submitEan() {
      const ean = eanInput.value.trim();
      if (!ean) {
        setMessageEan('Digite ou leia o EAN.', 'error');
        return;
      }
      btnSendEan.disabled = true;
      setMessageEan('Enviando…');
      try {
        const result = await window.api.submitEan(ean);
        if (result.ok) {
          setMessageEan('EAN enviado com sucesso.', 'success');
          eanInput.value = '';
          eanInput.focus();
        } else {
          setMessageEan(result.error || 'Erro ao enviar.', 'error');
        }
      } catch (e) {
        setMessageEan('Erro ao enviar.', 'error');
      } finally {
        btnSendEan.disabled = false;
      }
    }
    btnSendEan.addEventListener('click', submitEan);
    eanInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submitEan(); }
    });
  }
})();
