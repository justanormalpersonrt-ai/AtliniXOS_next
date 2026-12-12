    function updateClock() {
      const now = new Date();
      let hrs = now.getHours();
      const ampm = hrs >= 12 ? 'PM' : 'AM';
      hrs = hrs % 12 || 12;
      const hrStr = String(hrs).padStart(2, '0');
      const minStr = String(now.getMinutes()).padStart(2, '0');
      document.getElementById('hours').textContent = hrStr;
      document.getElementById('minutes').textContent = minStr;
      document.getElementById('status-clock').textContent = `${hrStr}:${minStr}`;
      document.getElementById('shade-clock').textContent = `${hrStr}:${minStr}`;
      document.getElementById('shade-date').textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      document.getElementById('ampm-badge').textContent = ampm + ' • AtliniXOS';
      const options = { weekday: 'short', month: 'short', day: 'numeric' };
      document.getElementById('date-display').textContent = now.toLocaleDateString('en-US', options);
    }
    updateClock(); setInterval(updateClock, 1000);

    function initBattery() {
      const batteryEl = document.getElementById('battery-status');
      if (!navigator.getBattery) return;
      navigator.getBattery().then((battery) => {
        const renderBattery = () => {
          const level = Math.round(battery.level * 100);
          batteryEl.querySelector('.battery-percent').textContent = String(level);
          batteryEl.style.setProperty('--battery-level', `${level}%`);
          batteryEl.classList.toggle('low', level <= 20);
          batteryEl.setAttribute('aria-label', `Battery ${level}%${battery.charging ? ', charging' : ''}`);
        };
        renderBattery();
        battery.addEventListener('levelchange', renderBattery);
        battery.addEventListener('chargingchange', renderBattery);
      }).catch(() => {});
    }
    initBattery();

    const phone = document.getElementById('phone');
    let safeModeEnabled = localStorage.getItem('atlinix-safe-mode') === 'true';
    let developerModeEnabled = localStorage.getItem('atlinix-developer-mode') === 'true';
    let oemUnlockAllowed = localStorage.getItem('atlinix-oem-unlocking') === 'true';
    phone.classList.toggle('safe-mode', safeModeEnabled);
    let colorMode = localStorage.getItem('atlinix-color-mode') === 'dark' ? 'dark' : 'light';
    function applyColorMode(mode) {
      colorMode = mode;
      phone.classList.toggle('theme-dark', mode === 'dark');
      phone.classList.toggle('theme-light', mode === 'light');
      localStorage.setItem('atlinix-color-mode', mode);
      syncDarkModeTile();
    }
    applyColorMode(colorMode);
    const bootScreen = document.getElementById('boot-screen');
    let isBooting = true;
    const bootDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 2400;
    setTimeout(() => {
      isBooting = false;
      phone.classList.remove('is-booting');
      bootScreen.classList.add('finished');
      setTimeout(() => { bootScreen.hidden = true; }, 500);
    }, bootDuration);
    const powerBtn = document.getElementById('power-btn');
    const powerMenu = document.getElementById('power-menu');
    const recoveryScreen = document.getElementById('recovery-screen');
    const shutdownScreen = document.getElementById('shutdown-screen');
    let isShutdown = false;
    let powerMenuOpen = false;
    let powerHoldTimer = null;
    let powerHoldTriggered = false;
    const volumeUpButton = document.getElementById('volume-up');
    const volumeDownButton = document.getElementById('volume-down');
    const volumeHud = document.getElementById('volume-hud');
    const volumeHudRange = document.getElementById('volume-hud-range');
    const volumeHudMuteButton = document.getElementById('volume-hud-mute');
    const volumeHudRingButton = document.getElementById('volume-hud-ring');
    const volumeHudNightButton = document.getElementById('volume-hud-night');
    let volumeLevel = 65;
    let isMuted = true;
    let volumeHudTimer = null;
    let volumeHudAnimationTimer = null;
    const lockScreen = document.getElementById('lock-screen');
    const homeScreen = document.getElementById('home-screen');
    const appWindow = document.getElementById('app-window');
    const appWindowTitle = document.getElementById('app-window-title');
    const appWindowContent = document.getElementById('app-window-content');
    const appBackBtn = document.getElementById('app-back-btn');
    const homeIndicator = document.getElementById('home-indicator');
    const controlShade = document.getElementById('control-shade');
    const magicCapsule = document.getElementById('magic-capsule');
    const fingerprintButton = document.getElementById('fingerprint-unlock');
    
    const settingsSubPage = document.getElementById('settings-sub-page');
    const subPageBackBtn = document.getElementById('sub-page-back-btn');
    const subPageTitle = document.getElementById('sub-page-title');
    const subPageContent = document.getElementById('sub-page-content');

    let isAOD = false;
    let isUnlocked = false;
    let phoneToastTimer = null;
    let activeAppIcon = null;
    let activeAppReturnPosition = null;
    let activeAppReturnTransform = null;
    let activeAppReturnRadius = null;
    let movingAppIconClone = null;
    let movingAppIconSource = null;
    let movingAppIconOpacity = '';
    let movingAppIconTransition = '';
    let movingAppIconTimer = null;
    let closeTimerId = null;
    let snapTimerId = null;
    let appMotionDuration = 520;
    let appOpeningUntil = 0;
    let activeAnimationTunerSection = null;
    let animationTunerMode = localStorage.getItem('atlinix-animation-tuner-mode') === 'simple' ? 'simple' : 'advanced';
    const simpleAnimationSettingsKey = 'atlinix-animation-simple-settings';

    function loadSimpleAnimationSettings() {
      const settings = { budgetDeviceMode: false, enhancedAnimations: true, enhancedMaterials: true };
      const saved = localStorage.getItem(simpleAnimationSettingsKey);
      if (!saved) return settings;
      try {
        const parsed = JSON.parse(saved);
        ['budgetDeviceMode', 'enhancedAnimations', 'enhancedMaterials'].forEach((key) => {
          if (typeof parsed[key] === 'boolean') settings[key] = parsed[key];
        });
      } catch (error) {
        console.warn('Could not load simple animation settings.', error);
      }
      return settings;
    }

    let simpleAnimationSettings = loadSimpleAnimationSettings();

    const animationTunerDefaults = {
      openDuration: 520, openX1: 16, openY1: 100, openX2: 30, openY2: 100,
      wallpaperScale: 112, screenScale: 100, openBlur: 0, openIconHideDelay: 150, parallelAnimations: true, multipleClick: true,
      closeDuration: 520, closeDamping: 0, closeEasing: 75, closeIconTime: 312, closeIconDelay: 208,
      navSensitivity: 0.14, navMaxDrag: 150, controlPreset: 'Default',
      unlockAnimation: 'zoom-out-layer1', unlockDuration: 600, unlockEasing: 75
    };

    function loadAnimationTunerSettings() {
      const settings = { ...animationTunerDefaults };
      const saved = localStorage.getItem('atlinix-animation-tuner');
      if (!saved) return settings;
      try {
        const parsed = JSON.parse(saved);
        const savedVersion = Number.isInteger(parsed.version) ? parsed.version : 1;
        const numericRanges = {
          openDuration: [250, 1200], openX1: [0, 100], openY1: [0, 100], openX2: [0, 100], openY2: [0, 100],
          wallpaperScale: [80, 130], screenScale: [75, 110], openBlur: [0, 24], openIconHideDelay: [0, 500],
          closeDuration: [250, 1200], closeDamping: [0, 100], closeEasing: [0, 100],
          closeIconTime: [50, 700], closeIconDelay: [0, 700], navSensitivity: [0.02, 0.2], navMaxDrag: [50, 300],
          unlockDuration: [250, 1200], unlockEasing: [0, 100]
        };
        Object.keys(numericRanges).forEach((key) => {
          if (Number.isFinite(parsed[key])) settings[key] = Math.max(numericRanges[key][0], Math.min(numericRanges[key][1], parsed[key]));
        });
        if (savedVersion < 2 && parsed.navSensitivity === 0.08) settings.navSensitivity = animationTunerDefaults.navSensitivity;
        ['parallelAnimations', 'multipleClick'].forEach((key) => {
          if (typeof parsed[key] === 'boolean') settings[key] = parsed[key];
        });
        if (['Default', 'HyperOS'].indexOf(parsed.controlPreset) !== -1) settings.controlPreset = parsed.controlPreset;
        const unlockOptions = ['none', 'zoom-out-layer1', 'zoom-out-layer2', 'zoom-in-layer1', 'zoom-in-1', 'zoom-in-2', 'zoom-out', 'fly-up-1', 'fly-up-2'];
        if (unlockOptions.indexOf(parsed.unlockAnimation) !== -1) settings.unlockAnimation = parsed.unlockAnimation;
      } catch (error) {
        console.warn('Could not load animation tuner settings.', error);
      }
      return settings;
    }

    let animationTunerSettings = loadAnimationTunerSettings();

    function triggerCapsuleCloseDamp() {
      magicCapsule.classList.remove('app-closing-damp');
      void magicCapsule.offsetWidth;
      magicCapsule.classList.add('app-closing-damp');
    }

    function getClientXY(e) {
      if (e.touches && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if (e.changedTouches && e.changedTouches.length > 0) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }

    let shadeGesture = null; let shadeStartY = 0; let shadeLastY = 0;
    function openShade() {
      const hyperOS = animationTunerSettings.controlPreset === 'HyperOS';
      controlShade.style.transition = `transform ${hyperOS ? '0.46s cubic-bezier(0.16, 1, 0.3, 1)' : '0.34s cubic-bezier(0.2, 0.9, 0.25, 1)'}, opacity 0.22s ease`;
      controlShade.style.transform = ''; controlShade.style.opacity = ''; controlShade.classList.add('open');
    }
    function closeShade() {
      const hyperOS = animationTunerSettings.controlPreset === 'HyperOS';
      controlShade.style.transition = `transform ${hyperOS ? '0.4s cubic-bezier(0.32, 0, 0.67, 1)' : '0.3s cubic-bezier(0.32, 0, 0.67, 1)'}, opacity 0.2s ease`;
      controlShade.style.transform = ''; controlShade.style.opacity = ''; controlShade.classList.remove('open');
    }
    function onShadeStart(e) {
      if (isBooting || isAOD || appWindow.classList.contains('open')) return;
      if (e.target && e.target.closest && e.target.closest('input[type="range"], .shade-tile, .shade-quick-tile, .shade-volume-toggle, .shade-media-controls, .volume-hud')) return;
      const pt = getClientXY(e); const phoneRect = phone.getBoundingClientRect(); const relY = pt.y - phoneRect.top;
      if (!controlShade.classList.contains('open') && relY <= 95) { shadeGesture = 'opening'; shadeStartY = pt.y; shadeLastY = pt.y; controlShade.style.transition = 'none'; } 
      else if (controlShade.classList.contains('open')) { shadeGesture = 'closing'; shadeStartY = pt.y; shadeLastY = pt.y; controlShade.style.transition = 'none'; }
    }
    function onShadeMove(e) {
      if (!shadeGesture) return;
      const pt = getClientXY(e); shadeLastY = pt.y; const phoneHeight = phone.getBoundingClientRect().height; const deltaY = shadeLastY - shadeStartY;
      if (shadeGesture === 'opening' && deltaY > 0) {
        const pct = Math.min(100, (deltaY / (phoneHeight * 0.55)) * 100);
        controlShade.style.transform = `translate3d(0, ${-100 + pct}%, 0)`; controlShade.style.opacity = Math.min(1, pct / 35);
      } else if (shadeGesture === 'closing' && deltaY < 0) {
        const pct = Math.max(-100, (deltaY / (phoneHeight * 0.55)) * 100);
        controlShade.style.transform = `translate3d(0, ${pct}%, 0)`; controlShade.style.opacity = Math.max(0, 1 + pct / 100);
      }
    }
    function onShadeEnd() {
      if (!shadeGesture) return; const deltaY = shadeLastY - shadeStartY;
      if (shadeGesture === 'opening') { if (deltaY > 55) openShade(); else closeShade(); } 
      else if (shadeGesture === 'closing') { if (deltaY < -55) closeShade(); else openShade(); }
      shadeGesture = null;
    }
    phone.addEventListener('mousedown', onShadeStart); window.addEventListener('mousemove', onShadeMove); window.addEventListener('mouseup', onShadeEnd);
    phone.addEventListener('touchstart', onShadeStart, { passive: true }); window.addEventListener('touchmove', onShadeMove, { passive: true }); window.addEventListener('touchend', onShadeEnd);

    function syncDarkModeTile() {
      const tile = document.querySelector('[data-action="dark-mode"]');
      if (!tile) return;
      const isDark = colorMode === 'dark';
      tile.classList.toggle('active', isDark);
      tile.setAttribute('aria-pressed', String(isDark));
    }

    document.querySelectorAll('.shade-tile, .shade-quick-tile, .shade-volume-toggle').forEach((tile) => {
      tile.addEventListener('click', () => {
        if (tile.dataset.action === 'settings') {
          closeShade();
          const settingsItem = document.querySelector('.app-item[data-app="Settings"]');
          if (settingsItem && isUnlocked) openApp(settingsItem);
          return;
        }
        if (tile.dataset.action === 'dark-mode') {
          applyColorMode(colorMode === 'dark' ? 'light' : 'dark');
          return;
        }
        const isActive = tile.classList.toggle('active');
        tile.setAttribute('aria-pressed', String(isActive));
        const stateLabel = tile.querySelector('.tile-state');
        const name = tile.dataset.toggle;
        if (name === 'Mute') {
          isMuted = isActive;
          syncMuteControls();
          updateVolumeHud();
          return;
        }
        if (stateLabel) {
          if (name === 'Wi-Fi') stateLabel.textContent = isActive ? 'Connected' : 'Off';
          else stateLabel.textContent = isActive ? 'On' : 'Off';
        }
      });
    });

    const brightnessSlider = document.getElementById('brightness-slider'); const brightnessVal = document.getElementById('brightness-val');
    function updateBrightnessFill() {
      const min = Number(brightnessSlider.min); const max = Number(brightnessSlider.max);
      const level = ((Number(brightnessSlider.value) - min) / (max - min)) * 100;
      brightnessSlider.parentElement.style.setProperty('--level', `${level}%`);
    }
    function syncMuteControls() {
      document.querySelectorAll('[data-toggle="Mute"]').forEach((tile) => {
        tile.classList.toggle('active', isMuted);
        tile.setAttribute('aria-pressed', String(isMuted));
        const slash = tile.querySelector('.shade-mute-slash');
        const waves = tile.querySelector('.shade-volume-waves');
        if (slash) slash.hidden = !isMuted;
        if (waves) waves.hidden = isMuted;
      });
      volumeHudMuteButton.setAttribute('aria-pressed', String(isMuted));
      volumeHudMuteButton.setAttribute('aria-label', isMuted ? 'Unmute audio' : 'Mute audio');
      volumeHudMuteButton.querySelector('.volume-hud-slash').hidden = !isMuted;
      volumeHudMuteButton.querySelector('.volume-hud-waves').hidden = isMuted;
    }
    function updateVolumeHud() {
      volumeHud.style.setProperty('--level', `${volumeLevel}%`);
      volumeHudRange.value = String(volumeLevel);
    }
    function showVolumeHud(animate = true) {
      if (volumeHudTimer) clearTimeout(volumeHudTimer);
      if (animate && !volumeHud.classList.contains('visible')) {
        if (volumeHudAnimationTimer) clearTimeout(volumeHudAnimationTimer);
        volumeHud.classList.remove('launching');
        void volumeHud.offsetWidth;
        volumeHud.classList.add('launching');
        volumeHudAnimationTimer = setTimeout(() => {
          volumeHud.classList.remove('launching');
          volumeHudAnimationTimer = null;
        }, 600);
      }
      volumeHud.classList.add('visible');
      volumeHud.setAttribute('aria-hidden', 'false');
      volumeHudTimer = setTimeout(() => {
        if (volumeHud.contains(document.activeElement)) document.activeElement.blur();
        volumeHud.classList.remove('visible');
        volumeHud.setAttribute('aria-hidden', 'true');
        volumeHudTimer = null;
      }, 1800);
    }
    function changeVolume(delta) {
      volumeLevel = Math.max(0, Math.min(100, volumeLevel + delta));
      if (delta > 0) isMuted = false;
      if (volumeLevel === 0) isMuted = true;
      syncMuteControls();
      updateVolumeHud();
      showVolumeHud();
    }
    updateBrightnessFill();
    syncMuteControls();
    updateVolumeHud();
    brightnessSlider.addEventListener('input', (e) => {
      const val = e.target.value;
      brightnessVal.textContent = `${val}%`;
      phone.style.filter = `brightness(${val / 100})`;
      updateBrightnessFill();
    });
    function navigateRecovery(direction) {
      const options = [...recoveryScreen.querySelectorAll('.recovery-option:not([hidden])')];
      const currentIndex = options.findIndex((option) => option.classList.contains('active'));
      const nextIndex = (currentIndex + direction + options.length) % options.length;
      options[currentIndex].classList.remove('active');
      options[nextIndex].classList.add('active');
      options[nextIndex].focus();
    }

    function selectRecoveryOption() {
      recoveryScreen.querySelector('.recovery-option.active').click();
    }

    volumeUpButton.addEventListener('click', () => {
      if (!recoveryScreen.hidden && vbmetaConfirmStep < 0) navigateRecovery(-1);
      else changeVolume(5);
    });
    volumeDownButton.addEventListener('click', () => {
      if (!recoveryScreen.hidden && vbmetaConfirmStep < 0) navigateRecovery(1);
      else changeVolume(-5);
    });
    volumeHudMuteButton.addEventListener('click', () => {
      isMuted = !isMuted;
      syncMuteControls();
      updateVolumeHud();
      showVolumeHud();
    });
    volumeHudRange.addEventListener('pointerdown', () => showVolumeHud(false));
    volumeHudRange.addEventListener('input', () => {
      volumeLevel = Number(volumeHudRange.value);
      isMuted = volumeLevel === 0;
      syncMuteControls();
      updateVolumeHud();
      showVolumeHud(false);
    });
    volumeHudRingButton.addEventListener('click', () => {
      const active = volumeHudRingButton.getAttribute('aria-pressed') !== 'true';
      volumeHudRingButton.setAttribute('aria-pressed', String(active));
      volumeHudRingButton.classList.toggle('active', active);
    });
    volumeHudNightButton.addEventListener('click', () => {
      const active = volumeHudNightButton.getAttribute('aria-pressed') !== 'true';
      volumeHudNightButton.setAttribute('aria-pressed', String(active));
      volumeHudNightButton.classList.toggle('active', active);
    });

    function triggerAboutMix() {
      const banner = document.getElementById('about-os-banner');
      if (!banner) return;
      banner.classList.remove('animate-mix'); void banner.offsetWidth; banner.classList.add('animate-mix');
    }

    function renderPhoneApp() {
      activeAnimationTunerSection = null;
      settingsSubPage.classList.remove('active');
      appWindowTitle.textContent = 'Phone';
      appBackBtn.classList.remove('visible');
      phone.classList.toggle('light-app-status', colorMode === 'light');
      if (phoneToastTimer) { clearTimeout(phoneToastTimer); phoneToastTimer = null; }

      const keypad = [
        ['1', ''], ['2', 'ABC'], ['3', 'DEF'],
        ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
        ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'],
        ['*', ''], ['0', '+'], ['#', '']
      ];
      appWindowContent.innerHTML = `
        <div class="dialer-app">
          <div class="dialer-page-area">
            <section class="dialer-keypad-panel" data-dialer-panel="dialer">
              <div class="dialer-number-display" id="dialer-number" aria-live="polite"></div>
              <div class="dialer-keypad-spacer"></div>
              <div class="dialer-keypad">
                ${keypad.map(([digit, letters]) => `<button class="dialer-key" type="button" data-dialer-digit="${digit}" aria-label="${digit}${letters ? `, ${letters}` : ''}"><span class="dialer-key-digit">${digit}</span><span class="dialer-key-letters">${letters}</span></button>`).join('')}
              </div>
              <div class="dialer-call-row">
                <button class="dialer-call-button" id="dialer-call" type="button" aria-label="Call">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.56 3.58.56a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.19 2.46.56 3.58a1 1 0 01-.25 1.01l-2.19 2.2z"/></svg>
                </button>
                <button class="dialer-delete-button" id="dialer-delete" type="button" aria-label="Delete last digit">⌫</button>
              </div>
            </section>
            <section class="dialer-empty-panel" data-dialer-panel="contacts" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z"/></svg>
              <span>No contacts yet</span>
            </section>
            <section class="dialer-empty-panel" data-dialer-panel="favorites" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 17.27 5.18 3.13-1.37-5.88L20.4 10.6l-6.02-.51L12 4.5l-2.38 5.59-6.02.51 4.59 3.92-1.37 5.88L12 17.27z"/></svg>
              <span>No favorites yet</span>
            </section>
          </div>
          <nav class="dialer-bottom-nav" aria-label="Phone tabs">
            <button class="dialer-tab active" type="button" data-phone-tab="dialer" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.56 3.58.56a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.19 2.46.56 3.58a1 1 0 01-.25 1.01l-2.19 2.2z"/></svg><span>Dialer</span></button>
            <button class="dialer-tab" type="button" data-phone-tab="contacts"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z"/></svg><span>Contacts</span></button>
            <button class="dialer-tab" type="button" data-phone-tab="favorites"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 17.27 5.18 3.13-1.37-5.88L20.4 10.6l-6.02-.51L12 4.5l-2.38 5.59-6.02.51 4.59 3.92-1.37 5.88L12 17.27z"/></svg><span>Favorites</span></button>
          </nav>
          <div class="dialer-no-sim-toast" id="dialer-no-sim-toast" role="status" aria-live="polite" aria-hidden="true">No SIM card found</div>
        </div>`;

      let dialedNumber = '';
      const numberDisplay = document.getElementById('dialer-number');
      appWindowContent.querySelectorAll('[data-dialer-digit]').forEach((button) => {
        button.addEventListener('click', () => {
          if (dialedNumber.length >= 24) return;
          dialedNumber += button.dataset.dialerDigit;
          numberDisplay.textContent = dialedNumber;
        });
      });
      document.getElementById('dialer-delete').addEventListener('click', () => {
        dialedNumber = dialedNumber.slice(0, -1);
        numberDisplay.textContent = dialedNumber;
      });
      document.getElementById('dialer-call').addEventListener('click', () => {
        const toast = document.getElementById('dialer-no-sim-toast');
        toast.classList.add('visible');
        toast.setAttribute('aria-hidden', 'false');
        if (phoneToastTimer) clearTimeout(phoneToastTimer);
        phoneToastTimer = setTimeout(() => {
          toast.classList.remove('visible');
          toast.setAttribute('aria-hidden', 'true');
          phoneToastTimer = null;
        }, 2600);
      });
      appWindowContent.querySelectorAll('[data-phone-tab]').forEach((button) => {
        button.addEventListener('click', () => {
          const tab = button.dataset.phoneTab;
          appWindowContent.querySelectorAll('[data-phone-tab]').forEach((item) => {
            const selected = item === button;
            item.classList.toggle('active', selected);
            if (selected) item.setAttribute('aria-current', 'page');
            else item.removeAttribute('aria-current');
          });
          appWindowContent.querySelectorAll('[data-dialer-panel]').forEach((panel) => {
            panel.hidden = panel.dataset.dialerPanel !== tab;
          });
        });
      });
    }

    function renderSettingsMain() {
      activeAnimationTunerSection = null;
      appWindowTitle.textContent = 'Settings'; appBackBtn.classList.remove('visible'); settingsSubPage.classList.remove('active'); 
      appWindowContent.innerHTML = `
        <div class="settings-body">
          <div class="settings-card settings-category-card" id="open-about-phone">
            <span class="settings-category-icon settings-icon-blue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.56 3.58.56a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.19 2.46.56 3.58a1 1 0 01-.25 1.01l-2.19 2.2z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">About Phone</span><span class="settings-category-subtitle">Phone</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
          <div class="settings-card settings-category-card" id="open-display-brightness">
            <span class="settings-category-icon settings-icon-orange"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a5 5 0 100 10 5 5 0 000-10zm0-6a1 1 0 011 1v2a1 1 0 11-2 0V2a1 1 0 011-1zm0 18a1 1 0 011 1v2a1 1 0 11-2 0v-2a1 1 0 011-1zM1 12a1 1 0 011-1h2a1 1 0 110 2H2a1 1 0 01-1-1zm18 0a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM4.22 4.22a1 1 0 011.42 0l1.41 1.41a1 1 0 01-1.42 1.42L4.22 5.64a1 1 0 010-1.42zm12.73 12.73a1 1 0 011.42 0l1.41 1.41a1 1 0 01-1.42 1.42l-1.41-1.42a1 1 0 010-1.41zM4.22 19.78a1 1 0 010-1.42l1.41-1.41a1 1 0 011.42 1.42l-1.41 1.41a1 1 0 01-1.42 0zM16.95 7.05a1 1 0 010-1.42l1.41-1.41a1 1 0 011.42 1.42l-1.41 1.41a1 1 0 01-1.42 0z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Display &amp; Brightness</span><span class="settings-category-subtitle">Display settings</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
          <div class="settings-card settings-category-card" id="open-wallpapers">
            <span class="settings-category-icon settings-icon-pink"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm0 16H5l4.4-5.5 3.1 3.75 2.2-2.67L19 19zM8.5 10a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Wallpapers</span><span class="settings-category-subtitle">Customazation · Morph and colors</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
          <div class="settings-card settings-category-card" id="open-appearance">
            <span class="settings-category-icon settings-icon-purple"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm0 2v14h14V5H5zm3 3h8v8H8V8z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Appearance</span><span class="settings-category-subtitle">Animation and visual effects</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
          <div class="settings-card settings-category-card" id="open-utilities">
            <span class="settings-category-icon settings-icon-slate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 100 8 4 4 0 000-8zm9 5a8.9 8.9 0 000-2l2-1.55-2-3.46-2.4.97a8.2 8.2 0 00-1.73-1L16.5 3h-4l-.37 2.96a8.2 8.2 0 00-1.73 1L8 5.99 6 9.45 8 11a8.9 8.9 0 000 2l-2 1.55 2 3.46 2.4-.97a8.2 8.2 0 001.73 1L12.5 21h4l.37-2.96a8.2 8.2 0 001.73-1l2.4.97 2-3.46L21 13z" transform="translate(-1 -0.5) scale(0.95)"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Utilities</span><span class="settings-category-subtitle">Device tools</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
        </div>`;
      document.getElementById('open-about-phone').addEventListener('click', openAboutPhone);
      document.getElementById('open-display-brightness').addEventListener('click', openDisplayBrightness);
      document.getElementById('open-wallpapers').addEventListener('click', openCustomazation);
      document.getElementById('open-appearance').addEventListener('click', openAppearance);
      document.getElementById('open-utilities').addEventListener('click', openUtilities);
    }

    function openDisplayBrightness() {
      activeAnimationTunerSection = null;
      subPageTitle.textContent = 'Display & Brightness';
      subPageContent.innerHTML = `
        <div class="settings-body">
          <div class="settings-light-panel">
            <div class="settings-light-panel-title">Brightness</div>
            <div class="settings-brightness-value"><span>☀</span><output id="settings-brightness-value">${brightnessSlider.value}%</output></div>
            <input id="settings-brightness-slider" class="settings-brightness-slider" type="range" min="25" max="100" value="${brightnessSlider.value}" aria-label="Screen brightness">
            <div class="settings-range-ends"><span>Dim</span><span>Bright</span></div>
          </div>
          <div class="settings-card settings-mode-card">
            <span class="settings-category-icon settings-icon-purple"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a9.96 9.96 0 00-9 5.67A9.99 9.99 0 0012 22a10 10 0 000-20zm0 18a8 8 0 010-16v16z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Dark Mode</span><span class="settings-category-subtitle">Change the appearance of all apps</span></span>
            <button class="settings-mode-toggle" id="dark-mode-toggle" type="button" role="switch" aria-checked="false" aria-label="Dark Mode"><span class="settings-mode-state">Off</span></button>
          </div>
          <div class="settings-light-note">Adjust the display brightness and choose a theme for all apps.</div>
        </div>`;
      const slider = document.getElementById('settings-brightness-slider');
      const output = document.getElementById('settings-brightness-value');
      slider.addEventListener('input', () => {
        brightnessSlider.value = slider.value;
        brightnessVal.textContent = `${slider.value}%`;
        output.textContent = `${slider.value}%`;
        phone.style.filter = `brightness(${Number(slider.value) / 100})`;
      });
      const darkModeToggle = document.getElementById('dark-mode-toggle');
      const updateDarkModeToggle = () => {
        const enabled = colorMode === 'dark';
        darkModeToggle.setAttribute('aria-checked', String(enabled));
        darkModeToggle.querySelector('.settings-mode-state').textContent = enabled ? 'On' : 'Off';
      };
      darkModeToggle.addEventListener('click', () => {
        applyColorMode(colorMode === 'dark' ? 'light' : 'dark');
        updateDarkModeToggle();
      });
      updateDarkModeToggle();
      settingsSubPage.classList.add('active');
    }

    function openAppearance() {
      activeAnimationTunerSection = null;
      subPageTitle.textContent = 'Appearance';
      subPageContent.innerHTML = `
        <div class="settings-body">
          <div class="settings-card settings-category-card" id="open-appearance-tuner">
            <span class="settings-category-icon settings-icon-purple"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm0 2v14h14V5H5zm3 3h8v8H8V8z"/></svg></span>
            <span class="settings-category-copy"><span class="settings-category-title">Animation Tuner (IN BETA)</span><span class="settings-category-subtitle">Unlock, app and controls animations</span></span>
            <span class="settings-category-chevron">›</span>
          </div>
        </div>`;
      document.getElementById('open-appearance-tuner').addEventListener('click', openAnimationTuner);
      settingsSubPage.classList.add('active');
    }

    function openUtilities() {
      activeAnimationTunerSection = null;
      subPageTitle.textContent = 'Utilities';
      subPageContent.innerHTML = `
        <div class="settings-body utilities-list">
          <div class="settings-utility-title">Device tools</div>
          <button class="settings-card settings-category-card utility-action-card" id="safe-mode-toggle" type="button" role="switch" aria-checked="${safeModeEnabled}">
            <span class="settings-category-icon settings-icon-purple" aria-hidden="true">✓</span>
            <span class="settings-category-copy"><span class="settings-category-title">Safe mode</span><span class="settings-category-subtitle">Reduce animations and visual effects</span></span>
            <span class="utility-switch-state">${safeModeEnabled ? 'On' : 'Off'}</span>
          </button>
          <button class="settings-card settings-category-card utility-action-card" id="open-developer-options" type="button">
            <span class="settings-category-icon settings-icon-orange" aria-hidden="true">⌘</span>
            <span class="settings-category-copy"><span class="settings-category-title">Developer options</span><span class="settings-category-subtitle">Developer mode and OEM unlocking</span></span>
            <span class="settings-category-chevron" aria-hidden="true">›</span>
          </button>
          <button class="settings-card settings-category-card utility-action-card" id="shutdown-device" type="button">
            <span class="settings-category-icon settings-icon-slate" aria-hidden="true">⏻</span>
            <span class="settings-category-copy"><span class="settings-category-title">Shutdown</span><span class="settings-category-subtitle">Power off this device preview</span></span>
            <span class="settings-category-chevron" aria-hidden="true">›</span>
          </button>
          <button class="settings-card settings-category-card utility-action-card utility-danger-card" id="destroy-web-data" type="button">
            <span class="settings-category-icon utility-danger-icon" aria-hidden="true">!</span>
            <span class="settings-category-copy"><span class="settings-category-title">DESTROY WEB</span><span class="settings-category-subtitle">DELETE ALL WEB DATA FOR THIS WEB</span></span>
            <span class="settings-category-chevron" aria-hidden="true">›</span>
          </button>
          <div class="settings-light-note">Destroying web data permanently clears saved data for this page.</div>
        </div>`;
      const safeModeToggle = document.getElementById('safe-mode-toggle');
      safeModeToggle.addEventListener('click', () => {
        safeModeEnabled = !safeModeEnabled;
        localStorage.setItem('atlinix-safe-mode', String(safeModeEnabled));
        phone.classList.toggle('safe-mode', safeModeEnabled);
        safeModeToggle.setAttribute('aria-checked', String(safeModeEnabled));
        safeModeToggle.querySelector('.utility-switch-state').textContent = safeModeEnabled ? 'On' : 'Off';
      });
      const developerOptionsButton = document.getElementById('open-developer-options');
      if (developerOptionsButton) developerOptionsButton.addEventListener('click', openDeveloperOptions);
      document.getElementById('shutdown-device').addEventListener('click', shutdownDevice);
      document.getElementById('destroy-web-data').addEventListener('click', showDestroyConfirmation);
      settingsSubPage.classList.add('active');
    }

    function openDeveloperOptions() {
      subPageTitle.textContent = 'Developer options';
      subPageContent.innerHTML = `
        <div class="settings-body utilities-list">
          <div class="settings-utility-title">Developer settings</div>
          <button class="settings-card settings-category-card utility-action-card" id="developer-mode-toggle" type="button" role="switch" aria-checked="${developerModeEnabled}">
            <span class="settings-category-icon settings-icon-purple" aria-hidden="true">⌘</span>
            <span class="settings-category-copy"><span class="settings-category-title">Developer mode</span><span class="settings-category-subtitle">Enable advanced device controls</span></span>
            <span class="utility-switch-state">${developerModeEnabled ? 'On' : 'Off'}</span>
          </button>
          ${developerModeEnabled && !isVbmetaUnlocked() ? `
          <button class="settings-card settings-category-card utility-action-card" id="oem-unlocking-toggle" type="button" role="switch" aria-checked="${oemUnlockAllowed}">
            <span class="settings-category-icon settings-icon-orange" aria-hidden="true">🔓</span>
            <span class="settings-category-copy"><span class="settings-category-title">Allow OEM unlocking</span><span class="settings-category-subtitle">Enable bootloader unlocking from recovery</span></span>
            <span class="utility-switch-state">${oemUnlockAllowed ? 'On' : 'Off'}</span>
          </button>` : ''}
          <div class="settings-light-note developer-warning"><strong>DO NOT TURN OFF OEM UNLOCK IF YOU HAVE ALREADY UNLOCK YOUR PHONE</strong></div>
        </div>`;

      document.getElementById('developer-mode-toggle').addEventListener('click', () => {
        developerModeEnabled = !developerModeEnabled;
        localStorage.setItem('atlinix-developer-mode', String(developerModeEnabled));
        if (!developerModeEnabled) {
          oemUnlockAllowed = false;
          localStorage.setItem('atlinix-oem-unlocking', 'false');
        }
        syncRecoveryOemUnlockOption();
        openDeveloperOptions();
      });

      const oemUnlockingToggle = document.getElementById('oem-unlocking-toggle');
      if (oemUnlockingToggle) {
        oemUnlockingToggle.addEventListener('click', () => {
          oemUnlockAllowed = !oemUnlockAllowed;
          localStorage.setItem('atlinix-oem-unlocking', String(oemUnlockAllowed));
          syncRecoveryOemUnlockOption();
          openDeveloperOptions();
        });
      }
      settingsSubPage.classList.add('active');
    }

    function showDestroyConfirmation() {
      const confirmationToast = document.getElementById('web-confirm-toast');
      confirmationToast.hidden = false;
      document.getElementById('web-confirm-cancel').focus();
    }

    function closeDestroyConfirmation() {
      document.getElementById('web-confirm-toast').hidden = true;
      document.getElementById('destroy-web-data').focus();
    }

    function shutdownDevice() {
      isShutdown = true;
      closeShade();
      closePowerMenu();
      closeRecoveryMenu();
      shutdownScreen.hidden = false;
      requestAnimationFrame(() => {
        shutdownScreen.classList.add('open');
        document.getElementById('shutdown-wake-button').focus();
      });
    }

    function wakeDevice() {
      isShutdown = false;
      shutdownScreen.classList.remove('open');
      setTimeout(() => { shutdownScreen.hidden = true; }, 280);
    }

    function openPowerMenu() {
      if (isShutdown || isBooting) return;
      powerMenuOpen = true;
      closeShade();
      powerMenu.hidden = false;
      requestAnimationFrame(() => powerMenu.classList.add('open'));
      document.getElementById('power-menu-close').focus();
    }

    function closePowerMenu() {
      powerMenuOpen = false;
      powerMenu.classList.remove('open');
      setTimeout(() => {
        if (!powerMenuOpen) powerMenu.hidden = true;
      }, 220);
    }

    function openRecoveryMenu() {
      closePowerMenu();
      recoveryScreen.hidden = false;
      requestAnimationFrame(() => {
        recoveryScreen.classList.add('open');
        recoveryScreen.querySelector('.recovery-option.active').focus();
      });
    }

    function closeRecoveryMenu() {
      recoveryScreen.classList.remove('open');
      setTimeout(() => {
        if (!recoveryScreen.classList.contains('open')) recoveryScreen.hidden = true;
      }, 220);
    }

    function rebootDevice() {
      closePowerMenu();
      closeRecoveryMenu();
      isShutdown = false;
      isAOD = false;
      isUnlocked = false;
      isBooting = true;
      closeApp(true);
      phone.classList.remove('is-aod', 'unlocked-state');
      lockScreen.classList.remove('unlocked');
      homeScreen.classList.remove('active', 'locking');
      setTimeout(() => {
        bootScreen.hidden = false;
        bootScreen.classList.remove('finished');
        setTimeout(() => {
          isBooting = false;
          bootScreen.classList.add('finished');
          setTimeout(() => { bootScreen.hidden = true; }, 450);
        }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 1400);
      }, 220);
    }

    function showRecoveryNotice(message) {
      document.getElementById('recovery-status').textContent = message;
    }

    function isVbmetaUnlocked() {
      return localStorage.getItem('atlinix-vbmeta-unlocked') === 'true';
    }
    const unlockVbmetaOption = document.getElementById('unlock-vbmeta-option');
    const lockVbmetaOption = document.getElementById('lock-vbmeta-option');
    const adbSideloadOption = document.getElementById('adb-sideload-option');
    const recoveryUpdatePicker = document.getElementById('recovery-update-picker');
    const recoveryUpdatePanel = document.getElementById('recovery-update-panel');
    const recoveryUpdateFile = document.getElementById('recovery-update-file');
    const recoveryUpdateMessage = document.getElementById('recovery-update-message');
    const recoveryUpdateProgressFill = document.getElementById('recovery-update-progress-fill');
    const recoveryUpdateCancel = document.getElementById('recovery-update-cancel');
    const recoveryUpdateSelect = document.getElementById('recovery-update-select');
    let recoveryUpdateRunning = false;

    function syncRecoveryOemUnlockOption() {
      unlockVbmetaOption.hidden = isVbmetaUnlocked() || !developerModeEnabled || !oemUnlockAllowed;
      adbSideloadOption.hidden = !isVbmetaUnlocked();
      const visibleOptions = [...recoveryScreen.querySelectorAll('.recovery-option:not([hidden])')];
      if (!visibleOptions.some((option) => option.classList.contains('active'))) {
        recoveryScreen.querySelectorAll('.recovery-option').forEach((option) => option.classList.remove('active'));
        visibleOptions[0]?.classList.add('active');
      }
    }
    syncRecoveryOemUnlockOption();
    lockVbmetaOption.hidden = !isVbmetaUnlocked();

    const vbmetaWarnings = [
      ['Unlocking disables integrity protection', 'Modified system files may run without verification.'],
      ['Your web interface can be altered', 'Changes may bypass checks that normally protect the device.'],
      ['Untrusted code can execute', 'Only continue if you understand and trust every modification.'],
      ['Stock files can be restored', 'Clearing web data restores the bundled stock browser files.'],
      ['Confirm bootloader unlock', 'Press power once more to disable VBMeta checks and unlock the bootloader.']
    ];
    let vbmetaConfirmStep = -1;
    const vbmetaConfirm = document.getElementById('vbmeta-confirm');

    function startVbmetaConfirmation() {
      vbmetaConfirmStep = 0;
      renderVbmetaWarning();
      vbmetaConfirm.hidden = false;
    }

    function renderVbmetaWarning() {
      const warning = vbmetaWarnings[vbmetaConfirmStep];
      document.getElementById('vbmeta-confirm-step').textContent = `Warning ${vbmetaConfirmStep + 1} of ${vbmetaWarnings.length}`;
      document.getElementById('vbmeta-confirm-title').textContent = warning[0];
      document.getElementById('vbmeta-confirm-message').textContent = warning[1];
    }

    function confirmVbmetaWarning() {
      if (vbmetaConfirmStep < 0) return false;
      if (vbmetaConfirmStep < vbmetaWarnings.length - 1) {
        vbmetaConfirmStep += 1;
        renderVbmetaWarning();
        return true;
      }

      localStorage.setItem('atlinix-vbmeta-unlocked', 'true');
      const systemKeys = new Set([
        'atlinix-vbmeta-unlocked',
        'atlinix-stock-installed',
        'atlinix-developer-mode',
        'atlinix-oem-unlocking'
      ]);
      for (let index = localStorage.length - 1; index >= 0; index -= 1) {
        const key = localStorage.key(index);
        if (key && !systemKeys.has(key)) localStorage.removeItem(key);
      }
      sessionStorage.clear();
      document.cookie.split(';').forEach((cookie) => {
        const name = cookie.split('=')[0].trim();
        if (name) document.cookie = `${name}=;expires=${new Date(0).toUTCString()};path=/`;
      });
      unlockVbmetaOption.hidden = true;
      lockVbmetaOption.hidden = false;
      syncRecoveryOemUnlockOption();
      vbmetaConfirm.hidden = true;
      vbmetaConfirmStep = -1;
      showRecoveryNotice('Bootloader unlocked. VBMeta checks disabled.');
      setTimeout(rebootDevice, 450);
      return true;
    }

    function lockVbmeta() {
      localStorage.removeItem('atlinix-vbmeta-unlocked');
      window.location.reload();
    }

    function formatUpdateSize(bytes) {
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    }

    function setRecoveryUpdateMessage(message, state = '') {
      recoveryUpdateMessage.textContent = message;
      recoveryUpdateMessage.classList.toggle('error', state === 'error');
      recoveryUpdateMessage.classList.toggle('success', state === 'success');
    }

    function openRecoveryUpdatePanel() {
      if (!isVbmetaUnlocked() || recoveryUpdateRunning) return;
      recoveryUpdatePanel.hidden = false;
      recoveryUpdateFile.textContent = 'No package selected';
      recoveryUpdateProgressFill.style.width = '0%';
      setRecoveryUpdateMessage('Select a compatible OriginOS web package.');
      recoveryUpdatePicker.value = '';
      recoveryUpdateSelect.focus();
    }

    function closeRecoveryUpdatePanel() {
      if (recoveryUpdateRunning) return;
      recoveryUpdatePanel.hidden = true;
      recoveryUpdatePicker.value = '';
    }

    function setRecoveryUpdateBusy(isBusy) {
      recoveryUpdateRunning = isBusy;
      recoveryUpdateSelect.disabled = isBusy;
      recoveryUpdateCancel.disabled = isBusy;
    }

    async function installRecoveryUpdate(file) {
      if (!file || !isVbmetaUnlocked()) return;
      recoveryUpdateFile.textContent = `${file.name} · ${formatUpdateSize(file.size)}`;
      recoveryUpdateProgressFill.style.width = '8%';
      setRecoveryUpdateMessage('Verifying package signature...');
      setRecoveryUpdateBusy(true);

      try {
        await window.atlinixWebFlasher.install(file, (percent, message) => {
          recoveryUpdateProgressFill.style.width = `${percent}%`;
          setRecoveryUpdateMessage(message, percent === 100 ? 'success' : '');
          showRecoveryNotice(message);
        });
      } catch (error) {
        recoveryUpdateProgressFill.style.width = '0%';
        setRecoveryUpdateMessage(error.message || 'The update could not be installed.', 'error');
        showRecoveryNotice('ADB sideload failed');
        setRecoveryUpdateBusy(false);
      }
    }

    recoveryUpdateSelect.addEventListener('click', () => recoveryUpdatePicker.click());
    recoveryUpdateCancel.addEventListener('click', closeRecoveryUpdatePanel);
    recoveryUpdatePicker.addEventListener('change', () => {
      const [file] = recoveryUpdatePicker.files;
      if (file) installRecoveryUpdate(file);
    });

    async function destroyWebData() {
      document.getElementById('web-confirm-toast').hidden = true;
      try {
        localStorage.clear();
        sessionStorage.clear();
        document.cookie.split(';').forEach((cookie) => {
          const name = cookie.split('=')[0].trim();
          if (name) document.cookie = `${name}=;expires=${new Date(0).toUTCString()};path=/`;
        });

        const cleanupTasks = [];
        if ('caches' in window) {
          cleanupTasks.push(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))));
        }
        if (navigator.serviceWorker) {
          cleanupTasks.push(navigator.serviceWorker.getRegistrations().then((registrations) =>
            Promise.all(registrations.map((registration) => registration.unregister()))
          ));
        }
        if (window.indexedDB && typeof indexedDB.databases === 'function') {
          cleanupTasks.push(indexedDB.databases().then((databases) =>
            Promise.all(databases.map((database) => database.name ? new Promise((resolve, reject) => {
              const request = indexedDB.deleteDatabase(database.name);
              request.onsuccess = () => resolve();
              request.onerror = () => reject(request.error || new Error(`Could not delete database ${database.name}`));
              request.onblocked = () => reject(new Error(`Database deletion was blocked: ${database.name}`));
            }) : Promise.resolve()))
          ));
        }
        await Promise.all(cleanupTasks);
        window.location.reload();
      } catch (error) {
        window.alert(`Could not delete all web data: ${error.message || error}`);
      }
    }
    document.getElementById('web-confirm-cancel').addEventListener('click', closeDestroyConfirmation);
    document.getElementById('web-confirm-destroy').addEventListener('click', destroyWebData);

    // file:// pages cannot fetch adjacent JSON, so keep local-preview defaults available.
    const fallbackWallpaperPalettes = {
      aurora: ['#08a9c8', '#286fe8', '#42b9e8', '#eff8ff', '#d9f1ff', '#bde9ff'],
      ocean: ['#22d3ee', '#3b82f6', '#14b8a6', '#082f49', '#164e63', '#111827'],
      sunset: ['#fbbf24', '#f97316', '#f43f5e', '#431407', '#7c2d12', '#1f1135']
    };
    const fallbackWallpaperPacks = [
      { id: 'aurora', name: 'Morph', colors: fallbackWallpaperPalettes.aurora },
      { id: 'ocean', name: 'Ocean', colors: fallbackWallpaperPalettes.ocean },
      { id: 'sunset', name: 'Sunset', colors: fallbackWallpaperPalettes.sunset }
    ];
    let wallpaperPacks = fallbackWallpaperPacks;
    let wallpaperPalettes = Object.fromEntries(wallpaperPacks.map((pack) => [pack.id, pack.colors]));
    const wallpaperColorKeys = ['tile1', 'tile2', 'tile3', 'background1', 'background2', 'background3'];
    const previousAuroraPalette = ['#fb7185', '#a78bfa', '#fb923c', '#1e1b4b', '#311042', '#17153b'];
    const defaultWallpaperColors = Object.fromEntries(wallpaperColorKeys.map((key, index) => [key, wallpaperPalettes.aurora[index]]));

    async function loadWallpaperPacks() {
      if (location.protocol === 'file:') return;
      try {
        const response = await fetch('wallpaper.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const config = await response.json();
        if (!Array.isArray(config.packs) || !config.packs.length) {
          throw new Error('wallpaper.json must contain a non-empty packs array.');
        }
        const followsDefaultPack = wallpaperColorKeys.every((key, index) =>
          wallpaperColors[key].toLowerCase() === fallbackWallpaperPalettes.aurora[index]
        );
        const ids = new Set();
        const packs = config.packs.map((pack) => {
          if (!pack || !/^[a-z0-9-]+$/.test(pack.id) || typeof pack.name !== 'string' ||
              !Array.isArray(pack.colors) || pack.colors.length !== wallpaperColorKeys.length ||
              !pack.colors.every((color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)) ||
              ids.has(pack.id)) {
            throw new Error('wallpaper.json contains an invalid or duplicate wallpaper pack.');
          }
          ids.add(pack.id);
          return { id: pack.id, name: pack.name, colors: pack.colors };
        });
        if (!ids.has('aurora')) throw new Error('wallpaper.json must include the aurora default pack.');
        wallpaperPacks = packs;
        wallpaperPalettes = Object.fromEntries(packs.map((pack) => [pack.id, pack.colors]));
        if (followsDefaultPack) {
          const defaultColors = wallpaperPalettes.aurora;
          wallpaperColorKeys.forEach((key, index) => { wallpaperColors[key] = defaultColors[index]; });
        }
        if (document.getElementById('wallpaper-options')) renderWallpaperOptions();
        applyWallpaperColors();
      } catch (error) {
        console.warn('Could not load wallpaper packs from wallpaper.json; using built-in defaults.', error);
      }
    }

    function loadWallpaperColors() {
      const savedColors = localStorage.getItem('atlinix-wallpaper-colors');
      if (savedColors) {
        try {
          const parsed = JSON.parse(savedColors);
          const wasPreviousDefault = wallpaperColorKeys.every((key, index) =>
            typeof parsed[key] === 'string' && parsed[key].toLowerCase() === previousAuroraPalette[index]
          );
          wallpaperColorKeys.forEach((key) => {
            if (!wasPreviousDefault && typeof parsed[key] === 'string' && /^#[\da-f]{6}$/i.test(parsed[key])) {
              defaultWallpaperColors[key] = parsed[key];
            }
          });
        } catch (error) {
          console.warn('Could not load saved wallpaper colors.', error);
        }
      } else {
        const oldTheme = localStorage.getItem('atlinix-wallpaper');
        if (wallpaperPalettes[oldTheme]) {
          wallpaperColorKeys.forEach((key, index) => { defaultWallpaperColors[key] = wallpaperPalettes[oldTheme][index]; });
        }
      }
      return { ...defaultWallpaperColors };
    }

    let wallpaperColors = loadWallpaperColors();
    loadWallpaperPacks();

    function applyWallpaperColors() {
      const wallpaper = document.getElementById('wallpaper');
      wallpaper.style.setProperty('--morph-tile-one', wallpaperColors.tile1);
      wallpaper.style.setProperty('--morph-tile-two', wallpaperColors.tile2);
      wallpaper.style.setProperty('--morph-tile-three', wallpaperColors.tile3);
      wallpaper.style.setProperty('--wallpaper-background-one', wallpaperColors.background1);
      wallpaper.style.setProperty('--wallpaper-background-two', wallpaperColors.background2);
      wallpaper.style.setProperty('--wallpaper-background-three', wallpaperColors.background3);
      localStorage.setItem('atlinix-wallpaper-colors', JSON.stringify(wallpaperColors));
      document.querySelectorAll('.wallpaper-color-input').forEach((input) => {
        input.value = wallpaperColors[input.dataset.color];
      });
      document.querySelectorAll('.wallpaper-option').forEach((option) => {
        option.classList.toggle('active', option.dataset.theme === getWallpaperPaletteName());
      });
    }

    function getWallpaperPaletteName() {
      return Object.keys(wallpaperPalettes).find((name) =>
        wallpaperColorKeys.every((key, index) => wallpaperColors[key].toLowerCase() === wallpaperPalettes[name][index])
      ) || '';
    }

    function renderWallpaperOptions() {
      const options = document.getElementById('wallpaper-options');
      if (!options) return;
      options.replaceChildren();
      wallpaperPacks.forEach((pack) => {
        const button = document.createElement('button');
        button.className = 'wallpaper-option';
        button.type = 'button';
        button.dataset.theme = pack.id;
        button.setAttribute('aria-label', `${pack.name} wallpaper`);
        button.innerHTML = `<span></span>`;
        button.querySelector('span').textContent = pack.name;
        const [tile1, tile2, tile3, background1, background2, background3] = pack.colors;
        button.style.background = `radial-gradient(circle at 82% 20%, ${tile1}, transparent 48%), radial-gradient(circle at 22% 42%, ${tile3}, transparent 54%), linear-gradient(160deg, ${background1}, ${background2} 48%, ${background3})`;
        button.addEventListener('click', () => {
          wallpaperColorKeys.forEach((key, index) => { wallpaperColors[key] = pack.colors[index]; });
          applyWallpaperColors();
        });
        options.appendChild(button);
      });
      options.querySelectorAll('.wallpaper-option').forEach((option) => {
        option.classList.toggle('active', option.dataset.theme === getWallpaperPaletteName());
      });
    }

    function openCustomazation() {
      activeAnimationTunerSection = null;
      subPageTitle.textContent = 'Customazation';
      subPageContent.innerHTML = `
        <div class="settings-body">
          <button class="settings-card morph-toggle-card" id="morph-wallpaper-toggle" type="button" aria-pressed="true">
            <div><div style="font-size: 15px; font-weight: 700;">Morph Wallpaper</div><div style="font-size: 12px; color: rgba(255,255,255,0.55); margin-top: 2px;">Animated shapes on your screens</div></div>
            <span class="morph-toggle-state">On</span>
          </button>
          <div class="customazation-section animation-speed-section">
            <div class="customazation-label">Animation Speed</div>
            <div class="customazation-help">Controls app opening and Morph movement.</div>
            <div class="animation-speed-row">
              <input id="animation-speed-slider" type="range" min="75" max="125" step="5" value="100" aria-label="Animation speed">
              <output id="animation-speed-value" for="animation-speed-slider">1.00x</output>
            </div>
            <div class="animation-speed-ends"><span>Slower</span><span>Faster</span></div>
          </div>
          <div class="customazation-section">
            <div class="customazation-label">Morph Colors</div>
            <div class="customazation-help">Shapes pull together in AOD and spread across the lock and home screens.</div>
            <div class="color-control-grid">
              <label class="wallpaper-color-control"><span>Tile 1</span><input class="wallpaper-color-input" type="color" data-color="tile1" aria-label="Tile 1 color"></label>
              <label class="wallpaper-color-control"><span>Tile 2</span><input class="wallpaper-color-input" type="color" data-color="tile2" aria-label="Tile 2 color"></label>
              <label class="wallpaper-color-control"><span>Tile 3</span><input class="wallpaper-color-input" type="color" data-color="tile3" aria-label="Tile 3 color"></label>
            </div>
            <div class="customazation-label gradient-label">Background Gradient</div>
            <div class="color-control-grid">
              <label class="wallpaper-color-control"><span>Color 1</span><input class="wallpaper-color-input" type="color" data-color="background1" aria-label="First background gradient color"></label>
              <label class="wallpaper-color-control"><span>Color 2</span><input class="wallpaper-color-input" type="color" data-color="background2" aria-label="Second background gradient color"></label>
              <label class="wallpaper-color-control"><span>Color 3</span><input class="wallpaper-color-input" type="color" data-color="background3" aria-label="Third background gradient color"></label>
            </div>
            <div class="customazation-label gradient-label">Color Presets</div>
            <div class="wallpaper-options" id="wallpaper-options"></div>
          </div>
        </div>`;
      const morphToggle = document.getElementById('morph-wallpaper-toggle');
      applyMorphEnabled(localStorage.getItem('atlinix-morph-enabled') !== 'false');
      morphToggle.addEventListener('click', () => {
        applyMorphEnabled(morphToggle.getAttribute('aria-pressed') !== 'true');
      });
      const animationSpeedSlider = document.getElementById('animation-speed-slider');
      applyAnimationSpeed(localStorage.getItem('atlinix-animation-speed') || 100);
      animationSpeedSlider.addEventListener('input', () => applyAnimationSpeed(animationSpeedSlider.value));
      renderWallpaperOptions();
      subPageContent.querySelectorAll('.wallpaper-color-input').forEach((input) => {
        input.addEventListener('input', () => {
          wallpaperColors[input.dataset.color] = input.value;
          applyWallpaperColors();
        });
      });
      applyWallpaperColors();
      settingsSubPage.classList.add('active');
    }

    function openAnimationTuner() {
      renderAnimationTunerMain();
      settingsSubPage.classList.add('active');
    }

    function renderAnimationTunerMain() {
      activeAnimationTunerSection = null;
      const isSimple = animationTunerMode === 'simple';
      subPageTitle.textContent = isSimple ? 'Animations & Gestures' : 'Animation Tuner';
      const simpleSettings = isSimple ? `
          ${simpleAnimationToggle('Budget Device Mode', 'budgetDeviceMode')}
          ${simpleAnimationToggle('Enhanced Animations', 'enhancedAnimations')}
          ${simpleAnimationToggle('Enhanced Materials (28px)', 'enhancedMaterials')}
          <div class="simple-tuner-card">
            <div class="simple-tuner-label">Animation Speed</div>
            <div class="simple-tuner-options simple-speed-options" role="group" aria-label="Animation Speed">
              ${['Fast', 'Standard', 'Slow'].map((speed) => `<button type="button" class="simple-tuner-option ${getSimpleAnimationSpeed() === speed.toLowerCase() ? 'active' : ''}" data-simple-speed="${speed.toLowerCase()}" aria-pressed="${getSimpleAnimationSpeed() === speed.toLowerCase()}">${speed}</button>`).join('')}
            </div>
          </div>` : '';
      const advancedSettings = `
          <div class="settings-card" data-animation-tuner-section="unlock"><div><div class="tuner-entry-title">Unlock animation</div><div class="tuner-entry-subtitle">Choose how the lock screen exits</div></div><span class="tuner-chevron">›</span></div>
          <div class="settings-card" data-animation-tuner-section="opening"><div><div class="tuner-entry-title">App opening animation</div><div class="tuner-entry-subtitle">Tune app launch movement and scale</div></div><span class="tuner-chevron">›</span></div>
          <div class="settings-card" data-animation-tuner-section="closing"><div><div class="tuner-entry-title">App closing animation</div><div class="tuner-entry-subtitle">Adjust return motion and gesture behavior</div></div><span class="tuner-chevron">›</span></div>
          <div class="settings-card" data-animation-tuner-section="controls"><div><div class="tuner-entry-title">Controls center animation</div><div class="tuner-entry-subtitle">Select the quick settings motion style</div></div><span class="tuner-chevron">›</span></div>`;
      subPageContent.innerHTML = `
        <div class="settings-body animation-tuner-list ${isSimple ? 'simple-tuner-page' : ''}">
          <div class="tuner-mode-selector" role="group" aria-label="Animation tuner mode">
            <button type="button" class="tuner-mode-button ${isSimple ? 'active' : ''}" data-tuner-mode="simple" aria-pressed="${isSimple}">Simple</button>
            <button type="button" class="tuner-mode-button ${isSimple ? '' : 'active'}" data-tuner-mode="advanced" aria-pressed="${!isSimple}">Advanced</button>
          </div>
          ${isSimple ? simpleSettings : advancedSettings}
        </div>`;
      subPageContent.querySelectorAll('[data-tuner-mode]').forEach((button) => {
        button.addEventListener('click', () => {
          animationTunerMode = button.dataset.tunerMode;
          localStorage.setItem('atlinix-animation-tuner-mode', animationTunerMode);
          renderAnimationTunerMain();
        });
      });
      if (isSimple) {
        bindSimpleAnimationControls();
        return;
      }
      subPageContent.querySelectorAll('[data-animation-tuner-section]').forEach((card) => {
        card.addEventListener('click', () => renderAnimationTunerSection(card.dataset.animationTunerSection));
      });
    }

    function simpleAnimationToggle(label, key) {
      const selectedValue = simpleAnimationSettings[key];
      return `<div class="simple-tuner-card">
        <div class="simple-tuner-label">${label}</div>
        <div class="simple-tuner-options" role="group" aria-label="${label}">
          ${[false, true].map((value) => `<button type="button" class="simple-tuner-option ${selectedValue === value ? 'active' : ''}" data-simple-setting="${key}" data-simple-value="${value}" aria-pressed="${selectedValue === value}">${value ? 'On' : 'Off'}</button>`).join('')}
        </div>
      </div>`;
    }

    function getSimpleAnimationSpeed() {
      const speed = Number(localStorage.getItem('atlinix-animation-speed')) || 100;
      return speed >= 115 ? 'fast' : speed <= 85 ? 'slow' : 'standard';
    }

    function bindSimpleAnimationControls() {
      subPageContent.querySelectorAll('[data-simple-setting]').forEach((button) => {
        button.addEventListener('click', () => {
          const key = button.dataset.simpleSetting;
          simpleAnimationSettings[key] = button.dataset.simpleValue === 'true';
          localStorage.setItem(simpleAnimationSettingsKey, JSON.stringify(simpleAnimationSettings));
          applySimpleAnimationSettings();
          subPageContent.querySelectorAll(`[data-simple-setting="${key}"]`).forEach((option) => {
            const selected = option.dataset.simpleValue === String(simpleAnimationSettings[key]);
            option.classList.toggle('active', selected);
            option.setAttribute('aria-pressed', String(selected));
          });
        });
      });
      subPageContent.querySelectorAll('[data-simple-speed]').forEach((button) => {
        button.addEventListener('click', () => {
          const speedValues = { fast: 125, standard: 100, slow: 75 };
          applyAnimationSpeed(speedValues[button.dataset.simpleSpeed]);
          subPageContent.querySelectorAll('[data-simple-speed]').forEach((option) => {
            const selected = option === button;
            option.classList.toggle('active', selected);
            option.setAttribute('aria-pressed', String(selected));
          });
        });
      });
    }

    function formatTunerValue(key, value) {
      if (['openDuration', 'closeDuration', 'unlockDuration', 'closeIconTime', 'closeIconDelay'].indexOf(key) !== -1) return `${(Number(value) / 1000).toFixed(2)}s`;
      if (key === 'openIconHideDelay') return `${(Number(value) / 1000).toFixed(2)}s`;
      if (key === 'wallpaperScale' || key === 'screenScale') return `${value}%`;
      if (key === 'openBlur') return `${value}px`;
      if (key === 'navSensitivity') return Number(value).toFixed(2);
      if (key === 'navMaxDrag') return `${value}px`;
      if (key === 'openX1' || key === 'openX2' || key === 'openY1' || key === 'openY2') return (Number(value) / 100).toFixed(2);
      return `${value}%`;
    }

    function tunerRangeControl(label, key, min, max, step) {
      const value = animationTunerSettings[key];
      return `<label class="tuner-range-control"><span class="tuner-control-label">${label}</span><div class="tuner-range-line"><input class="tuner-range" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-tuner-key="${key}" aria-label="${label}"><output data-tuner-output="${key}">${formatTunerValue(key, value)}</output></div></label>`;
    }

    function tunerToggleControl(label, key, description) {
      return `<label class="tuner-toggle-row"><span><span class="tuner-control-label">${label}</span><span class="tuner-control-description">${description}</span></span><input class="tuner-switch" type="checkbox" data-tuner-key="${key}" aria-label="${label}" ${animationTunerSettings[key] ? 'checked' : ''}><span class="tuner-switch-ui" aria-hidden="true"></span></label>`;
    }

    function renderAnimationTunerSection(section) {
      activeAnimationTunerSection = section;
      const titles = { unlock: 'Unlock animation', opening: 'App opening animation', closing: 'App closing animation', controls: 'Controls center animation' };
      subPageTitle.textContent = titles[section];
      const reset = '<div class="tuner-actions"><button type="button" class="tuner-reset" data-tuner-reset>Reset</button></div>';
      let markup = '';

      if (section === 'opening') {
        markup = `${reset}
          <div class="tuner-panel"><div class="tuner-panel-title">Aspect-Ratio Animation</div><div class="tuner-graph-wrap"><svg class="tuner-graph" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="App opening easing curve"><path class="tuner-graph-grid" d="M0 25H100 M0 50H100 M0 75H100 M25 0V100 M50 0V100 M75 0V100"></path><path class="tuner-graph-curve" id="tuner-curve-path"></path><path class="tuner-graph-handles" id="tuner-curve-handles"></path><circle class="tuner-graph-point" id="tuner-curve-point-one" r="3"></circle><circle class="tuner-graph-point" id="tuner-curve-point-two" r="3"></circle></svg></div><div class="tuner-curve-label" id="tuner-curve-label"></div>
            <div class="tuner-two-column">${tunerRangeControl('X1', 'openX1', 0, 100, 1)}${tunerRangeControl('Y1', 'openY1', 0, 100, 1)}${tunerRangeControl('X2', 'openX2', 0, 100, 1)}${tunerRangeControl('Y2', 'openY2', 0, 100, 1)}</div>
          </div>
          <div class="tuner-panel"><div class="tuner-panel-title">Scale Animation</div>${tunerRangeControl('Time', 'openDuration', 250, 1200, 10)}${tunerRangeControl('Wallpaper scale', 'wallpaperScale', 80, 130, 1)}${tunerRangeControl('Application screen scale', 'screenScale', 75, 110, 1)}${tunerRangeControl('Blur', 'openBlur', 0, 24, 1)}</div>
          <div class="tuner-panel"><div class="tuner-panel-title">Icon position and hiding time when opening</div><div class="tuner-readonly-row"><span>Opening origin</span><strong>Selected app icon · Locked</strong></div>${tunerRangeControl('Icon hide delay', 'openIconHideDelay', 0, 500, 10)}</div>
          <div class="tuner-panel">${tunerToggleControl('Parallel animation', 'parallelAnimations', 'Run the home screen and app window motion together.')}${tunerToggleControl('Multiple click', 'multipleClick', 'Allow another app launch while a transition is finishing.')}</div>`;
      } else if (section === 'closing') {
        markup = `${reset}
          <div class="tuner-preview-stage"><div class="tuner-preview-phone"><div class="tuner-preview-clock">09:41</div><div class="tuner-preview-app"></div><div class="tuner-preview-dock"><i></i><i></i><i></i></div></div><div class="tuner-preview-caption">App return preview</div></div>
          <div class="tuner-panel"><div class="tuner-panel-title">Closing Animation</div>${tunerRangeControl('Time', 'closeDuration', 250, 1200, 10)}${tunerRangeControl('Damping', 'closeDamping', 0, 100, 1)}${tunerRangeControl('Easing', 'closeEasing', 0, 100, 1)}</div>
          <div class="tuner-panel"><div class="tuner-panel-title">Icon return</div>${tunerRangeControl('Icon fade time', 'closeIconTime', 50, 700, 10)}${tunerRangeControl('Icon fade delay', 'closeIconDelay', 0, 700, 10)}</div>
          <div class="tuner-panel"><div class="tuner-panel-title">Navigation bar</div><div class="tuner-help">Higher sensitivity needs less travel to close an app.</div>${tunerRangeControl('Sensitivity', 'navSensitivity', 0.02, 0.2, 0.01)}${tunerRangeControl('Maximum drag', 'navMaxDrag', 50, 300, 5)}</div>`;
      } else if (section === 'controls') {
        markup = `${reset}
          <div class="tuner-preview-stage controls-preview"><div class="tuner-shade-preview"><span>09:41</span><div><i></i><i></i></div><div><i></i><i></i></div></div><div class="tuner-preview-caption">Controls center preview</div></div>
          <div class="tuner-panel"><div class="tuner-panel-title">Animation style</div><div class="tuner-preset-grid"><button type="button" class="tuner-preset-card ${animationTunerSettings.controlPreset === 'Default' ? 'active' : ''}" data-control-preset="Default"><span class="preset-art preset-default"></span><span>Default</span></button><button type="button" class="tuner-preset-card ${animationTunerSettings.controlPreset === 'HyperOS' ? 'active' : ''}" data-control-preset="HyperOS"><span class="preset-art preset-hyperos"></span><span>HyperOS</span></button></div></div>`;
      } else {
        const unlockPresets = [
          ['none', 'None'], ['zoom-out-layer1', 'Zoom out\\nby layer 1'], ['zoom-out-layer2', 'Zoom out\\nby layer 2'],
          ['zoom-in-layer1', 'Zoom in\\nby layer 1'], ['zoom-in-1', 'Zoom in 1'], ['zoom-in-2', 'Zoom in 2'],
          ['zoom-out', 'Zoom out'], ['fly-up-1', 'Fly up 1'], ['fly-up-2', 'Fly up 2']
        ];
        markup = `${reset}
          <div class="tuner-preview-stage unlock-preview"><div class="tuner-preview-phone"><div class="tuner-preview-clock">09:41</div><div class="tuner-preview-unlock"></div><div class="tuner-preview-fingerprint"></div></div><div class="tuner-preview-caption">Unlock animation preview</div></div>
          <div class="tuner-panel"><div class="tuner-panel-title">Unlock animation style</div><div class="tuner-preset-scroll">${unlockPresets.map(([value, label]) => `<button type="button" class="tuner-preset-chip ${animationTunerSettings.unlockAnimation === value ? 'active' : ''}" data-unlock-preset="${value}">${label.replace('\\n', '<br>')}</button>`).join('')}</div></div>
          <div class="tuner-panel"><div class="tuner-panel-title">Speed animation unlock</div>${tunerRangeControl('Time', 'unlockDuration', 250, 1200, 25)}${tunerRangeControl('Easing', 'unlockEasing', 0, 100, 1)}</div>`;
      }

      subPageContent.innerHTML = `<div class="settings-body tuner-page">${markup}</div>`;
      bindAnimationTunerControls(section);
    }

    function updateTunerCurveGraph() {
      const path = document.getElementById('tuner-curve-path');
      if (!path) return;
      const x1 = animationTunerSettings.openX1;
      const y1 = animationTunerSettings.openY1;
      const x2 = animationTunerSettings.openX2;
      const y2 = animationTunerSettings.openY2;
      path.setAttribute('d', `M0 100 C${x1} ${100 - y1}, ${x2} ${100 - y2}, 100 0`);
      document.getElementById('tuner-curve-handles').setAttribute('d', `M0 100 L${x1} ${100 - y1} M100 0 L${x2} ${100 - y2}`);
      document.getElementById('tuner-curve-point-one').setAttribute('cx', x1);
      document.getElementById('tuner-curve-point-one').setAttribute('cy', 100 - y1);
      document.getElementById('tuner-curve-point-two').setAttribute('cx', x2);
      document.getElementById('tuner-curve-point-two').setAttribute('cy', 100 - y2);
      document.getElementById('tuner-curve-label').textContent = `cubic-bezier(${(x1 / 100).toFixed(2)}, ${(y1 / 100).toFixed(2)}, ${(x2 / 100).toFixed(2)}, ${(y2 / 100).toFixed(2)})`;
    }

    function saveAnimationTunerSettings() {
      localStorage.setItem('atlinix-animation-tuner', JSON.stringify({ ...animationTunerSettings, version: 2 }));
      applyAnimationSpeed(localStorage.getItem('atlinix-animation-speed') || 100);
    }

    function bindAnimationTunerControls(section) {
      subPageContent.querySelectorAll('.tuner-range').forEach((input) => {
        input.addEventListener('input', () => {
          const key = input.dataset.tunerKey;
          animationTunerSettings[key] = Number(input.value);
          const output = subPageContent.querySelector(`[data-tuner-output="${key}"]`);
          if (output) output.textContent = formatTunerValue(key, input.value);
          saveAnimationTunerSettings();
          if (section === 'opening') updateTunerCurveGraph();
        });
      });
      subPageContent.querySelectorAll('.tuner-switch').forEach((input) => {
        input.addEventListener('change', () => {
          animationTunerSettings[input.dataset.tunerKey] = input.checked;
          saveAnimationTunerSettings();
        });
      });
      const resetButton = subPageContent.querySelector('[data-tuner-reset]');
      if (resetButton) resetButton.addEventListener('click', () => {
        const fieldsBySection = {
          opening: ['openDuration', 'openX1', 'openY1', 'openX2', 'openY2', 'wallpaperScale', 'screenScale', 'openBlur', 'openIconHideDelay', 'parallelAnimations', 'multipleClick'],
          closing: ['closeDuration', 'closeDamping', 'closeEasing', 'closeIconTime', 'closeIconDelay', 'navSensitivity', 'navMaxDrag'],
          controls: ['controlPreset'],
          unlock: ['unlockAnimation', 'unlockDuration', 'unlockEasing']
        };
        fieldsBySection[section].forEach((key) => { animationTunerSettings[key] = animationTunerDefaults[key]; });
        saveAnimationTunerSettings();
        renderAnimationTunerSection(section);
      });
      subPageContent.querySelectorAll('[data-control-preset]').forEach((button) => {
        button.addEventListener('click', () => {
          animationTunerSettings.controlPreset = button.dataset.controlPreset;
          saveAnimationTunerSettings();
          subPageContent.querySelectorAll('[data-control-preset]').forEach((preset) => preset.classList.toggle('active', preset === button));
        });
      });
      subPageContent.querySelectorAll('[data-unlock-preset]').forEach((button) => {
        button.addEventListener('click', () => {
          animationTunerSettings.unlockAnimation = button.dataset.unlockPreset;
          saveAnimationTunerSettings();
          subPageContent.querySelectorAll('[data-unlock-preset]').forEach((preset) => preset.classList.toggle('active', preset === button));
        });
      });
      if (section === 'opening') updateTunerCurveGraph();
    }

    function applyMorphEnabled(enabled) {
      const isEnabled = Boolean(enabled);
      phone.classList.toggle('morph-disabled', !isEnabled);
      localStorage.setItem('atlinix-morph-enabled', String(isEnabled));
      const toggle = document.getElementById('morph-wallpaper-toggle');
      if (toggle) {
        toggle.querySelector('.morph-toggle-state').textContent = isEnabled ? 'On' : 'Off';
        toggle.setAttribute('aria-pressed', String(isEnabled));
      }
    }

    function applyAnimationSpeed(value) {
      const parsedSpeed = Number(value);
      const speed = Number.isFinite(parsedSpeed) && parsedSpeed >= 75 && parsedSpeed <= 125 ? parsedSpeed : 100;
      const speedScale = 100 / speed;
      const openMotionDuration = Math.round(animationTunerSettings.openDuration * speedScale);
      appMotionDuration = Math.round(animationTunerSettings.closeDuration * speedScale);
      const morphMotionDuration = Math.round(85000 / speed);
      const closeFadeDuration = Math.min(appMotionDuration, Math.round(animationTunerSettings.closeIconTime * speedScale));
      const closeFadeDelay = Math.min(appMotionDuration - closeFadeDuration, Math.round(animationTunerSettings.closeIconDelay * speedScale));
      const openEasing = `cubic-bezier(${animationTunerSettings.openX1 / 100}, ${animationTunerSettings.openY1 / 100}, ${animationTunerSettings.openX2 / 100}, ${animationTunerSettings.openY2 / 100})`;
      const closeEasingY = Math.min(1.6, (animationTunerSettings.closeEasing + animationTunerSettings.closeDamping) / 100);
      const closeEasing = `cubic-bezier(0.16, ${closeEasingY}, 0.3, 1)`;
      const unlockEasing = `cubic-bezier(0.22, ${animationTunerSettings.unlockEasing / 100}, 0.36, 1)`;
      const unlockTransforms = {
        none: 'translate3d(0, 0, 0) scale(1)',
        'zoom-out-layer1': 'translate3d(0, -100%, 0) scale(0.94)',
        'zoom-out-layer2': 'translate3d(0, -100%, 0) scale(0.88)',
        'zoom-in-layer1': 'translate3d(0, -100%, 0) scale(1.06)',
        'zoom-in-1': 'translate3d(0, -100%, 0) scale(1.12)',
        'zoom-in-2': 'translate3d(0, -100%, 0) scale(1.24)',
        'zoom-out': 'translate3d(0, -100%, 0) scale(0.84)',
        'fly-up-1': 'translate3d(0, -112%, 0) scale(1)',
        'fly-up-2': 'translate3d(0, -125%, 0) scale(0.94)'
      };
      document.documentElement.style.setProperty('--app-open-duration', `${openMotionDuration}ms`);
      document.documentElement.style.setProperty('--app-close-duration', `${appMotionDuration}ms`);
      document.documentElement.style.setProperty('--app-motion-duration', `${appMotionDuration}ms`);
      document.documentElement.style.setProperty('--app-open-easing', openEasing);
      document.documentElement.style.setProperty('--app-close-easing', closeEasing);
      document.documentElement.style.setProperty('--app-home-animation-delay', animationTunerSettings.parallelAnimations ? '0ms' : `${Math.round(openMotionDuration * 0.25)}ms`);
      document.documentElement.style.setProperty('--app-wallpaper-scale', String(animationTunerSettings.wallpaperScale / 100));
      document.documentElement.style.setProperty('--app-screen-scale', String(animationTunerSettings.screenScale / 100));
      document.documentElement.style.setProperty('--app-window-blur', `${animationTunerSettings.openBlur}px`);
      document.documentElement.style.setProperty('--app-open-icon-hide-delay', `${animationTunerSettings.openIconHideDelay}ms`);
      document.documentElement.style.setProperty('--morph-motion-duration', `${morphMotionDuration}ms`);
      document.documentElement.style.setProperty('--app-close-fade-duration', `${closeFadeDuration}ms`);
      document.documentElement.style.setProperty('--app-close-fade-delay', `${closeFadeDelay}ms`);
      document.documentElement.style.setProperty('--unlock-duration', `${animationTunerSettings.unlockDuration}ms`);
      document.documentElement.style.setProperty('--unlock-easing', unlockEasing);
      document.documentElement.style.setProperty('--unlock-exit-transform', unlockTransforms[animationTunerSettings.unlockAnimation]);
      phone.dataset.controlPreset = animationTunerSettings.controlPreset;
      localStorage.setItem('atlinix-animation-speed', String(speed));
      const slider = document.getElementById('animation-speed-slider');
      const valueLabel = document.getElementById('animation-speed-value');
      if (slider) slider.value = String(speed);
      if (valueLabel) valueLabel.textContent = `${(speed / 100).toFixed(2)}x`;
    }

    function applySimpleAnimationSettings() {
      const reduceMaterials = simpleAnimationSettings.budgetDeviceMode || !simpleAnimationSettings.enhancedMaterials;
      phone.classList.toggle('budget-device-mode', simpleAnimationSettings.budgetDeviceMode);
      phone.classList.toggle('enhanced-materials-disabled', reduceMaterials);
      phone.classList.toggle('sharp-animation-corners', !simpleAnimationSettings.enhancedAnimations);
    }

    applyMorphEnabled(localStorage.getItem('atlinix-morph-enabled') !== 'false');
    applyAnimationSpeed(localStorage.getItem('atlinix-animation-speed') || 100);
    applySimpleAnimationSettings();

    applyWallpaperColors();

    function openAboutPhone() {
      activeAnimationTunerSection = null;
      subPageTitle.textContent = 'About Phone';
      subPageContent.innerHTML = `<div class="settings-body"><div class="about-os-banner" id="about-os-banner"><div class="os-orb-red"></div><div class="os-orb-blue"></div><div class="os-banner-content"><div class="os-banner-title">AtliniXOS</div><div class="os-banner-sub">Color Engine • Tap to Replay</div></div></div><div class="spec-grid"><div class="spec-card full-width"><div class="spec-label">Device Name</div><div class="spec-value">AtliniX RS 2 Pro</div></div><button class="spec-card full-width processor-card" id="processor-info" type="button"><div class="spec-label">Processor</div><div class="spec-value">Dimensity 8500 Ultra</div><div class="spec-sub" id="processor-info-detail">${developerModeEnabled ? 'Developer mode enabled' : 'Octa-core • Up to 3.4GHz'}</div></button><div class="spec-card"><div class="spec-label">Storage</div><div class="spec-value">512GB</div><div class="spec-sub">24GB used</div></div><div class="spec-card"><div class="spec-label">Memory (RAM)</div><div class="spec-value">LPDDR5 12GB</div><div class="spec-sub">+ 12GB AtliniX Turbo RAM</div></div><div class="spec-card full-width"><div class="spec-label">Battery</div><div class="spec-value">5300mAh</div><div class="spec-sub">Typical Capacity</div></div></div></div>`;
      let processorTapCount = 0;
      let processorTapTimer = null;
      document.getElementById('processor-info').addEventListener('click', () => {
        processorTapCount += 1;
        clearTimeout(processorTapTimer);
        processorTapTimer = setTimeout(() => { processorTapCount = 0; }, 1800);
        if (processorTapCount < 7) return;
        processorTapCount = 0;
        developerModeEnabled = true;
        localStorage.setItem('atlinix-developer-mode', 'true');
        document.getElementById('processor-info-detail').textContent = 'Developer mode enabled';
      });
      settingsSubPage.classList.add('active');
      requestAnimationFrame(() => { triggerAboutMix(); });
    }

    subPageBackBtn.addEventListener('click', () => {
      if (activeAnimationTunerSection) {
        renderAnimationTunerMain();
        return;
      }
      settingsSubPage.classList.remove('active');
    });

    function getIconTransform(box) {
      const position = getIconPosition(box);
      const dx = (position.left + position.width / 2 - phone.clientWidth / 2).toFixed(1);
      const dy = (position.top + position.height / 2 - phone.clientHeight / 2).toFixed(1);
      const sx = (position.width / phone.clientWidth).toFixed(3); const sy = (position.height / phone.clientHeight).toFixed(3);
      return `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    }

    function getIconPosition(box) {
      const phoneRect = phone.getBoundingClientRect(); const boxRect = box.getBoundingClientRect();
      const width = box.offsetWidth; const height = box.offsetHeight;
      const centerX = boxRect.left + boxRect.width / 2 - phoneRect.left - phone.clientLeft;
      const centerY = boxRect.top + boxRect.height / 2 - phoneRect.top - phone.clientTop;
      return { left: centerX - width / 2, top: centerY - height / 2, width, height };
    }

    function getIconBorderRadius(box) {
      const radius = 16;
      const radiusX = (radius * phone.clientWidth / box.offsetWidth).toFixed(1);
      const radiusY = (radius * phone.clientHeight / box.offsetHeight).toFixed(1);
      return `${radiusX}px / ${radiusY}px`;
    }

    function resetMovingAppIcon() {
      if (movingAppIconTimer) { clearTimeout(movingAppIconTimer); movingAppIconTimer = null; }
      if (movingAppIconClone) movingAppIconClone.remove();
      if (movingAppIconSource) {
        movingAppIconSource.style.opacity = movingAppIconOpacity;
        movingAppIconSource.style.transition = movingAppIconTransition;
      }
      movingAppIconClone = null;
      movingAppIconSource = null;
      movingAppIconOpacity = '';
      movingAppIconTransition = '';
    }

    function animateAppIcon(box, iconPosition) {
      resetMovingAppIcon();
      if (!box || !iconPosition) return;

      const centerPosition = {
        left: (phone.clientWidth - iconPosition.width) / 2,
        top: (phone.clientHeight - iconPosition.height) / 2
      };
      const clone = box.cloneNode(true);
      clone.classList.add('app-icon-traveler');
      clone.setAttribute('aria-hidden', 'true');
      clone.style.left = `${centerPosition.left}px`;
      clone.style.top = `${centerPosition.top}px`;
      clone.style.width = `${iconPosition.width}px`;
      clone.style.height = `${iconPosition.height}px`;
      clone.style.borderRadius = getComputedStyle(box).borderRadius;
      clone.style.transform = 'scale(1.18)';
      phone.appendChild(clone);

      movingAppIconClone = clone;
      movingAppIconSource = box;
      movingAppIconOpacity = box.style.opacity;
      movingAppIconTransition = box.style.transition;
      box.style.transition = 'none';
      box.style.opacity = '0';
      void box.offsetWidth;
      box.style.transition = 'opacity var(--app-close-fade-duration, 312ms) ease-in-out var(--app-close-fade-delay, 208ms)';
      box.style.opacity = '1';
      void clone.offsetWidth;

      requestAnimationFrame(() => {
        if (movingAppIconClone !== clone) return;
        clone.style.left = `${iconPosition.left}px`;
        clone.style.top = `${iconPosition.top}px`;
        clone.style.transform = 'scale(1)';
        clone.style.opacity = '0';
      });
      movingAppIconTimer = setTimeout(resetMovingAppIcon, appMotionDuration + 40);
    }

    function renderWeatherApp() {
      appWindowTitle.textContent = 'Weather';
      appBackBtn.classList.remove('visible');
      appWindowContent.innerHTML = `
        <section class="weather-screen" aria-label="Weather forecast">
          <div class="weather-sky" aria-hidden="true"></div>
          <div class="weather-topbar">
            <span class="weather-top-action">+</span>
            <span class="weather-city">Samurlu</span>
            <span class="weather-top-action weather-more">⋮</span>
          </div>
          <div class="weather-current">
            <div class="weather-temperature">19<span>°C</span></div>
            <div class="weather-condition">Clear&nbsp; 21°/13°</div>
            <div class="weather-details">
              <span><span class="weather-leaf">◈</span> AQI</span>
              <span><span class="weather-drop">◆</span> 2-hour precipitation</span>
            </div>
          </div>
          <div class="weather-forecast">
            <div class="weather-day">
              <span class="weather-symbol weather-sun" aria-hidden="true"></span>
              <span class="weather-day-name">Today</span>
              <span class="weather-day-condition">Clear</span>
              <span class="weather-day-temp">21° / 13°</span>
            </div>
            <div class="weather-day">
              <svg class="weather-symbol weather-rain" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 16.5a5 5 0 0 1-.2-10A6.5 6.5 0 0 1 20 9a4 4 0 0 1-.5 7.5H7.5Z"/><path d="m9 19-1 2m6-2-1 2m6-2-1 2"/></svg>
              <span class="weather-day-name">Tomorrow</span>
              <span class="weather-day-condition">Rain</span>
              <span class="weather-day-temp">17° / 10°</span>
            </div>
            <div class="weather-day">
              <svg class="weather-symbol weather-cloudy" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="5"/><path d="M8.5 18H18a4 4 0 0 0 .4-8 6.5 6.5 0 0 0-12.1 1.5A3.5 3.5 0 0 0 8.5 18Z"/></svg>
              <span class="weather-day-name">Thu</span>
              <span class="weather-day-condition">Cloudy</span>
              <span class="weather-day-temp">18° / 11°</span>
            </div>
            <div class="weather-five-day">5-day forecast</div>
          </div>
        </section>`;
    }

    function renderFilesApp() {
      appWindowTitle.textContent = 'Files';
      appBackBtn.classList.remove('visible');
      appWindowContent.innerHTML = `
        <section class="files-screen" aria-label="Files">
          <div class="files-toolbar">
            <span class="files-toolbar-spacer"></span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/></svg>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/><circle cx="8" cy="7" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="12" cy="17" r="1.5"/></svg>
            <span class="files-toolbar-more">⋮</span>
          </div>
          <div class="files-heading">Browse</div>
          <div class="files-main">
            <div class="files-section-heading"><span>Type</span><span>More ▴</span></div>
            <div class="files-category-grid">
              <div class="files-category"><span class="files-category-icon files-yellow">▤</span><span>Docs</span></div>
              <div class="files-category"><span class="files-category-icon files-violet">▧</span><span>Images</span></div>
              <div class="files-category"><span class="files-category-icon files-purple">▶</span><span>Videos</span></div>
              <div class="files-category"><span class="files-category-icon files-red">♪</span><span>Music</span></div>
              <div class="files-category"><span class="files-category-icon files-blue">⠿</span><span>Archives</span></div>
              <div class="files-category"><span class="files-category-icon files-green">▣</span><span>APKs</span></div>
              <div class="files-category"><span class="files-category-icon files-green">⬇</span><span>Transfers &amp; downloads</span></div>
              <div class="files-category"><span class="files-category-icon files-red">♥</span><span>Favorites</span></div>
              <div class="files-category"><span class="files-category-icon files-purple">⌗</span><span>Screenshots &amp; screen recordings</span></div>
              <div class="files-category"><span class="files-category-icon files-slate">▣</span><span>Camera</span></div>
              <div class="files-category"><span class="files-category-icon files-instagram">◎</span><span>Instagram</span></div>
              <div class="files-category"><span class="files-category-icon files-slate">▦</span><span>Telegram</span></div>
              <div class="files-category"><span class="files-category-icon files-facebook">f</span><span>Facebook</span></div>
              <div class="files-category"><span class="files-category-icon files-blue">↗</span><span>Messenger</span></div>
            </div>
            <div class="files-storage-heading"><span>Internal storage</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM12 8v8m-4-4h8"/></svg></div>
            <div class="files-folder-list">
              <div class="files-folder-row">
                <svg class="files-folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5A2.5 2.5 0 0 1 5 4h5l2 2h7a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5z"/></svg>
                <span class="files-folder-copy"><span>Alarms</span><small>11/16/2025&nbsp; | &nbsp;0 items</small></span><span class="files-chevron">›</span>
              </div>
              <div class="files-folder-row">
                <svg class="files-folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5A2.5 2.5 0 0 1 5 4h5l2 2h7a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5z"/></svg>
                <span class="files-folder-copy"><span>AMINOGLUWALLPAPERS</span><small>02/22/2026&nbsp; | &nbsp;31 items</small></span><span class="files-chevron">›</span>
              </div>
              <div class="files-folder-row">
                <svg class="files-folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5A2.5 2.5 0 0 1 5 4h5l2 2h7a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5z"/></svg>
                <span class="files-folder-copy"><span>Android</span><small>01/17/2025&nbsp; | &nbsp;3 items</small></span><span class="files-chevron">›</span>
              </div>
            </div>
          </div>
          <div class="files-bottom-nav">
            <div><span class="files-nav-icon">◷</span><small>Recent</small></div>
            <div class="active"><span class="files-nav-icon">▰</span><small>Browse</small></div>
            <div><span class="files-nav-icon">☁</span><small>Mi Drive</small></div>
          </div>
        </section>`;
    }

    function openApp(appItem) {
      if (!isUnlocked || isAOD) return; closeShade();
      if (!animationTunerSettings.multipleClick && performance.now() < appOpeningUntil) return;
      appOpeningUntil = performance.now() + Math.round(animationTunerSettings.openDuration * 100 / (Number(localStorage.getItem('atlinix-animation-speed')) || 100));
      if (closeTimerId) { clearTimeout(closeTimerId); closeTimerId = null; }
      if (snapTimerId) { clearTimeout(snapTimerId); snapTimerId = null; }
      resetMovingAppIcon();

      const appName = appItem.dataset.app || 'App';
      const box = appItem.querySelector('.app-box');
      const isSameIcon = activeAppIcon === box;
      const wasClosing = appWindow.classList.contains('morph-closing');
      const iconPosition = getIconPosition(box);
      const iconTransform = getIconTransform(box);
      const iconBorderRadius = getIconBorderRadius(box);

      const startTransform = (wasClosing && isSameIcon) ? getComputedStyle(appWindow).transform : iconTransform;
      const startOpacity = (wasClosing && isSameIcon) ? getComputedStyle(appWindow).opacity : '1';
      const startRadius = (wasClosing && isSameIcon) ? getComputedStyle(appWindow).borderRadius : getIconBorderRadius(box);

      if (activeAppIcon && activeAppIcon !== box) activeAppIcon.classList.remove('app-icon-opening-hide');
      activeAppIcon = box;
      box.classList.add('app-icon-opening-hide');
      if (!wasClosing || !isSameIcon) {
        activeAppReturnPosition = iconPosition;
        activeAppReturnTransform = iconTransform;
        activeAppReturnRadius = iconBorderRadius;
      }

      appWindow.classList.toggle('phone-dialer-open', appName === 'Phone');
      appWindow.classList.toggle('weather-app-open', appName === 'Weather');
      appWindow.classList.toggle('files-app-open', appName === 'Files');
      phone.classList.toggle('weather-app-open', appName === 'Weather');
      phone.classList.toggle('files-app-open', appName === 'Files');
      phone.classList.toggle('light-app-status', colorMode === 'light' && (appName === 'Phone' || appName === 'Settings'));
      phone.classList.toggle('settings-app-open', appName === 'Settings');
      if (appName === 'Settings') { renderSettingsMain(); }
      else if (appName === 'Phone') { renderPhoneApp(); }
      else if (appName === 'Weather') { renderWeatherApp(); }
      else if (appName === 'Files') { renderFilesApp(); }
      else { appWindowTitle.textContent = appName; appBackBtn.classList.remove('visible'); appWindowContent.innerHTML = `<div class="app-empty-body">Coming soon</div>`; }

      appWindow.classList.remove('morph-closing', 'dragging', 'snapping-back');
      appWindow.style.transition = 'none';
      appWindow.style.transform = startTransform && startTransform !== 'none' ? startTransform : getIconTransform(box);
      appWindow.style.opacity = startOpacity || '0.25';
      appWindow.style.borderRadius = startRadius;
      appWindow.style.filter = wasClosing && isSameIcon ? getComputedStyle(appWindow).filter : `blur(${animationTunerSettings.openBlur}px)`;
      void appWindow.offsetWidth;

      requestAnimationFrame(() => {
        appWindow.style.transition = '';
        appWindow.classList.add('open');
        phone.classList.add('app-is-open');
        appWindow.style.transform = '';
        appWindow.style.opacity = '';
        appWindow.style.borderRadius = '';
        appWindow.style.filter = '';
      });
    }

    function closeApp(instant = false) {
      if (!appWindow.classList.contains('open') && !appWindow.classList.contains('morph-closing')) return;
      if (closeTimerId) { clearTimeout(closeTimerId); closeTimerId = null; }
      if (snapTimerId) { clearTimeout(snapTimerId); snapTimerId = null; }

      if (phone.classList.contains('settings-app-open')) {
        settingsSubPage.classList.remove('active');
        activeAnimationTunerSection = null;
      }
      phone.classList.remove('app-is-open', 'app-dragging');
      if (activeAppIcon) activeAppIcon.classList.remove('app-icon-opening-hide');
      appWindow.classList.remove('dragging', 'snapping-back');
      homeScreen.style.transform = ''; homeScreen.style.opacity = '';

      if (!instant) triggerCapsuleCloseDamp();

      if (instant || !activeAppIcon) {
        resetMovingAppIcon();
        appWindow.classList.remove('open', 'morph-closing');
        appWindow.classList.remove('phone-dialer-open', 'weather-app-open', 'files-app-open');
        phone.classList.remove('light-app-status', 'settings-app-open', 'weather-app-open', 'files-app-open');
        appWindow.style.transition = 'none';
        appWindow.style.transform = getIconTransform(activeAppIcon || phone);
        appWindow.style.opacity = '0';
        appWindow.style.borderRadius = '';
        return;
      }

      const currentTransform = getComputedStyle(appWindow).transform;
      appWindow.style.transition = 'none';
      if (currentTransform && currentTransform !== 'none') appWindow.style.transform = currentTransform;
      void appWindow.offsetWidth;
      animateAppIcon(activeAppIcon, activeAppReturnPosition || getIconPosition(activeAppIcon));

      requestAnimationFrame(() => {
        appWindow.style.transition = '';
        appWindow.classList.add('morph-closing');
        appWindow.classList.remove('open');
        appWindow.style.transform = activeAppReturnTransform || getIconTransform(activeAppIcon);
        appWindow.style.borderRadius = activeAppReturnRadius || getIconBorderRadius(activeAppIcon);

        closeTimerId = setTimeout(() => {
          closeTimerId = null;
          if (!appWindow.classList.contains('open') && appWindow.classList.contains('morph-closing')) {
            appWindow.classList.remove('morph-closing');
            appWindow.style.transition = 'none';
            appWindow.style.opacity = '0';
            appWindow.style.borderRadius = '';
            appWindow.classList.remove('phone-dialer-open', 'weather-app-open', 'files-app-open');
            phone.classList.remove('light-app-status', 'settings-app-open', 'weather-app-open', 'files-app-open');
            resetMovingAppIcon();
          }
        }, appMotionDuration + 40);
      });
    }

    function snapAppBack() {
      if (snapTimerId) { clearTimeout(snapTimerId); snapTimerId = null; }
      phone.classList.remove('app-dragging'); appWindow.classList.remove('dragging');
      appWindow.classList.add('snapping-back');
      appWindow.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      homeScreen.style.transform = 'scale(0.92)'; homeScreen.style.opacity = '0.28';
      snapTimerId = setTimeout(() => {
        snapTimerId = null; appWindow.classList.remove('snapping-back');
        homeScreen.style.transform = ''; homeScreen.style.opacity = '';
      }, 270);
    }

    let appDragActive = false; let appDragStartX = 0, appDragStartY = 0, appDragLastX = 0, appDragLastY = 0, appDragStartTime = 0;
    function startAppDrag(e) {
      if (!appWindow.classList.contains('open') || isAOD) return;
      const pt = getClientXY(e); const phoneRect = phone.getBoundingClientRect(); const relBottom = phoneRect.bottom - pt.y;
      const target = e.target;
      const startsAtHomeIndicator = target && target.closest && target.closest('.home-indicator');
      const startsAtDialerNav = appWindow.classList.contains('phone-dialer-open') && target && target.closest && target.closest('.dialer-bottom-nav');
      if (target && target.closest && target.closest('button, input, .about-os-banner, .settings-card') && !startsAtDialerNav) return;
      if (!startsAtHomeIndicator && relBottom > 120) return;
      if (snapTimerId) { clearTimeout(snapTimerId); snapTimerId = null; }
      appDragActive = true; appDragStartX = pt.x; appDragStartY = pt.y; appDragLastX = pt.x; appDragLastY = pt.y; appDragStartTime = performance.now();
      appWindow.classList.remove('snapping-back'); appWindow.classList.add('dragging'); phone.classList.add('app-dragging');
    }

    function moveAppDrag(e) {
      if (!appDragActive) return;
      const pt = getClientXY(e); appDragLastX = pt.x; appDragLastY = pt.y;
      const rawDx = appDragLastX - appDragStartX; const rawDy = appDragLastY - appDragStartY;
      const upwardPull = Math.max(0, -rawDy);
      const sensitivity = animationTunerSettings.navSensitivity;
      const progress = Math.min(1, upwardPull * (1 + sensitivity) / animationTunerSettings.navMaxDrag);
      const scale = Math.max(0.38, 1 - progress * 0.6);
      appWindow.style.transform = `translate3d(${rawDx.toFixed(1)}px, ${rawDy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      homeScreen.style.transform = `scale(${(0.92 + progress * 0.08).toFixed(3)})`;
      homeScreen.style.opacity = (0.28 + progress * 0.72).toFixed(2);
    }

    function endAppDrag() {
      if (!appDragActive) return;
      appDragActive = false;
      if (Math.hypot(appDragLastX - appDragStartX, appDragLastY - appDragStartY) < 8) {
        phone.classList.remove('app-dragging'); appWindow.classList.remove('dragging');
        return;
      }
      const elapsed = Math.max(16, performance.now() - appDragStartTime);
      const upwardPull = -(appDragLastY - appDragStartY); const velocity = upwardPull / elapsed;
      const sensitivity = animationTunerSettings.navSensitivity;
      const distanceThreshold = animationTunerSettings.navMaxDrag * Math.max(0.3, 0.9 - sensitivity * 3);
      const velocityThreshold = Math.max(0.02, 0.2 - sensitivity);
      const longSlide = upwardPull > distanceThreshold || (upwardPull > animationTunerSettings.navMaxDrag * 0.2 && velocity > velocityThreshold);
      if (longSlide) { closeApp(false); } else { snapAppBack(); }
    }

    appWindow.addEventListener('mousedown', startAppDrag); homeIndicator.addEventListener('mousedown', (e) => { e.stopPropagation(); startAppDrag(e); });
    window.addEventListener('mousemove', moveAppDrag); window.addEventListener('mouseup', endAppDrag);
    appWindow.addEventListener('touchstart', startAppDrag, { passive: true }); homeIndicator.addEventListener('touchstart', (e) => { e.stopPropagation(); startAppDrag(e); }, { passive: true });
    window.addEventListener('touchmove', moveAppDrag, { passive: true }); window.addEventListener('touchend', endAppDrag);

    document.querySelectorAll('.app-item').forEach((item) => {
      let tapStartX = 0, tapStartY = 0, handledByTouch = false;
      item.addEventListener('touchstart', (e) => { const pt = getClientXY(e); tapStartX = pt.x; tapStartY = pt.y; }, { passive: true });
      item.addEventListener('touchend', (e) => {
        const pt = getClientXY(e);
        if (Math.hypot(pt.x - tapStartX, pt.y - tapStartY) < 12) {
          handledByTouch = true; e.stopPropagation(); openApp(item);
          setTimeout(() => { handledByTouch = false; }, 350);
        }
      });
      item.addEventListener('click', (e) => { if (handledByTouch) return; e.stopPropagation(); openApp(item); });
    });

    function toggleAOD() {
      if (isBooting) return;
      isAOD = !isAOD; closeShade(); magicCapsule.style.transition = ''; magicCapsule.style.transform = '';
      if (isAOD) {
        resetFingerprintButton();
        closeApp(true); const wasUnlocked = isUnlocked; isUnlocked = false;
        phone.classList.add('aod-entering'); lockScreen.classList.remove('unlocked');
        lockScreen.style.transform = 'translate3d(0, 0, 0) scale(1)'; lockScreen.style.opacity = '1';
        if (wasUnlocked) { homeScreen.classList.add('locking'); homeScreen.classList.remove('active'); }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => { phone.classList.remove('unlocked-state'); phone.classList.add('is-aod'); phone.classList.remove('aod-entering'); });
        });
        setTimeout(() => { if (isAOD) homeScreen.classList.remove('locking'); }, 620);
      } else {
        phone.classList.remove('is-aod'); phone.classList.remove('aod-entering'); homeScreen.classList.remove('locking');
      }
    }
    powerBtn.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || isShutdown || isBooting) return;
      powerHoldTriggered = false;
      if (!recoveryScreen.hidden) return;
      powerHoldTimer = setTimeout(() => {
        powerHoldTriggered = true;
        openPowerMenu();
      }, 650);
    });
    const cancelPowerHold = () => {
      clearTimeout(powerHoldTimer);
      powerHoldTimer = null;
    };
    powerBtn.addEventListener('pointerup', cancelPowerHold);
    powerBtn.addEventListener('pointercancel', cancelPowerHold);
    powerBtn.addEventListener('pointerleave', cancelPowerHold);
    powerBtn.addEventListener('click', () => {
      if (powerHoldTriggered) {
        powerHoldTriggered = false;
        return;
      }
      if (isShutdown) wakeDevice();
      else if (!recoveryScreen.hidden && confirmVbmetaWarning()) return;
      else if (!recoveryScreen.hidden) selectRecoveryOption();
      else toggleAOD();
    });
    document.getElementById('power-menu-close').addEventListener('click', closePowerMenu);
    powerMenu.addEventListener('click', (event) => {
      if (event.target === powerMenu) closePowerMenu();
    });
    document.getElementById('power-emergency').addEventListener('click', openRecoveryMenu);
    document.getElementById('power-lockdown').addEventListener('click', () => {
      closePowerMenu();
      isAOD = false;
      phone.classList.remove('is-aod');
      isUnlocked = false;
      closeApp(true);
      homeScreen.classList.remove('active');
      lockScreen.classList.remove('unlocked');
    });
    document.getElementById('power-off').addEventListener('click', shutdownDevice);
    document.getElementById('power-restart').addEventListener('click', rebootDevice);
    recoveryScreen.querySelectorAll('[data-recovery-action]').forEach((option) => {
      option.addEventListener('click', () => {
        if (option.hidden) return;
        recoveryScreen.querySelectorAll('.recovery-option').forEach((item) => item.classList.remove('active'));
        option.classList.add('active');
        if (option.dataset.recoveryAction === 'reboot') rebootDevice();
        else if (option.dataset.recoveryAction === 'poweroff') shutdownDevice();
        else if (option.dataset.recoveryAction === 'unlock-vbmeta') startVbmetaConfirmation();
        else if (option.dataset.recoveryAction === 'lock-vbmeta') lockVbmeta();
        else if (option.dataset.recoveryAction === 'adb-sideload') openRecoveryUpdatePanel();
        else showRecoveryNotice(`${option.textContent.trim()} — coming soon`);
      });
    });
    document.getElementById('shutdown-wake-button').addEventListener('click', wakeDevice);
    fingerprintButton.addEventListener('click', (e) => {
      e.stopPropagation();
      startFingerprintScan();
    });

    let lastTapTime = 0;
    phone.addEventListener('click', (e) => {
      if (isBooting || isShutdown) return;
      if (e.target.closest('.app-item') || e.target.closest('.shortcut-btn') || e.target.closest('.app-window') || e.target.closest('.home-indicator') || e.target.closest('.control-shade') || e.target.closest('.volume-hud') || e.target.closest('.status-bar')) return;
      const now = Date.now();
      if (now - lastTapTime < 300) { toggleAOD(); lastTapTime = 0; } else { lastTapTime = now; }
    });

    let isSwiping = false, startY = 0, currentDeltaY = 0;
    function startSwipe(e) {
      if (isBooting || isUnlocked || isAOD || controlShade.classList.contains('open')) return;
      const pt = getClientXY(e); const phoneRect = phone.getBoundingClientRect();
      if (pt.y - phoneRect.top <= 95) return;
      isSwiping = true; startY = pt.y; currentDeltaY = 0;
      lockScreen.style.transition = 'none'; magicCapsule.style.transition = 'none';
    }

    function moveSwipe(e) {
      if (!isSwiping) return;
      const pt = getClientXY(e); currentDeltaY = pt.y - startY;
      if (currentDeltaY < 0) {
        const pull = Math.min(220, Math.abs(currentDeltaY)); const progress = pull / 220;
        const scale = Math.max(0.92, 1 - progress * 0.06); const opacity = Math.max(0, 1 - progress * 1.4);
        lockScreen.style.transform = `translate3d(0, ${currentDeltaY}px, 0) scale(${scale})`;
        lockScreen.style.opacity = opacity;
        const stretchX = 1 + progress * 0.14; const squashY = 1 - progress * 0.1; const liftY = -progress * 2.5;
        magicCapsule.style.transform = `translate3d(-50%, ${liftY.toFixed(1)}px, 0) scale(${stretchX.toFixed(3)}, ${squashY.toFixed(3)})`;
      }
    }

    function unlockPhone() {
      if (isUnlocked || isAOD) return;
      isUnlocked = true;
      homeScreen.classList.remove('locking');
      phone.classList.add('unlocked-state');
      lockScreen.classList.add('unlocked');
      homeScreen.classList.add('active');
    }

    function resetFingerprintButton() {
      fingerprintButton.classList.remove('scanning');
      fingerprintButton.setAttribute('aria-label', 'Unlock with fingerprint');
      document.getElementById('fingerprint-label').textContent = 'Tap fingerprint or swipe up';
    }

    function startFingerprintScan() {
      if (isUnlocked || isAOD) return;
      resetFingerprintButton();
      unlockPhone();
    }

    function endSwipe() {
      if (!isSwiping) return;
      isSwiping = false;
      lockScreen.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
      magicCapsule.style.transition = ''; magicCapsule.style.transform = '';
      if (currentDeltaY < -85) {
        unlockPhone();
      } else {
        lockScreen.style.transform = 'translate3d(0, 0, 0) scale(1)';
        lockScreen.style.opacity = '1';
      }
    }

    lockScreen.addEventListener('mousedown', startSwipe); window.addEventListener('mousemove', moveSwipe); window.addEventListener('mouseup', endSwipe);
    lockScreen.addEventListener('touchstart', startSwipe, { passive: true }); window.addEventListener('touchmove', moveSwipe, { passive: true }); window.addEventListener('touchend', endSwipe);
  