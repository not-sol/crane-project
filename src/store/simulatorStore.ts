import { createStore } from 'zustand/vanilla';
import type {
  AppPageId,
  CraneTelemetryState,
  DraftingTabId,
  GltfModelStatus,
  OperationMode,
  SimulatorStoreState,
} from '../types/simulator';

const initialCraneState: CraneTelemetryState = {
  powered: false,
  estop: false,
  selectorOn: false,
  safetyResetLatched: false,
  safetyHealthy: true,
  activeMotion: 'neutral',
  viewMode: 'gl',
  cameraPreset: 'orbit',
  nightMode: false,
  holoOverlay: true,
  slewDeg: 0,
  luffDeg: 45,
  radiusM: 18,
  loadT: 0,
  hookHeightM: 12,
};

export const simulatorStore = createStore<SimulatorStoreState>((set) => ({
  activePage: 'homePage',
  electricalTab: 'control',
  operationMode: 'easy',
  drawerOpen: false,
  gltfStatus: 'procedural',
  crane: { ...initialCraneState },
  safetyFaults: {},
  pilotFaults: {},

  setActivePage: (page: AppPageId) => set({ activePage: page }),
  setElectricalTab: (tab: DraftingTabId) => set({ electricalTab: tab }),
  setOperationMode: (mode: OperationMode) => set({ operationMode: mode }),
  setDrawerOpen: (open: boolean) => set({ drawerOpen: open }),
  setGltfStatus: (status: GltfModelStatus) => set({ gltfStatus: status }),

  patchCrane: (partial) =>
    set((state) => ({
      crane: { ...state.crane, ...partial },
    })),

  setSafetyFault: (faultKey, active) =>
    set((state) => ({
      safetyFaults: { ...state.safetyFaults, [faultKey]: active },
    })),

  clearSafetyFaults: () => set({ safetyFaults: {} }),

  setPilotFault: (faultKey, active) =>
    set((state) => ({
      pilotFaults: { ...state.pilotFaults, [faultKey]: active },
    })),

  clearPilotFaults: () => set({ pilotFaults: {} }),
}));

// Expose store on window for debugging and Playwright E2E inspection
if (typeof window !== 'undefined') {
  window.__nmfStore = simulatorStore;
}
