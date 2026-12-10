import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SLUGS = [
  'lebrazi',
  'tanane',
  'serghat',
  'rahim',
  'bennani',
  'adlouni',
  'bouqdayr',
  'mohtadi',
  'bouzoubaa',
  'kettani',
];

const DRIVE_FILE_ID = '1lzG-cdAlqwouwNsOqXHJFduUS8Juh9Ut';
const DOWNLOAD_URL = `https://drive.usercontent.google.com/download?id=${DRIVE_FILE_ID}&export=download&confirm=t`;

const BENNANI_OVERRIDE_ID = '1ePkcUVF7Xcp6LoEET787SMIyE4JKv2In';
const BENNANI_OVERRIDE_URL = `https://drive.usercontent.google.com/download?id=${BENNANI_OVERRIDE_ID}&export=download&confirm=t`;
const BENNANI_EXPECTED_SIZES = { full: 131329, bw: 62190 };

const FSBM_BG_FILE_ID = '1Bwwf5NEpRgHUqTtPSckSOXnzTY6pPRts';
const FSBM_BG_URL = `https://drive.usercontent.google.com/download?id=${FSBM_BG_FILE_ID}&export=download&confirm=t`;
const FSBM_BG_EXPECTED_SIZE = 342870;
const FSBM_BG_PATH = path.join(process.cwd(), 'public', 'images', 'fsbm-desktop-bg.webp');

const BASE_DIR = path.join(process.cwd(), 'public', 'professors');

function getMissingFiles() {
  const missing = [];
  for (const variant of ['full', 'bw']) {
    for (const slug of SLUGS) {
      const target = path.join(BASE_DIR, variant, `${slug}.jpg`);
      if (!fs.existsSync(target) || fs.statSync(target).size < 1000) {
        missing.push(`${variant}/${slug}.jpg`);
      }
    }
  }
  return missing;
}

function isBennaniUpToDate() {
  const fullPath = path.join(BASE_DIR, 'full', 'bennani.jpg');
  const bwPath = path.join(BASE_DIR, 'bw', 'bennani.jpg');
  return (
    fs.existsSync(fullPath) &&
    fs.statSync(fullPath).size === BENNANI_EXPECTED_SIZES.full &&
    fs.existsSync(bwPath) &&
    fs.statSync(bwPath).size === BENNANI_EXPECTED_SIZES.bw
  );
}

function isFsbmBgUpToDate() {
  return fs.existsSync(FSBM_BG_PATH) && fs.statSync(FSBM_BG_PATH).size === FSBM_BG_EXPECTED_SIZE;
}

async function downloadBuffer(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    throw new Error(`Download failed with HTTP ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

function extractPortraitsFromZip(buf, allowedSlugs = new Set(SLUGS)) {
  if (buf.length < 22 || buf.readUInt32LE(0) !== 0x04034b50) {
    const preview = buf.subarray(0, 200).toString('utf8').replace(/\s+/g, ' ');
    throw new Error(`Downloaded file is not a valid ZIP archive. Preview: ${preview}`);
  }

  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Could not locate ZIP End of Central Directory record.');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  fs.mkdirSync(path.join(BASE_DIR, 'full'), { recursive: true });
  fs.mkdirSync(path.join(BASE_DIR, 'bw'), { recursive: true });

  let extracted = 0;
  let offset = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error(`Invalid ZIP central directory signature at offset ${offset}`);
    }
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeaderOffset = buf.readUInt32LE(offset + 42);
    const entryName = buf.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    offset += 46 + nameLen + extraLen + commentLen;

    if (entryName.includes('__MACOSX/') || path.basename(entryName).startsWith('._')) {
      continue;
    }

    const match = entryName.match(/(?:^|\/)(full|bw)\/([a-z0-9_-]+)\.jpg$/i);
    if (!match) continue;

    const variant = match[1].toLowerCase();
    const slug = match[2].toLowerCase();
    if (!allowedSlugs.has(slug)) continue;

    if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Invalid local file header for ${entryName}`);
    }
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = buf.subarray(dataStart, dataStart + compSize);

    let fileData;
    if (method === 0) {
      fileData = rawData;
    } else if (method === 8) {
      fileData = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for ${entryName}`);
    }

    const outPath = path.join(BASE_DIR, variant, `${slug}.jpg`);
    fs.writeFileSync(outPath, fileData);
    extracted++;
  }

  return extracted;
}

async function main() {
  const initialMissing = getMissingFiles();
  if (initialMissing.length > 0) {
    console.log(`[fetch-professor-portraits] Fetching ${initialMissing.length} missing portraits...`);
    const baseBuf = await downloadBuffer(DOWNLOAD_URL);
    const extracted = extractPortraitsFromZip(baseBuf);
    console.log(`[fetch-professor-portraits] Base pack extracted: ${extracted} files.`);
  }

  if (!isBennaniUpToDate()) {
    console.log('[fetch-professor-portraits] Applying updated Bennani portraits (full + bw)...');
    const overrideBuf = await downloadBuffer(BENNANI_OVERRIDE_URL);
    const updated = extractPortraitsFromZip(overrideBuf, new Set(['bennani']));
    if (!isBennaniUpToDate()) {
      throw new Error(`Bennani override verification failed (extracted ${updated} files).`);
    }
    console.log(
      `[fetch-professor-portraits] Bennani override verified: full=${BENNANI_EXPECTED_SIZES.full}B, bw=${BENNANI_EXPECTED_SIZES.bw}B.`
    );
  }

  if (!isFsbmBgUpToDate()) {
    console.log('[fetch-professor-portraits] Fetching optimized FSBM desktop WebP background...');
    const bgBuf = await downloadBuffer(FSBM_BG_URL);
    if (bgBuf.length < 12 || bgBuf.subarray(0, 4).toString('ascii') !== 'RIFF' || bgBuf.subarray(8, 12).toString('ascii') !== 'WEBP') {
      throw new Error('Downloaded FSBM desktop background is not a valid WebP image.');
    }
    fs.mkdirSync(path.dirname(FSBM_BG_PATH), { recursive: true });
    fs.writeFileSync(FSBM_BG_PATH, bgBuf);
    if (!isFsbmBgUpToDate()) {
      throw new Error(`FSBM desktop background size mismatch: got ${bgBuf.length}B, expected ${FSBM_BG_EXPECTED_SIZE}B.`);
    }
    console.log(`[fetch-professor-portraits] FSBM desktop background verified: ${bgBuf.length}B (WebP).`);
  }

  const stillMissing = getMissingFiles();
  if (stillMissing.length > 0) {
    throw new Error(`Missing portraits after extraction (${stillMissing.length}): ${stillMissing.join(', ')}`);
  }

  console.log('[fetch-professor-portraits] Ready: 20/20 portraits + FSBM desktop background verified.');
}

main().catch((err) => {
  console.error('[fetch-professor-portraits] Error:', err);
  process.exit(1);
});
