(function initAtlinixWebFlasher() {
  'use strict';

  const databaseName = 'atlinix-web-data';
  const databaseVersion = 2;
  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, databaseVersion);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('files')) {
          database.createObjectStore('files', { keyPath: 'path' });
        }
        if (!database.objectStoreNames.contains('meta')) {
          database.createObjectStore('meta', { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Web data storage could not be opened.'));
      request.onblocked = () => reject(new Error('Web data storage upgrade is blocked by another open tab. Close other ROM tabs and retry.'));
    });
  }

  function stripPackageRoot(entries) {
    const indexEntry = entries.find((entry) => entry.path.toLowerCase().endsWith('/index.html'));
    if (!indexEntry) throw new Error('The update ZIP does not contain index.html.');
    const root = indexEntry.path.slice(0, -'/index.html'.length);
    const hasUnexpectedRoot = entries.some((entry) => {
      if (entry.directory || !entry.path.includes('/')) return false;
      return !entry.path.startsWith(`${root}/`);
    });
    if (hasUnexpectedRoot) {
      throw new Error('The update ZIP does not contain a single web ROM root.');
    }
    return entries.map((entry) => ({
      ...entry,
      path: entry.path.slice(root.length + 1)
    })).filter((entry) => entry.path);
  }

  async function validateRomInfo(entries) {
    const infoEntry = entries.find((entry) =>
      entry.path.toLowerCase() === 'info.js' || entry.path.toLowerCase().endsWith('/info.js')
    );
    if (!infoEntry) throw new Error('This ZIP is not compatible with AtliniXOS: info.js is missing.');

    const source = await infoEntry.blob.text();
    const match = source.match(/ATLINIX_ROM_INFO\s*=\s*Object\.freeze\(\s*(\{[\s\S]*\})\s*\);?/);
    if (!match) throw new Error('This ZIP is not compatible with AtliniXOS: info.js is invalid.');

    let info;
    try {
      info = JSON.parse(match[1]);
    } catch {
      throw new Error('This ZIP is not compatible with AtliniXOS: info.js is invalid.');
    }

    const compatible =
      info.formatVersion === 1 &&
      info.romId === 'originos-web-main' &&
      info.platform === 'AtliniXOS' &&
      info.compatibleWith === 'AtliniXOS' &&
      info.bootloaderUnlockedRequired === true &&
      info.allowSideload === true;
    if (!compatible) {
      throw new Error('This ZIP is not compatible with AtliniXOS: ROM metadata does not match.');
    }
  }

  async function loadWebDataAsset(path) {
    const assetBase = window.location.pathname.includes('/web-data/') ? './' : 'web-data/';
    const response = await fetch(`${assetBase}${path}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${path} could not be loaded.`);
    return response.blob();
  }

  async function writeWebData(entries, packageName, packageBlob) {
    const database = await openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(['files', 'meta'], 'readwrite');
      const files = transaction.objectStore('files');
      const meta = transaction.objectStore('meta');
      files.clear();
      meta.clear();
      entries.forEach((entry) => {
        if (!entry.directory) files.put({ path: entry.path, blob: entry.blob });
      });
      meta.put({ key: 'package', value: packageName });
      meta.put({ key: 'installedAt', value: Date.now() });
      meta.put({ key: 'packageZip', value: packageBlob });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Web data could not be written.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('Web data write was aborted.'));
      };
    });
    database.close();
  }

  async function activateWebData() {
    return Promise.resolve();
  }

  async function install(file, onProgress = () => {}) {
    if (!file) throw new Error('No update package was selected.');
    onProgress(8, 'Reading complete web ROM...');
    const rawEntries = await window.AtlinixZip.read(file, () => {});
    const entries = stripPackageRoot(rawEntries);
    const indexEntry = entries.find((entry) => entry.path.toLowerCase() === 'index.html');
    if (!indexEntry) throw new Error('The update ZIP does not contain index.html.');
    await validateRomInfo(entries);

    onProgress(48, 'Preparing web data...');
    const supportAssets = [
      ['zip-reader.js', await loadWebDataAsset('zip-reader.js')],
      ['flasher.js', await loadWebDataAsset('flasher.js')],
      ['atlinix-recovery.css', await loadWebDataAsset('atlinix-recovery.css')],
      ['atlinix-recovery.js', await loadWebDataAsset('atlinix-recovery.js')]
    ];
    entries.push(...supportAssets.map(([path, blob]) => ({ path, blob, directory: false })));

    onProgress(72, 'Replacing web data...');
    await writeWebData(entries, file.name, file);
    onProgress(92, 'Loading flashed ROM...');
    await activateWebData();
    onProgress(100, 'Flash complete. Loading ROM...');
    localStorage.setItem('atlinix-flashed-update', file.name);
    localStorage.setItem('atlinix-flashed-update-time', String(Date.now()));
    window.location.href = window.location.pathname.includes('/web-data/')
      ? './index.html'
      : 'web-data/index.html';
  }

  window.atlinixWebFlasher = { install };
})();
