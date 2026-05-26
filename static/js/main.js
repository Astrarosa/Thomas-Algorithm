/* main.js – Thomas Algorithm Calculator */

function parseVector(str) {
  return str
    .trim()
    .split(/[\s,;]+/)
    .filter(s => s.length > 0)
    .map(s => {
      const v = parseFloat(s);
      if (isNaN(v)) throw new Error(`"${s}" is not a valid number`);
      return v;
    });
}

function loadExample(n) {
  if (n === 1) {
    document.getElementById('inp-a').value = '-1, -1';
    document.getElementById('inp-b').value = '2, 3, 2';
    document.getElementById('inp-c').value = '-1, -1';
    document.getElementById('inp-d').value = '1, 8, 1';
  } else {
    document.getElementById('inp-a').value = '-1, -1, -1';
    document.getElementById('inp-b').value = '2, 2, 2, 2';
    document.getElementById('inp-c').value = '-1, -1, -1';
    document.getElementById('inp-d').value = '6.25, 6.25, 6.25, 6.25';
  }
  hideResults();
}

function clearAll() {
  ['inp-a','inp-b','inp-c','inp-d'].forEach(id => document.getElementById(id).value = '');
  hideResults();
}

function hideResults() {
  document.getElementById('result-section').style.display = 'none';
  document.getElementById('error-box').style.display = 'none';
  document.getElementById('steps-panel').style.display = 'none';
  document.getElementById('toggle-label').textContent = '▶ Show Step-by-Step';
}

function showError(msg) {
  const box = document.getElementById('error-box');
  box.textContent = '⚠ ' + msg;
  box.style.display = 'block';
  document.getElementById('result-section').style.display = 'none';
}

async function solve() {
  document.getElementById('error-box').style.display = 'none';
  document.getElementById('result-section').style.display = 'none';

  let a, b, c, d;
  try {
    a = parseVector(document.getElementById('inp-a').value);
    b = parseVector(document.getElementById('inp-b').value);
    c = parseVector(document.getElementById('inp-c').value);
    d = parseVector(document.getElementById('inp-d').value);
  } catch (e) {
    showError('Input error: ' + e.message);
    return;
  }

  if (b.length < 2) { showError('Need at least 2 equations (main diagonal must have ≥ 2 values).'); return; }
  if (a.length !== b.length - 1) { showError(`Sub-diagonal must have ${b.length - 1} values, got ${a.length}.`); return; }
  if (c.length !== b.length - 1) { showError(`Super-diagonal must have ${b.length - 1} values, got ${c.length}.`); return; }
  if (d.length !== b.length) { showError(`RHS must have ${b.length} values, got ${d.length}.`); return; }

  try {
    const resp = await fetch('/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a, b, c, d })
    });
    const data = await resp.json();

    if (!resp.ok || data.error) {
      showError(data.error || 'Server error');
      return;
    }

    renderResults(data);
  } catch (err) {
    showError('Network error: ' + err.message);
  }
}

function renderResults(data) {
  // Solution chips
  const sol = document.getElementById('solution-display');
  sol.innerHTML = '';
  data.solution.forEach((v, i) => {
    const chip = document.createElement('div');
    chip.className = 'sol-chip';
    chip.innerHTML = `<span>x<sub>${i+1}</sub> =</span>${v}`;
    sol.appendChild(chip);
  });

  // Steps tables
  const fwdBody = document.getElementById('fwd-body');
  const bwdBody = document.getElementById('bwd-body');
  fwdBody.innerHTML = '';
  bwdBody.innerHTML = '';

  data.steps.forEach(s => {
    if (s.phase === 'forward') {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.i + 1}</td><td>${s.w !== null && s.w !== undefined ? s.w : '—'}</td><td>${s.c_prime}</td><td>${s.d_prime}</td>`;
      fwdBody.appendChild(tr);
    } else {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.i + 1}</td><td>${s.x}</td>`;
      bwdBody.appendChild(tr);
    }
  });

  // Sort backward steps front-to-back for display
  const bwdRows = Array.from(bwdBody.rows);
  bwdRows.sort((a, b) => parseInt(a.cells[0].textContent) - parseInt(b.cells[0].textContent));
  bwdRows.forEach(r => bwdBody.appendChild(r));

  document.getElementById('result-section').style.display = 'block';
  document.getElementById('steps-panel').style.display = 'none';
  document.getElementById('toggle-label').textContent = '▶ Show Step-by-Step';

  // Re-render MathJax in tables
  if (window.MathJax) MathJax.typesetPromise();
}

let stepsVisible = false;
function toggleSteps() {
  stepsVisible = !stepsVisible;
  document.getElementById('steps-panel').style.display = stepsVisible ? 'block' : 'none';
  document.getElementById('toggle-label').textContent = stepsVisible ? '▼ Hide Steps' : '▶ Show Step-by-Step';
  if (stepsVisible && window.MathJax) MathJax.typesetPromise();
}

// Smooth nav highlighting
const sections = document.querySelectorAll('section[id]');
const pills = document.querySelectorAll('.nav-pill');
window.addEventListener('scroll', () => {
  let cur = '';
  sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) cur = s.id; });
  pills.forEach(p => {
    p.classList.toggle('active', p.getAttribute('href') === '#' + cur);
  });
});
