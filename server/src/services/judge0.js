// Runs code in a remote sandbox using Judge0 or OnlineCompiler's compatible API.
// Student code NEVER runs directly on our server.

const LANGUAGE_IDS = {
  c: 50, // C (GCC 9.2.0)
  cpp: 54, // C++ (GCC 9.2.0)
  java: 62, // Java (OpenJDK 13) – class must be named Main
  python: 71, // Python 3.8
  javascript: 63, // Node.js 12
};

export function isRunnerConfigured() {
  const url = process.env.JUDGE0_URL || '';
  const requiresKey = url.includes('rapidapi.com') || url.includes('onlinecompiler.io');
  return Boolean(url) && (Boolean(process.env.JUDGE0_KEY) || !requiresKey);
}

const b64 = (s) => Buffer.from(s ?? '', 'utf8').toString('base64');
const unb64 = (s) => (s ? Buffer.from(s, 'base64').toString('utf8') : '');

export async function runCode({ language, code, stdin }) {
  const languageId = LANGUAGE_IDS[language];
  if (!languageId) throw Object.assign(new Error('Unsupported language'), { status: 400, expose: true });

  const base = process.env.JUDGE0_URL.replace(/\/$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_KEY) {
    if (new URL(base).hostname === 'api.onlinecompiler.io') {
      headers['X-Auth-Token'] = process.env.JUDGE0_KEY;
    } else {
      headers['X-RapidAPI-Key'] = process.env.JUDGE0_KEY;
      headers['X-RapidAPI-Host'] = new URL(base).host;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetch(`${base}/submissions?base64_encoded=true&wait=true`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        language_id: languageId,
        source_code: b64(code),
        stdin: b64(stdin),
        cpu_time_limit: 5,
        wall_time_limit: 10,
        memory_limit: 128000,
      }),
    });
  } catch (err) {
    throw Object.assign(new Error('Code runner is not reachable right now'), { status: 502, expose: true, cause: err });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    console.error('Code runner error', response.status);
    throw Object.assign(new Error(`Code runner error (${response.status})`), { status: 502, expose: true });
  }

  const data = await response.json();
  return {
    statusId: data.status?.id, // 3 = Accepted (ran fine)
    status: data.status?.description || 'Unknown',
    stdout: unb64(data.stdout),
    stderr: unb64(data.stderr),
    compileOutput: unb64(data.compile_output),
    timeSec: data.time ? Number(data.time) : null,
    memoryKb: data.memory ?? null,
  };
}
