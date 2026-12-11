require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getPool } = require('../src/db');

const dir = path.join(__dirname, '..', '..', 'sql');
const only = (process.argv.find((arg) => arg.startsWith('--only=')) || '')
  .slice(7)
  .split(',')
  .filter(Boolean);
const files = fs.readdirSync(dir)
  .filter((file) => /^\d+_.*\.sql$/.test(file))
  .filter((file) => !only.length || only.some((prefix) => file.startsWith(prefix)))
  .sort();

function batchesOf(text) {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    .replace(/^\s*IF\s+DB_ID\([^)]*\)\s+IS\s+NULL\s+CREATE\s+DATABASE[^\n]*$/gim, '')
    .replace(/^\s*USE\s+\[?\w+\]?\s*;?\s*$/gim, '');
  return clean.split(/^\s*GO\s*(?:--.*)?$/gim).map((batch) => batch.trim()).filter(Boolean);
}

(async () => {
  const pool = await getPool();
  console.log(`Connected to ${process.env.DB_SERVER}/${process.env.DB_NAME || 'VDU'}. Running ${files.length} files.`);
  for (const file of files) {
    const batches = batchesOf(fs.readFileSync(path.join(dir, file), 'utf8'));
    process.stdout.write(`- ${file} (${batches.length} batches) ... `);
    for (const [index, batch] of batches.entries()) {
      try {
        await pool.request().batch(batch);
      } catch (error) {
        console.error(`\nFailed at ${file}, batch ${index + 1}/${batches.length}: ${error.message}\n--- failing SQL ---\n${batch.slice(0, 400)}`);
        process.exit(1);
      }
    }
    console.log('done');
  }
  await pool.close();
  console.log('Database setup complete. Next: npm run seed-users');
})().catch((error) => {
  console.error('Could not connect to database:', error.message);
  process.exit(1);
});
