#!/usr/bin/env node
// Lightweight checks for the Liquid files in this repository.
// No dependencies: run with `npm test` or `node scripts/check.mjs`.
//
// For every file in sections/ and snippets/ it verifies that:
//   1. the file starts with a {% comment %} header that contains a "Usage:"
//      line followed by a {% render %} or {% section %} example;
//   2. Liquid block tags are balanced (if/endif, for/endfor, capture, ...),
//      including tags written inside {% liquid %};
//   3. the deprecated {% include %} tag is not used;
//   4. sections contain exactly one {% schema %} block whose body parses as
//      JSON and passes basic Shopify schema rules; snippets contain none;
//   5. phone numbers, which come from merchant settings or render arguments,
//      are never output raw: every {{ ... }} that prints a phone variable
//      uses `escape` or `url_encode`.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const folders = ['sections', 'snippets'];

const BLOCK_TAGS = new Set([
  'if', 'unless', 'case', 'for', 'tablerow', 'capture', 'form', 'paginate',
  'comment', 'raw', 'schema', 'style', 'stylesheet', 'javascript',
]);
// Tags whose body is not Liquid; skip everything until the end tag.
const OPAQUE_TAGS = new Set(['comment', 'raw', 'schema', 'stylesheet', 'javascript']);

const SETTING_TYPES_NEEDING_ID = new Set([
  'text', 'textarea', 'number', 'range', 'checkbox', 'select', 'radio', 'color',
  'color_background', 'color_scheme', 'color_scheme_group', 'font_picker',
  'image_picker', 'video', 'video_url', 'url', 'richtext', 'inline_richtext',
  'html', 'liquid', 'link_list', 'collection', 'collection_list', 'product',
  'product_list', 'blog', 'page', 'article', 'metaobject', 'metaobject_list',
  'text_alignment',
]);
const SIDEBAR_TYPES = new Set(['header', 'paragraph']);

async function listLiquidFiles() {
  const files = [];
  for (const folder of folders) {
    let entries = [];
    try {
      entries = await readdir(join(root, folder));
    } catch {
      continue;
    }
    for (const name of entries.sort()) {
      if (name.endsWith('.liquid')) files.push(join(root, folder, name));
    }
  }
  return files;
}

/** Yields { name, markup, index } for every {% tag %} outside opaque blocks. */
function* tags(source) {
  const re = /\{%-?\s*([\s\S]*?)\s*-?%\}/g;
  let match;
  let opaque = null;
  while ((match = re.exec(source))) {
    const markup = match[1].trim();
    const name = markup.split(/\s+/)[0];
    if (opaque) {
      if (name === `end${opaque}`) {
        opaque = null;
        yield { name, markup, index: match.index };
      }
      continue;
    }
    if (name === 'liquid') {
      // Every line inside {% liquid %} is a tag of its own.
      for (const line of markup.slice('liquid'.length).split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        yield { name: trimmed.split(/\s+/)[0], markup: trimmed, index: match.index };
      }
      continue;
    }
    yield { name, markup, index: match.index };
    if (OPAQUE_TAGS.has(name)) opaque = name;
  }
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

function checkHeader(source, errors) {
  const header = source.match(/^\s*\{%-?\s*comment\s*-?%\}([\s\S]*?)\{%-?\s*endcomment\s*-?%\}/);
  if (!header) {
    errors.push('missing usage header: file must start with a {% comment %} block');
    return;
  }
  const body = header[1];
  const usage = body.indexOf('Usage:');
  if (usage === -1) {
    errors.push('usage header has no "Usage:" line');
    return;
  }
  if (!/\{%-?\s*(render|section)\s+'/.test(body.slice(usage))) {
    errors.push('"Usage:" is not followed by a {% render %} or {% section %} example');
  }
  if (body.trim().split('\n').length < 5) {
    errors.push('usage header is too short to explain settings and placement');
  }
}

function checkTags(source, errors) {
  const stack = [];
  for (const { name, index } of tags(source)) {
    if (name === 'include') {
      errors.push(`line ${lineOf(source, index)}: {% include %} is deprecated, use {% render %}`);
    }
    if (BLOCK_TAGS.has(name)) {
      stack.push({ name, index });
    } else if (name.startsWith('end') && BLOCK_TAGS.has(name.slice(3))) {
      const open = stack.pop();
      if (!open || open.name !== name.slice(3)) {
        errors.push(
          `line ${lineOf(source, index)}: {% ${name} %} does not match ` +
            (open ? `{% ${open.name} %} opened on line ${lineOf(source, open.index)}` : 'any open tag'),
        );
        return;
      }
    }
  }
  for (const open of stack) {
    errors.push(`line ${lineOf(source, open.index)}: {% ${open.name} %} is never closed`);
  }
}

function checkSettings(settings, where, errors) {
  if (settings === undefined) return 0;
  if (!Array.isArray(settings)) {
    errors.push(`${where}.settings must be an array`);
    return 0;
  }
  const ids = new Set();
  let count = 0;
  settings.forEach((setting, i) => {
    const at = `${where}.settings[${i}]`;
    if (!setting || typeof setting.type !== 'string') {
      errors.push(`${at} has no "type"`);
      return;
    }
    if (SIDEBAR_TYPES.has(setting.type)) {
      if (typeof setting.content !== 'string') errors.push(`${at} (${setting.type}) needs "content"`);
      return;
    }
    count += 1;
    if (SETTING_TYPES_NEEDING_ID.has(setting.type) || setting.id !== undefined) {
      if (typeof setting.id !== 'string' || !setting.id) errors.push(`${at} needs an "id"`);
      else if (ids.has(setting.id)) errors.push(`${at} duplicate id "${setting.id}"`);
      else ids.add(setting.id);
    }
    if (typeof setting.label !== 'string' || !setting.label) errors.push(`${at} needs a "label"`);

    if (setting.type === 'range') {
      const { min, max, step = 1, default: def } = setting;
      if (![min, max, step, def].every((n) => typeof n === 'number')) {
        errors.push(`${at} range needs numeric min, max, step and default`);
      } else {
        if (def < min || def > max) errors.push(`${at} default ${def} is outside ${min}-${max}`);
        if ((max - min) / step > 101) errors.push(`${at} has more than 101 steps`);
        if (Math.abs(((def - min) / step) - Math.round((def - min) / step)) > 1e-9) {
          errors.push(`${at} default ${def} is not on a step from ${min}`);
        }
      }
    }
    if (setting.type === 'select' || setting.type === 'radio') {
      const values = Array.isArray(setting.options) ? setting.options.map((o) => o && o.value) : [];
      if (values.length === 0) errors.push(`${at} needs "options"`);
      if (setting.default !== undefined && !values.includes(setting.default)) {
        errors.push(`${at} default "${setting.default}" is not one of the options`);
      }
    }
    if (setting.type === 'color' && setting.default !== undefined && !/^#[0-9a-f]{6}$/i.test(setting.default)) {
      errors.push(`${at} color default should be a 6-digit hex value`);
    }
  });
  return count;
}

/** Phone values must pass through `escape` (HTML) or `url_encode` (URLs). */
function checkPhoneOutput(source, errors) {
  const body = source.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, (m) => m.replace(/[^\n]/g, ' '));
  for (const match of body.matchAll(/\{\{-?([\s\S]*?)-?\}\}/g)) {
    const [variable, ...filters] = match[1].split('|').map((part) => part.trim());
    if (!/phone/i.test(variable)) continue;
    if (!filters.some((filter) => /^(escape|url_encode)\b/.test(filter))) {
      errors.push(`line ${lineOf(source, match.index)}: {{ ${variable} }} prints a phone number without | escape or | url_encode`);
    }
  }
}

function checkSchema(source, isSection, errors) {
  const blocks = [...source.matchAll(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/g)];
  if (!isSection) {
    if (blocks.length) errors.push('snippets must not contain a {% schema %} block');
    return null;
  }
  if (blocks.length !== 1) {
    errors.push(`sections need exactly one {% schema %} block (found ${blocks.length})`);
    return null;
  }
  let schema;
  try {
    schema = JSON.parse(blocks[0][1]);
  } catch (error) {
    errors.push(`schema is not valid JSON: ${error.message}`);
    return null;
  }
  if (typeof schema.name !== 'string' || !schema.name) errors.push('schema needs a "name"');
  else if (schema.name.length > 25) errors.push(`schema name "${schema.name}" is longer than 25 characters`);

  let settings = checkSettings(schema.settings, 'schema', errors);
  const blockTypes = new Set();
  (schema.blocks || []).forEach((block, i) => {
    const at = `schema.blocks[${i}]`;
    if (typeof block.type !== 'string') errors.push(`${at} needs a "type"`);
    else if (blockTypes.has(block.type)) errors.push(`${at} duplicate block type "${block.type}"`);
    else blockTypes.add(block.type);
    if (!block.type?.startsWith('@') && typeof block.name !== 'string') errors.push(`${at} needs a "name"`);
    settings += checkSettings(block.settings, at, errors);
  });
  (schema.presets || []).forEach((preset, i) => {
    if (typeof preset.name !== 'string' || !preset.name) errors.push(`schema.presets[${i}] needs a "name"`);
    (preset.blocks || []).forEach((block, j) => {
      if (!blockTypes.has(block.type)) {
        errors.push(`schema.presets[${i}].blocks[${j}] uses unknown block type "${block.type}"`);
      }
    });
  });
  return { settings, blocks: blockTypes.size, presets: (schema.presets || []).length };
}

const files = await listLiquidFiles();
if (files.length === 0) {
  console.error('No .liquid files found in sections/ or snippets/.');
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const source = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
  const isSection = rel.startsWith('sections/');
  const errors = [];

  checkHeader(source, errors);
  checkTags(source, errors);
  checkPhoneOutput(source, errors);
  const schema = checkSchema(source, isSection, errors);

  if (errors.length) {
    failed += 1;
    console.log(`FAIL  ${rel}`);
    for (const error of errors) console.log(`      - ${error}`);
  } else {
    const detail = schema
      ? `header ok, tags balanced, schema ok (${schema.settings} settings, ${schema.blocks} block types, ${schema.presets} presets)`
      : 'header ok, tags balanced';
    console.log(`PASS  ${rel}  ${detail}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} files passed.`);
process.exit(failed ? 1 : 0);
