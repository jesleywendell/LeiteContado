import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app';
import { createCommunity } from './community';
import { loadConfig } from './config';
import { openDatabase } from './db';

const config = loadConfig();
if (config.dbPath !== ':memory:') mkdirSync(dirname(config.dbPath), { recursive: true });
const db = openDatabase(config.dbPath);

const [command, name] = process.argv.slice(2);
if (command === 'create-community') {
  if (!name) {
    console.error('Uso: create-community "Nome da comunidade"');
    process.exit(1);
  }
  const { code } = createCommunity(db, name, Date.now());
  console.log(`Comunidade "${name}" criada. Código para os produtores: ${code}`);
  db.close();
} else {
  const app = createApp({ config, db });
  app.server.listen(config.port, () => {
    console.log(JSON.stringify({ level: 'info', message: 'servidor no ar', port: config.port, demoMode: config.demoMode }));
  });
  const stop = () => void app.close().then(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
