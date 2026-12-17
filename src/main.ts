import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/simulator.css';
import './styles/schematics.css';
import './styles/modules.css';

import { simulatorStore } from './store/simulatorStore';
import { initModernThreeBridge } from './simulator/crane3d';
import { initMaintenanceModule } from './modules/maintenance';
import { initTroubleshootingModule } from './modules/troubleshooting';
import { initAssessmentModule } from './modules/assessment';
import { initSimulatorEngine } from './simulator/simulatorEngine';
import { initSchematicPanzoom } from './schematics/panzoomController';
import { initSchematicTooltips } from './schematics/schematicTooltips';
import { initOemControlSheets } from './schematics/oemControlController';
import { initHardModeSchematics } from './schematics/hardModeSchematics';

function bootstrap(): void {
  // 1. Register modern Three.js ESM + OrbitControls + GLTFLoader bridge
  const threeBridge = initModernThreeBridge();

  // 2. Initialize learning modules
  initMaintenanceModule();
  initTroubleshootingModule();
  initAssessmentModule();

  // 3. Initialize core 3D crane simulator, navigation, parts explorer,
  //    drafting board, live schematics, and OEM safety/relay engines
  initSimulatorEngine(threeBridge);

  // 4. Attach OEM Control Sheets 33–35 controller, @panzoom/panzoom CAD
  //    zoom/pan controls, and @floating-ui/dom IEC component popovers
  const bindInteractiveSchematics = (): void => {
    initOemControlSheets();
    initHardModeSchematics();
    initSchematicPanzoom();
    initSchematicTooltips();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindInteractiveSchematics, { once: true });
  } else {
    bindInteractiveSchematics();
  }
  window.addEventListener('load', bindInteractiveSchematics, { once: true });

  // 5. Sync document attribute with active Zustand page state for styling & telemetry
  document.documentElement.dataset.activePage = simulatorStore.getState().activePage;
  simulatorStore.subscribe((state) => {
    document.documentElement.dataset.activePage = state.activePage;
  });
}

bootstrap();
