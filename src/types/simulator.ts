export type AppPageId =
  | 'homePage'
  | 'introPage'
  | 'partsPage'
  | 'operationPage'
  | 'maintenancePage'
  | 'electricalPage'
  | 'troubleshootingPage'
  | 'assessmentPage';

export type DraftingTabId = 'control' | 'safety' | 'power';
export type OperationMode = 'easy' | 'hard';

export type CraneViewMode = 'gl' | 'elec' | 'side' | 'sig';
export type CameraPreset = 'orbit' | 'top' | 'cabin';
export type GltfModelStatus = 'procedural' | 'loading' | 'loaded' | 'fallback';

export interface CraneTelemetryState {
  powered: boolean;
  estop: boolean;
  selectorOn: boolean;
  safetyResetLatched: boolean;
  safetyHealthy: boolean;
  activeMotion: string;
  viewMode: CraneViewMode;
  cameraPreset: CameraPreset;
  nightMode: boolean;
  holoOverlay: boolean;
  slewDeg: number;
  luffDeg: number;
  radiusM: number;
  loadT: number;
  hookHeightM: number;
}

export interface SchematicDeviceInfo {
  id: string;
  tag: string;
  title: string;
  sheet: string;
  voltage: string;
  role: string;
  check: string;
}

export interface SimulatorStoreState {
  activePage: AppPageId;
  electricalTab: DraftingTabId;
  operationMode: OperationMode;
  drawerOpen: boolean;
  gltfStatus: GltfModelStatus;
  crane: CraneTelemetryState;
  safetyFaults: Record<string, boolean>;
  pilotFaults: Record<string, boolean>;

  setActivePage: (page: AppPageId) => void;
  setElectricalTab: (tab: DraftingTabId) => void;
  setOperationMode: (mode: OperationMode) => void;
  setDrawerOpen: (open: boolean) => void;
  setGltfStatus: (status: GltfModelStatus) => void;
  patchCrane: (partial: Partial<CraneTelemetryState>) => void;
  setSafetyFault: (faultKey: string, active: boolean) => void;
  clearSafetyFaults: () => void;
  setPilotFault: (faultKey: string, active: boolean) => void;
  clearPilotFaults: () => void;
}

declare global {
  interface Window {
    THREE?: typeof import('three');
    __nmfStore?: import('zustand/vanilla').StoreApi<SimulatorStoreState>;
    __nmfCrane3D?: {
      setCameraPreset: (preset: CameraPreset) => void;
      setNightMode: (night: boolean) => void;
      loadCustomGltf: (url: string) => Promise<boolean>;
      resize: () => void;
    };
    estop?: boolean;
    refreshElectrical?: (...args: unknown[]) => void;
    updateSafetyUi?: (...args: unknown[]) => void;
    __v10Wrapped?: boolean;
    __v16Wrapped?: boolean;
    __v34SafetyFlowActive?: boolean;
    __nmfV30ShowElectricalTab?: (tab: string) => void;
  }
}
