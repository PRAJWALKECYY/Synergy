(() => {
  'use strict';

  // --- Helpers ---
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyText(text) {
    if (!text) return toast('Nothing to copy');
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard');
    } catch {
      toast('Copy failed — select and press Ctrl+C');
    }
  }

  // --- State ---
  const STORAGE_THEME = 'microtools_theme';
  const STORAGE_PINS = 'microtools_pins';
  const STORAGE_NOTES = 'microtools_scratchpad';

  let pins = JSON.parse(localStorage.getItem(STORAGE_PINS) || '[]');
  let activeToolId = null;
  let searchQuery = '';

  // --- Tool Definitions (Merged Core + Extra Tools) ---
  const CORE_TOOLS = [
    // 1. Text & Writing
    {
      id: 'word-counter',
      name: 'Word & Reading Counter',
      icon: '📝',
      category: 'Text & Writing',
      keywords: 'word character sentence paragraph reading time count',
      desc: 'Count words, characters, sentences, paragraphs, and estimated reading/speaking time.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Paste or type your text</label>
            <textarea id="wcInput" rows="8" placeholder="Start typing or paste text here..."></textarea>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-sm" id="wcClear">Clear</button>
              <button class="btn btn-sm" id="wcSample">Load Sample</button>
            </div>
            <div class="stat-grid" id="wcStats"></div>
          </div>`;
        const inp = $('#wcInput', root);
        const stats = $('#wcStats', root);
        const update = () => {
          const t = inp.value;
          const trimmed = t.trim();
          const words = trimmed ? trimmed.split(/\s+/).length : 0;
          const chars = t.length;
          const charsNoSpace = t.replace(/\s/g, '').length;
          const sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
          const paras = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
          const readMin = Math.max(words ? 1 : 0, Math.ceil(words / 200));
          stats.innerHTML = [
            ['Words', words],
            ['Characters', chars],
            ['No Spaces', charsNoSpace],
            ['Sentences', sentences],
            ['Paragraphs', paras],
            ['Read Time', `${readMin} min`]
          ].map(([l, v]) => `<div class="stat-box"><div class="stat-val">${v}</div><div class="stat-lbl">${l}</div></div>`).join('');
        };
        inp.addEventListener('input', update);
        $('#wcClear', root).onclick = () => { inp.value = ''; update(); };
        $('#wcSample', root).onclick = () => {
          inp.value = 'Micro-tools run directly in your browser. They are fast, private, and require zero setup!\n\nUse this counter to check article length, tweets, or essays.';
          update();
        };
        update();
      }
    },
    {
      id: 'case-converter',
      name: 'Case & Slug Converter',
      icon: 'Aa',
      category: 'Text & Writing',
      keywords: 'uppercase lowercase title camel snake kebab slug case',
      desc: 'Convert text between UPPER, lower, Title, camelCase, PascalCase, snake_case, kebab-case, and URL slugs.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Input Text</label>
            <textarea id="ccInput" rows="4" placeholder="Hello World Example String"></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-sm" data-mode="upper">UPPERCASE</button>
              <button class="btn btn-sm" data-mode="lower">lowercase</button>
              <button class="btn btn-sm" data-mode="title">Title Case</button>
              <button class="btn btn-sm" data-mode="sentence">Sentence case</button>
              <button class="btn btn-sm" data-mode="camel">camelCase</button>
              <button class="btn btn-sm" data-mode="pascal">PascalCase</button>
              <button class="btn btn-sm" data-mode="snake">snake_case</button>
              <button class="btn btn-sm" data-mode="kebab">kebab-case</button>
              <button class="btn btn-sm" data-mode="slug">url-slug</button>
            </div>
            <label class="field-label">Result</label>
            <textarea id="ccOutput" rows="4" readonly></textarea>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm" id="ccCopy">Copy Result</button>
            </div>
          </div>`;
        const inp = $('#ccInput', root);
        const out = $('#ccOutput', root);
        const words = (s) => s.trim().replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_\-]+/).filter(Boolean);
        root.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.onclick = () => {
            const v = inp.value;
            const m = btn.dataset.mode;
            if (m === 'upper') out.value = v.toUpperCase();
            else if (m === 'lower') out.value = v.toLowerCase();
            else if (m === 'title') out.value = v.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
            else if (m === 'sentence') out.value = v.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
            else if (m === 'camel') out.value = words(v).map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join('');
            else if (m === 'pascal') out.value = words(v).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
            else if (m === 'snake') out.value = words(v).map((w) => w.toLowerCase()).join('_');
            else if (m === 'kebab') out.value = words(v).map((w) => w.toLowerCase()).join('-');
            else if (m === 'slug') out.value = v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          };
        });
        $('#ccCopy', root).onclick = () => copyText(out.value);
      }
    },
    {
      id: 'text-cleaner',
      name: 'Text Cleaner & Deduplicator',
      icon: '🧹',
      category: 'Text & Writing',
      keywords: 'clean deduplicate sort lines strip html trim whitespace',
      desc: 'Remove duplicate lines, sort A–Z / Z–A, trim whitespace, remove empty lines, or strip HTML tags.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Input Lines / Text</label>
            <textarea id="tcInput" rows="7" placeholder="Paste list or messy text..."></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-sm" id="tcDedup">Remove Duplicates</button>
              <button class="btn btn-sm" id="tcSortAz">Sort A→Z</button>
              <button class="btn btn-sm" id="tcSortZa">Sort Z→A</button>
              <button class="btn btn-sm" id="tcTrim">Trim & Collapse Blank Lines</button>
              <button class="btn btn-sm" id="tcStripHtml">Strip HTML Tags</button>
              <button class="btn btn-primary btn-sm" id="tcCopy">Copy</button>
            </div>
          </div>`;
        const inp = $('#tcInput', root);
        const lines = () => inp.value.split(/\r?\n/);
        $('#tcDedup', root).onclick = () => { inp.value = [...new Set(lines())].join('\n'); toast('Duplicates removed'); };
        $('#tcSortAz', root).onclick = () => { inp.value = lines().sort((a, b) => a.localeCompare(b)).join('\n'); };
        $('#tcSortZa', root).onclick = () => { inp.value = lines().sort((a, b) => b.localeCompare(a)).join('\n'); };
        $('#tcTrim', root).onclick = () => { inp.value = lines().map((l) => l.trim()).filter(Boolean).join('\n'); };
        $('#tcStripHtml', root).onclick = () => {
          const doc = new DOMParser().parseFromString(inp.value, 'text/html');
          inp.value = doc.body.textContent || '';
        };
        $('#tcCopy', root).onclick = () => copyText(inp.value);
      }
    },
    {
      id: 'text-diff',
      name: 'Text Diff Checker',
      icon: '⇄',
      category: 'Text & Writing',
      keywords: 'diff compare text lines changes',
      desc: 'Compare two blocks of text line-by-line to spot additions and deletions.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Original Text</label>
                <textarea id="dfA" class="mono" rows="7" placeholder="Original lines..."></textarea>
              </div>
              <div>
                <label class="field-label">Modified Text</label>
                <textarea id="dfB" class="mono" rows="7" placeholder="Modified lines..."></textarea>
              </div>
            </div>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="dfRun">Compare</button>
            </div>
            <div id="dfOut" class="output-box" style="padding:8px 0"></div>
          </div>`;
        $('#dfRun', root).onclick = () => {
          const a = $('#dfA', root).value.split(/\r?\n/);
          const b = $('#dfB', root).value.split(/\r?\n/);
          const max = Math.max(a.length, b.length);
          const out = [];
          for (let i = 0; i < max; i++) {
            const la = a[i];
            const lb = b[i];
            if (la === lb) out.push(`<div class="diff-line diff-same">  ${esc(la ?? '')}</div>`);
            else {
              if (la !== undefined) out.push(`<div class="diff-line diff-del">- ${esc(la)}</div>`);
              if (lb !== undefined) out.push(`<div class="diff-line diff-add">+ ${esc(lb)}</div>`);
            }
          }
          $('#dfOut', root).innerHTML = out.join('') || '<div class="diff-line diff-same">No input</div>';
        };
      }
    },

    // 2. Developer & Data
    {
      id: 'json-formatter',
      name: 'JSON Formatter & Validator',
      icon: '{}',
      category: 'Developer & Data',
      keywords: 'json format prettify minify validate lint',
      desc: 'Validate, pretty-print (2 or 4 spaces), or minify JSON payloads locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">JSON Input</label>
            <textarea id="jsIn" class="mono" rows="10" placeholder='{"hello":"world","items":[1,2,3]}'></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="jsFmt2">Format (2 spaces)</button>
              <button class="btn btn-sm" id="jsFmt4">Format (4 spaces)</button>
              <button class="btn btn-sm" id="jsMin">Minify</button>
              <button class="btn btn-sm" id="jsCopy">Copy</button>
            </div>
            <div id="jsStatus"></div>
          </div>`;
        const inp = $('#jsIn', root);
        const st = $('#jsStatus', root);
        const run = (indent) => {
          try {
            const parsed = JSON.parse(inp.value);
            inp.value = indent === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
            st.innerHTML = `<span class="status-ok">✓ Valid JSON</span>`;
          } catch (e) {
            st.innerHTML = `<span class="status-err">✕ ${esc(e.message)}</span>`;
          }
        };
        $('#jsFmt2', root).onclick = () => run(2);
        $('#jsFmt4', root).onclick = () => run(4);
        $('#jsMin', root).onclick = () => run(0);
        $('#jsCopy', root).onclick = () => copyText(inp.value);
      }
    },
    {
      id: 'regex-tester',
      name: 'Regex Tester',
      icon: '.*',
      category: 'Developer & Data',
      keywords: 'regex regular expression match test pattern',
      desc: 'Test JavaScript regular expressions with live match highlighting and match counts.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Pattern</label>
                <input id="rxPat" type="text" class="mono" value="\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b" />
              </div>
              <div>
                <label class="field-label">Flags (e.g. gi, gm)</label>
                <input id="rxFlags" type="text" class="mono" value="g" />
              </div>
            </div>
            <div style="margin-top:12px">
              <label class="field-label">Test String</label>
              <textarea id="rxText" class="mono" rows="5">Contact support@example.com or admin@domain.org for info.</textarea>
            </div>
            <div id="rxStatus" style="margin:10px 0"></div>
            <label class="field-label">Highlighted Matches</label>
            <div id="rxOut" class="output-box"></div>
          </div>`;
        const pat = $('#rxPat', root);
        const flg = $('#rxFlags', root);
        const txt = $('#rxText', root);
        const st = $('#rxStatus', root);
        const out = $('#rxOut', root);
        const update = () => {
          try {
            const flags = flg.value.includes('g') ? flg.value : flg.value + 'g';
            const rx = new RegExp(pat.value, flags);
            const s = txt.value;
            let count = 0;
            let last = 0;
            let html = '';
            for (const m of s.matchAll(rx)) {
              if (m[0] === '') break;
              count++;
              html += esc(s.slice(last, m.index)) + `<mark class="rx-hit">${esc(m[0])}</mark>`;
              last = m.index + m[0].length;
            }
            html += esc(s.slice(last));
            out.innerHTML = html || esc(s);
            st.innerHTML = `<span class="status-ok">${count} match${count === 1 ? '' : 'es'}</span>`;
          } catch (e) {
            st.innerHTML = `<span class="status-err">Invalid regex: ${esc(e.message)}</span>`;
            out.textContent = txt.value;
          }
        };
        [pat, flg, txt].forEach((el) => el.addEventListener('input', update));
        update();
      }
    },
    {
      id: 'url-encoder',
      name: 'URL Encoder & Query Parser',
      icon: '🔗',
      category: 'Developer & Data',
      keywords: 'url encode decode query string params parser',
      desc: 'Encode/decode URLs and inspect query string parameters as key-value pairs.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">URL or Text</label>
            <textarea id="urlIn" class="mono" rows="4" placeholder="https://example.com/search?q=hello%20world&page=2"></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="urlEnc">Encode</button>
              <button class="btn btn-sm" id="urlDec">Decode</button>
              <button class="btn btn-sm" id="urlParse">Parse Query Params</button>
              <button class="btn btn-sm" id="urlCopy">Copy</button>
            </div>
            <div id="urlOut" class="output-box"></div>
          </div>`;
        const inp = $('#urlIn', root);
        const out = $('#urlOut', root);
        $('#urlEnc', root).onclick = () => { out.textContent = encodeURIComponent(inp.value); };
        $('#urlDec', root).onclick = () => {
          try { out.textContent = decodeURIComponent(inp.value); }
          catch { out.textContent = 'Malformed URI sequence'; }
        };
        $('#urlParse', root).onclick = () => {
          try {
            const u = new URL(inp.value.includes('://') ? inp.value : 'https://x.test/' + inp.value.replace(/^\?/, '?'));
            const entries = [...u.searchParams.entries()];
            out.textContent = entries.length ? entries.map(([k, v]) => `${k} = ${v}`).join('\n') : 'No query parameters found.';
          } catch (e) { out.textContent = e.message; }
        };
        $('#urlCopy', root).onclick = () => copyText(out.textContent);
      }
    },
    {
      id: 'markdown-preview',
      name: 'Markdown Live Preview',
      icon: 'M↓',
      category: 'Developer & Data',
      keywords: 'markdown html preview editor',
      desc: 'Write Markdown on the left and preview rendered HTML on the right.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Markdown</label>
                <textarea id="mdIn" class="mono" rows="12"># Hello Markdown\n\nWrite **bold**, *italic*, or \`inline code\`.\n\n- Item one\n- Item two\n\n> A simple client-side previewer.</textarea>
              </div>
              <div>
                <label class="field-label">Preview</label>
                <div id="mdOut" class="md-preview"></div>
              </div>
            </div>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm" id="mdCopyHtml">Copy HTML</button>
            </div>
          </div>`;
        const inp = $('#mdIn', root);
        const out = $('#mdOut', root);
        const parseMd = (md) => {
          let h = esc(md);
          h = h.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
          h = h.replace(/^### (.*)$/gm, '<h3>$1</h3>')
               .replace(/^## (.*)$/gm, '<h2>$1</h2>')
               .replace(/^# (.*)$/gm, '<h1>$1</h1>')
               .replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>')
               .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
               .replace(/\*(.+?)\*/g, '<em>$1</em>')
               .replace(/`([^`]+)`/g, '<code>$1</code>')
               .replace(/^- (.*)$/gm, '<li>$1</li>')
               .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
               .replace(/\n{2,}/g, '<br><br>');
          return h;
        };
        const update = () => { out.innerHTML = parseMd(inp.value); };
        inp.addEventListener('input', update);
        $('#mdCopyHtml', root).onclick = () => copyText(out.innerHTML);
        update();
      }
    },

    // 3. Security & Encoding
    {
      id: 'password-gen',
      name: 'Password Generator & Vault',
      icon: '🔑',
      category: 'Security & Encoding',
      keywords: 'password random secure generator vault firebase save',
      desc: 'Generate strong passwords with a strength meter and save them to your local or Firebase cloud vault.',
      render: (root) => {
        const LOCAL_VAULT = 'synergy_pw_vault';
        const LOCAL_FB_CFG = 'synergy_fb_config';
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Length: <span id="pwLenVal">16</span></label>
                <input id="pwLen" type="range" min="6" max="64" value="16" />
              </div>
              <div class="row" style="align-items:center;padding-top:14px">
                <label><input type="checkbox" id="pwUpper" checked /> A-Z</label>
                <label><input type="checkbox" id="pwLower" checked /> a-z</label>
                <label><input type="checkbox" id="pwNum" checked /> 0-9</label>
                <label><input type="checkbox" id="pwSym" checked /> !@#$%</label>
              </div>
            </div>
            <div class="row" style="margin:14px 0">
              <button class="btn btn-primary btn-sm" id="pwGen">Generate</button>
              <button class="btn btn-sm" id="pwCopy">Copy</button>
              <span id="pwStrengthLbl" style="font-size:0.8rem;color:var(--text-muted)"></span>
            </div>
            <div id="pwOut" class="output-box" style="font-size:1.1rem"></div>
            <div class="strength-bar"><div id="pwStrengthBar" class="strength-fill"></div></div>
          </div>

          <div class="panel">
            <div class="row" style="justify-content:space-between;margin-bottom:12px">
              <div>
                <h3 style="margin:0;font-size:1rem">Password Vault</h3>
                <small id="vaultModeLbl" style="color:var(--text-muted)">Local Browser Vault (Sign in to Firebase to sync across devices)</small>
              </div>
              <div id="fbAuthControls" class="row"></div>
            </div>

            <div class="grid-3">
              <div><label class="field-label">Site / Label</label><input id="pwLabel" type="text" placeholder="e.g. GitHub, Gmail" /></div>
              <div><label class="field-label">Username / Email (optional)</label><input id="pwUser" type="text" placeholder="you@example.com" /></div>
              <div style="display:flex;align-items:end"><button class="btn btn-primary btn-sm" id="pwSave" style="width:100%;justify-content:center">Save Password</button></div>
            </div>

            <div id="pwVaultList" style="margin-top:14px"></div>

            <details class="fb-setup">
              <summary>⚙ Firebase Cloud Sync Setup (Firestore + Auth)</summary>
              <p style="font-size:0.8rem;color:var(--text-muted);margin:8px 0">
                Paste your Firebase Web App config JSON below (or set it in <code>firebase-config.js</code>) to sync saved passwords privately per signed-in user in Firestore.
              </p>
              <textarea id="fbCfgIn" class="mono" rows="5" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'></textarea>
              <div class="row" style="margin-top:8px">
                <button class="btn btn-primary btn-sm" id="fbCfgSave">Save &amp; Connect Firebase</button>
                <button class="btn btn-sm" id="fbCfgClear">Disconnect / Reset</button>
              </div>
            </details>
          </div>`;

        const len = $('#pwLen', root);
        const lenVal = $('#pwLenVal', root);
        const out = $('#pwOut', root);
        const sBar = $('#pwStrengthBar', root);
        const sLbl = $('#pwStrengthLbl', root);

        const updateStrength = (pw) => {
          let score = 0;
          if (pw.length >= 10) score++;
          if (pw.length >= 16) score++;
          if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
          if (/\d/.test(pw)) score++;
          if (/[^A-Za-z0-9]/.test(pw)) score++;
          const pct = Math.min(100, score * 20);
          const color = score <= 2 ? 'var(--danger)' : score === 3 ? 'var(--warning)' : 'var(--success)';
          const label = score <= 2 ? 'Weak' : score === 3 ? 'Fair' : score === 4 ? 'Strong' : 'Very Strong';
          sBar.style.width = `${pct}%`;
          sBar.style.background = color;
          sLbl.textContent = `Strength: ${label}`;
        };

        const gen = () => {
          lenVal.textContent = len.value;
          let chars = '';
          if ($('#pwUpper', root).checked) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
          if ($('#pwLower', root).checked) chars += 'abcdefghijklmnopqrstuvwxyz';
          if ($('#pwNum', root).checked) chars += '0123456789';
          if ($('#pwSym', root).checked) chars += '!@#$%^&*()-_=+[]{}';
          if (!chars) return (out.textContent = 'Select at least one character set.');
          const arr = new Uint32Array(Number(len.value));
          crypto.getRandomValues(arr);
          const pw = [...arr].map((n) => chars[n % chars.length]).join('');
          out.textContent = pw;
          updateStrength(pw);
        };
        len.oninput = gen;
        $('#pwGen', root).onclick = gen;
        $('#pwCopy', root).onclick = () => copyText(out.textContent);
        gen();

        // --- Vault & Firebase Logic ---
        let fbAuth = null;
        let fbDb = null;
        let currentUser = null;

        const getConfig = () => {
          try {
            const saved = JSON.parse(localStorage.getItem(LOCAL_FB_CFG) || 'null');
            if (saved && saved.apiKey && saved.projectId) return saved;
          } catch {}
          if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.FIREBASE_CONFIG.projectId) {
            return window.FIREBASE_CONFIG;
          }
          return null;
        };

        const loadScriptOnce = (src) => new Promise((res, rej) => {
          if (document.querySelector(`script[src="${src}"]`)) return res();
          const s = document.createElement('script');
          s.src = src; s.onload = res; s.onerror = () => rej(new Error(`Failed to load ${src}`));
          document.head.appendChild(s);
        });

        const renderItems = (items) => {
          const list = $('#pwVaultList', root);
          if (!items.length) {
            list.innerHTML = `<p style="color:var(--text-muted);font-size:0.84rem;margin:0">No saved passwords yet.</p>`;
            return;
          }
          list.innerHTML = items.map((it) => `
            <div class="vault-item">
              <div class="vault-meta">
                <strong>${esc(it.label)}</strong>
                <small>${esc(it.username || 'No username')}</small>
              </div>
              <div class="row">
                <code class="mono" data-pw="${esc(it.password)}" data-shown="0">••••••••••••</code>
                <button class="btn btn-sm" data-toggle>Show</button>
                <button class="btn btn-sm" data-cp="${esc(it.password)}">Copy</button>
                <button class="btn btn-sm" data-del="${esc(it.id)}">✕</button>
              </div>
            </div>`).join('');

          list.querySelectorAll('[data-toggle]').forEach((b) => {
            b.onclick = () => {
              const code = b.previousElementSibling;
              const shown = code.dataset.shown === '1';
              code.textContent = shown ? '••••••••••••' : code.dataset.pw;
              code.dataset.shown = shown ? '0' : '1';
              b.textContent = shown ? 'Show' : 'Hide';
            };
          });
          list.querySelectorAll('[data-cp]').forEach((b) => { b.onclick = () => copyText(b.dataset.cp); });
          list.querySelectorAll('[data-del]').forEach((b) => {
            b.onclick = async () => {
              const id = b.dataset.del;
              if (fbDb && currentUser) {
                await fbDb.collection('users').doc(currentUser.uid).collection('passwords').doc(id).delete();
                toast('Deleted from Firebase');
              } else {
                const cur = JSON.parse(localStorage.getItem(LOCAL_VAULT) || '[]').filter((x) => x.id !== id);
                localStorage.setItem(LOCAL_VAULT, JSON.stringify(cur));
                renderItems(cur);
              }
            };
          });
        };

        const loadLocal = () => renderItems(JSON.parse(localStorage.getItem(LOCAL_VAULT) || '[]'));

        const initFirebase = async () => {
          const cfg = getConfig();
          const authBox = $('#fbAuthControls', root);
          const modeLbl = $('#vaultModeLbl', root);
          if (cfg) $('#fbCfgIn', root).value = JSON.stringify(cfg, null, 2);

          if (!cfg) {
            authBox.innerHTML = '';
            modeLbl.textContent = 'Local Browser Vault (Connect Firebase below for cloud sync)';
            loadLocal();
            return;
          }

          try {
            modeLbl.textContent = 'Connecting to Firebase...';
            await loadScriptOnce('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js');
            await loadScriptOnce('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth-compat.js');
            await loadScriptOnce('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-compat.js');

            if (!window.firebase.apps.length) window.firebase.initializeApp(cfg);
            fbAuth = window.firebase.auth();
            fbDb = window.firebase.firestore();

            fbAuth.onAuthStateChanged((user) => {
              currentUser = user;
              if (!user) {
                modeLbl.textContent = 'Firebase connected — Sign in to sync your passwords';
                authBox.innerHTML = `<button class="btn btn-primary btn-sm" id="fbGoogleBtn">Sign in with Google</button>`;
                $('#fbGoogleBtn', root).onclick = () => {
                  const provider = new window.firebase.auth.GoogleAuthProvider();
                  fbAuth.signInWithPopup(provider).catch((e) => toast(e.message));
                };
                loadLocal();
              } else {
                modeLbl.textContent = `Synced to Firebase (${user.email || user.uid})`;
                authBox.innerHTML = `<button class="btn btn-sm" id="fbSignOutBtn">Sign Out</button>`;
                $('#fbSignOutBtn', root).onclick = () => fbAuth.signOut();
                fbDb.collection('users').doc(user.uid).collection('passwords')
                  .orderBy('createdAt', 'desc')
                  .onSnapshot((snap) => {
                    renderItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
                  }, (err) => toast(err.message));
              }
            });
          } catch (e) {
            modeLbl.textContent = `Firebase error: ${e.message}`;
            loadLocal();
          }
        };

        $('#pwSave', root).onclick = async () => {
          const label = $('#pwLabel', root).value.trim();
          const username = $('#pwUser', root).value.trim();
          const password = out.textContent.trim();
          if (!label || !password) return toast('Enter a site/label first');

          if (fbDb && currentUser) {
            await fbDb.collection('users').doc(currentUser.uid).collection('passwords').add({
              label, username, password, createdAt: Date.now()
            });
            toast('Saved to Firebase Vault');
          } else {
            const cur = JSON.parse(localStorage.getItem(LOCAL_VAULT) || '[]');
            cur.unshift({ id: String(Date.now()), label, username, password });
            localStorage.setItem(LOCAL_VAULT, JSON.stringify(cur));
            renderItems(cur);
            toast('Saved to Local Vault');
          }
          $('#pwLabel', root).value = '';
          $('#pwUser', root).value = '';
        };

        $('#fbCfgSave', root).onclick = () => {
          try {
            const parsed = JSON.parse($('#fbCfgIn', root).value);
            if (!parsed.apiKey || !parsed.projectId) throw new Error('Missing apiKey or projectId');
            localStorage.setItem(LOCAL_FB_CFG, JSON.stringify(parsed));
            toast('Firebase config saved!');
            initFirebase();
          } catch (e) { toast('Invalid JSON: ' + e.message); }
        };

        $('#fbCfgClear', root).onclick = () => {
          localStorage.removeItem(LOCAL_FB_CFG);
          $('#fbCfgIn', root).value = '';
          toast('Cleared saved Firebase config');
          initFirebase();
        };

        initFirebase();
      }
    },
    {
      id: 'uuid-gen',
      name: 'UUID & Token Generator',
      icon: '🆔',
      category: 'Security & Encoding',
      keywords: 'uuid guid v4 random token hex',
      desc: 'Generate batches of standard UUID v4 identifiers and random hex tokens.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="row" style="margin-bottom:12px">
              <button class="btn btn-primary btn-sm" id="uu1">Generate 1 UUID</button>
              <button class="btn btn-sm" id="uu10">Generate 10 UUIDs</button>
              <button class="btn btn-sm" id="uuHex">32-byte Hex Token</button>
              <button class="btn btn-sm" id="uuCopy">Copy All</button>
            </div>
            <div id="uuOut" class="output-box"></div>
          </div>`;
        const out = $('#uuOut', root);
        const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
          return (c === 'x' ? r : (r & 3 | 8)).toString(16);
        });
        $('#uu1', root).onclick = () => { out.textContent = uuid(); };
        $('#uu10', root).onclick = () => { out.textContent = Array.from({ length: 10 }, uuid).join('\n'); };
        $('#uuHex', root).onclick = () => {
          const b = new Uint8Array(32);
          crypto.getRandomValues(b);
          out.textContent = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
        };
        $('#uuCopy', root).onclick = () => copyText(out.textContent);
        out.textContent = uuid();
      }
    },
    {
      id: 'base64',
      name: 'Base64 Encoder & Decoder',
      icon: 'B64',
      category: 'Security & Encoding',
      keywords: 'base64 encode decode utf8 file data url',
      desc: 'UTF-8 safe Base64 text encoding/decoding plus file-to-Base64 data URL conversion.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Input</label>
            <textarea id="b64In" class="mono" rows="5" placeholder="Enter text or Base64 string..."></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="b64Enc">Encode</button>
              <button class="btn btn-sm" id="b64Dec">Decode</button>
              <label class="btn btn-sm" style="cursor:pointer">
                File → Data URL <input type="file" id="b64File" hidden />
              </label>
              <button class="btn btn-sm" id="b64Copy">Copy Output</button>
            </div>
            <label class="field-label">Output</label>
            <textarea id="b64Out" class="mono" rows="5" readonly></textarea>
          </div>`;
        const inp = $('#b64In', root);
        const out = $('#b64Out', root);
        $('#b64Enc', root).onclick = () => {
          const bytes = new TextEncoder().encode(inp.value);
          out.value = btoa(String.fromCharCode(...bytes));
        };
        $('#b64Dec', root).onclick = () => {
          try {
            const bin = atob(inp.value.trim());
            const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
            out.value = new TextDecoder().decode(bytes);
          } catch { out.value = 'Invalid Base64 string'; }
        };
        $('#b64File', root).onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => { out.value = r.result; };
          r.readAsDataURL(f);
        };
        $('#b64Copy', root).onclick = () => copyText(out.value);
      }
    },
    {
      id: 'hash-jwt',
      name: 'SHA Hash & JWT Decoder',
      icon: '#️⃣',
      category: 'Security & Encoding',
      keywords: 'sha256 sha512 sha1 hash digest jwt token decode',
      desc: 'Compute SHA-1 / SHA-256 / SHA-512 hashes via WebCrypto or decode JWT payloads.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Text to Hash or JWT Token to Decode</label>
            <textarea id="hjIn" class="mono" rows="4" placeholder="Paste text or a JWT (eyJ...)"></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" data-alg="SHA-256">SHA-256</button>
              <button class="btn btn-sm" data-alg="SHA-512">SHA-512</button>
              <button class="btn btn-sm" data-alg="SHA-1">SHA-1</button>
              <button class="btn btn-sm" id="hjJwt">Decode JWT</button>
              <button class="btn btn-sm" id="hjCopy">Copy</button>
            </div>
            <div id="hjOut" class="output-box"></div>
          </div>`;
        const inp = $('#hjIn', root);
        const out = $('#hjOut', root);
        root.querySelectorAll('[data-alg]').forEach((b) => {
          b.onclick = async () => {
            const buf = await crypto.subtle.digest(b.dataset.alg, new TextEncoder().encode(inp.value));
            out.textContent = [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
          };
        });
        $('#hjJwt', root).onclick = () => {
          try {
            const parts = inp.value.trim().split('.');
            if (parts.length < 2) throw new Error('Not a valid JWT');
            const dec = (s) => JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/')));
            out.textContent = JSON.stringify({ header: dec(parts[0]), payload: dec(parts[1]) }, null, 2);
          } catch (e) { out.textContent = e.message; }
        };
        $('#hjCopy', root).onclick = () => copyText(out.textContent);
      }
    },

    // 4. Time, Math & Converters
    {
      id: 'timestamp',
      name: 'Unix Timestamp Converter',
      icon: '⏱️',
      category: 'Time & Converters',
      keywords: 'unix epoch timestamp date iso utc timezone',
      desc: 'Live Unix epoch clock and instant conversion between timestamps and human-readable dates.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="stat-box" style="margin-bottom:16px">
              <div class="stat-val mono" id="tsNow">${Math.floor(Date.now() / 1000)}</div>
              <div class="stat-lbl">Current Unix Timestamp (seconds)</div>
            </div>
            <div class="grid-2">
              <div>
                <label class="field-label">Unix Timestamp (sec or ms)</label>
                <input id="tsNum" type="number" class="mono" value="${Math.floor(Date.now() / 1000)}" />
                <button class="btn btn-sm" id="tsToDate" style="margin-top:8px">To Date →</button>
              </div>
              <div>
                <label class="field-label">ISO / Date String</label>
                <input id="tsStr" type="text" class="mono" value="${new Date().toISOString()}" />
                <button class="btn btn-sm" id="tsToUnix" style="margin-top:8px">← To Unix</button>
              </div>
            </div>
            <div id="tsOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const nowEl = $('#tsNow', root);
        const interval = setInterval(() => {
          if (!document.body.contains(nowEl)) return clearInterval(interval);
          nowEl.textContent = Math.floor(Date.now() / 1000);
        }, 1000);
        const out = $('#tsOut', root);
        $('#tsToDate', root).onclick = () => {
          const n = Number($('#tsNum', root).value);
          const ms = String(Math.abs(n)).length > 11 ? n : n * 1000;
          const d = new Date(ms);
          out.textContent = isNaN(d) ? 'Invalid timestamp' : `UTC:   ${d.toUTCString()}\nISO:   ${d.toISOString()}\nLocal: ${d.toString()}`;
        };
        $('#tsToUnix', root).onclick = () => {
          const d = new Date($('#tsStr', root).value);
          out.textContent = isNaN(d) ? 'Invalid date' : `Seconds: ${Math.floor(d.getTime() / 1000)}\nMillis:  ${d.getTime()}`;
        };
      }
    },
    {
      id: 'unit-base',
      name: 'Unit & Number Base Converter',
      icon: '📐',
      category: 'Time & Converters',
      keywords: 'convert unit length weight temperature bytes binary hex decimal',
      desc: 'Convert length, weight, temperature, data sizes, and number bases (Bin/Oct/Dec/Hex).',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <h3 style="margin-top:0">Quick Unit Converter</h3>
            <div class="grid-3">
              <div>
                <label class="field-label">Value</label>
                <input id="ucVal" type="number" value="10" />
              </div>
              <div>
                <label class="field-label">Conversion</label>
                <select id="ucType">
                  <option value="km_mi">Kilometers → Miles</option>
                  <option value="mi_km">Miles → Kilometers</option>
                  <option value="kg_lb">Kilograms → Pounds</option>
                  <option value="lb_kg">Pounds → Kilograms</option>
                  <option value="c_f">Celsius → Fahrenheit</option>
                  <option value="f_c">Fahrenheit → Celsius</option>
                  <option value="gb_mb">Gigabytes → Megabytes</option>
                </select>
              </div>
              <div>
                <label class="field-label">Result</label>
                <div id="ucRes" class="output-box" style="min-height:40px"></div>
              </div>
            </div>
          </div>
          <div class="panel">
            <h3 style="margin-top:0">Number Base Converter</h3>
            <div class="grid-2">
              <div>
                <label class="field-label">Decimal</label>
                <input id="nbDec" type="text" class="mono" value="255" />
              </div>
              <div>
                <label class="field-label">Hexadecimal</label>
                <input id="nbHex" type="text" class="mono" value="ff" />
              </div>
              <div>
                <label class="field-label">Binary</label>
                <input id="nbBin" type="text" class="mono" value="11111111" />
              </div>
              <div>
                <label class="field-label">Octal</label>
                <input id="nbOct" type="text" class="mono" value="377" />
              </div>
            </div>
          </div>`;
        const val = $('#ucVal', root);
        const typ = $('#ucType', root);
        const res = $('#ucRes', root);
        const calc = () => {
          const x = parseFloat(val.value) || 0;
          const map = {
            km_mi: `${(x * 0.621371).toFixed(4)} mi`,
            mi_km: `${(x * 1.60934).toFixed(4)} km`,
            kg_lb: `${(x * 2.20462).toFixed(4)} lb`,
            lb_kg: `${(x * 0.453592).toFixed(4)} kg`,
            c_f: `${((x * 9) / 5 + 32).toFixed(2)} °F`,
            f_c: `${(((x - 32) * 5) / 9).toFixed(2)} °C`,
            gb_mb: `${(x * 1024).toFixed(2)} MB`
          };
          res.textContent = map[typ.value];
        };
        val.oninput = calc; typ.onchange = calc; calc();

        const fields = [
          ['#nbDec', 10], ['#nbHex', 16], ['#nbBin', 2], ['#nbOct', 8]
        ];
        fields.forEach(([sel, base]) => {
          $(sel, root).addEventListener('input', (e) => {
            const n = parseInt(e.target.value.trim(), base);
            if (isNaN(n)) return;
            fields.forEach(([s2, b2]) => {
              if (s2 !== sel) $(s2, root).value = n.toString(b2);
            });
          });
        });
      }
    },
    {
      id: 'percent-tip',
      name: 'Percentage & Bill Split Calculator',
      icon: '%',
      category: 'Time & Converters',
      keywords: 'percentage discount tip bill split calculator math',
      desc: 'Calculate percentages, discounts, and split bills with tips.',
      render: (root) => {
        root.innerHTML = `
          <div class="grid-2">
            <div class="panel">
              <h3 style="margin-top:0">Percentage Calculator</h3>
              <label class="field-label">What is X% of Y?</label>
              <div class="row" style="margin-bottom:10px">
                <input id="pcX" type="number" value="15" style="width:90px" /> <span>% of</span>
                <input id="pcY" type="number" value="240" style="width:110px" />
              </div>
              <div id="pcRes" class="output-box"></div>
            </div>
            <div class="panel">
              <h3 style="margin-top:0">Tip & Split</h3>
              <div class="grid-3">
                <div><label class="field-label">Bill ($)</label><input id="tpBill" type="number" value="80" /></div>
                <div><label class="field-label">Tip (%)</label><input id="tpPct" type="number" value="15" /></div>
                <div><label class="field-label">People</label><input id="tpPpl" type="number" value="4" min="1" /></div>
              </div>
              <div id="tpRes" class="output-box" style="margin-top:12px"></div>
            </div>
          </div>`;
        const updPc = () => {
          const x = parseFloat($('#pcX', root).value) || 0;
          const y = parseFloat($('#pcY', root).value) || 0;
          $('#pcRes', root).textContent = `${x}% of ${y} = ${((x / 100) * y).toFixed(2)}\nAfter ${x}% off: ${(y - (x / 100) * y).toFixed(2)}`;
        };
        const updTp = () => {
          const b = parseFloat($('#tpBill', root).value) || 0;
          const p = parseFloat($('#tpPct', root).value) || 0;
          const n = Math.max(1, parseInt($('#tpPpl', root).value, 10) || 1);
          const tip = (b * p) / 100;
          const tot = b + tip;
          $('#tpRes', root).textContent = `Tip: $${tip.toFixed(2)} | Total: $${tot.toFixed(2)}\nPer Person: $${(tot / n).toFixed(2)}`;
        };
        ['#pcX', '#pcY'].forEach((s) => $(s, root).oninput = updPc);
        ['#tpBill', '#tpPct', '#tpPpl'].forEach((s) => $(s, root).oninput = updTp);
        updPc(); updTp();
      }
    },

    // 5. Design, Media & Everyday
    {
      id: 'color-contrast',
      name: 'Color & Contrast Checker',
      icon: '🎨',
      category: 'Design & Everyday',
      keywords: 'color hex rgb hsl contrast wcag picker',
      desc: 'Convert HEX/RGB/HSL and check WCAG AA/AAA text contrast ratios.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Foreground (Text)</label>
                <div class="row">
                  <input id="colFgPick" type="color" value="#e6edf3" style="width:48px;height:40px;padding:2px" />
                  <input id="colFgHex" type="text" class="mono" value="#e6edf3" />
                </div>
              </div>
              <div>
                <label class="field-label">Background</label>
                <div class="row">
                  <input id="colBgPick" type="color" value="#0d1117" style="width:48px;height:40px;padding:2px" />
                  <input id="colBgHex" type="text" class="mono" value="#0d1117" />
                </div>
              </div>
            </div>
            <div id="colPreview" style="margin-top:16px;padding:20px;border-radius:8px;border:1px solid var(--border)">
              <strong style="font-size:1.1rem">Sample Preview Text</strong>
              <p style="margin:6px 0 0">The quick brown fox jumps over the lazy dog.</p>
            </div>
            <div id="colStats" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const hexToRgb = (hex) => {
          const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
          return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
        };
        const lum = ([r, g, b]) => {
          const a = [r, g, b].map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          });
          return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
        };
        const update = () => {
          const fg = $('#colFgHex', root).value;
          const bg = $('#colBgHex', root).value;
          const r1 = hexToRgb(fg), r2 = hexToRgb(bg);
          if (!r1 || !r2) return;
          $('#colPreview', root).style.color = fg;
          $('#colPreview', root).style.background = bg;
          const l1 = lum(r1), l2 = lum(r2);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          $('#colStats', root).textContent =
            `Contrast Ratio: ${ratio.toFixed(2)}:1\n` +
            `WCAG AA Normal (>= 4.5): ${ratio >= 4.5 ? 'PASS' : 'FAIL'}\n` +
            `WCAG AAA Normal (>= 7.0): ${ratio >= 7.0 ? 'PASS' : 'FAIL'}\n` +
            `FG RGB: rgb(${r1.join(', ')}) | BG RGB: rgb(${r2.join(', ')})`;
        };
        $('#colFgPick', root).oninput = (e) => { $('#colFgHex', root).value = e.target.value; update(); };
        $('#colBgPick', root).oninput = (e) => { $('#colBgHex', root).value = e.target.value; update(); };
        $('#colFgHex', root).oninput = update;
        $('#colBgHex', root).oninput = update;
        update();
      }
    },
    {
      id: 'image-compressor',
      name: 'Image Compressor & Resizer',
      icon: '🖼️',
      category: 'Design & Everyday',
      keywords: 'image compress resize jpg webp png canvas',
      desc: 'Resize and compress images 100% locally using HTML5 Canvas.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="imgDrop">
              Click or drop an image (PNG, JPG, WebP)
              <input type="file" id="imgFile" accept="image/*" hidden />
            </label>
            <div class="grid-3" style="margin-top:14px">
              <div>
                <label class="field-label">Quality (<span id="imgQVal">0.8</span>)</label>
                <input id="imgQ" type="range" min="0.1" max="1" step="0.05" value="0.8" />
              </div>
              <div>
                <label class="field-label">Max Width (px)</label>
                <input id="imgMaxW" type="number" value="1600" />
              </div>
              <div>
                <label class="field-label">Format</label>
                <select id="imgFmt">
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
            </div>
            <div id="imgInfo" class="output-box" style="margin-top:12px">No image loaded yet.</div>
            <div class="row" style="margin-top:10px">
              <a id="imgDl" class="btn btn-primary btn-sm hidden" download="compressed.webp">Download Compressed</a>
            </div>
          </div>`;
        let currentImg = null;
        let origSize = 0;
        const process = () => {
          if (!currentImg) return;
          const maxW = Math.max(50, parseInt($('#imgMaxW', root).value, 10) || 1600);
          const q = parseFloat($('#imgQ', root).value);
          $('#imgQVal', root).textContent = q;
          const fmt = $('#imgFmt', root).value;
          const scale = currentImg.width > maxW ? maxW / currentImg.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(currentImg.width * scale);
          canvas.height = Math.round(currentImg.height * scale);
          canvas.getContext('2d').drawImage(currentImg, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const ext = fmt.split('/')[1];
            const dl = $('#imgDl', root);
            dl.href = url;
            dl.download = `compressed.${ext}`;
            dl.classList.remove('hidden');
            const pct = origSize ? (((origSize - blob.size) / origSize) * 100).toFixed(1) : 0;
            $('#imgInfo', root).textContent =
              `Dimensions: ${canvas.width} × ${canvas.height}\n` +
              `Original: ${(origSize / 1024).toFixed(1)} KB → Output: ${(blob.size / 1024).toFixed(1)} KB (${pct}% saved)`;
          }, fmt, q);
        };
        const loadFile = (f) => {
          if (!f) return;
          origSize = f.size;
          const img = new Image();
          img.onload = () => { currentImg = img; process(); };
          img.src = URL.createObjectURL(f);
        };
        $('#imgFile', root).onchange = (e) => loadFile(e.target.files[0]);
        const drop = $('#imgDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); loadFile(e.dataTransfer.files[0]); };
        ['#imgQ', '#imgMaxW', '#imgFmt'].forEach((s) => $(s, root).oninput = process);
      }
    },
    {
      id: 'pomodoro-notes',
      name: 'Pomodoro Timer & Scratchpad',
      icon: '🍅',
      category: 'Design & Everyday',
      keywords: 'pomodoro timer focus notes scratchpad localstorage',
      desc: 'A distraction-free 25/5/15 focus timer with an auto-saved browser scratchpad.',
      render: (root) => {
        root.innerHTML = `
          <div class="grid-2">
            <div class="panel">
              <h3 style="margin-top:0">Focus Timer</h3>
              <div class="row" style="justify-content:center">
                <button class="btn btn-sm" data-min="25">Focus (25m)</button>
                <button class="btn btn-sm" data-min="5">Short Break (5m)</button>
                <button class="btn btn-sm" data-min="15">Long Break (15m)</button>
              </div>
              <div class="timer-display" id="pmDisplay">25:00</div>
              <div class="row" style="justify-content:center">
                <button class="btn btn-primary btn-sm" id="pmStart">Start</button>
                <button class="btn btn-sm" id="pmPause">Pause</button>
                <button class="btn btn-sm" id="pmReset">Reset</button>
              </div>
            </div>
            <div class="panel">
              <h3 style="margin-top:0">Quick Scratchpad (Auto-saved)</h3>
              <textarea id="pmNotes" rows="10" placeholder="Jot down quick notes, links, or tasks..."></textarea>
            </div>
          </div>`;
        let secs = 25 * 60;
        let baseSecs = secs;
        let timer = null;
        const disp = $('#pmDisplay', root);
        const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        const beep = () => {
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            osc.frequency.value = 660;
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.25);
          } catch {}
        };
        root.querySelectorAll('[data-min]').forEach((b) => {
          b.onclick = () => {
            clearInterval(timer); timer = null;
            baseSecs = Number(b.dataset.min) * 60;
            secs = baseSecs;
            disp.textContent = fmt(secs);
          };
        });
        $('#pmStart', root).onclick = () => {
          if (timer) return;
          timer = setInterval(() => {
            if (!document.body.contains(disp)) return clearInterval(timer);
            secs--;
            disp.textContent = fmt(Math.max(0, secs));
            if (secs <= 0) { clearInterval(timer); timer = null; beep(); toast('Timer finished!'); }
          }, 1000);
        };
        $('#pmPause', root).onclick = () => { clearInterval(timer); timer = null; };
        $('#pmReset', root).onclick = () => { clearInterval(timer); timer = null; secs = baseSecs; disp.textContent = fmt(secs); };

        const notes = $('#pmNotes', root);
        notes.value = localStorage.getItem(STORAGE_NOTES) || '';
        notes.oninput = () => localStorage.setItem(STORAGE_NOTES, notes.value);
      }
    }
  ];

  const CAT_REMAP = {
    'image-compressor': 'Images', 'image-crop': 'Images', 'image-converter': 'Images', 'exif-strip': 'Images', 'favicon-gen': 'Images', 'image-filters': 'Images', 'svg-to-png': 'Images',
    'pdf-to-word': 'PDF', 'pdf-merge': 'PDF', 'pdf-split': 'PDF', 'pdf-sign': 'PDF', 'pdf-watermark': 'PDF', 'pdf-rotate': 'PDF', 'images-to-pdf': 'PDF', 'pdf-to-images': 'PDF',
    'csv-excel': 'Data', 'json-formatter': 'Data', 'json-csv': 'Data', 'json-yaml': 'Data', 'mock-data': 'Data', 'json-flatten': 'Data',
    'regex-tester': 'Developer', 'text-diff': 'Developer', 'base64': 'Developer', 'url-encoder': 'Developer', 'cron-explainer': 'Developer', 'subnet-calc': 'Developer', 'curl-fetch': 'Developer', 'html-entity': 'Developer',
    'word-counter': 'Text', 'case-converter': 'Text', 'text-cleaner': 'Text', 'find-replace': 'Text', 'markdown-preview': 'Text', 'extract-emails-urls': 'Text',
    'color-contrast': 'Design', 'css-gradient-shadow': 'Design', 'aspect-ratio': 'Design', 'px-rem': 'Design', 'css-shadow-glass': 'Design', 'type-scale': 'Design',
    'zip-tool': 'Files', 'file-hex': 'Files', 'file-sha256': 'Files',
    'qr-generator': 'Utilities', 'qr-scanner': 'Utilities', 'barcode-gen': 'Utilities', 'image-ocr': 'Utilities', 'timestamp': 'Utilities', 'meeting-tz': 'Utilities', 'unit-base': 'Utilities', 'age-date': 'Utilities', 'pomodoro-notes': 'Utilities',
    'invoice-gen': 'Business', 'resume-builder': 'Business', 'percent-tip': 'Business', 'loan-emi': 'Business', 'margin-breakeven': 'Business',
    'og-preview': 'Social', 'social-avatar': 'Social',
    'password-gen': 'Security', 'uuid-gen': 'Security', 'hash-jwt': 'Security', 'aes-encrypt': 'Security',
    'audio-tts': 'Media', 'tone-gen': 'Media', 'video-frame': 'Media'
  };

  const BASE_TOOLS = [...(window.EXTRA_TOOLS || []), ...(window.MORE_TOOLS || []), ...(window.JELLY_TOOLS || []), ...(window.CATALOG_TOOLS || []), ...(window.PACK_TOOLS || []), ...(window.IMAGE_TOOLS || []), ...CORE_TOOLS].map((t) => ({
    ...t,
    category: CAT_REMAP[t.id] || t.category
  }));

  const baseMap = new Map(BASE_TOOLS.map((t) => [t.id, t]));
  const findBase = (id) => baseMap.get(id);
  const TOOLS_BY_ID = new Map(BASE_TOOLS.map((t) => [t.id, t]));

  (window.JELLY_500_CATALOG || []).forEach((item) => {
    if (TOOLS_BY_ID.has(item.id)) return;
    const renderFn = window.RESOLVE_JELLY_RENDER ? window.RESOLVE_JELLY_RENDER(item, findBase) : null;
    if (!renderFn) return;
    TOOLS_BY_ID.set(item.id, {
      id: item.id,
      name: item.name,
      icon: item.name.slice(0, 2).toUpperCase(),
      category: item.category,
      keywords: `${item.name} ${item.id.replace(/-/g, ' ')} ${item.category}`.toLowerCase(),
      desc: item.desc,
      render: renderFn
    });
  });

  const TOOLS = [...TOOLS_BY_ID.values()];

  const STORAGE_RECENT = 'synergy_recent';
  let recentIds = JSON.parse(localStorage.getItem(STORAGE_RECENT) || '[]');
  let activeCategory = null;

  const CAT_META = {
    'Images':    { num: '01', color: 'var(--acid)',   desc: 'Compress, resize, crop, apply filters, strip EXIF, rasterize SVGs, and build favicons locally.' },
    'PDF':       { num: '02', color: 'var(--coral)',  desc: 'Merge, split, sign, rotate, watermark, and convert PDFs to Word or images with zero uploads.' },
    'Data':      { num: '03', color: 'var(--acid)',   desc: 'Format, validate, flatten, and convert JSON, CSV, YAML, Excel (.xlsx), and mock datasets.' },
    'Developer': { num: '04', color: 'var(--blue)',   desc: 'Diff, regex, Base64, URL parser, cURL to fetch(), HTML entities, cron, and CIDR subnet tools.' },
    'Text':      { num: '05', color: 'var(--yellow)', desc: 'Count words, convert cases, clean lists, extract emails/URLs, find/replace, and Markdown.' },
    'Design':    { num: '06', color: 'var(--coral)',  desc: 'CSS gradients, shadows, glassmorphism, WCAG color contrast, type scales, and aspect ratios.' },
    'Files':     { num: '07', color: 'var(--acid)',   desc: 'Create/extract ZIP archives in RAM, inspect magic-byte hex dumps, and verify SHA-256.' },
    'Utilities': { num: '08', color: 'var(--yellow)', desc: 'QR & barcode tools, OCR text extraction, unit/base converters, world clocks, and Pomodoro.' },
    'Business':  { num: '09', color: 'var(--yellow)', desc: 'Export watermark-free PDF invoices, resumes, profit margin, break-even, and loan EMI math.' },
    'Social':    { num: '10', color: 'var(--coral)',  desc: 'Design Open Graph social cards, meta tags, and circular profile avatars locally.' },
    'Security':  { num: '11', color: 'var(--acid)',   desc: 'Password generator & Firebase Vault, AES-256-GCM encryption, UUIDs, SHA hashes, and JWT.' },
    'Media':     { num: '12', color: 'var(--blue)',   desc: 'Voice recorder, text-to-speech, Web Audio tones, and video frame PNG extraction.' }
  };

  function getCategories(list) {
    const map = new Map();
    Object.keys(CAT_META).forEach((k) => {
      const items = list.filter((t) => t.category === k);
      if (items.length) map.set(k, items);
    });
    return map;
  }

  function closeDrawer() {
    $('#sidebar').classList.remove('open');
    $('#drawerBackdrop').classList.add('hidden');
  }

  function renderSidebarCats() {
    const nav = $('#sbCategories');
    const cats = getCategories(TOOLS);
    nav.innerHTML = [...cats.entries()].map(([cat, items]) => {
      const m = CAT_META[cat] || { num: '00', color: 'var(--blue)' };
      const isOpen = activeCategory === cat;
      const sub = isOpen ? `<div class="sb-sub-list">${items.map((t) => `<button class="sb-sub-item ${t.id === activeToolId ? 'active' : ''}" data-sub="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : '';
      return `
        <button class="sb-cat-btn ${isOpen ? 'is-open' : ''}" data-cat="${esc(cat)}">
          <span class="sb-cat-left">
            <span class="cat-num" style="background:${m.color}">${m.num}</span>
            <span>${esc(cat.split(' ')[0])}</span>
          </span>
          <span class="sb-cat-right">${items.length} ${isOpen ? '▾' : '›'}</span>
        </button>${sub}`;
    }).join('');
    nav.querySelectorAll('.sb-cat-btn').forEach((b) => {
      b.onclick = () => openCatalog(b.dataset.cat);
    });
    nav.querySelectorAll('.sb-sub-item').forEach((b) => {
      b.onclick = () => openTool(b.dataset.sub);
    });
  }

  function renderCatGrid() {
    const grid = $('#catGrid');
    const cats = getCategories(TOOLS);
    grid.innerHTML = [...cats.entries()].map(([cat, items]) => {
      const m = CAT_META[cat] || { num: '00', color: 'var(--blue)', desc: '' };
      return `
        <button class="cat-card" data-cat="${esc(cat)}">
          <div class="cat-card-top">
            <span class="cat-num" style="background:${m.color}">${m.num}</span>
            <span class="sec-meta">${items.length} free tools</span>
          </div>
          <div class="cat-card-title">${esc(cat)}</div>
          <p class="cat-card-desc">${esc(m.desc)}</p>
        </button>`;
    }).join('');
    grid.querySelectorAll('.cat-card').forEach((c) => {
      c.onclick = () => openCatalog(c.dataset.cat);
    });

    const fPills = $('#footerCatPills');
    if (fPills) {
      fPills.innerHTML = [...cats.entries()].map(([cat, items]) => `<a class="qa-pill" href="categories/${catSlug(cat)}.html" data-fcat="${esc(cat)}">${esc(cat)} (${items.length})</a>`).join('');
      fPills.querySelectorAll('[data-fcat]').forEach((b) => {
        b.onclick = (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          openCatalog(b.dataset.fcat);
        };
      });
    }
  }

  function renderMiniLists() {
    const miniPill = (t) => {
      const m = CAT_META[t.category] || { color: 'var(--blue)' };
      return `<button class="qa-pill" data-jump="${t.id}"><span class="qa-dot" style="background:${m.color}"></span>${esc(t.name)}</button>`;
    };
    const recEl = $('#recentList');
    const recTools = recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean).slice(0, 3);
    recEl.innerHTML = recTools.length
      ? `<div class="mini-chips">${recTools.map(miniPill).join('')}</div>`
      : `<p class="mini-empty">Tools you open appear here automatically. Everything stays in your browser.</p>`;

    const favEl = $('#favList');
    const favTools = pins.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean).slice(0, 3);
    favEl.innerHTML = favTools.length
      ? `<div class="mini-chips">${favTools.map(miniPill).join('')}</div>`
      : `<p class="mini-empty">Star any tool from its header bar to pin it to your sidebar and dashboard.</p>`;

    [recEl, favEl].forEach((el) => el.querySelectorAll('[data-jump]').forEach((b) => { b.onclick = () => openTool(b.dataset.jump); }));
  }

  function cardHtml(t) {
    const m = CAT_META[t.category] || { color: 'var(--blue)' };
    return `
      <button class="tool-card" data-id="${t.id}">
        <div class="tool-card-top">
          <span class="tool-icon-badge" style="background:${m.color}">${t.icon}</span>
          <span class="tool-card-tag">${esc(t.category)}</span>
        </div>
        <div class="tool-card-title">${esc(t.name)}</div>
        <p>${esc(t.desc)}</p>
      </button>`;
  }

  const SITE_ORIGIN = 'https://prajwalkc.com.np';
  const catSlug = (c) => String(c || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const findCatBySlug = (slug) => Object.keys(CAT_META).find((k) => catSlug(k) === String(slug || '').toLowerCase() || k.toLowerCase() === String(slug || '').toLowerCase());

  function setMetaTag(selector, attr, value) {
    const el = document.querySelector(selector);
    if (el && value) el.setAttribute(attr, value);
  }

  function updateSeo({ title, description, canonical, schema }) {
    document.title = title;
    setMetaTag('meta[name="description"]', 'content', description);
    setMetaTag('meta[property="og:title"]', 'content', title);
    setMetaTag('meta[property="og:description"]', 'content', description);
    setMetaTag('meta[property="og:url"]', 'content', canonical);
    setMetaTag('meta[name="twitter:title"]', 'content', title);
    setMetaTag('meta[name="twitter:description"]', 'content', description);
    setMetaTag('link[rel="canonical"]', 'href', canonical);

    let ld = document.getElementById('dynamicJsonLd');
    if (!schema) {
      if (ld) ld.remove();
      return;
    }
    if (!ld) {
      ld = document.createElement('script');
      ld.id = 'dynamicJsonLd';
      ld.type = 'application/ld+json';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(schema);
  }

  function syncUrl(queryStr, { skipHistory = false, replace = false } = {}) {
    if (skipHistory) return;
    try {
      const target = queryStr ? `?${queryStr}` : window.location.pathname || '/';
      if (replace) window.history.replaceState(null, '', target);
      else window.history.pushState(null, '', target);
    } catch {}
  }

  function setSbActive(id) {
    ['#navHomeBtn', '#navRecentBtn', '#navFavBtn'].forEach((s) => $(s)?.classList.remove('active'));
    if (id) $(id)?.classList.add('active');
  }

  function renderHome(opts = {}) {
    activeToolId = null;
    activeCategory = null;
    if (location.hash) {
      try { history.replaceState(null, '', window.location.pathname || '/'); } catch { location.hash = ''; }
    }
    syncUrl('', opts);
    updateSeo({
      title: `Synergy — ${TOOLS.length} Free Online Tools, No Upload`,
      description: `${TOOLS.length} free online tools across 12 categories for images, PDFs, JSON, CSV, code, design, QR codes, audio, and security. 100% browser-local, zero uploads.`,
      canonical: `${SITE_ORIGIN}/`,
      schema: null
    });
    closeDrawer();
    setSbActive('#navHomeBtn');
    $('#topbarBreadcrumb').textContent = 'Dashboard';

    $('#catalogView').classList.add('hidden');
    $('#toolWorkspace').classList.add('hidden');
    $('#dashboardView').classList.remove('hidden');

    renderSidebarCats();
    renderCatGrid();
    renderMiniLists();
  }

  function openCatalog(mode, customList = null, opts = {}) {
    activeToolId = null;
    closeDrawer();
    $('#dashboardView').classList.add('hidden');
    $('#toolWorkspace').classList.add('hidden');
    $('#catalogView').classList.remove('hidden');

    let list = TOOLS;
    let title = `All ${TOOLS.length} Tools`;
    activeCategory = null;

    if (customList) {
      list = customList;
      title = mode;
      setSbActive(null);
      if (opts.queryText) syncUrl(`q=${encodeURIComponent(opts.queryText)}`, { ...opts, replace: true });
      updateSeo({
        title: `${title} | Synergy Free Online Tools`,
        description: `Browse ${list.length} free browser-local tools matching ${title} on Synergy. Zero uploads, zero sign-up.`,
        canonical: `${SITE_ORIGIN}/`,
        schema: null
      });
    } else if (mode === 'Recent') {
      list = recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
      title = 'Recently Used Tools';
      setSbActive('#navRecentBtn');
      syncUrl('view=recent', opts);
      updateSeo({
        title: 'Recently Used Tools | Synergy',
        description: 'Your recently opened browser-local tools on Synergy.',
        canonical: `${SITE_ORIGIN}/`,
        schema: null
      });
    } else if (mode === 'Favorites') {
      list = pins.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
      title = 'Your Favorites';
      setSbActive('#navFavBtn');
      syncUrl('view=favorites', opts);
      updateSeo({
        title: 'Favorite Tools | Synergy',
        description: 'Your starred browser-local tools on Synergy.',
        canonical: `${SITE_ORIGIN}/`,
        schema: null
      });
    } else if (mode !== 'All') {
      activeCategory = mode;
      list = TOOLS.filter((t) => t.category === mode);
      title = mode;
      setSbActive(null);
      const slug = catSlug(mode);
      const m = CAT_META[mode] || {};
      syncUrl(`category=${encodeURIComponent(slug)}`, opts);
      updateSeo({
        title: `${mode} — ${list.length} Free Browser-Local Tools | Synergy`,
        description: `${m.desc || `Free local ${mode} tools.`} ${list.length} browser tools on Synergy with zero uploads.`,
        canonical: `${SITE_ORIGIN}/categories/${slug}.html`,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: `${mode} — Free Online Tools`,
              description: m.desc || `Free local ${mode} tools.`,
              url: `${SITE_ORIGIN}/categories/${slug}.html`
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: mode, item: `${SITE_ORIGIN}/categories/${slug}.html` }
              ]
            }
          ]
        }
      });
    } else {
      setSbActive('#navHomeBtn');
      syncUrl('view=all', opts);
      updateSeo({
        title: `All ${TOOLS.length} Free Online Tools | Synergy`,
        description: `Browse all ${TOOLS.length} free browser-local tools across 12 categories on Synergy. Zero uploads, zero sign-up.`,
        canonical: `${SITE_ORIGIN}/`,
        schema: null
      });
    }

    $('#topbarBreadcrumb').textContent = `Dashboard / ${title}`;
    $('#catalogTitle').textContent = title;
    $('#catalogCount').textContent = `${list.length} tool${list.length === 1 ? '' : 's'}`;
    const grid = $('#catalogGrid');
    grid.innerHTML = list.length
      ? list.map(cardHtml).join('')
      : `<div class="panel" style="grid-column:1/-1;text-align:center;color:var(--ink-3)">No tools found here yet.</div>`;
    grid.querySelectorAll('.tool-card').forEach((c) => { c.onclick = () => openTool(c.dataset.id); });
    renderSidebarCats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTool(id, opts = {}) {
    const tool = TOOLS.find((t) => t.id === id);
    if (!tool) return renderHome(opts);
    activeToolId = id;
    activeCategory = tool.category;
    syncUrl(`tool=${encodeURIComponent(id)}`, opts);
    const catUrl = `${SITE_ORIGIN}/categories/${catSlug(tool.category)}.html`;
    const toolUrl = `${SITE_ORIGIN}/?tool=${encodeURIComponent(id)}`;
    updateSeo({
      title: `${tool.name} — Free Online Tool, No Upload | Synergy`,
      description: `${tool.desc} 100% free, runs locally in your browser with zero uploads.`,
      canonical: toolUrl,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'SoftwareApplication',
            name: tool.name,
            description: tool.desc,
            applicationCategory: `${tool.category}Application`,
            operatingSystem: 'Any',
            url: toolUrl,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: tool.category, item: catUrl },
              { '@type': 'ListItem', position: 3, name: tool.name, item: toolUrl }
            ]
          }
        ]
      }
    });
    closeDrawer();
    setSbActive(null);

    recentIds = [id, ...recentIds.filter((x) => x !== id)].slice(0, 8);
    localStorage.setItem(STORAGE_RECENT, JSON.stringify(recentIds));

    $('#topbarBreadcrumb').textContent = `Dashboard / ${tool.category} / ${tool.name}`;
    $('#dashboardView').classList.add('hidden');
    $('#catalogView').classList.add('hidden');
    $('#toolWorkspace').classList.remove('hidden');

    const m = CAT_META[tool.category] || { color: 'var(--blue)' };
    const initials = tool.name.split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || 'SY';
    const badge2 = $('#studioBadge');
    badge2.textContent = initials;
    badge2.style.background = m.color;

    $('#activeCategoryBadge').textContent = `${tool.category} • Free Browser Tool`;
    $('#activeToolTitle').textContent = tool.name;
    $('#infoCardTitle').textContent = `${tool.name} — Free Browser-Local Tool`;
    $('#activeToolDesc').textContent = tool.desc;

    const pinBtn = $('#pinCurrentBtn');
    const updatePinBtn = () => { pinBtn.textContent = pins.includes(id) ? '★' : '☆'; };
    updatePinBtn();
    pinBtn.onclick = () => {
      pins = pins.includes(id) ? pins.filter((x) => x !== id) : [...pins, id];
      localStorage.setItem(STORAGE_PINS, JSON.stringify(pins));
      updatePinBtn();
    };

    const related = TOOLS.filter((t) => t.category === tool.category && t.id !== id).slice(0, 8);
    const relBox = $('#relatedChips');
    relBox.innerHTML = related.map((t) => `<button class="qa-pill" data-rel="${t.id}">${esc(t.name)}</button>`).join('');
    relBox.querySelectorAll('[data-rel]').forEach((b) => { b.onclick = () => openTool(b.dataset.rel); });
    $('#scrollRelatedBtn').onclick = () => $('#studioInfoCard').scrollIntoView({ behavior: 'smooth' });

    const view = $('#toolView');
    view.innerHTML = '';
    tool.render(view);
    renderSidebarCats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Drop Anything Detector ---
  const handleDroppedFile = (file) => {
    if (!file) return;
    const n = file.name.toLowerCase();
    const t = file.type;
    if (t === 'application/pdf' || n.endsWith('.pdf')) {
      openCatalog(`Matching tools for "${file.name}"`, TOOLS.filter((x) => x.category === 'PDF'));
    } else if (t.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(n)) {
      openCatalog(`Matching tools for "${file.name}"`, TOOLS.filter((x) => x.category === 'Images'));
    } else if (/\.(csv|xlsx|xls|tsv)$/.test(n)) {
      openTool('csv-excel');
    } else if (n.endsWith('.json')) {
      openTool('json-formatter');
    } else if (n.endsWith('.zip')) {
      openTool('zip-tool');
    } else {
      openCatalog(`Matching tools for "${file.name}"`, TOOLS.filter((x) => x.category === 'Text' || x.id === 'base64'));
    }
    toast(`Detected ${file.name}`);
  };

  const dropAny = $('#dropAnything');
  if (dropAny) {
    $('#dropAnythingInput').onchange = (e) => handleDroppedFile(e.target.files[0]);
    dropAny.ondragover = (e) => { e.preventDefault(); dropAny.classList.add('dragover'); };
    dropAny.ondragleave = () => dropAny.classList.remove('dragover');
    dropAny.ondrop = (e) => { e.preventDefault(); dropAny.classList.remove('dragover'); handleDroppedFile(e.dataTransfer.files[0]); };
    document.addEventListener('paste', (e) => {
      if (activeToolId || !$('#dashboardView') || $('#dashboardView').classList.contains('hidden')) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const f = e.clipboardData?.files?.[0];
      if (f) return handleDroppedFile(f);
      const txt = e.clipboardData?.getData('text')?.trim();
      if (!txt) return;
      if (txt.startsWith('{') || txt.startsWith('[')) openTool('json-formatter');
      else if (/^https?:\/\//i.test(txt)) openTool('url-encoder');
      else openTool('word-counter');
      toast('Pasted content detected');
    });
  }

  // --- Command Palette (Ctrl+K) ---
  function openCmd() {
    $('#cmdModal').classList.remove('hidden');
    const inp = $('#cmdInput');
    inp.value = '';
    renderCmdResults('');
    inp.focus();
  }

  function closeCmd() { $('#cmdModal').classList.add('hidden'); }

  function renderCmdResults(q) {
    const ql = q.trim().toLowerCase();
    const hits = (ql ? TOOLS.filter((t) => `${t.name} ${t.category} ${t.keywords}`.toLowerCase().includes(ql)) : TOOLS).slice(0, 14);
    const res = $('#cmdResults');
    res.innerHTML = hits.length
      ? hits.map((t) => `<button class="cmd-item" data-id="${t.id}"><span>${t.icon} ${esc(t.name)}</span><span class="cmd-item-cat">${esc(t.category)}</span></button>`).join('')
      : `<div style="padding:14px;color:var(--ink-3);font-size:0.85rem">No matching tools</div>`;
    res.querySelectorAll('.cmd-item').forEach((b) => { b.onclick = () => { closeCmd(); openTool(b.dataset.id); }; });
  }

  // --- Theme, Events & Init ---
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME, theme);
  }
  setTheme(localStorage.getItem(STORAGE_THEME) || 'light');

  $('#themeToggle').onclick = () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  $('#menuToggle').onclick = () => { $('#sidebar').classList.add('open'); $('#drawerBackdrop').classList.remove('hidden'); };
  $('#closeSidebarBtn').onclick = closeDrawer;
  $('#drawerBackdrop').onclick = closeDrawer;

  $('#brandHomeBtn').onclick = renderHome;
  $('#navHomeBtn').onclick = renderHome;
  $('#catBackBtn').onclick = renderHome;
  $('#homeBtn').onclick = renderHome;
  $('#navRecentBtn').onclick = () => openCatalog('Recent');
  $('#viewRecentAll').onclick = () => openCatalog('Recent');
  $('#navFavBtn').onclick = () => openCatalog('Favorites');
  $('#viewFavAll').onclick = () => openCatalog('Favorites');
  $('#browseAllBtn').onclick = () => openCatalog('All');
  $('#sbAllToolsBtn').onclick = () => openCatalog('All');
  $('#whyLocalBtn').onclick = () => toast(`All ${TOOLS.length} tools run 100% locally in your browser — 0 bytes are uploaded to any server.`);

  $('#cmdOpenBtn').onclick = openCmd;
  $('#cmdModal').onclick = (e) => { if (e.target.id === 'cmdModal') closeCmd(); };
  $('#cmdInput').addEventListener('input', (e) => renderCmdResults(e.target.value));

  const runLiveSearch = (val) => {
    const q = val.trim().toLowerCase();
    if (!q) return renderHome();
    openCatalog(`Search: "${val}"`, TOOLS.filter((t) => `${t.name} ${t.category} ${t.keywords} ${t.desc}`.toLowerCase().includes(q)), { queryText: val.trim() });
  };
  $('#sidebarSearch').addEventListener('input', (e) => runLiveSearch(e.target.value));
  const mobSearch = $('#mobileSearch');
  if (mobSearch) mobSearch.addEventListener('input', (e) => runLiveSearch(e.target.value));
  document.querySelector('.mobile-brand-pill')?.addEventListener('click', () => renderHome());

  document.querySelectorAll('.qa-pill[data-jump]').forEach((b) => {
    b.onclick = () => openTool(b.dataset.jump);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if ($('#cmdModal').classList.contains('hidden')) openCmd();
      else closeCmd();
    } else if (e.key === 'Escape') {
      closeCmd();
    }
  });

  function routeFromUrl(opts = { skipHistory: true }) {
    const params = new URLSearchParams(window.location.search);
    const toolParam = params.get('tool');
    const catParam = params.get('category');
    const qParam = params.get('q');
    const viewParam = params.get('view');
    const hashId = location.hash.replace('#', '');

    if (toolParam && TOOLS.some((t) => t.id === toolParam)) {
      openTool(toolParam, opts);
    } else if (catParam) {
      const cat = findCatBySlug(catParam);
      if (cat) openCatalog(cat, null, opts);
      else renderHome(opts);
    } else if (qParam) {
      const ql = qParam.trim().toLowerCase();
      openCatalog(`Search: "${qParam.trim()}"`, TOOLS.filter((t) => `${t.name} ${t.category} ${t.keywords} ${t.desc}`.toLowerCase().includes(ql)), { ...opts, queryText: qParam.trim() });
    } else if (viewParam === 'recent') {
      openCatalog('Recent', null, opts);
    } else if (viewParam === 'favorites') {
      openCatalog('Favorites', null, opts);
    } else if (viewParam === 'all') {
      openCatalog('All', null, opts);
    } else if (hashId && TOOLS.some((t) => t.id === hashId)) {
      openTool(hashId, opts);
    } else {
      renderHome(opts);
    }
  }

  window.addEventListener('popstate', () => routeFromUrl({ skipHistory: true }));
  window.addEventListener('hashchange', () => routeFromUrl({ skipHistory: true }));

  routeFromUrl({ skipHistory: true });
})();
