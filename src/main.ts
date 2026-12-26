type BootStage = 'engine' | 'scene' | 'ready';
const root = document.querySelector<HTMLDivElement>('#game');

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function renderStartupFailure(error: unknown): void {
  if (!root) return;
  const message = error instanceof Error ? error.message : String(error);
  root.innerHTML = `
    <section class="startup-failure" role="alert">
      <div class="failure-frame">
        <div class="failure-brand">BLACKSITE<span> : ECHO</span></div>
        <div class="failure-code">BOOT SEQUENCE INTERRUPTED // 09</div>
        <h1>FACILITY<br><em>OFFLINE</em></h1>
        <p>The environment could not be initialized. Your progress has not been changed.</p>
        <div class="failure-detail"><span>DIAGNOSTIC MESSAGE</span><code></code></div>
        <button type="button" id="retryBoot">RETRY INITIALIZATION <b>↻</b></button>
        <div class="failure-foot">BLACKSITE-09 // LOCAL DIAGNOSTICS</div>
      </div>
    </section>`;
  const detail = root.querySelector<HTMLElement>('.failure-detail code');
  if (detail) detail.textContent = message.slice(0, 240);
  root.querySelector<HTMLButtonElement>('#retryBoot')?.addEventListener('click', () => location.reload());
}

function setBootStage(stage: BootStage): void {
  document.body.dataset.bootStage = stage;
  const label = document.querySelector<HTMLElement>('.boot-label');
  const title = document.querySelector<HTMLElement>('.boot-title');
  const foot = document.querySelector<HTMLElement>('.boot-foot span:first-child');
  if (!label || !title || !foot) return;
  const copy: Record<BootStage, [string, string, string]> = {
    engine: ['SECURE FACILITY CONNECTION', 'INITIALIZING<br><b>BLACKSITE-09</b>', 'VERIFYING RENDER ENGINE'],
    scene: ['ENVIRONMENT SYSTEMS ONLINE', 'BUILDING<br><b>FACILITY SPACE</b>', 'LOADING ENVIRONMENT'],
    ready: ['CONNECTION ESTABLISHED', 'SYSTEMS<br><b>READY</b>', 'AWAITING CONTRACTOR INPUT']
  };
  const [status, heading, footer] = copy[stage];
  label.textContent = status;
  title.innerHTML = heading;
  foot.textContent = footer;
}

async function boot(): Promise<void> {
  if (!root) throw new Error('Game mount element #game was not found.');
  setBootStage('engine');

  // Dynamic import lets this typed boot controller catch module and WebGL initialization errors.
  await import('./gameplay.js');
  setBootStage('scene');

  // The gameplay module must have created its renderer before we reveal the menu.
  await nextFrame();
  await nextFrame();
  const canvas = root.querySelector('canvas');
  if (!canvas || canvas.width === 0 || canvas.height === 0) {
    throw new Error('The 3D renderer did not produce a valid frame.');
  }

  setBootStage('ready');
  await delay(420);
  const bootPanel = document.querySelector<HTMLElement>('#bootPanel');
  const startPanel = document.querySelector<HTMLElement>('#startPanel');
  if (!bootPanel || !startPanel) throw new Error('The startup interface was not mounted correctly.');

  bootPanel.classList.add('boot-exit');
  await delay(680);
  bootPanel.classList.add('hidden');
  startPanel.classList.remove('hidden');
}

window.addEventListener('error', (event: ErrorEvent) => {
  if (!document.body.classList.contains('game-active') && !document.querySelector('#startPanel:not(.hidden)')) {
    renderStartupFailure(event.error ?? event.message);
  }
});

window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  if (!document.body.classList.contains('game-active') && !document.querySelector('#startPanel:not(.hidden)')) {
    renderStartupFailure(event.reason);
  }
});

void boot().catch(renderStartupFailure);
