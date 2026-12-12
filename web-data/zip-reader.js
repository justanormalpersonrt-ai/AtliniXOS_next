(function initAtlinixZipReader() {
  'use strict';

  const LOCAL_HEADER_SIGNATURE = 0x04034b50;
  const CENTRAL_HEADER_SIGNATURE = 0x02014b50;
  const END_SIGNATURE = 0x06054b50;
  const decoder = new TextDecoder('utf-8');

  function readUint16(view, offset) {
    return view.getUint16(offset, true);
  }

  function readUint32(view, offset) {
    return view.getUint32(offset, true);
  }

  function findEndRecord(buffer) {
    const view = new DataView(buffer);
    const minimumOffset = Math.max(0, buffer.byteLength - 65557);
    for (let offset = buffer.byteLength - 22; offset >= minimumOffset; offset -= 1) {
      if (readUint32(view, offset) === END_SIGNATURE) return offset;
    }
    throw new Error('ZIP end record was not found.');
  }

  function normalizePath(path) {
    const segments = path.replace(/\\/g, '/').split('/');
    const normalized = [];
    for (const segment of segments) {
      if (!segment || segment === '.') continue;
      if (segment === '..') throw new Error('ZIP contains an unsafe path.');
      normalized.push(segment);
    }
    return normalized.join('/');
  }

  async function readEntry(buffer, entry, onProgress) {
    const view = new DataView(buffer);
    if (readUint32(view, entry.localOffset) !== LOCAL_HEADER_SIGNATURE) {
      throw new Error(`ZIP local header is invalid for ${entry.path}.`);
    }

    const nameLength = readUint16(view, entry.localOffset + 26);
    const extraLength = readUint16(view, entry.localOffset + 28);
    const dataOffset = entry.localOffset + 30 + nameLength + extraLength;
    const compressed = buffer.slice(dataOffset, dataOffset + entry.compressedSize);
    let blob;

    if (entry.compression === 0) {
      blob = new Blob([compressed]);
    } else if (entry.compression === 8) {
      if (!('DecompressionStream' in window)) {
        throw new Error('This browser cannot decompress ZIP updates.');
      }
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      blob = await new Response(stream).blob();
    } else {
      throw new Error(`ZIP compression method ${entry.compression} is unsupported.`);
    }

    if (blob.size !== entry.uncompressedSize) {
      throw new Error(`ZIP entry size is invalid for ${entry.path}.`);
    }
    onProgress(entry.path);
    return { path: entry.path, blob, directory: entry.directory };
  }

  async function read(file, onProgress = () => {}) {
    if (!file || !file.name.toLowerCase().endsWith('.zip')) {
      throw new Error('Select a ZIP update package.');
    }

    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    const endOffset = findEndRecord(buffer);
    const entryCount = readUint16(view, endOffset + 10);
    const centralDirectoryOffset = readUint32(view, endOffset + 16);
    const centralDirectorySize = readUint32(view, endOffset + 12);

    if (entryCount === 0xffff || centralDirectoryOffset === 0xffffffff || centralDirectorySize === 0xffffffff) {
      throw new Error('ZIP64 packages are not supported.');
    }

    const entries = [];
    let offset = centralDirectoryOffset;
    const centralDirectoryEnd = centralDirectoryOffset + centralDirectorySize;
    for (let index = 0; index < entryCount; index += 1) {
      if (offset + 46 > centralDirectoryEnd || readUint32(view, offset) !== CENTRAL_HEADER_SIGNATURE) {
        throw new Error('ZIP central directory is invalid.');
      }

      const compression = readUint16(view, offset + 10);
      const compressedSize = readUint32(view, offset + 20);
      const uncompressedSize = readUint32(view, offset + 24);
      const nameLength = readUint16(view, offset + 28);
      const extraLength = readUint16(view, offset + 30);
      const commentLength = readUint16(view, offset + 32);
      const localOffset = readUint32(view, offset + 42);
      const nameBytes = new Uint8Array(buffer, offset + 46, nameLength);
      const rawPath = decoder.decode(nameBytes);
      const path = normalizePath(rawPath);
      const directory = rawPath.endsWith('/') || rawPath.endsWith('\\');

      if (path) {
        entries.push({ path, compression, compressedSize, uncompressedSize, localOffset, directory });
      }
      offset += 46 + nameLength + extraLength + commentLength;
    }

    if (offset !== centralDirectoryEnd) {
      throw new Error('ZIP central directory length is invalid.');
    }

    const output = [];
    for (let index = 0; index < entries.length; index += 1) {
      output.push(await readEntry(buffer, entries[index], onProgress));
    }
    return output;
  }

  window.AtlinixZip = { read };
})();
