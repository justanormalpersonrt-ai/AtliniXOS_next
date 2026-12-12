(function initAtlinixWebDataServiceWorker() {
  'use strict';

  const databaseName = 'atlinix-web-data';
  const databaseVersion = 2;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, databaseVersion);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function getFile(path) {
    return openDatabase().then((database) => new Promise((resolve, reject) => {
      const transaction = database.transaction('files', 'readonly');
      const request = transaction.objectStore('files').get(path);
      request.onsuccess = () => {
        database.close();
        resolve(request.result);
      };
      request.onerror = () => {
        database.close();
        reject(request.error);
      };
    }));
  }

  function contentType(path) {
    const extension = path.split('.').pop().toLowerCase();
    return {
      html: 'text/html; charset=utf-8',
      css: 'text/css; charset=utf-8',
      js: 'text/javascript; charset=utf-8',
      json: 'application/json; charset=utf-8',
      svg: 'image/svg+xml',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      ico: 'image/x-icon',
      woff: 'font/woff',
      woff2: 'font/woff2',
      ttf: 'font/ttf'
    }[extension] || 'application/octet-stream';
  }

  self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
  });

  self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin || !url.pathname.startsWith('/web-data/')) return;
    const path = decodeURIComponent(url.pathname.slice('/web-data/'.length));
    if (!path || path === 'sw.js') return;

    event.respondWith((async () => {
      try {
        const record = await getFile(path);
        if (record && record.blob) {
          return new Response(record.blob, {
            headers: {
              'Content-Type': record.blob.type || contentType(path),
              'Cache-Control': 'no-store'
            }
          });
        }
      } catch (error) {
        console.error('Web data lookup failed.', error);
      }
      return fetch(event.request);
    })());
  });
})();
