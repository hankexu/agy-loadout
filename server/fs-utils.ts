import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function expandHome(inputPath: string, homeDir = os.homedir()): string {
  if (inputPath === '~') return homeDir;
  if (inputPath.startsWith('~/') || inputPath.startsWith('~\\')) {
    return path.join(homeDir, inputPath.slice(2));
  }
  return inputPath;
}

export function normalizeSafeName(raw: string): string {
  const name = raw.trim();
  if (!name) {
    throw new Error('Name cannot be empty.');
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(name) || name === '.' || name === '..' || name.includes('..')) {
    throw new Error(
      `Invalid name "${name}". Use only letters, numbers, dots, underscores, and hyphens.`,
    );
  }
  return name;
}

export function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function atomicWriteFile(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  ensureDir(dir);
  const tmpPath = path.join(
    dir,
    `.${path.basename(filePath)}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}`,
  );
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function atomicWriteJson(filePath: string, value: unknown): void {
  atomicWriteFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').trim();
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function backupFileOnce(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null;
  const backupPath = `${filePath}.agy-loadout.bak`;
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
  }
  return backupPath;
}

export function moveDirSafe(src: string, dest: string): void {
  if (!fs.existsSync(src)) {
    throw new Error(`Source directory does not exist: ${src}`);
  }
  if (fs.existsSync(dest)) {
    throw new Error(`Destination directory already exists: ${dest}`);
  }
  ensureDir(path.dirname(dest));
  try {
    fs.renameSync(src, dest);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EXDEV') {
      fs.cpSync(src, dest, { recursive: true });
      fs.rmSync(src, { recursive: true, force: true });
    } else {
      throw err;
    }
  }
}

const SENSITIVE_KEY_RE =
  /token|secret|key|pass|auth|cookie|credential|bearer|private|signature|jwt/i;
const SENSITIVE_VALUE_RE = /^(bearer\s+|basic\s+|sk-|ghp_|gho_|AIza|xox[baprs]-)/i;

export function isSensitiveField(key: string, value: string): boolean {
  return SENSITIVE_KEY_RE.test(key) || SENSITIVE_VALUE_RE.test(value.trim());
}

export function maskSecretValue(key: string, value: string): { maskedValue: string; sensitive: boolean } {
  const sensitive = isSensitiveField(key, value);
  if (!sensitive) {
    return { maskedValue: value, sensitive: false };
  }
  const trimmed = value.trim();
  if (trimmed.length <= 8) {
    return { maskedValue: '••••••••', sensitive: true };
  }
  return {
    maskedValue: `${trimmed.slice(0, 3)}••••••${trimmed.slice(-2)}`,
    sensitive: true,
  };
}

export function parseSkillFrontmatter(skillMdPath: string, fallbackName: string): {
  title: string;
  description: string;
} {
  try {
    const text = fs.readFileSync(skillMdPath, 'utf8');
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) {
      return { title: fallbackName, description: '' };
    }
    const frontmatter = match[1];
    const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
    const title = nameMatch ? unquoteYaml(nameMatch[1]) : fallbackName;

    let description = '';
    const descLineMatch = frontmatter.match(/^description:\s*(.*)$/m);
    if (descLineMatch) {
      const val = descLineMatch[1].trim();
      if (val === '>' || val === '|-' || val === '|' || val === '>-') {
        const lines = frontmatter.split(/\r?\n/);
        const startIdx = lines.findIndex((l) => /^description:\s*/.test(l));
        const collected: string[] = [];
        for (let i = startIdx + 1; i < lines.length; i++) {
          if (/^\s+/.test(lines[i])) {
            collected.push(lines[i].trim());
          } else {
            break;
          }
        }
        description = collected.join(' ').trim();
      } else {
        description = unquoteYaml(val);
      }
    }
    return { title: title || fallbackName, description };
  } catch {
    return { title: fallbackName, description: '' };
  }
}

function unquoteYaml(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}
