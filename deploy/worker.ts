/**
 * 여울세끼 AI 서버를 Cloudflare Workers 에 배포하고, 그 주소로 .ait 를 다시 빌드해요.
 *
 *   npm run deploy:worker
 *   npm run deploy:worker -- --origins "https://a.example,https://b.example"   (허용 Origin 지정)
 *
 * 하는 일
 *   1. Cloudflare 로그인 확인 (안 돼 있으면 브라우저로 로그인)
 *   2. server/worker.ts 를 Workers 에 배포
 *   3. .env 의 GEMINI_API_KEY 를 Workers secret 으로 저장 (코드·앱 번들에는 안 들어가요)
 *   4. 서버 상태 확인 후 주소를 .env.production 의 VITE_AI_API_URL 에 기록
 *   5. npm run build 로 woolsbappick.ait 다시 생성
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
process.chdir(root);

const originsArg = process.argv.indexOf('--origins');
const origins = originsArg >= 0 ? (process.argv[originsArg + 1] ?? '') : '';

const isWin = process.platform === 'win32';

function step(msg: string) {
  console.log(`\n\x1b[36m>> ${msg}\x1b[0m`);
}
function fail(msg: string): never {
  console.error(`\n\x1b[31m[실패] ${msg}\x1b[0m`);
  process.exit(1);
}
/** 실행 결과를 화면에 보여주면서 출력도 돌려줘요. */
function run(cmd: string, args: string[], opts: { input?: string; capture?: boolean } = {}) {
  const r = spawnSync(cmd, args, {
    stdio: [opts.input !== undefined ? 'pipe' : 'inherit', opts.capture ? 'pipe' : 'inherit', 'inherit'],
    input: opts.input,
    encoding: 'utf8',
    shell: isWin,
  });
  if (opts.capture && r.stdout) process.stdout.write(r.stdout);
  return { ok: r.status === 0, out: r.stdout ?? '' };
}
const wrangler = (args: string[], opts?: Parameters<typeof run>[2]) => run('npx', ['wrangler', ...args], opts);

// ---------- 0. 준비 ----------
if (!existsSync('.env')) fail('.env 파일이 없어요.');
const keyLine = readFileSync('.env', 'utf8')
  .split(/\r?\n/)
  .find((l) => /^\s*GEMINI_API_KEY\s*=/.test(l));
const geminiKey = keyLine?.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '') ?? '';
if (!geminiKey) fail('.env 에 GEMINI_API_KEY 값이 없어요.');

// ---------- 1. 로그인 ----------
step('Cloudflare 계정 확인');
const who = run('npx', ['wrangler', 'whoami'], { capture: true });
if (!who.ok || /not authenticated/i.test(who.out)) {
  if (!wrangler(['login']).ok) fail('Cloudflare 로그인에 실패했어요.');
}

// ---------- 2. 배포 ----------
step('Workers 에 AI 서버 배포');
const deployArgs = ['deploy'];
if (origins) deployArgs.push('--var', `ALLOWED_ORIGINS:${origins}`);
const deployed = wrangler(deployArgs, { capture: true });
if (!deployed.ok) {
  fail(
    '배포에 실패했어요. 처음이라면 Cloudflare 대시보드 → Workers & Pages 에서 workers.dev 서브도메인을 먼저 정한 뒤 다시 실행해주세요.',
  );
}
const url = deployed.out.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0];
if (!url) fail('배포 주소(*.workers.dev)를 찾지 못했어요. 위 출력을 확인해주세요.');

// ---------- 3. 키 저장 ----------
step('Gemini 키를 Workers secret 으로 저장');
if (!wrangler(['secret', 'put', 'GEMINI_API_KEY'], { input: geminiKey, capture: true }).ok) {
  fail('secret 저장에 실패했어요.');
}

// ---------- 4. 상태 확인 + 주소 기록 ----------
step(`서버 상태 확인: ${url}/health`);
let healthy = false;
for (let i = 0; i < 10 && !healthy; i++) {
  try {
    const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(10_000) });
    healthy = res.ok && ((await res.json()) as { ok?: boolean }).ok === true;
  } catch {
    /* 새 주소는 DNS 반영에 몇 초 걸릴 수 있어요 */
  }
  if (!healthy) await new Promise((r) => setTimeout(r, 3_000));
}
if (!healthy) fail('서버가 응답하지 않아요. npx wrangler tail 로 로그를 확인해주세요.');
console.log('정상 응답');

step('.env.production 에 AI 서버 주소 기록');
const apiUrl = `${url}/api/recommend`;
writeFileSync('.env.production', `VITE_AI_API_URL=${apiUrl}\n`);
console.log(`VITE_AI_API_URL=${apiUrl}`);

// ---------- 5. .ait 다시 빌드 ----------
step('.ait 다시 빌드');
if (!run('npm', ['run', 'build']).ok) fail('npm run build 에 실패했어요.');

console.log('\n\x1b[32m[완료] 끝났어요\x1b[0m');
console.log(`  AI 서버: ${url}`);
console.log(`  업로드할 파일: ${join(root, 'woolsbappick.ait')}`);
console.log('  서버 로그 보기: npx wrangler tail');
