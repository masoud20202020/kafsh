#!/usr/bin/env node
/**
 * One-command local dev: starts the Express API (port 4000) and Vite (port 3000).
 * Vite proxies /api → 4000, so the browser only ever talks to one origin.
 */
import { spawn } from 'node:child_process';

const children = [];

function run(name, command, args, color) {
  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    env: process.env,
  });
  children.push(child);
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      lines.forEach((line) => target.write(prefix + line + '\n'));
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${prefix}exited with code ${code}`);
    }
  });
  return child;
}

run('api', process.execPath, ['--watch', 'server/index.js'], '36');
run('web', process.execPath, ['node_modules/vite/bin/vite.js', '--port=3000', '--host=0.0.0.0'], '35');

function shutdown() {
  children.forEach((child) => {
    if (!child.killed) child.kill('SIGTERM');
  });
  setTimeout(() => process.exit(0), 200);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
