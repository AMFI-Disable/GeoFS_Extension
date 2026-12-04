import { build as esbuild } from 'esbuild';
import { mkdirSync, readFileSync, rmSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const userscriptsDir = resolve(root, 'userscripts');
const modulesOutDir = resolve(userscriptsDir, 'modules');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

const MODULE_SPECS = [
  {
    file: 'realism-pack.user.js',
    id: 'realism-pack',
    name: 'GeoFS Realism Pack',
    desc: 'G-force shaders, camera shake, 737/777/A320 SFX, GPWS, and wing flex (V3.9 & V4.0)',
    importPath: './src/modules/realism-pack',
    exportName: 'RealismPackModule'
  },
  {
    file: 'failure-simulator.user.js',
    id: 'failure-simulator',
    name: 'GeoFS Failure Simulator',
    desc: 'Modal failure probabilities, QRH override, and recovery rolls (V3.9 & V4.0)',
    importPath: './src/modules/failure-simulator',
    exportName: 'FailureSimulatorModule'
  },
  {
    file: 'fuel-simulator.user.js',
    id: 'fuel-simulator',
    name: 'GeoFS Fuel Simulator',
    desc: 'Multi-throttle altitude burn, tank balance, and flameout simulation (V3.9 & V4.0)',
    importPath: './src/modules/fuel-simulator',
    exportName: 'FuelSimulatorModule'
  },
  {
    file: 'flight-path-vector.user.js',
    id: 'flight-path-vector',
    name: 'GeoFS Flight Path Vector',
    desc: 'Cesium 3D velocity vector reticle and glideslope widget (V3.9 & V4.0)',
    importPath: './src/modules/flight-path-vector',
    exportName: 'FlightPathVectorModule'
  },
  {
    file: 'autothrottle.user.js',
    id: 'autothrottle',
    name: 'GeoFS Autothrottle',
    desc: 'PID speed/Mach hold, landing retard, and AP++ A/THR delegation (V3.9 & V4.0)',
    importPath: './src/modules/autothrottle',
    exportName: 'AutothrottleModule'
  },
  {
    file: 'overpowered-engines.user.js',
    id: 'overpowered-engines',
    name: 'GeoFS Overpowered Engines',
    desc: 'Native thrust/ceiling boost and closed-loop SAS (V3.9 & V4.0)',
    importPath: './src/modules/overpowered-engines',
    exportName: 'OverpoweredEnginesModule'
  },
  {
    file: 'information-display.user.js',
    id: 'information-display',
    name: 'GeoFS Information Display',
    desc: 'HUD telemetry, METAR, minimap, and multi-engine % THR (V3.9 & V4.0)',
    importPath: './src/modules/information-display',
    exportName: 'InformationDisplayModule'
  },
  {
    file: 'checklist-system.user.js',
    id: 'checklist-system',
    name: 'GeoFS Checklist System',
    desc: '4-gate mandatory checks, situational guides, and QRH (V3.9 & V4.0)',
    importPath: './src/modules/checklist-system',
    exportName: 'ChecklistSystemModule'
  },
  {
    file: 'landing-statistics.user.js',
    id: 'landing-statistics',
    name: 'GeoFS Landing Statistics',
    desc: '1-5 star flight debrief, touchdown scorecard, and logbook (V3.9 & V4.0)',
    importPath: './src/modules/landing-statistics',
    exportName: 'LandingStatisticsModule'
  },
  {
    file: 'satellite-imagery.user.js',
    id: 'satellite-imagery',
    name: 'GeoFS Satellite Imagery',
    desc: 'Configurable Esri, Bing, OSM, and custom map tiles (GeoFS V3.9)',
    importPath: './src/modules/satellite-imagery',
    exportName: 'SatelliteImageryModule'
  }
];

function makeHeader(name, description) {
  return [
    '// ==UserScript==',
    `// @name         ${name}`,
    '// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension',
    `// @version      ${pkg.version}`,
    `// @description  ${description}`,
    '// @author       AMFI-Disable',
    '// @match        https://*.geo-fs.com/geofs.php*',
    '// @grant        none',
    '// @run-at       document-idle',
    '// ==/UserScript==',
    ''
  ].join('\n');
}

rmSync(modulesOutDir, { recursive: true, force: true });
mkdirSync(modulesOutDir, { recursive: true });

await Promise.all([
  esbuild({
    stdin: {
      contents: `
        import { bootUserscript } from './src/userscript-shim/standalone-host';
        import { createAllDomainModules } from './src/domains';
        bootUserscript({ mode: 'addon-pack', createModules: createAllDomainModules });
      `,
      resolveDir: root,
      loader: 'ts'
    },
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'chrome120',
    banner: {
      js: makeHeader(
        'GeoFS Extension Addon Pack (Unified V3.9 & V4.0)',
        'Unified 5-domain GeoFS flight deck suite with automatic GeoFS_Extension bridge detection.'
      )
    },
    outfile: resolve(userscriptsDir, 'addon-pack.user.js')
  }),
  ...MODULE_SPECS.map((spec) =>
    esbuild({
      stdin: {
        contents: `
          import { bootUserscript } from './src/userscript-shim/standalone-host';
          import { ${spec.exportName} } from '${spec.importPath}';
          bootUserscript({
            mode: 'module',
            moduleId: '${spec.id}',
            createModules: () => [new ${spec.exportName}()]
          });
        `,
        resolveDir: root,
        loader: 'ts'
      },
      bundle: true,
      minify: true,
      format: 'iife',
      target: 'chrome120',
      banner: {
        js: makeHeader(spec.name, spec.desc)
      },
      outfile: resolve(modulesOutDir, spec.file)
    })
  )
]);

console.log(`[build-userscripts] Built addon-pack.user.js + ${MODULE_SPECS.length} unified modules (v${pkg.version}).`);
