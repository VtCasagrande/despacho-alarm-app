(function () {
  const eanInput = document.getElementById('eanInput');
  const btnSend = document.getElementById('btnSend');
  const messageEl = document.getElementById('message');

  function setMessage(text, type) {
    messageEl.textContent = text || '';
    messageEl.className = type === 'success' ? 'success' : type === 'error' ? 'error' : '';
  }

  function clearInput() {
    eanInput.value = '';
    eanInput.focus();
  }

  async function submit() {
    const ean = eanInput.value.trim();
    if (!ean) {
      setMessage('Digite ou leia o EAN.', 'error');
      return;
    }
    btnSend.disabled = true;
    setMessage('Enviando…');
    try {
      const result = await window.api.submitEan(ean);
      if (result.ok) {
        setMessage('EAN enviado com sucesso.', 'success');
        clearInput();
      } else {
        setMessage(result.error || 'Erro ao enviar.', 'error');
      }
    } catch (e) {
      setMessage('Erro ao enviar.', 'error');
    } finally {
      btnSend.disabled = false;
    }
  }

  eanInput.focus();
  btnSend.addEventListener('click', submit);
  eanInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });
})();
