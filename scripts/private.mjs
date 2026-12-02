import { randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveVaultKey, readVault } from '../server/crypto.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'private');
const destination = join(root, 'server', 'vault.json');
const credentials = join(root, '.portfolio-login.txt');

async function init() {
  const password = randomBytes(18).toString('base64url');
  await writeFile(credentials, 'Login: reviewer\nPassword: ' + password + '\n', { flag: 'wx', mode: 0o600 });
  console.log('Created .portfolio-login.txt');
}

async function secret(salt) {
  const line = (await readFile(credentials, 'utf8')).split('\n').find(value => value.startsWith('Password: '));
  if (!line) throw new Error('Password missing from .portfolio-login.txt');
  return deriveVaultKey(line.slice('Password: '.length).trim(), salt);
}

async function pack() {
  const entries = await readdir(source, { withFileTypes: true });
  const files = {};
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    if (!/^[\w.-]+\.(?:json|js|css|png|webp)$/.test(entry.name)) {
      throw new Error('Unsupported private asset: ' + entry.name);
    }
    const data = await readFile(join(source, entry.name));
    files[entry.name] = data.toString('base64');
  }
  for (const name of ['content.json', 'lab.js', 'lab.css', 'portrait.webp']) {
    if (!files[name]) throw new Error('Missing private file: ' + name);
  }
  const salt = randomBytes(16);
  const key = await crypto.subtle.importKey('raw', await secret(salt), 'AES-GCM', false, ['encrypt']);
  const iv = randomBytes(12);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, Buffer.from(JSON.stringify(files)));
  await writeFile(destination + '.tmp', JSON.stringify({ salt: salt.toString('base64'), iv: iv.toString('base64'), data: Buffer.from(sealed).toString('base64') }) + '\n');
  await rename(destination + '.tmp', destination);
  console.log('Packed ' + Object.keys(files).length + ' private files');
}

async function unpack() {
  const sealed = JSON.parse(await readFile(destination, 'utf8'));
  const files = await readVault(sealed, await secret(Buffer.from(sealed.salt, 'base64')));
  await mkdir(source, { recursive: true });
  if ((await readdir(source)).length) throw new Error('Use an empty private/ directory to unpack');
  for (const [name, data] of Object.entries(files)) {
    if (!/^[\w.-]+$/.test(name)) throw new Error('Invalid private filename');
    await writeFile(join(source, name), Buffer.from(data, 'base64'), { flag: 'wx', mode: 0o600 });
  }
  console.log('Unpacked ' + Object.keys(files).length + ' private files');
}

const commands = { init, pack, unpack };
const command = process.argv[2];
if (!Object.hasOwn(commands, command)) throw new Error('Use init, pack or unpack');
await commands[command]();
