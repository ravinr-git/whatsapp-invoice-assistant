// Tests the checking rules exactly as they ship: the code is read from the workflow file itself.
// No AI, internet or n8n needed.   npm install && npm test
const fs = require('fs');
const path = require('path');
const { DateTime, Settings } = require('luxon');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const workflow = read('../workflows/1-process-one-invoice.json');
const code = workflow.nodes.find(n => n.name === 'Code in JavaScript').parameters.jsCode;
const cases = read('cases.json');

// Fixed clock, so the "Future date" and "Old date" cases never go stale
const NOW = Date.parse('2026-12-24T06:00:00Z');
Settings.now = () => NOW;
class FixedDate extends Date {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
}

const rules = new Function('$', '$input', 'DateTime', 'Date', code);
const log = [];          // stands in for the Google Sheet
let failed = 0;

for (const c of cases) {
  const nodes = {
    'Information Extractor': { output: c.extracted },
    'Google Drive Trigger': { name: c.name, webViewLink: '' },
    'Extract from File': { text: c.text },
  };
  const $ = name => ({ isExecuted: name in nodes, first: () => ({ json: nodes[name] }) });
  const $input = { all: () => (log.length ? log : [{ json: {} }]) };
  const [row] = rules($, $input, DateTime, FixedDate);
  if (!c.expected.includes(row.json.status)) {
    failed++;
    console.log(`FAIL  ${c.name}: got "${row.json.status}", expected "${c.expected.join('" or "')}"`);
  }
  log.push(row);
}
console.log(`${cases.length - failed} of ${cases.length} passed`);
process.exit(failed ? 1 : 0);
