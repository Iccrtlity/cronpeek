const input = document.getElementById('cron-input');
const errorDiv = document.getElementById('error');
const output = document.getElementById('output');
const descPre = document.getElementById('description');
const nextRunsUl = document.getElementById('next-runs');
const copyDesc = document.getElementById('copy-desc');
const copyTimes = document.getElementById('copy-times');

input.addEventListener('input', () => {
  const expr = input.value.trim();
  if (!expr) {
    output.classList.add('hidden');
    errorDiv.classList.add('hidden');
    return;
  }

  try {
    const parts = parseCron(expr);
    const human = toHumanReadable(parts);
    const next = getNextRuns(parts, 5);

    descPre.textContent = human;
    nextRunsUl.innerHTML = next.map(date => `<li>${date.toLocaleString()}</li>`).join('');

    errorDiv.classList.add('hidden');
    output.classList.remove('hidden');
  } catch (err) {
    errorDiv.textContent = err.message;
    errorDiv.classList.remove('hidden');
    output.classList.add('hidden');
  }
});

function parseCron(expr) {
  const parts = expr.split(/\s+/);
  if (parts.length !== 5) throw new Error('Must be exactly 5 fields: minute hour day-of-month month day-of-week');

  return {
    min: parseField(parts[0], 0, 59),
    hour: parseField(parts[1], 0, 23),
    dom: parseField(parts[2], 1, 31),
    month: parseField(parts[3], 1, 12),
    dow: parseField(parts[4], 0, 7)  // 7 == 0 (Sunday)
  };
}

function parseField(str, min, max) {
  if (str === '*') return { type: 'any' };
  if (str.includes('/')) {
    const [base, step] = str.split('/');
    return { type: 'step', base: base === '*' ? min : Number(base), step: Number(step) };
  }
  if (str.includes(',')) {
    return { type: 'list', values: str.split(',').map(Number) };
  }
  if (str.includes('-')) {
    const [start, end] = str.split('-').map(Number);
    return { type: 'range', start, end };
  }
  const num = Number(str);
  if (!isNaN(num)) return { type: 'single', value: num };
  throw new Error(`Invalid field: ${str}`);
}

function toHumanReadable(parts) {
  let desc = [];

  desc.push(minHuman(parts.min, 'minute'));
  desc.push(hourHuman(parts.hour));
  desc.push(domHuman(parts.dom));
  desc.push(monthHuman(parts.month));
  desc.push(dowHuman(parts.dow));

  return desc.filter(Boolean).join(', ') || 'Every minute';
}


function minHuman(f) {
  if (f.type === 'any') return '';
  if (f.type === 'step') return f.base === 0 ? `Every ${f.step} minutes` : `Every ${f.step} minutes starting at ${f.base}`;
  return 'Custom minutes';
}

function hourHuman(f) { return f.type === 'any' ? '' : 'at specific hours'; }
function domHuman(f) { return f.type === 'any' ? '' : 'on specific days of month'; }
function monthHuman(f) { return f.type === 'any' ? '' : 'in specific months'; }
function dowHuman(f) { return f.type === 'any' ? '' : 'on specific weekdays'; }

function getNextRuns(parts, count) {
  const now = new Date();
  const results = [];
  let current = new Date(now.getTime() + 60000); // start 1 min in future

  while (results.length < count && results.length < 1000) { // safety
    if (matchesCron(current, parts)) {
      results.push(new Date(current));
    }
    current.setMinutes(current.getMinutes() + 1);
  }
  return results;
}

function matchesCron(date, parts) {
  const min = date.getMinutes();
  const hour = date.getHours();
  const dom = date.getDate();
  const month = date.getMonth() + 1;
  const dow = date.getDay() === 0 ? 7 : date.getDay();

  return matchesField(min, parts.min) &&
         matchesField(hour, parts.hour) &&
         matchesField(dom, parts.dom) &&
         matchesField(month, parts.month) &&
         matchesField(dow, parts.dow);
}

function matchesField(val, field) {
  if (field.type === 'any') return true;
  if (field.type === 'single') return val === field.value;
  if (field.type === 'list') return field.values.includes(val);
  if (field.type === 'range') return val >= field.start && val <= field.end;
  if (field.type === 'step') {
    if (field.base !== 0 && val < field.base) return false;
    return (val - field.base) % field.step === 0;
  }
  return false;
}


copyDesc.addEventListener('click', () => {
  navigator.clipboard.writeText(descPre.textContent);
  copyDesc.textContent = 'Copied!';
  setTimeout(() => copyDesc.textContent = 'Copy description', 1500);
});

copyTimes.addEventListener('click', () => {
  const text = Array.from(nextRunsUl.querySelectorAll('li')).map(li => li.textContent).join('\n');
  navigator.clipboard.writeText(text);
  copyTimes.textContent = 'Copied!';
  setTimeout(() => copyTimes.textContent = 'Copy all times', 1500);
});