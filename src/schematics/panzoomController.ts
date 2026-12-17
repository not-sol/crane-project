import Panzoom, { type PanzoomObject } from '@panzoom/panzoom';

interface ManagedPanzoom {
  instance: PanzoomObject;
  stage: HTMLElement;
  readout: HTMLElement;
}

const managedStages: ManagedPanzoom[] = [];

function createToolbar(
  instance: PanzoomObject,
  readout: HTMLElement
): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'pz-toolbar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Schematic zoom and pan controls');

  const btnOut = document.createElement('button');
  btnOut.type = 'button';
  btnOut.className = 'pz-btn';
  btnOut.title = 'Zoom out';
  btnOut.setAttribute('aria-label', 'Zoom out schematic');
  btnOut.textContent = '−';

  const btnIn = document.createElement('button');
  btnIn.type = 'button';
  btnIn.className = 'pz-btn';
  btnIn.title = 'Zoom in';
  btnIn.setAttribute('aria-label', 'Zoom in schematic');
  btnIn.textContent = '+';

  const btnReset = document.createElement('button');
  btnReset.type = 'button';
  btnReset.className = 'pz-btn pz-btn--reset';
  btnReset.title = 'Reset zoom and pan';
  btnReset.textContent = 'Reset';

  readout.className = 'pz-scale';
  readout.textContent = '100%';

  const updateScaleLabel = (): void => {
    const pct = Math.round(instance.getScale() * 100);
    readout.textContent = `${pct}%`;
  };

  btnIn.addEventListener('click', (e) => {
    e.stopPropagation();
    instance.zoomIn();
    updateScaleLabel();
  });

  btnOut.addEventListener('click', (e) => {
    e.stopPropagation();
    instance.zoomOut();
    updateScaleLabel();
  });

  bar.addEventListener('pointerdown', (e) => e.stopPropagation());

  btnReset.addEventListener('click', (e) => {
    e.stopPropagation();
    instance.zoom(1, { animate: false, force: true });
    instance.pan(0, 0, { animate: false, force: true });
    readout.textContent = '100%';
  });

  bar.append(btnOut, readout, btnIn, btnReset);
  return bar;
}

/**
 * Enhances all electrical schematic containers with @panzoom/panzoom
 * while keeping base QElectroTech/OEM images and animated SVG overlays locked together.
 */
export function initSchematicPanzoom(): void {
  const selectors = [
    '#pilotCardPanel .pilot-canvas',
    '#dbSafetyEstopPanel .db-oem-sheet-canvas',
    '#dbSafetyJibLimitPanel .db-oem-sheet-canvas',
    '#dbOemControl .db-oem-sheet-canvas',
    '#dbOemMotorCanvas',
    '#dbHardSheetCanvas',
  ];

  selectors.forEach((sel) => {
    const container = document.querySelector<HTMLElement>(sel);
    if (!container || container.dataset.pzBound === '1') return;
    container.dataset.pzBound = '1';

    // Wrap existing schematic children (img + overlay svg) in a unified panzoom stage
    const stage = document.createElement('div');
    stage.className = 'pz-stage';
    while (container.firstChild) {
      stage.appendChild(container.firstChild);
    }
    container.appendChild(stage);
    container.classList.add('pz-viewport');

    const instance = Panzoom(stage, {
      maxScale: 4,
      minScale: 1,
      step: 0.35,
      cursor: 'grab',
      excludeClass: 'pz-toolbar',
    });

    const readout = document.createElement('span');
    const toolbar = createToolbar(instance, readout);
    container.appendChild(toolbar);

    // Ctrl + Wheel zoom (preserves normal vertical page scroll without hijacking)
    container.addEventListener(
      'wheel',
      (event) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        instance.zoomWithWheel(event);
        readout.textContent = `${Math.round(instance.getScale() * 100)}%`;
      },
      { passive: false }
    );

    stage.addEventListener('panzoomchange', () => {
      readout.textContent = `${Math.round(instance.getScale() * 100)}%`;
    });

    managedStages.push({ instance, stage, readout });
  });
}

export function resetAllSchematicZoom(): void {
  managedStages.forEach(({ instance, readout }) => {
    instance.reset({ animate: false });
    readout.textContent = '100%';
  });
}
