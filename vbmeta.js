(function verifyVbmeta() {
  'use strict';

  const bootloaderLocked = localStorage.getItem('atlinix-vbmeta-unlocked') !== 'true';
  const vbmetaUnlocked = !bootloaderLocked;
  const oemUnlockAllowed = localStorage.getItem('atlinix-oem-unlocking') === 'true';
  const stockInstalled = localStorage.getItem('atlinix-stock-installed') === 'true';
  const protectedFiles = [
    { path: 'boot.js', sha256: 'CA8B4F1D6DDFF22BC83125D75AE2C11E2A58110F915A43D53D9DD9F8F22F673C' },
    { path: 'root.css', sha256: 'DD16922B4DF53D9CB9395CDC460901C56AA0DB74F0A8F2B4DF8412A2DA7684BB' }
  ];

  function lockWeb(reason) {
    const lockScreen = document.getElementById('vbmeta-lock-screen');
    const bootScreen = document.getElementById('boot-screen');
    const noOsScreen = document.getElementById('no-os-screen');
    if (bootScreen) bootScreen.hidden = true;
    if (noOsScreen) noOsScreen.hidden = true;
    if (lockScreen) {
      lockScreen.hidden = false;
      lockScreen.querySelector('.vbmeta-lock-detail').textContent = reason;
    }
    document.documentElement.classList.add('vbmeta-locked');
  }
  window.atlinixLockVbmeta = lockWeb;

  async function sha256(path) {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${path} could not be read`);
    const bytes = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  function decodeAsset(encoded) {
    const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function restoreStock() {
    const response = await fetch('stock.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('stock bundle could not be read');
    const bundleBytes = await response.arrayBuffer();
    const bundle = JSON.parse(new TextDecoder().decode(bundleBytes));
    const stockStyle = document.createElement('style');
    stockStyle.id = 'restored-stock-css';
    stockStyle.textContent = decodeAsset(bundle['root.css']);
    document.head.appendChild(stockStyle);

    const stockScript = document.createElement('script');
    stockScript.id = 'restored-stock-js';
    stockScript.textContent = decodeAsset(bundle['boot.js']);
    document.body.appendChild(stockScript);
    localStorage.setItem('atlinix-stock-installed', 'true');
  }

  async function verify() {
    if (vbmetaUnlocked && !oemUnlockAllowed) {
      lockWeb('OEM unlocking is disabled while the bootloader is unlocked.');
      return;
    }
    if (!stockInstalled) {
      try {
        await restoreStock();
      } catch (error) {
        lockWeb(`Stock restore failed: ${error.message || 'stock media is unavailable.'}`);
      }
      return;
    }
    if (!bootloaderLocked) return loadBoot();

    try {
      for (const file of protectedFiles) {
        const actualHash = await sha256(file.path);
        if (actualHash.toUpperCase() !== file.sha256) {
          lockWeb(`Integrity check failed: ${file.path} was modified.`);
          return;
        }
      }
      loadBoot();
    } catch (error) {
      lockWeb(`Integrity check failed: ${error.message || 'boot media is unavailable.'}`);
    }
  }

  function loadBoot() {
    const bootScript = document.createElement('script');
    bootScript.src = 'boot.js';
    bootScript.onerror = () => {
      document.getElementById('no-os-screen').hidden = false;
    };
    document.body.appendChild(bootScript);
  }

  verify();
})();
