(function initFlashedRecovery() {
  'use strict';

  const powerButton = document.createElement('button');
  powerButton.className = 'atlinix-power-button';
  powerButton.type = 'button';
  powerButton.setAttribute('aria-label', 'Hold power for ten seconds');

  const noOs = document.createElement('div');
  noOs.className = 'atlinix-no-os';
  noOs.hidden = true;
  noOs.setAttribute('role', 'alert');
  noOs.innerHTML = `
    <div class="atlinix-no-os-icon" aria-hidden="true">!</div>
    <h1>No operating system was found.</h1>
    <p>Please check boot media and try again.</p>`;

  const trigger = document.createElement('button');
  trigger.className = 'atlinix-recovery-trigger';
  trigger.type = 'button';
  trigger.textContent = 'REC';
  trigger.setAttribute('aria-label', 'Open recovery');

  const recovery = document.createElement('div');
  recovery.className = 'atlinix-recovery';
  recovery.hidden = true;
  recovery.innerHTML = `
    <div class="atlinix-recovery-header">
      <div class="atlinix-recovery-logo" aria-hidden="true">▲</div>
      <div><h2>Android Recovery</h2><p>OriginOS web recovery</p></div>
    </div>
    <div class="atlinix-recovery-help">Use arrow keys or tap an option. Press Escape to return.</div>
    <div class="atlinix-recovery-menu" role="menu" aria-label="Recovery options">
      <button class="atlinix-recovery-option active" type="button" data-action="reboot" role="menuitem">Reboot system now</button>
      <button class="atlinix-recovery-option" type="button" data-action="adb" role="menuitem">Apply update from ADB</button>
      <button class="atlinix-recovery-option" type="button" data-action="bootloader" role="menuitem">Reboot to bootloader</button>
      <button class="atlinix-recovery-option" type="button" data-action="poweroff" role="menuitem">Power off</button>
    </div>
    <div class="atlinix-recovery-status" aria-live="polite">Recovery mode ready</div>
    <input class="atlinix-recovery-picker" type="file" accept=".zip,application/zip" hidden>
    <div class="atlinix-recovery-panel" hidden>
      <div class="atlinix-recovery-panel-title">ADB sideload</div>
      <div class="atlinix-recovery-panel-file">No package selected</div>
      <div class="atlinix-recovery-panel-message">Select a compatible OriginOS web package.</div>
      <div class="atlinix-recovery-progress" aria-hidden="true"><span></span></div>
      <div class="atlinix-recovery-actions">
        <button type="button" data-panel-action="cancel">Cancel</button>
        <button type="button" data-panel-action="choose">Choose ZIP</button>
      </div>
    </div>`;

  document.body.append(powerButton, trigger, recovery, noOs);

  const status = recovery.querySelector('.atlinix-recovery-status');
  const panel = recovery.querySelector('.atlinix-recovery-panel');
  const panelFile = recovery.querySelector('.atlinix-recovery-panel-file');
  const panelMessage = recovery.querySelector('.atlinix-recovery-panel-message');
  const progress = recovery.querySelector('.atlinix-recovery-progress span');
  const picker = recovery.querySelector('.atlinix-recovery-picker');
  const chooseButton = recovery.querySelector('[data-panel-action="choose"]');
  const cancelButton = recovery.querySelector('[data-panel-action="cancel"]');
  let busy = false;
  let powerHoldTimer = null;

  function showNoOs() {
    noOs.hidden = false;
    recovery.hidden = true;
    panel.hidden = true;
    trigger.hidden = true;
    powerButton.hidden = true;
  }

  function cancelPowerHold() {
    clearTimeout(powerHoldTimer);
    powerHoldTimer = null;
  }

  const navigationEntry = performance.getEntriesByType('navigation')[0];
  const wasReloaded = navigationEntry
    ? navigationEntry.type === 'reload'
    : performance.navigation && performance.navigation.type === 1;
  if (wasReloaded) showNoOs();

  function openRecovery() {
    recovery.hidden = false;
    recovery.querySelector('.atlinix-recovery-option.active').focus();
  }

  function closeRecovery() {
    if (!busy) recovery.hidden = true;
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function setPanelMessage(message, state = '') {
    panelMessage.textContent = message;
    panelMessage.classList.toggle('error', state === 'error');
    panelMessage.classList.toggle('success', state === 'success');
  }

  function openPanel() {
    panel.hidden = false;
    panelFile.textContent = 'No package selected';
    progress.style.width = '0%';
    setPanelMessage('Select a compatible OriginOS web package.');
    picker.value = '';
    chooseButton.focus();
  }

  function closePanel() {
    if (busy) return;
    panel.hidden = true;
  }

  async function install(file) {
    if (!file || busy) return;
    busy = true;
    chooseButton.disabled = true;
    cancelButton.disabled = true;
    panelFile.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
    try {
      await window.atlinixWebFlasher.install(file, (percent, message) => {
        progress.style.width = `${percent}%`;
        setPanelMessage(message);
        setStatus(message);
      });
    } catch (error) {
      busy = false;
      chooseButton.disabled = false;
      cancelButton.disabled = false;
      progress.style.width = '0%';
      setPanelMessage(error.message || 'The update could not be installed.', 'error');
      setStatus('ADB sideload failed');
    }
  }

  function navigate(direction) {
    const options = [...recovery.querySelectorAll('.atlinix-recovery-option')];
    const current = options.findIndex((option) => option.classList.contains('active'));
    const next = (current + direction + options.length) % options.length;
    options[current].classList.remove('active');
    options[next].classList.add('active');
    options[next].focus();
  }

  trigger.addEventListener('click', openRecovery);
  powerButton.addEventListener('pointerdown', () => {
    cancelPowerHold();
    powerHoldTimer = setTimeout(showNoOs, 10000);
  });
  powerButton.addEventListener('pointerup', cancelPowerHold);
  powerButton.addEventListener('pointercancel', cancelPowerHold);
  powerButton.addEventListener('pointerleave', cancelPowerHold);
  recovery.addEventListener('click', (event) => {
    const option = event.target.closest('.atlinix-recovery-option');
    if (option) {
      recovery.querySelectorAll('.atlinix-recovery-option').forEach((item) => item.classList.remove('active'));
      option.classList.add('active');
      if (option.dataset.action === 'reboot') {
        setStatus('Rebooting...');
        window.location.reload();
      } else if (option.dataset.action === 'adb') {
        openPanel();
      } else if (option.dataset.action === 'bootloader') {
        setStatus('Rebooting to flashed ROM...');
        window.location.href = './index.html';
      } else if (option.dataset.action === 'poweroff') {
        setStatus('Power off is not available in this browser.');
      }
    }
    if (event.target.matches('[data-panel-action="choose"]')) picker.click();
    if (event.target.matches('[data-panel-action="cancel"]')) closePanel();
  });
  picker.addEventListener('change', () => install(picker.files[0]));
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 'r') {
      event.preventDefault();
      openRecovery();
    } else if (!recovery.hidden && event.key === 'Escape') {
      closeRecovery();
    } else if (!recovery.hidden && event.key === 'ArrowUp') {
      event.preventDefault();
      navigate(-1);
    } else if (!recovery.hidden && event.key === 'ArrowDown') {
      event.preventDefault();
      navigate(1);
    } else if (!recovery.hidden && event.key === 'Enter') {
      event.preventDefault();
      recovery.querySelector('.atlinix-recovery-option.active').click();
    }
  });
  window.atlinixOpenRecovery = openRecovery;
})();
