#!/usr/bin/env node
// Renders every prompt the homepage terminal shows (see hero-scenes.mjs) into generated/hero.json,
// by running the studio's wasm module under Node. Doing it at build time is what keeps the 19 MB
// module off the homepage.
//
// The primary prompt is the module's own built-in default config. Its transient prompt and
// tooltips are not something the module renders by itself, so they are read from
// `oh-my-posh config export` and rendered as ordinary segments: nothing here restates the theme.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { VICTOR_MONO } from '../font-metrics.mjs';
import segmentData from '../segment_data.json' with { type: 'json' };
import { SCENES } from './hero-scenes.mjs';
import { splitPrompt } from './split-prompt.mjs';
import { renderSVG } from './wasm-renderer.mjs';

const __filename = fileURLToPath(import.meta.url);
const OUTPUT_FILE = join(dirname(__filename), '..', 'generated', 'hero.json');
const OMP_BIN = process.env.OMP_BIN || 'oh-my-posh';

// Separators that are cut out of a segment are painted in this color, so the page has to use the
// same one behind the prompts. It is exported in hero.json for that reason.
const BACKGROUND = '#151515';

const RENDER_OPTIONS = {
  columns: 120,
  backgroundColor: BACKGROUND,
  fontFamily: VICTOR_MONO.FONT_FAMILY,
  cellWidth: VICTOR_MONO.CELL_WIDTH,
  lineHeight: VICTOR_MONO.LINE_HEIGHT,
  fillAscent: VICTOR_MONO.FILL_ASCENT,
  fillDescent: VICTOR_MONO.FILL_DESCENT,
};

const SECONDS_BETWEEN_PROMPTS = 7;

// A segment the data does not mention still renders, as a template error, so every segment of the
// default config that a scene can leave out has to be recorded as disabled.
const OPTIONAL_SEGMENTS = ['git', 'root', 'node', 'go', 'python'];
const TEMPLATE_ERROR = 'unable to create text based on template';

// POSH_CONFIG is how a developer's own shell names their config, and it would win over the default.
function readDefaultConfig() {
  const { POSH_CONFIG: _, ...env } = process.env;

  return JSON.parse(execFileSync(OMP_BIN, ['config', 'export', '--format', 'json'], { encoding: 'utf8', env }));
}

function changes(text = '') {
  return { Changed: text !== '', String: text };
}

function segment(name, overrides = {}) {
  return { enabled: true, data: { ...segmentData.segments[name].data, ...overrides } };
}

function buildData({ folder, git, language, shell = 'pwsh', code = 0 }, time) {
  const segments = {
    ...Object.fromEntries(OPTIONAL_SEGMENTS.map((name) => [name, { enabled: false, data: {} }])),
    session: segment('session'),
    path: segment('path', { Path: folder, Location: folder }),
    status: segment('status', { Error: code !== 0, String: String(code) }),
    shell: segment('shell', { Name: shell }),
    time: segment('time', { CurrentDate: time }),
    aws: segment('aws'),
    az: segment('az'),
  };

  if (git) {
    segments.git = segment('git', {
      HEAD: '\ue0a0main',
      BranchStatus: git.status,
      Ahead: git.ahead ?? 0,
      Behind: git.behind ?? 0,
      Working: changes(git.working),
      Staging: changes(git.staging),
    });
  }

  if (language) {
    segments[language] = segment(language);
  }

  return JSON.stringify({
    version: 1,
    env: { ...segmentData.env, Folder: folder, PWD: folder, AbsolutePWD: folder, Shell: shell, Code: code },
    segments,
  });
}

function singleSegmentConfig(palette, promptSegment) {
  return JSON.stringify({
    version: 4,
    palette,
    blocks: [{ type: 'prompt', alignment: 'left', segments: [promptSegment] }],
  });
}

async function render(config, data) {
  const svg = await renderSVG(config, 'json', data, RENDER_OPTIONS);

  if (svg.includes(TEMPLATE_ERROR)) {
    throw new Error('a segment could not render its template from the scene data');
  }

  return splitPrompt(svg, VICTOR_MONO);
}

async function renderStep(step, index, defaults) {
  const time = new Date(Date.UTC(2026, 2, 17, 9, 41, index * SECONDS_BETWEEN_PROMPTS)).toISOString();
  const data = buildData(step.state, time);
  const { left, right } = await render('', data);

  if (!step.command) {
    return { left, right };
  }

  const transient = await render(
    singleSegmentConfig(defaults.palette, { type: 'text', style: 'plain', ...defaults.transient_prompt }),
    data,
  );
  const rendered = { left, right, transient: transient.left, command: step.command, output: step.output ?? [] };

  if (!step.tip) {
    return rendered;
  }

  const tooltip = defaults.tooltips.find(({ tips }) => tips.includes(step.tip));

  if (!tooltip) {
    throw new Error(`the default config has no tooltip for "${step.tip}"`);
  }

  return { ...rendered, tooltip: (await render(singleSegmentConfig(defaults.palette, tooltip), data)).left };
}

async function main() {
  const defaults = readDefaultConfig();
  const scenes = [];

  for (const { steps, ...scene } of SCENES) {
    const rendered = [];

    for (const [index, step] of steps.entries()) {
      rendered.push(await renderStep(step, index, defaults));
    }

    scenes.push({ ...scene, steps: rendered });
  }

  await mkdir(dirname(OUTPUT_FILE), { recursive: true });
  await writeFile(OUTPUT_FILE, JSON.stringify({ background: BACKGROUND, scenes }));

  console.log(`Rendered ${scenes.length} homepage scenes to ${OUTPUT_FILE}`);
}

try {
  await main();
  // The wasm module's main() never returns, so its pending timers can hold the process open.
  process.exit(0);
} catch (error) {
  console.error(`Failed to render the homepage terminal: ${error.message}`);
  process.exit(1);
}
