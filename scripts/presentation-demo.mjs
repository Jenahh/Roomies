import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const directory = new URL('../.roomies-demo/', import.meta.url);
const accountFile = new URL('temi.json', directory);
const email = 'temi@gmail.com';

function readAccount() {
  try {
    return JSON.parse(readFileSync(accountFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

export function hasPresentationAccount() {
  return readAccount() !== null;
}

function matches(account, password) {
  return timingSafeEqual(scryptSync(password, account.salt, 64), Buffer.from(account.hash, 'hex'));
}

async function command(action, mood = 'annoyed') {
  if (!['setup', 'reset'].includes(action) || !['happy', 'annoyed', 'stressed'].includes(mood)) {
    throw new Error('Use demo:setup or demo:reset -- [happy|annoyed|stressed].');
  }
  let account = readAccount();
  if (action === 'setup') {
    const input = process.env.ROOMIES_DEMO_PASSWORD ? null : createInterface({ input: process.stdin, output: process.stdout });
    let password;
    try {
      password = process.env.ROOMIES_DEMO_PASSWORD || await input.question('Presentation password: ');
    } finally {
      input?.close();
    }
    if (!password) throw new Error('Enter a presentation password.');
    if (account && matches(account, password)) {
      console.log('Temi is already set up. Use demo:reset to restore the seed.');
      return;
    }
    const salt = randomBytes(16).toString('hex');
    account = { ...account, salt, hash: scryptSync(password, salt, 64).toString('hex') };
  }
  if (!account) throw new Error('Run demo:setup before resetting.');
  mkdirSync(directory, { recursive: true });
  const temporary = new URL(randomUUID() + '.tmp', directory);
  writeFileSync(temporary, JSON.stringify({ ...account, mood, revision: randomUUID() }), { mode: 0o600 });
  renameSync(temporary, accountFile);
  console.log(`Temi is ready (${mood}). Open /login on the presentation server to apply the seed.`);
}

export async function handlePresentationLogin(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json');
  if (request.method !== 'POST') {
    response.writeHead(405).end('{}');
    return;
  }
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 4096) {
        response.writeHead(413).end('{}');
        return;
      }
    }
    const credentials = JSON.parse(body);
    const account = readAccount();
    if (!account || credentials.email !== email || typeof credentials.password !== 'string' || !matches(account, credentials.password)) {
      response.writeHead(401).end('{}');
      return;
    }
    response.end(JSON.stringify({ revision: account.revision, mood: account.mood }));
  } catch {
    response.writeHead(400).end('{}');
  }
}

export function presentationLogin() {
  return {
    name: 'roomies-presentation-login',
    configureServer(server) {
      server.middlewares.use('/api/presentation/login', (request, response) => {
        const localAddress = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress);
        const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(request.headers.host ?? '');
        if (!localAddress || !localHost) {
          response.writeHead(403).end('{}');
          return;
        }
        void handlePresentationLogin(request, response);
      });
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  command(...process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
