import { createInterface } from 'node:readline';
import { hashPassword } from '../backend/accounts.mjs';

const input = createInterface({ input: process.stdin, terminal: false });
for await (const password of input) {
  if (!password || Buffer.byteLength(password) > 128) throw new Error('Provide a nonempty password up to 128 bytes on stdin');
  process.stdout.write(await hashPassword(password));
  input.close();
  break;
}
