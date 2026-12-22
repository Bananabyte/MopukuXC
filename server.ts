import 'dotenv/config';
import express, { Request, Response } from 'express';
import dns from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import * as ftp from 'basic-ftp';
import SftpClient from 'ssh2-sftp-client';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/jxl',
]);

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/jxl': 'jxl',
};

const ALLOWED_INPUT_EXTS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
  'heic',
  'heif',
  'jxl',
  'bmp',
  'tif',
  'tiff',
]);

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();

  // Strip IPv6-mapped IPv4 prefix ::ffff:
  const ipv4Candidate = normalized.startsWith('::ffff:')
    ? normalized.slice(7)
    : normalized;

  if (net.isIPv4(ipv4Candidate)) {
    const parts = ipv4Candidate.split('.').map(Number);
    if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
    if (a === 169 && b === 254) return true; // Link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fe80:')) return true; // Link-local
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local
    if (normalized.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

async function validateRemoteHost(rawHost: string): Promise<{ ok: boolean; host?: string; error?: string }> {
  const host = String(rawHost ?? '').trim();
  if (!host || host.length > 253) {
    return { ok: false, error: 'Endereço do servidor inválido.' };
  }
  if (/[\s\/\\@?#]/.test(host)) {
    return { ok: false, error: 'Informe apenas o domínio ou IP do servidor, sem protocolo ou caminho.' };
  }
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.localhost') || lower.endsWith('.local')) {
    return { ok: false, error: 'Conexões para endereços locais não são permitidas pelo servidor web.' };
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      return { ok: false, error: 'Endereços IP internos ou privados não são permitidos.' };
    }
    return { ok: true, host };
  }

  // Basic hostname label validation
  const hostnameRegex = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
  if (!hostnameRegex.test(host)) {
    return { ok: false, error: 'Nome de host inválido.' };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length) {
      return { ok: false, error: 'Não foi possível resolver o endereço do servidor.' };
    }
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) {
        return { ok: false, error: 'O host informado aponta para uma rede privada ou interna.' };
      }
    }
    return { ok: true, host };
  } catch {
    return { ok: false, error: 'Falha ao resolver DNS do servidor remoto.' };
  }
}

function sanitizeRemoteDir(rawDir: unknown): string {
  const input = String(rawDir ?? '/').trim().replace(/\\/g, '/');
  if (!input || input === '/') return '/';
  if (input.includes('\0') || input.includes('\r') || input.includes('\n')) {
    throw new Error('Diretório remoto inválido.');
  }
  const segments = input
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== '.');
  if (segments.some((s) => s === '..')) {
    throw new Error('O caminho remoto não pode conter "..".');
  }
  return '/' + segments.join('/');
}

function sanitizeFilename(rawName: unknown): string {
  const base = path.posix.basename(String(rawName ?? 'imagem.webp').replace(/\\/g, '/'));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error('Nome de arquivo inválido.');
  }
  return cleaned.slice(0, 140);
}

function parsePort(rawPort: unknown, protocol: string): number {
  const fallback = protocol === 'sftp' ? 22 : 21;
  if (rawPort === undefined || rawPort === null || rawPort === '') return fallback;
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Porta inválida (use um valor entre 1 e 65535).');
  }
  return port;
}

const app = express();
app.use(express.json({ limit: '25mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Safe ImageMagick decode endpoint (for HEIC, HEIF, AVIF, JXL, etc. -> transparent PNG)
app.post('/api/image/decode', async (req: Request, res: Response) => {
  const { imageBase64, filename } = req.body ?? {};
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'Dados da imagem ausentes para decodificação.' });
    return;
  }

  const rawExt = path.posix
    .extname(String(filename ?? 'input.bin'))
    .replace(/^\./, '')
    .toLowerCase();
  const safeExt = ALLOWED_INPUT_EXTS.has(rawExt) ? rawExt : 'png';

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const inputBuffer = Buffer.from(cleanBase64, 'base64');
  if (!inputBuffer.length || inputBuffer.length > 20 * 1024 * 1024) {
    res.status(400).json({ error: 'Arquivo inválido ou maior que 20 MB.' });
    return;
  }

  let tmpDir = '';
  try {
    tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'mopuku-dec-'));
    const token = crypto.randomUUID();
    const inPath = path.join(tmpDir, `${token}.${safeExt}`);
    const outPath = path.join(tmpDir, `${token}.png`);

    await fs.promises.writeFile(inPath, inputBuffer);
    await execFileAsync('convert', [`${inPath}[0]`, '-auto-orient', `PNG32:${outPath}`], {
      timeout: 25000,
    });

    const outBuffer = await fs.promises.readFile(outPath);
    res.json({
      mimeType: 'image/png',
      dataUrl: `data:image/png;base64,${outBuffer.toString('base64')}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (safeExt === 'jxl') {
      res.status(422).json({
        error:
          'Este servidor Linux não possui o codec libjxl instalado para decodificar .jxl. Converta no seu Ubuntu/Debian usando o script na aba Linux CLI.',
      });
      return;
    }
    console.error('[image/decode] error:', msg);
    res.status(422).json({
      error: `Não foi possível decodificar o arquivo .${safeExt} neste ambiente.`,
    });
  } finally {
    if (tmpDir) {
      await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

// Safe ImageMagick encode endpoint (PNG RGBA -> GIF, AVIF, HEIC, JXL, WebP, PNG, JPEG)
app.post('/api/image/encode', async (req: Request, res: Response) => {
  const { imageBase64, targetMime, quality, transparent } = req.body ?? {};
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'Dados da imagem ausentes para conversão.' });
    return;
  }

  const mime = String(targetMime ?? 'image/png').toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    res.status(400).json({ error: 'Formato de saída não suportado.' });
    return;
  }

  const targetExt = EXT_BY_MIME[mime] ?? 'png';
  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const inputBuffer = Buffer.from(cleanBase64, 'base64');
  if (!inputBuffer.length || inputBuffer.length > 20 * 1024 * 1024) {
    res.status(400).json({ error: 'Arquivo inválido ou maior que 20 MB.' });
    return;
  }

  const qVal = Math.max(15, Math.min(100, Math.round((Number(quality) || 0.86) * 100)));
  const keepAlpha = Boolean(transparent) && (mime === 'image/png' || mime === 'image/gif');

  let tmpDir = '';
  try {
    tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'mopuku-enc-'));
    const token = crypto.randomUUID();
    const inPath = path.join(tmpDir, `${token}.png`);
    const outPath = path.join(tmpDir, `${token}.${targetExt}`);

    await fs.promises.writeFile(inPath, inputBuffer);

    const args: string[] = [inPath];
    if (mime === 'image/gif') {
      if (keepAlpha) {
        args.push('-alpha', 'on', '-dispose', 'background');
      } else {
        args.push('-background', '#171a1e', '-alpha', 'remove', '-alpha', 'off');
      }
      args.push('-coalesce', `GIF:${outPath}`);
    } else if (mime === 'image/png') {
      if (keepAlpha) {
        args.push(`PNG32:${outPath}`);
      } else {
        args.push('-alpha', 'remove', '-alpha', 'off', `PNG24:${outPath}`);
      }
    } else if (mime === 'image/jpeg') {
      args.push('-background', '#171a1e', '-alpha', 'remove', '-alpha', 'off', '-quality', String(qVal), outPath);
    } else if (mime === 'image/avif') {
      args.push('-quality', String(qVal), `AVIF:${outPath}`);
    } else if (mime === 'image/heic' || mime === 'image/heif') {
      args.push('-quality', String(qVal), `HEIC:${outPath}`);
    } else if (mime === 'image/webp') {
      args.push('-quality', String(qVal), `WEBP:${outPath}`);
    } else if (mime === 'image/jxl') {
      args.push('-quality', String(qVal), `JXL:${outPath}`);
    } else {
      args.push('-quality', String(qVal), outPath);
    }

    await execFileAsync('convert', args, { timeout: 30000 });
    const outBuffer = await fs.promises.readFile(outPath);

    res.json({
      mimeType: mime,
      dataBase64: outBuffer.toString('base64'),
      bytes: outBuffer.length,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (mime === 'image/jxl') {
      res.status(422).json({
        error:
          'Este servidor Linux não possui o codec libjxl instalado para exportar .jxl. Use o script gerado na aba Linux CLI (Ubuntu/Debian com libjxl-tools) ou escolha AVIF/HEIC/WebP.',
      });
      return;
    }
    console.error('[image/encode] error:', msg);
    res.status(500).json({ error: `Falha ao codificar imagem em ${targetExt.toUpperCase()}.` });
  } finally {
    if (tmpDir) {
      await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

// AI Framing & Background Palette Analysis using gemini-helium (free-tier compatible)
app.post('/api/ai/analyze-background', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, targetAspect } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Imagem ausente para análise.' });
      return;
    }
    const safeMime =
      typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)
        ? mimeType
        : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    const aiClient = getAiClient();
    if (!aiClient) {
      res.status(503).json({
        error: 'Chave de IA não configurada no servidor.',
      });
      return;
    }

    const ratioLabel =
      typeof targetAspect === 'string' ? targetAspect : 'original';

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text:
            `Analise esta imagem para reenquadramento automático no formato ${ratioLabel}. ` +
            'Identifique o ponto focal principal (coordenadas normalizadas anchorX e anchorY de 0.0 a 1.0, onde 0.5 é o centro), ' +
            'sugira duas cores hexadecimais harmônicas para preenchimento de fundo ambiente contínuo nas bordas (bgColorStart e bgColorEnd), ' +
            'um ângulo CSS de gradiente (gradientAngle entre 0 e 360), um nível de desfoque recomendado caso o usuário use modo desfoque (blurRadius entre 12 e 60), ' +
            'e um resumo curto em português (máximo 14 palavras) explicando o ajuste.',
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            anchorX: { type: 'number', description: 'Posição horizontal do assunto principal entre 0 e 1' },
            anchorY: { type: 'number', description: 'Posição vertical do assunto principal entre 0 e 1' },
            bgColorStart: { type: 'string', description: 'Cor hexadecimal inicial do fundo (#RRGGBB)' },
            bgColorEnd: { type: 'string', description: 'Cor hexadecimal final do fundo (#RRGGBB)' },
            gradientAngle: { type: 'number', description: 'Ângulo do gradiente em graus (0-360)' },
            blurRadius: { type: 'number', description: 'Intensidade sugerida de desfoque (12-60)' },
            note: { type: 'string', description: 'Explicação curta em português' },
          },
          required: ['anchorX', 'anchorY', 'bgColorStart', 'bgColorEnd', 'gradientAngle', 'blurRadius', 'note'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'A análise não retornou dados.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    const hexRegex = /^#[0-9a-fA-F]{6}$/;

    res.json({
      anchorX: Math.min(1, Math.max(0, Number(parsed.anchorX) || 0.5)),
      anchorY: Math.min(1, Math.max(0, Number(parsed.anchorY) || 0.5)),
      bgColorStart: hexRegex.test(parsed.bgColorStart) ? parsed.bgColorStart : '#1e2430',
      bgColorEnd: hexRegex.test(parsed.bgColorEnd) ? parsed.bgColorEnd : '#11151d',
      gradientAngle: Math.min(360, Math.max(0, Math.round(Number(parsed.gradientAngle) || 135))),
      blurRadius: Math.min(60, Math.max(12, Math.round(Number(parsed.blurRadius) || 32))),
      note: String(parsed.note ?? 'Enquadramento ajustado ao assunto principal.').slice(0, 140),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno ao analisar imagem.';
    console.error('[AI analyze-background] error:', message);
    res.status(500).json({ error: 'Não foi possível concluir a análise com IA neste momento.' });
  }
});

// Test FTP / FTPS / SFTP connection
app.post('/api/remote/test', async (req: Request, res: Response) => {
  const { protocol, host: rawHost, port: rawPort, username, password, remoteDir: rawDir } = req.body ?? {};
  const proto = String(protocol ?? 'sftp').toLowerCase();
  if (proto !== 'sftp' && proto !== 'ftp' && proto !== 'ftps') {
    res.status(400).json({ error: 'Protocolo não suportado. Use FTP, FTPS ou SFTP.' });
    return;
  }

  const hostCheck = await validateRemoteHost(rawHost);
  if (!hostCheck.ok || !hostCheck.host) {
    res.status(400).json({ error: hostCheck.error });
    return;
  }

  let port: number;
  let remoteDir: string;
  try {
    port = parsePort(rawPort, proto);
    remoteDir = sanitizeRemoteDir(rawDir);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Parâmetros inválidos.' });
    return;
  }

  const user = String(username ?? '').trim();
  const pass = String(password ?? '');
  if (!user) {
    res.status(400).json({ error: 'Informe o usuário para conexão.' });
    return;
  }

  if (proto === 'sftp') {
    const sftp = new SftpClient();
    try {
      await sftp.connect({
        host: hostCheck.host,
        port,
        username: user,
        password: pass,
        readyTimeout: 10000,
      });
      const exists = await sftp.exists(remoteDir);
      res.json({
        ok: true,
        message: exists
          ? `Conexão SFTP válida e diretório "${remoteDir}" acessível.`
          : `Conexão SFTP válida. O diretório "${remoteDir}" será criado no envio.`,
      });
    } catch {
      res.status(502).json({ error: 'Falha ao conectar via SFTP. Verifique host, porta e credenciais.' });
    } finally {
      await sftp.end().catch(() => {});
    }
    return;
  }

  const client = new ftp.Client(10000);
  try {
    await client.access({
      host: hostCheck.host,
      port,
      user,
      password: pass,
      secure: proto === 'ftps',
    });
    await client.ensureDir(remoteDir);
    res.json({
      ok: true,
      message: `Conexão ${proto.toUpperCase()} válida e diretório "${remoteDir}" pronto.`,
    });
  } catch {
    res.status(502).json({ error: `Falha ao conectar via ${proto.toUpperCase()}. Verifique host, porta e credenciais.` });
  } finally {
    client.close();
  }
});

// Upload a processed image file via FTP / FTPS / SFTP
app.post('/api/remote/upload', async (req: Request, res: Response) => {
  const {
    protocol,
    host: rawHost,
    port: rawPort,
    username,
    password,
    remoteDir: rawDir,
    filename: rawFilename,
    imageBase64,
    mimeType,
  } = req.body ?? {};

  const proto = String(protocol ?? 'sftp').toLowerCase();
  if (proto !== 'sftp' && proto !== 'ftp' && proto !== 'ftps') {
    res.status(400).json({ error: 'Protocolo não suportado.' });
    return;
  }

  const hostCheck = await validateRemoteHost(rawHost);
  if (!hostCheck.ok || !hostCheck.host) {
    res.status(400).json({ error: hostCheck.error });
    return;
  }

  if (
    typeof mimeType === 'string' &&
    mimeType !== 'image/svg+xml' &&
    !ALLOWED_IMAGE_MIMES.has(mimeType)
  ) {
    res.status(400).json({ error: 'Formato de imagem não suportado para envio.' });
    return;
  }

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'Dados da imagem ausentes.' });
    return;
  }

  let port: number;
  let remoteDir: string;
  let filename: string;
  try {
    port = parsePort(rawPort, proto);
    remoteDir = sanitizeRemoteDir(rawDir);
    filename = sanitizeFilename(rawFilename);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Parâmetros inválidos.' });
    return;
  }

  const user = String(username ?? '').trim();
  const pass = String(password ?? '');
  if (!user) {
    res.status(400).json({ error: 'Usuário remoto obrigatório.' });
    return;
  }

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const fileBuffer = Buffer.from(cleanBase64, 'base64');
  if (!fileBuffer.length || fileBuffer.length > 20 * 1024 * 1024) {
    res.status(400).json({ error: 'Tamanho de arquivo inválido (máx. 20 MB por imagem).' });
    return;
  }

  const remotePath = path.posix.join(remoteDir, filename);

  if (proto === 'sftp') {
    const sftp = new SftpClient();
    try {
      await sftp.connect({
        host: hostCheck.host,
        port,
        username: user,
        password: pass,
        readyTimeout: 12000,
      });
      const exists = await sftp.exists(remoteDir);
      if (!exists) {
        await sftp.mkdir(remoteDir, true);
      }
      await sftp.put(fileBuffer, remotePath);
      res.json({ ok: true, remotePath, bytes: fileBuffer.length });
    } catch {
      res.status(502).json({ error: 'Erro ao enviar arquivo via SFTP.' });
    } finally {
      await sftp.end().catch(() => {});
    }
    return;
  }

  const client = new ftp.Client(12000);
  try {
    await client.access({
      host: hostCheck.host,
      port,
      user,
      password: pass,
      secure: proto === 'ftps',
    });
    await client.ensureDir(remoteDir);
    await client.uploadFrom(Readable.from(fileBuffer), filename);
    res.json({ ok: true, remotePath, bytes: fileBuffer.length });
  } catch {
    res.status(502).json({ error: `Erro ao enviar arquivo via ${proto.toUpperCase()}.` });
  } finally {
    client.close();
  }
});

async function startServer() {
  const httpServer = http.createServer(app);
  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (viteServer) {
      await viteServer.close().catch(() => {});
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.once('SIGINT', () => {
    void shutdown();
  });
  process.once('SIGTERM', () => {
    void shutdown();
  });

  httpServer.on('error', async (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use on ${HOST}. Stop the existing server process or set PORT to another value.`
      );
    } else {
      console.error('Server error:', err);
    }
    if (viteServer) {
      await viteServer.close().catch(() => {});
    }
    process.exit(1);
  });

  httpServer.listen(PORT, HOST, () => {
    console.log(`MopukuXC server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
