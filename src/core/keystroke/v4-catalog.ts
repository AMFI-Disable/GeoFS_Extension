export interface TargetKeySpec {
  key: string;
  code: string;
  keyCode: number;
  location?: number;
}

export type GeoFSActionCategory =
  | 'Aircraft Movement'
  | 'Engine & Throttle'
  | 'Flight Systems'
  | 'Autopilot'
  | 'Camera Controls'
  | 'Navigation & Panels'
  | 'Simulation & Misc';

export const GEOFS_ACTION_CATEGORIES: readonly GeoFSActionCategory[] = [
  'Aircraft Movement',
  'Engine & Throttle',
  'Flight Systems',
  'Autopilot',
  'Camera Controls',
  'Navigation & Panels',
  'Simulation & Misc'
];

export interface GeoFSNativeAction {
  id: string;
  targetKey: string;
  label: string;
  purpose: string;
  category: GeoFSActionCategory;
  nativeLabel: string;
  spec: TargetKeySpec;
  requiresShift?: boolean;
  requiresCtrl?: boolean;
  holdable?: boolean;
}

/**
 * Complete catalog of native GeoFS V4.0 keyboard controls verified against
 * geofs.preferences.keyboard.keys and controls.keyDown in geofs.js.
 */
export const GEOFS_V4_CATALOG: readonly GeoFSNativeAction[] = [
  // --- Aircraft Movement (10) ---
  {
    id: 'pitch-down',
    targetKey: 'ArrowUp',
    label: 'Pitch Down (Nose Down)',
    purpose: 'Apply forward elevator stick to pitch nose down.',
    category: 'Aircraft Movement',
    nativeLabel: 'ArrowUp',
    spec: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
    holdable: true
  },
  {
    id: 'pitch-up',
    targetKey: 'ArrowDown',
    label: 'Pitch Up (Nose Up)',
    purpose: 'Pull elevator stick back to pitch nose up.',
    category: 'Aircraft Movement',
    nativeLabel: 'ArrowDown',
    spec: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
    holdable: true
  },
  {
    id: 'bank-left',
    targetKey: 'ArrowLeft',
    label: 'Bank Left',
    purpose: 'Roll wings left with ailerons.',
    category: 'Aircraft Movement',
    nativeLabel: 'ArrowLeft',
    spec: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
    holdable: true
  },
  {
    id: 'bank-right',
    targetKey: 'ArrowRight',
    label: 'Bank Right',
    purpose: 'Roll wings right with ailerons.',
    category: 'Aircraft Movement',
    nativeLabel: 'ArrowRight',
    spec: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
    holdable: true
  },
  {
    id: 'steer-left',
    targetKey: 'Comma',
    label: 'Steer / Rudder Left',
    purpose: 'Deflect rudder and nosewheel left.',
    category: 'Aircraft Movement',
    nativeLabel: ',',
    spec: { key: ',', code: 'Comma', keyCode: 188 },
    holdable: true
  },
  {
    id: 'steer-right',
    targetKey: 'Period',
    label: 'Steer / Rudder Right',
    purpose: 'Deflect rudder and nosewheel right.',
    category: 'Aircraft Movement',
    nativeLabel: '.',
    spec: { key: '.', code: 'Period', keyCode: 190 },
    holdable: true
  },
  {
    id: 'recenter-controls',
    targetKey: 'Enter',
    label: 'Recenter Flight Controls',
    purpose: 'Center pitch, roll, and yaw controls immediately.',
    category: 'Aircraft Movement',
    nativeLabel: 'Enter',
    spec: { key: 'Enter', code: 'Enter', keyCode: 13 }
  },
  {
    id: 'elevator-trim-up',
    targetKey: 'End',
    label: 'Elevator Trim Up',
    purpose: 'Trim nose up to relieve back-pressure.',
    category: 'Aircraft Movement',
    nativeLabel: 'End',
    spec: { key: 'End', code: 'End', keyCode: 35 }
  },
  {
    id: 'elevator-trim-down',
    targetKey: 'Home',
    label: 'Elevator Trim Down',
    purpose: 'Trim nose down for level high-speed flight.',
    category: 'Aircraft Movement',
    nativeLabel: 'Home',
    spec: { key: 'Home', code: 'Home', keyCode: 36 }
  },
  {
    id: 'elevator-trim-neutral',
    targetKey: 'ScrollLock',
    label: 'Elevator Trim Neutral',
    purpose: 'Reset elevator trim back to zero.',
    category: 'Aircraft Movement',
    nativeLabel: 'ScrollLock',
    spec: { key: 'ScrollLock', code: 'ScrollLock', keyCode: 145 }
  },

  // --- Engine & Throttle (17) ---
  {
    id: 'throttle-inc-all',
    targetKey: 'NumpadAdd',
    label: 'Increase Throttle (All)',
    purpose: 'Smoothly advance all engine throttles.',
    category: 'Engine & Throttle',
    nativeLabel: 'Num+',
    spec: { key: '+', code: 'NumpadAdd', keyCode: 107, location: 3 },
    holdable: true
  },
  {
    id: 'throttle-dec-all',
    targetKey: 'NumpadSubtract',
    label: 'Decrease Throttle (All)',
    purpose: 'Smoothly retard all engine throttles.',
    category: 'Engine & Throttle',
    nativeLabel: 'Num-',
    spec: { key: '-', code: 'NumpadSubtract', keyCode: 109, location: 3 },
    holdable: true
  },
  {
    id: 'throttle-inc-left',
    targetKey: 'Insert',
    label: 'Increase Left Throttle',
    purpose: 'Advance left engine throttle for asymmetric thrust.',
    category: 'Engine & Throttle',
    nativeLabel: 'Insert',
    spec: { key: 'Insert', code: 'Insert', keyCode: 45 },
    holdable: true
  },
  {
    id: 'throttle-dec-left',
    targetKey: 'Delete',
    label: 'Decrease Left Throttle',
    purpose: 'Retard left engine throttle or engage left reverse.',
    category: 'Engine & Throttle',
    nativeLabel: 'Delete',
    spec: { key: 'Delete', code: 'Delete', keyCode: 46 },
    holdable: true
  },
  {
    id: 'throttle-inc-right',
    targetKey: 'PageUp',
    label: 'Increase Right Throttle',
    purpose: 'Advance right engine throttle for asymmetric thrust.',
    category: 'Engine & Throttle',
    nativeLabel: 'PageUp',
    spec: { key: 'PageUp', code: 'PageUp', keyCode: 33 },
    holdable: true
  },
  {
    id: 'throttle-dec-right',
    targetKey: 'PageDown',
    label: 'Decrease Right Throttle',
    purpose: 'Retard right engine throttle or engage right reverse.',
    category: 'Engine & Throttle',
    nativeLabel: 'PageDown',
    spec: { key: 'PageDown', code: 'PageDown', keyCode: 34 },
    holdable: true
  },
  {
    id: 'throttle-0',
    targetKey: 'Digit0',
    label: 'Throttle Idle (0%)',
    purpose: 'Set all throttles to 0% idle.',
    category: 'Engine & Throttle',
    nativeLabel: '0',
    spec: { key: '0', code: 'Digit0', keyCode: 48 }
  },
  {
    id: 'throttle-1',
    targetKey: 'Digit1',
    label: 'Throttle Detent 11%',
    purpose: 'Set all throttles directly to 1/9 (~11%).',
    category: 'Engine & Throttle',
    nativeLabel: '1',
    spec: { key: '1', code: 'Digit1', keyCode: 49 }
  },
  {
    id: 'throttle-2',
    targetKey: 'Digit2',
    label: 'Throttle Detent 22%',
    purpose: 'Set all throttles directly to 2/9 (~22%).',
    category: 'Engine & Throttle',
    nativeLabel: '2',
    spec: { key: '2', code: 'Digit2', keyCode: 50 }
  },
  {
    id: 'throttle-3',
    targetKey: 'Digit3',
    label: 'Throttle Detent 33%',
    purpose: 'Set all throttles directly to 3/9 (~33%).',
    category: 'Engine & Throttle',
    nativeLabel: '3',
    spec: { key: '3', code: 'Digit3', keyCode: 51 }
  },
  {
    id: 'throttle-4',
    targetKey: 'Digit4',
    label: 'Throttle Detent 44%',
    purpose: 'Set all throttles directly to 4/9 (~44%).',
    category: 'Engine & Throttle',
    nativeLabel: '4',
    spec: { key: '4', code: 'Digit4', keyCode: 52 }
  },
  {
    id: 'throttle-5',
    targetKey: 'Digit5',
    label: 'Throttle Detent 56%',
    purpose: 'Set all throttles directly to 5/9 (~56%).',
    category: 'Engine & Throttle',
    nativeLabel: '5',
    spec: { key: '5', code: 'Digit5', keyCode: 53 }
  },
  {
    id: 'throttle-6',
    targetKey: 'Digit6',
    label: 'Throttle Detent 67%',
    purpose: 'Set all throttles directly to 6/9 (~67%).',
    category: 'Engine & Throttle',
    nativeLabel: '6',
    spec: { key: '6', code: 'Digit6', keyCode: 54 }
  },
  {
    id: 'throttle-7',
    targetKey: 'Digit7',
    label: 'Throttle Detent 78%',
    purpose: 'Set all throttles directly to 7/9 (~78%).',
    category: 'Engine & Throttle',
    nativeLabel: '7',
    spec: { key: '7', code: 'Digit7', keyCode: 55 }
  },
  {
    id: 'throttle-8',
    targetKey: 'Digit8',
    label: 'Throttle Detent 89%',
    purpose: 'Set all throttles directly to 8/9 (~89%).',
    category: 'Engine & Throttle',
    nativeLabel: '8',
    spec: { key: '8', code: 'Digit8', keyCode: 56 }
  },
  {
    id: 'throttle-9',
    targetKey: 'Digit9',
    label: 'Throttle Full (100% TOGA)',
    purpose: 'Set all throttles directly to 100% takeoff/TOGA power.',
    category: 'Engine & Throttle',
    nativeLabel: '9',
    spec: { key: '9', code: 'Digit9', keyCode: 57 }
  },
  {
    id: 'engine-switch',
    targetKey: 'KeyE',
    label: 'Engine Switch (On/Off)',
    purpose: 'Start or shut down aircraft engines.',
    category: 'Engine & Throttle',
    nativeLabel: 'E',
    spec: { key: 'e', code: 'KeyE', keyCode: 69 }
  },

  // --- Flight Systems (12) ---
  {
    id: 'flaps-lower',
    targetKey: 'BracketLeft',
    label: 'Lower Flaps (Extend)',
    purpose: 'Extend wing flaps one notch down.',
    category: 'Flight Systems',
    nativeLabel: '[',
    spec: { key: '[', code: 'BracketLeft', keyCode: 219 }
  },
  {
    id: 'flaps-raise',
    targetKey: 'BracketRight',
    label: 'Raise Flaps (Retract)',
    purpose: 'Retract wing flaps one notch up.',
    category: 'Flight Systems',
    nativeLabel: ']',
    spec: { key: ']', code: 'BracketRight', keyCode: 221 }
  },
  {
    id: 'flaps-cycle',
    targetKey: 'KeyF',
    label: 'Cycle Flaps',
    purpose: 'Step through available flap detents.',
    category: 'Flight Systems',
    nativeLabel: 'F',
    spec: { key: 'f', code: 'KeyF', keyCode: 70 }
  },
  {
    id: 'gear-toggle',
    targetKey: 'KeyG',
    label: 'Landing Gear Toggle',
    purpose: 'Extend or retract landing gear.',
    category: 'Flight Systems',
    nativeLabel: 'G',
    spec: { key: 'g', code: 'KeyG', keyCode: 71 }
  },
  {
    id: 'airbrake-toggle',
    targetKey: 'KeyB',
    label: 'Airbrake / Spoilers Toggle',
    purpose: 'Deploy or retract speedbrakes.',
    category: 'Flight Systems',
    nativeLabel: 'B',
    spec: { key: 'b', code: 'KeyB', keyCode: 66 }
  },
  {
    id: 'airbrake-arm',
    targetKey: 'Shift+KeyB',
    label: 'Arm Airbrakes (Autodeploy)',
    purpose: 'Arm ground spoilers for automatic touchdown deployment.',
    category: 'Flight Systems',
    nativeLabel: 'Shift+B',
    spec: { key: 'B', code: 'KeyB', keyCode: 66 },
    requiresShift: true
  },
  {
    id: 'airbrake-cycle',
    targetKey: 'Ctrl+KeyB',
    label: 'Cycle Airbrakes',
    purpose: 'Step through partial airbrake positions.',
    category: 'Flight Systems',
    nativeLabel: 'Ctrl+B',
    spec: { key: 'b', code: 'KeyB', keyCode: 66 },
    requiresCtrl: true
  },
  {
    id: 'brakes',
    targetKey: 'Space',
    label: 'Wheel Brakes',
    purpose: 'Apply main wheel brakes while held.',
    category: 'Flight Systems',
    nativeLabel: 'Space',
    spec: { key: ' ', code: 'Space', keyCode: 32 },
    holdable: true
  },
  {
    id: 'parking-brake',
    targetKey: 'Semicolon',
    label: 'Parking Brake Toggle',
    purpose: 'Set or release parking brake on ground.',
    category: 'Flight Systems',
    nativeLabel: ';',
    spec: { key: ';', code: 'Semicolon', keyCode: 186 }
  },
  {
    id: 'accessories-toggle',
    targetKey: 'KeyZ',
    label: 'Accessories Toggle',
    purpose: 'Toggle arrestor hook, floats, or water rudder.',
    category: 'Flight Systems',
    nativeLabel: 'Z',
    spec: { key: 'z', code: 'KeyZ', keyCode: 90 }
  },
  {
    id: 'animated-part',
    targetKey: 'KeyX',
    label: 'Optional Animated Part',
    purpose: 'Toggle aircraft doors, canopy, cargo ramp, or custom part.',
    category: 'Flight Systems',
    nativeLabel: 'X',
    spec: { key: 'x', code: 'KeyX', keyCode: 88 }
  },
  {
    id: 'cycle-wipers',
    targetKey: 'KeyW',
    label: 'Cycle Windshield Wipers',
    purpose: 'Cycle cockpit windshield wipers.',
    category: 'Flight Systems',
    nativeLabel: 'W',
    spec: { key: 'w', code: 'KeyW', keyCode: 87 }
  },

  // --- Autopilot (1) ---
  {
    id: 'toggle-autopilot',
    targetKey: 'KeyA',
    label: 'Toggle Native Autopilot',
    purpose: 'Engage or disengage GeoFS native autopilot.',
    category: 'Autopilot',
    nativeLabel: 'A',
    spec: { key: 'a', code: 'KeyA', keyCode: 65 }
  },

  // --- Camera Controls (13) ---
  {
    id: 'cycle-camera',
    targetKey: 'KeyC',
    label: 'Cycle Camera View',
    purpose: 'Cycle cockpit, follow, free, and chase cameras.',
    category: 'Camera Controls',
    nativeLabel: 'C',
    spec: { key: 'c', code: 'KeyC', keyCode: 67 }
  },
  {
    id: 'fly-to-camera',
    targetKey: 'Tab',
    label: 'Fly To Camera',
    purpose: 'Teleport aircraft to current free-camera position.',
    category: 'Camera Controls',
    nativeLabel: 'Tab',
    spec: { key: 'Tab', code: 'Tab', keyCode: 9 }
  },
  {
    id: 'camera-orbit-h',
    targetKey: 'Ctrl+KeyQ',
    label: 'Camera Orbit Horizontal',
    purpose: 'Toggle smooth horizontal camera orbit.',
    category: 'Camera Controls',
    nativeLabel: 'Ctrl+Q',
    spec: { key: 'q', code: 'KeyQ', keyCode: 81 },
    requiresCtrl: true
  },
  {
    id: 'camera-orbit-v',
    targetKey: 'Ctrl+KeyA',
    label: 'Camera Orbit Vertical',
    purpose: 'Toggle smooth vertical camera orbit.',
    category: 'Camera Controls',
    nativeLabel: 'Ctrl+A',
    spec: { key: 'a', code: 'KeyA', keyCode: 65 },
    requiresCtrl: true
  },
  {
    id: 'cam-num-1',
    targetKey: 'Numpad1',
    label: 'Camera Look Back-Left (45°)',
    purpose: 'Rotate camera to 45° rear-left angle.',
    category: 'Camera Controls',
    nativeLabel: 'Num1',
    spec: { key: '1', code: 'Numpad1', keyCode: 97, location: 3 }
  },
  {
    id: 'cam-num-2',
    targetKey: 'Numpad2',
    label: 'Camera Look Forward (0°)',
    purpose: 'Rotate camera straight ahead (0°).',
    category: 'Camera Controls',
    nativeLabel: 'Num2',
    spec: { key: '2', code: 'Numpad2', keyCode: 98, location: 3 }
  },
  {
    id: 'cam-num-3',
    targetKey: 'Numpad3',
    label: 'Camera Look Back-Right (-45°)',
    purpose: 'Rotate camera to -45° rear-right angle.',
    category: 'Camera Controls',
    nativeLabel: 'Num3',
    spec: { key: '3', code: 'Numpad3', keyCode: 99, location: 3 }
  },
  {
    id: 'cam-num-4',
    targetKey: 'Numpad4',
    label: 'Camera Look Left (90°)',
    purpose: 'Rotate camera 90° left.',
    category: 'Camera Controls',
    nativeLabel: 'Num4',
    spec: { key: '4', code: 'Numpad4', keyCode: 100, location: 3 }
  },
  {
    id: 'cam-num-5',
    targetKey: 'Numpad5',
    label: 'Camera Neutral / Center',
    purpose: 'Reset camera orientation to neutral.',
    category: 'Camera Controls',
    nativeLabel: 'Num5',
    spec: { key: '5', code: 'Numpad5', keyCode: 101, location: 3 }
  },
  {
    id: 'cam-num-6',
    targetKey: 'Numpad6',
    label: 'Camera Look Right (-90°)',
    purpose: 'Rotate camera 90° right.',
    category: 'Camera Controls',
    nativeLabel: 'Num6',
    spec: { key: '6', code: 'Numpad6', keyCode: 102, location: 3 }
  },
  {
    id: 'cam-num-7',
    targetKey: 'Numpad7',
    label: 'Camera Look Front-Left (135°)',
    purpose: 'Rotate camera 135° front-left.',
    category: 'Camera Controls',
    nativeLabel: 'Num7',
    spec: { key: '7', code: 'Numpad7', keyCode: 103, location: 3 }
  },
  {
    id: 'cam-num-8',
    targetKey: 'Numpad8',
    label: 'Camera Look Aft (180°)',
    purpose: 'Rotate camera 180° aft.',
    category: 'Camera Controls',
    nativeLabel: 'Num8',
    spec: { key: '8', code: 'Numpad8', keyCode: 104, location: 3 }
  },
  {
    id: 'cam-num-9',
    targetKey: 'Numpad9',
    label: 'Camera Look Front-Right (-135°)',
    purpose: 'Rotate camera -135° front-right.',
    category: 'Camera Controls',
    nativeLabel: 'Num9',
    spec: { key: '9', code: 'Numpad9', keyCode: 105, location: 3 }
  },

  // --- Navigation & Panels (2) ---
  {
    id: 'toggle-map',
    targetKey: 'KeyN',
    label: 'Toggle Navigation Map',
    purpose: 'Open or close the GeoFS navigation map.',
    category: 'Navigation & Panels',
    nativeLabel: 'N',
    spec: { key: 'n', code: 'KeyN', keyCode: 78 }
  },
  {
    id: 'toggle-options',
    targetKey: 'KeyO',
    label: 'Toggle GeoFS Options',
    purpose: 'Open or close GeoFS native preferences panel.',
    category: 'Navigation & Panels',
    nativeLabel: 'O',
    spec: { key: 'o', code: 'KeyO', keyCode: 79 }
  },

  // --- Simulation & Misc (11) ---
  {
    id: 'pause-sim',
    targetKey: 'KeyP',
    label: 'Pause Simulation',
    purpose: 'Pause or resume GeoFS simulation.',
    category: 'Simulation & Misc',
    nativeLabel: 'P',
    spec: { key: 'p', code: 'KeyP', keyCode: 80 }
  },
  {
    id: 'mute-audio',
    targetKey: 'KeyS',
    label: 'Mute Audio',
    purpose: 'Mute or unmute GeoFS simulator sound.',
    category: 'Simulation & Misc',
    nativeLabel: 'S',
    spec: { key: 's', code: 'KeyS', keyCode: 83 }
  },
  {
    id: 'reset-flight',
    targetKey: 'KeyR',
    label: 'Reset Flight',
    purpose: 'Reset aircraft to initial runway or spawn state.',
    category: 'Simulation & Misc',
    nativeLabel: 'R',
    spec: { key: 'r', code: 'KeyR', keyCode: 82 }
  },
  {
    id: 'cycle-hud-visibility',
    targetKey: 'KeyH',
    label: 'Cycle HUD / Visibility',
    purpose: 'Cycle GeoFS native instruments and HUD visibility.',
    category: 'Simulation & Misc',
    nativeLabel: 'H',
    spec: { key: 'h', code: 'KeyH', keyCode: 72 }
  },
  {
    id: 'enter-replay',
    targetKey: 'KeyV',
    label: 'Enter Replay Playback',
    purpose: 'Enter GeoFS flight recorder replay mode.',
    category: 'Simulation & Misc',
    nativeLabel: 'V',
    spec: { key: 'v', code: 'KeyV', keyCode: 86 }
  },
  {
    id: 'exit-replay',
    targetKey: 'Escape',
    label: 'Exit Replay Playback',
    purpose: 'Exit active flight recorder replay.',
    category: 'Simulation & Misc',
    nativeLabel: 'Esc',
    spec: { key: 'Escape', code: 'Escape', keyCode: 27 }
  },
  {
    id: 'push-to-talk',
    targetKey: 'KeyT',
    label: 'Push To Talk',
    purpose: 'Activate GeoFS voice / multiplayer push-to-talk.',
    category: 'Simulation & Misc',
    nativeLabel: 'T',
    spec: { key: 't', code: 'KeyT', keyCode: 84 },
    holdable: true
  },
  {
    id: 'mode-keyboard',
    targetKey: 'KeyK',
    label: 'Control Mode: Keyboard',
    purpose: 'Switch GeoFS input control mode to Keyboard.',
    category: 'Simulation & Misc',
    nativeLabel: 'K',
    spec: { key: 'k', code: 'KeyK', keyCode: 75 }
  },
  {
    id: 'mode-mouse',
    targetKey: 'KeyM',
    label: 'Control Mode: Mouse / Hold',
    purpose: 'Switch to Mouse control or toggle Mouse Hold.',
    category: 'Simulation & Misc',
    nativeLabel: 'M',
    spec: { key: 'm', code: 'KeyM', keyCode: 77 }
  },
  {
    id: 'mode-joystick',
    targetKey: 'KeyJ',
    label: 'Control Mode: Joystick',
    purpose: 'Switch GeoFS input control mode to Joystick.',
    category: 'Simulation & Misc',
    nativeLabel: 'J',
    spec: { key: 'j', code: 'KeyJ', keyCode: 74 }
  },
  {
    id: 'weather-animate',
    targetKey: 'Ctrl+KeyY',
    label: 'Toggle Weather Animation',
    purpose: 'Toggle dynamic GeoFS weather animation.',
    category: 'Simulation & Misc',
    nativeLabel: 'Ctrl+Y',
    spec: { key: 'y', code: 'KeyY', keyCode: 89 },
    requiresCtrl: true
  }
];

export const GEOFS_V4_BY_TARGET: Readonly<Record<string, GeoFSNativeAction>> = Object.fromEntries(
  GEOFS_V4_CATALOG.map((action) => [action.targetKey, action])
);

export const SIM_TARGET_KEYS: Record<string, TargetKeySpec> = Object.fromEntries(
  GEOFS_V4_CATALOG.map((action) => [action.targetKey, action.spec])
);

export const SIM_TARGET_METADATA: Record<
  string,
  { label: string; purpose: string; category: GeoFSActionCategory; geofsDefault: string }
> = Object.fromEntries(
  GEOFS_V4_CATALOG.map((action) => [
    action.targetKey,
    {
      label: action.label,
      purpose: action.purpose,
      category: action.category,
      geofsDefault: action.nativeLabel
    }
  ])
);
