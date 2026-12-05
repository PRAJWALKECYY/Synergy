(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const moreLoaded = new Map();
  function loadLib(url) {
    if (moreLoaded.has(url)) return moreLoaded.get(url);
    const p = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = res;
      s.onerror = () => rej(new Error('Failed to load ' + url));
      document.head.appendChild(s);
    });
    moreLoaded.set(url, p);
    return p;
  }

  function dlBlob(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }

  window.MORE_TOOLS = [
    // --- Documents & Productivity (5) ---
    {
      id: 'invoice-gen', name: 'Invoice PDF Generator', icon: '🧾', category: 'PDF & Documents',
      keywords: 'invoice bill pdf print receipt business',
      desc: 'Create a clean invoice with line items & tax, then print or save as PDF.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">From (Your Name/Biz)</label><input id="ivFrom" type="text" value="Acme Studio" /></div>
              <div><label class="field-label">Bill To (Client)</label><input id="ivTo" type="text" value="Client Corp" /></div>
              <div><label class="field-label">Tax (%)</label><input id="ivTax" type="number" value="10" /></div>
            </div>
            <label class="field-label" style="margin-top:12px">Line Items (Description | Qty | Price per line)</label>
            <textarea id="ivItems" class="mono" rows="4">Web Design | 1 | 500\nHosting Setup | 2 | 45</textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="ivPrint">Print / Save as PDF</button>
            </div>
            <div id="ivPrev" class="output-box" style="background:#fff;color:#111;padding:20px"></div>
          </div>`;
        const upd = () => {
          const rows = $('#ivItems', root).value.split(/\r?\n/).filter(Boolean).map((l) => {
            const [d = '', q = 1, p = 0] = l.split('|').map((x) => x.trim());
            const sub = (parseFloat(q) || 0) * (parseFloat(p) || 0);
            return { d, q, p: parseFloat(p) || 0, sub };
          });
          const subtotal = rows.reduce((a, r) => a + r.sub, 0);
          const tax = subtotal * ((parseFloat($('#ivTax', root).value) || 0) / 100);
          $('#ivPrev', root).innerHTML = `
            <div style="display:flex;justify-content:space-between;margin-bottom:14px">
              <div><strong>FROM:</strong> ${esc($('#ivFrom', root).value)}</div>
              <div><strong>TO:</strong> ${esc($('#ivTo', root).value)}</div>
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:0.85rem">
              <tr style="border-bottom:1px solid #ccc;text-align:left"><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
              ${rows.map((r) => `<tr><td>${esc(r.d)}</td><td>${esc(r.q)}</td><td>$${r.p.toFixed(2)}</td><td>$${r.sub.toFixed(2)}</td></tr>`).join('')}
            </table>
            <div style="text-align:right;margin-top:14px">
              <div>Subtotal: $${subtotal.toFixed(2)}</div>
              <div>Tax: $${tax.toFixed(2)}</div>
              <strong>Grand Total: $${(subtotal + tax).toFixed(2)}</strong>
            </div>`;
        };
        ['#ivFrom', '#ivTo', '#ivTax', '#ivItems'].forEach((s) => $(s, root).oninput = upd);
        $('#ivPrint', root).onclick = () => {
          const w = window.open('', '_blank');
          w.document.write(`<html><body style="font-family:sans-serif;padding:30px">${$('#ivPrev', root).innerHTML}</body></html>`);
          w.document.close();
          w.print();
        };
        upd();
      }
    },
    {
      id: 'resume-builder', name: 'Quick Resume / CV Builder', icon: '🪪', category: 'PDF & Documents',
      keywords: 'resume cv builder pdf print',
      desc: 'Fill in your details and export a clean, ATS-friendly resume PDF.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Full Name</label><input id="cvName" type="text" value="Alex Morgan" /></div>
              <div><label class="field-label">Role & Contact</label><input id="cvMeta" type="text" value="Software Developer • alex@example.com" /></div>
            </div>
            <label class="field-label" style="margin-top:10px">Summary</label>
            <textarea id="cvSum" rows="2">Full-stack developer focused on fast, accessible web apps.</textarea>
            <label class="field-label" style="margin-top:10px">Experience & Skills</label>
            <textarea id="cvExp" rows="5">• Senior Dev at TechCo (2023–Present)\n• Built client-side tools serving 50k users.\nSkills: JavaScript, TypeScript, HTML, CSS, Node.js</textarea>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="cvPrint">Print / Save as PDF</button>
            </div>
          </div>`;
        $('#cvPrint', root).onclick = () => {
          const w = window.open('', '_blank');
          w.document.write(`<html><body style="font-family:sans-serif;max-width:740px;margin:30px auto;line-height:1.5">
            <h1 style="margin:0">${esc($('#cvName', root).value)}</h1>
            <p style="color:#555;margin:4px 0 16px">${esc($('#cvMeta', root).value)}</p>
            <h3>Summary</h3><p>${esc($('#cvSum', root).value)}</p>
            <h3>Experience & Skills</h3><pre style="font-family:inherit;white-space:pre-wrap">${esc($('#cvExp', root).value)}</pre>
          </body></html>`);
          w.document.close();
          w.print();
        };
      }
    },
    {
      id: 'markdown-pdf', name: 'Text / Markdown to PDF', icon: '📑', category: 'PDF & Documents',
      keywords: 'markdown text to pdf print',
      desc: 'Format plain text or Markdown and save cleanly as a PDF.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="mpIn" rows="10"># Document Title\n\nWrite your notes or report here and click **Print / Save PDF**.</textarea>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="mpBtn">Print / Save as PDF</button>
            </div>
          </div>`;
        $('#mpBtn', root).onclick = () => {
          const txt = esc($('#mpIn', root).value).replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
          const w = window.open('', '_blank');
          w.document.write(`<html><body style="font-family:sans-serif;max-width:760px;margin:32px auto;line-height:1.6">${txt}</body></html>`);
          w.document.close();
          w.print();
        };
      }
    },
    {
      id: 'todo-kanban', name: 'Local To-Do Checklist', icon: '✅', category: 'Design & Everyday',
      keywords: 'todo tasks checklist localstorage productivity',
      desc: 'Quick task list saved automatically in your browser.',
      render: (root) => {
        const KEY = 'microtools_todos';
        let items = JSON.parse(localStorage.getItem(KEY) || '[]');
        root.innerHTML = `
          <div class="panel">
            <div class="row">
              <input id="tdIn" type="text" placeholder="Add a task..." style="flex:1" />
              <button class="btn btn-primary btn-sm" id="tdAdd">Add</button>
              <button class="btn btn-sm" id="tdClear">Clear Done</button>
            </div>
            <div id="tdList" style="margin-top:14px"></div>
          </div>`;
        const save = () => { localStorage.setItem(KEY, JSON.stringify(items)); draw(); };
        const draw = () => {
          $('#tdList', root).innerHTML = items.length ? items.map((it, i) => `
            <div class="row" style="padding:6px 0;border-bottom:1px solid var(--border);justify-content:space-between">
              <label style="cursor:pointer;${it.done ? 'text-decoration:line-through;color:var(--text-muted)' : ''}">
                <input type="checkbox" data-i="${i}" ${it.done ? 'checked' : ''} /> ${esc(it.text)}
              </label>
              <button class="btn btn-sm" data-del="${i}">✕</button>
            </div>`).join('') : '<p style="color:var(--text-muted)">No tasks yet.</p>';
          root.querySelectorAll('[data-i]').forEach((c) => c.onchange = () => { items[c.dataset.i].done = c.checked; save(); });
          root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { items.splice(b.dataset.del, 1); save(); });
        };
        $('#tdAdd', root).onclick = () => { const v = $('#tdIn', root).value.trim(); if (!v) return; items.push({ text: v, done: false }); $('#tdIn', root).value = ''; save(); };
        $('#tdClear', root).onclick = () => { items = items.filter((x) => !x.done); save(); };
        draw();
      }
    },
    {
      id: 'meeting-tz', name: 'World Clock & Timezone Planner', icon: '🌍', category: 'Time & Converters',
      keywords: 'world clock timezone utc est pst ist meeting',
      desc: 'Compare current times across major global timezones at a glance.',
      render: (root) => {
        const zones = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'];
        root.innerHTML = `<div class="panel"><div id="tzGrid" class="stat-grid"></div></div>`;
        const draw = () => {
          if (!document.body.contains(root)) return;
          const now = new Date();
          $('#tzGrid', root).innerHTML = zones.map((z) => {
            const t = new Intl.DateTimeFormat('en-US', { timeZone: z, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
            return `<div class="stat-box"><div class="stat-val mono" style="font-size:1.1rem">${t}</div><div class="stat-lbl">${z.replace('_', ' ')}</div></div>`;
          }).join('');
        };
        draw();
        const id = setInterval(() => { if (!document.body.contains(root)) clearInterval(id); else draw(); }, 1000);
      }
    },

    // --- Text & Writing (2) ---
    {
      id: 'lorem-ipsum', name: 'Lorem Ipsum Generator', icon: '📜', category: 'Text & Writing',
      keywords: 'lorem ipsum placeholder dummy text generator',
      desc: 'Generate placeholder paragraphs for designs and mockups.',
      render: (root) => {
        const bank = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.';
        root.innerHTML = `
          <div class="panel">
            <div class="row" style="margin-bottom:12px">
              <label>Paragraphs: <input id="liN" type="number" value="3" min="1" max="20" style="width:80px" /></label>
              <button class="btn btn-primary btn-sm" id="liGen">Generate</button>
            </div>
            <div id="liOut" class="output-box"></div>
          </div>`;
        const gen = () => {
          const n = Math.min(20, Math.max(1, parseInt($('#liN', root).value, 10) || 1));
          $('#liOut', root).textContent = Array.from({ length: n }, () => bank).join('\n\n');
        };
        $('#liGen', root).onclick = gen;
        gen();
      }
    },
    {
      id: 'find-replace', name: 'Bulk Find & Replace', icon: '🔎', category: 'Text & Writing',
      keywords: 'find replace bulk text regex',
      desc: 'Find and replace text across large blocks with optional regex.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Find</label><input id="frF" type="text" placeholder="foo" /></div>
              <div><label class="field-label">Replace With</label><input id="frR" type="text" placeholder="bar" /></div>
            </div>
            <label style="display:block;margin:8px 0"><input type="checkbox" id="frRx" /> Use Regex</label>
            <textarea id="frT" rows="6" placeholder="Paste text here..."></textarea>
            <button class="btn btn-primary btn-sm" id="frGo" style="margin-top:10px">Replace All</button>
          </div>`;
        $('#frGo', root).onclick = () => {
          const f = $('#frF', root).value, r = $('#frR', root).value, t = $('#frT', root);
          if (!f) return;
          t.value = $('#frRx', root).checked ? t.value.replace(new RegExp(f, 'g'), r) : t.value.split(f).join(r);
        };
      }
    },

    // --- Developer & Security (9) ---
    {
      id: 'json-csv', name: 'JSON ↔ CSV Converter', icon: '🔁', category: 'Developer & Data',
      keywords: 'json csv convert table',
      desc: 'Convert JSON arrays to CSV and CSV back to JSON.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="jcIn" class="mono" rows="6">[{"name":"Alice","age":30},{"name":"Bob","age":25}]</textarea>
            <div class="row" style="margin:10px 0">
              <button class="btn btn-primary btn-sm" id="jc2csv">JSON → CSV</button>
              <button class="btn btn-sm" id="jc2json">CSV → JSON</button>
            </div>
            <div id="jcOut" class="output-box"></div>
          </div>`;
        $('#jc2csv', root).onclick = () => {
          try {
            const arr = JSON.parse($('#jcIn', root).value);
            const keys = Object.keys(arr[0] || {});
            $('#jcOut', root).textContent = [keys.join(','), ...arr.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
          } catch (e) { $('#jcOut', root).textContent = e.message; }
        };
        $('#jc2json', root).onclick = () => {
          const lines = $('#jcIn', root).value.trim().split(/\r?\n/);
          const hdr = lines[0].split(',').map((s) => s.trim());
          const out = lines.slice(1).map((l) => {
            const vals = l.split(',');
            return Object.fromEntries(hdr.map((h, i) => [h, (vals[i] || '').trim()]));
          });
          $('#jcOut', root).textContent = JSON.stringify(out, null, 2);
        };
      }
    },
    {
      id: 'json-yaml', name: 'JSON → YAML Converter', icon: '📄', category: 'Developer & Data',
      keywords: 'json yaml config convert',
      desc: 'Convert JSON objects and arrays into clean YAML.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="jyIn" class="mono" rows="6">{"service":"web","ports":[80,443],"env":{"prod":true}}</textarea>
            <div id="jyOut" class="output-box" style="margin-top:10px"></div>
          </div>`;
        const toYaml = (v, ind = 0) => {
          const pad = '  '.repeat(ind);
          if (Array.isArray(v)) return v.map((x) => `${pad}- ${typeof x === 'object' && x ? '\n' + toYaml(x, ind + 1) : x}`).join('\n');
          if (v && typeof v === 'object') return Object.entries(v).map(([k, val]) => `${pad}${k}:${val && typeof val === 'object' ? '\n' + toYaml(val, ind + 1) : ' ' + val}`).join('\n');
          return String(v);
        };
        const upd = () => {
          try { $('#jyOut', root).textContent = toYaml(JSON.parse($('#jyIn', root).value)); }
          catch (e) { $('#jyOut', root).textContent = e.message; }
        };
        $('#jyIn', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'sql-formatter', name: 'SQL Query Formatter', icon: '🗄️', category: 'Developer & Data',
      keywords: 'sql format prettify query',
      desc: 'Format messy SQL queries with clean line breaks and uppercase keywords.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="sqIn" class="mono" rows="5">select id, name, email from users where active = 1 and role = 'admin' order by created_at desc limit 10;</textarea>
            <div id="sqOut" class="output-box" style="margin-top:10px"></div>
          </div>`;
        const upd = () => {
          let s = $('#sqIn', root).value.replace(/\s+/g, ' ').trim();
          ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'GROUP BY', 'ORDER BY', 'LIMIT', 'AND', 'OR'].forEach((kw) => {
            s = s.replace(new RegExp(`\\b${kw}\\b`, 'gi'), `\n${kw}`);
          });
          $('#sqOut', root).textContent = s.trim();
        };
        $('#sqIn', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'html-entity', name: 'HTML Entity Encoder / Decoder', icon: '&;', category: 'Developer & Data',
      keywords: 'html entity encode decode escape',
      desc: 'Escape or unescape HTML special characters safely.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="heIn" class="mono" rows="4"><div class="card">Hello & "Welcome"</div></textarea>
            <div class="row" style="margin:10px 0">
              <button class="btn btn-primary btn-sm" id="heEnc">Encode</button>
              <button class="btn btn-sm" id="heDec">Decode</button>
            </div>
            <div id="heOut" class="output-box"></div>
          </div>`;
        $('#heEnc', root).onclick = () => { $('#heOut', root).textContent = esc($('#heIn', root).value); };
        $('#heDec', root).onclick = () => { const t = document.createElement('textarea'); t.innerHTML = $('#heIn', root).value; $('#heOut', root).textContent = t.value; };
      }
    },
    {
      id: 'css-minifier', name: 'CSS Minifier', icon: '🎨', category: 'Developer & Data',
      keywords: 'css minify compress stylesheet',
      desc: 'Strip comments and whitespace from CSS to reduce file size.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="cmIn" class="mono" rows="6">/* Main card */\n.card {\n  padding: 16px;\n  color: #fff;\n}</textarea>
            <div id="cmOut" class="output-box" style="margin-top:10px"></div>
          </div>`;
        const upd = () => {
          $('#cmOut', root).textContent = $('#cmIn', root).value.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1').replace(/;}/g, '}').trim();
        };
        $('#cmIn', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'cron-explainer', name: 'Cron Expression Explainer', icon: '🕒', category: 'Developer & Data',
      keywords: 'cron schedule expression parser',
      desc: 'Decode 5-field cron schedules into readable fields.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input id="crIn" type="text" class="mono" value="*/15 9-17 * * 1-5" />
            <div id="crOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const p = $('#crIn', root).value.trim().split(/\s+/);
          if (p.length !== 5) return ($('#crOut', root).textContent = 'Enter a standard 5-field cron (min hour dom mon dow).');
          $('#crOut', root).textContent = `Minute: ${p[0]}\nHour: ${p[1]}\nDay of Month: ${p[2]}\nMonth: ${p[3]}\nDay of Week: ${p[4]}`;
        };
        $('#crIn', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'chmod-calc', name: 'Linux chmod Calculator', icon: '🐧', category: 'Developer & Data',
      keywords: 'chmod linux permissions 755 644 rwx',
      desc: 'Convert rwx permission checkboxes into octal chmod numbers.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              ${['Owner', 'Group', 'Public'].map((g, gi) => `
                <div><strong>${g}</strong><br>
                  <label><input type="checkbox" data-g="${gi}" data-v="4" checked /> Read (4)</label><br>
                  <label><input type="checkbox" data-g="${gi}" data-v="2" ${gi === 0 ? 'checked' : ''} /> Write (2)</label><br>
                  <label><input type="checkbox" data-g="${gi}" data-v="1" checked /> Execute (1)</label>
                </div>`).join('')}
            </div>
            <div id="chOut" class="output-box" style="margin-top:14px"></div>
          </div>`;
        const upd = () => {
          const vals = [0, 0, 0];
          root.querySelectorAll('[data-g]').forEach((c) => { if (c.checked) vals[c.dataset.g] += Number(c.dataset.v); });
          const sym = vals.map((v) => `${v & 4 ? 'r' : '-'}${v & 2 ? 'w' : '-'}${v & 1 ? 'x' : '-'}`).join('');
          $('#chOut', root).textContent = `Octal: ${vals.join('')} | Symbolic: ${sym}\nCommand: chmod ${vals.join('')} filename`;
        };
        root.querySelectorAll('[data-g]').forEach((c) => c.onchange = upd);
        upd();
      }
    },
    {
      id: 'subnet-calc', name: 'IPv4 Subnet & CIDR Calculator', icon: '🌐', category: 'Developer & Data',
      keywords: 'ipv4 subnet cidr network mask calculator',
      desc: 'Calculate network address, broadcast address, and usable host count.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">IP Address</label><input id="snIp" type="text" class="mono" value="192.168.1.42" /></div>
              <div><label class="field-label">CIDR (/0–/32)</label><input id="snCidr" type="number" min="0" max="32" value="24" /></div>
            </div>
            <div id="snOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const toInt = (ip) => ip.split('.').reduce((a, o) => ((a << 8) | (parseInt(o, 10) & 255)) >>> 0, 0);
        const toIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
        const upd = () => {
          const cidr = Math.min(32, Math.max(0, parseInt($('#snCidr', root).value, 10) || 24));
          const ip = toInt($('#snIp', root).value);
          const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
          const net = (ip & mask) >>> 0;
          const bcast = (net | (~mask >>> 0)) >>> 0;
          const hosts = cidr >= 31 ? 0 : Math.pow(2, 32 - cidr) - 2;
          $('#snOut', root).textContent = `Mask:      ${toIp(mask)}\nNetwork:   ${toIp(net)}\nBroadcast: ${toIp(bcast)}\nUsable:    ${hosts.toLocaleString()} hosts`;
        };
        $('#snIp', root).oninput = upd;
        $('#snCidr', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'jwt-gen', name: 'JWT (HS256) Signer', icon: '🪪', category: 'Security & Encoding',
      keywords: 'jwt sign hmac hs256 token generator',
      desc: 'Sign a custom JWT payload with HMAC-SHA256 using WebCrypto.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Payload (JSON)</label>
            <textarea id="jgPay" class="mono" rows="3">{"sub":"123456","name":"Alice"}</textarea>
            <label class="field-label" style="margin-top:8px">Secret</label>
            <input id="jgSec" type="text" class="mono" value="my-secret-key" />
            <button class="btn btn-primary btn-sm" id="jgSign" style="margin-top:10px">Sign JWT</button>
            <div id="jgOut" class="output-box" style="margin-top:10px"></div>
          </div>`;
        const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        $('#jgSign', root).onclick = async () => {
          const enc = new TextEncoder();
          const hdr = b64u(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
          const pay = b64u(enc.encode($('#jgPay', root).value));
          const key = await crypto.subtle.importKey('raw', enc.encode($('#jgSec', root).value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
          const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${hdr}.${pay}`));
          $('#jgOut', root).textContent = `${hdr}.${pay}.${b64u(sig)}`;
        };
      }
    },

    // --- Design, CSS & SVG (8) ---
    {
      id: 'favicon-gen', name: 'Emoji / Text Favicon Generator', icon: '⭐', category: 'Design & Everyday',
      keywords: 'favicon icon png emoji generator',
      desc: 'Turn any emoji or 1–2 letters into a downloadable 64×64 PNG favicon.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Emoji / Text</label><input id="fvTxt" type="text" value="⚡" /></div>
              <div><label class="field-label">Background</label><input id="fvBg" type="color" value="#161b22" style="height:40px;padding:2px" /></div>
              <div style="display:flex;align-items:end"><button class="btn btn-primary btn-sm" id="fvDl">Download 64×64 PNG</button></div>
            </div>
            <canvas id="fvCan" width="64" height="64" style="margin-top:14px;border:1px solid var(--border);border-radius:12px"></canvas>
          </div>`;
        const c = $('#fvCan', root), ctx = c.getContext('2d');
        const draw = () => {
          ctx.fillStyle = $('#fvBg', root).value;
          ctx.fillRect(0, 0, 64, 64);
          ctx.font = '40px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff';
          ctx.fillText($('#fvTxt', root).value || '⚡', 32, 34);
        };
        $('#fvTxt', root).oninput = draw;
        $('#fvBg', root).oninput = draw;
        $('#fvDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'favicon.png'));
        draw();
      }
    },
    {
      id: 'box-shadow', name: 'CSS Box-Shadow Studio', icon: '⬛', category: 'Design & Everyday',
      keywords: 'css box shadow generator ui',
      desc: 'Tweak offset and blur to generate CSS box-shadow rules.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">X Offset</label><input id="bsX" type="range" min="-40" max="40" value="0" /></div>
              <div><label class="field-label">Y Offset</label><input id="bsY" type="range" min="-40" max="40" value="12" /></div>
              <div><label class="field-label">Blur</label><input id="bsB" type="range" min="0" max="80" value="28" /></div>
            </div>
            <div id="bsBox" style="width:140px;height:90px;margin:28px auto;background:var(--accent);border-radius:10px"></div>
            <div id="bsOut" class="output-box"></div>
          </div>`;
        const upd = () => {
          const val = `${$('#bsX', root).value}px ${$('#bsY', root).value}px ${$('#bsB', root).value}px rgba(0, 0, 0, 0.35)`;
          $('#bsBox', root).style.boxShadow = val;
          $('#bsOut', root).textContent = `box-shadow: ${val};`;
        };
        ['#bsX', '#bsY', '#bsB'].forEach((s) => $(s, root).oninput = upd);
        upd();
      }
    },
    {
      id: 'border-radius', name: 'CSS Border-Radius Visualizer', icon: '⬜', category: 'Design & Everyday',
      keywords: 'css border radius corners generator',
      desc: 'Adjust 4 corner radii visually and copy the CSS rule.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <input id="br1" type="range" min="0" max="60" value="16" />
              <input id="br2" type="range" min="0" max="60" value="16" />
              <input id="br3" type="range" min="0" max="60" value="16" />
              <input id="br4" type="range" min="0" max="60" value="16" />
            </div>
            <div id="brBox" style="width:140px;height:90px;margin:24px auto;background:var(--accent)"></div>
            <div id="brOut" class="output-box"></div>
          </div>`;
        const upd = () => {
          const val = `${$('#br1', root).value}px ${$('#br2', root).value}px ${$('#br3', root).value}px ${$('#br4', root).value}px`;
          $('#brBox', root).style.borderRadius = val;
          $('#brOut', root).textContent = `border-radius: ${val};`;
        };
        ['#br1', '#br2', '#br3', '#br4'].forEach((s) => $(s, root).oninput = upd);
        upd();
      }
    },
    {
      id: 'glassmorphism', name: 'CSS Glassmorphism Generator', icon: '🪟', category: 'Design & Everyday',
      keywords: 'css glassmorphism backdrop blur card',
      desc: 'Generate frosted-glass CSS with backdrop-filter blur and transparency.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Blur (px)</label><input id="glB" type="range" min="0" max="30" value="12" /></div>
              <div><label class="field-label">Opacity</label><input id="glO" type="range" min="0.05" max="0.8" step="0.05" value="0.2" /></div>
            </div>
            <div style="margin:16px 0;padding:28px;border-radius:10px;background:linear-gradient(135deg,#58a6ff,#a371f7)">
              <div id="glCard" style="padding:20px;border-radius:12px;border:1px solid rgba(255,255,255,0.25);color:#fff">Glass Card Preview</div>
            </div>
            <div id="glOut" class="output-box"></div>
          </div>`;
        const upd = () => {
          const b = $('#glB', root).value, o = $('#glO', root).value;
          const card = $('#glCard', root);
          card.style.background = `rgba(255, 255, 255, ${o})`;
          card.style.backdropFilter = `blur(${b}px)`;
          $('#glOut', root).textContent = `background: rgba(255, 255, 255, ${o});\nbackdrop-filter: blur(${b}px);\nborder: 1px solid rgba(255, 255, 255, 0.25);`;
        };
        $('#glB', root).oninput = upd;
        $('#glO', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'svg-data-uri', name: 'SVG to CSS Data URI', icon: '✒️', category: 'Design & Everyday',
      keywords: 'svg data uri css background',
      desc: 'Encode inline SVG markup into a CSS background-image Data URI.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="svIn" class="mono" rows="4"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#58a6ff"/></svg></textarea>
            <div id="svOut" class="output-box" style="margin-top:10px"></div>
          </div>`;
        const upd = () => {
          const enc = encodeURIComponent($('#svIn', root).value.trim()).replace(/'/g, '%27').replace(/"/g, '%22');
          $('#svOut', root).textContent = `background-image: url("data:image/svg+xml,${enc}");`;
        };
        $('#svIn', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'aspect-ratio', name: 'Aspect Ratio Calculator', icon: '📺', category: 'Design & Everyday',
      keywords: 'aspect ratio 16:9 resolution scale width height',
      desc: 'Scale image or video dimensions while preserving exact aspect ratio.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Original W</label><input id="arW1" type="number" value="1920" /></div>
              <div><label class="field-label">Original H</label><input id="arH1" type="number" value="1080" /></div>
              <div><label class="field-label">New Width</label><input id="arW2" type="number" value="1280" /></div>
            </div>
            <div id="arOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const w1 = +$('#arW1', root).value || 1, h1 = +$('#arH1', root).value || 1, w2 = +$('#arW2', root).value || 1;
          $('#arOut', root).textContent = `Scaled Size: ${w2} × ${Math.round((w2 * h1) / w1)} px`;
        };
        ['#arW1', '#arH1', '#arW2'].forEach((s) => $(s, root).oninput = upd);
        upd();
      }
    },
    {
      id: 'px-rem', name: 'PX ↔ REM Converter', icon: '📏', category: 'Design & Everyday',
      keywords: 'px rem em css font size converter',
      desc: 'Convert pixels to rem units based on your root font size.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Root Base (px)</label><input id="prBase" type="number" value="16" /></div>
              <div><label class="field-label">Pixels (px)</label><input id="prPx" type="number" value="24" /></div>
            </div>
            <div id="prOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const b = +$('#prBase', root).value || 16, p = +$('#prPx', root).value || 0;
          $('#prOut', root).textContent = `${p}px = ${(p / b).toFixed(4)}rem`;
        };
        $('#prBase', root).oninput = upd;
        $('#prPx', root).oninput = upd;
        upd();
      }
    },
    {
      id: 'palette-gen', name: 'Color Shades & Complementary', icon: '🌈', category: 'Design & Everyday',
      keywords: 'color palette shades complementary hex',
      desc: 'Generate a complementary color and lighter/darker variants from any HEX.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input id="pgCol" type="color" value="#58a6ff" style="width:80px;height:40px" />
            <div id="pgSwatches" class="stat-grid" style="margin-top:14px"></div>
          </div>`;
        const upd = () => {
          const hex = $('#pgCol', root).value.slice(1);
          const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
          const toH = (x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
          const mk = (rr, gg, bb) => `#${toH(rr)}${toH(gg)}${toH(bb)}`;
          const list = [
            ['Lighter', mk(r + 50, g + 50, b + 50)],
            ['Base', `#${hex}`],
            ['Darker', mk(r - 50, g - 50, b - 50)],
            ['Complement', mk(255 - r, 255 - g, 255 - b)]
          ];
          $('#pgSwatches', root).innerHTML = list.map(([l, c]) => `<div class="stat-box" style="background:${c};color:#fff;text-shadow:0 1px 3px #000"><div>${l}</div><div class="mono">${c}</div></div>`).join('');
        };
        $('#pgCol', root).oninput = upd;
        upd();
      }
    },

    // --- QR & Barcode (2) ---
    {
      id: 'qr-scanner', name: 'QR Code Image Reader', icon: '📷', category: 'QR, OCR & Media',
      keywords: 'qr code scanner reader decode image',
      desc: 'Upload a QR code image to decode its URL or text locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="qsFile" accept="image/*" />
            <div id="qsOut" class="output-box" style="margin-top:12px">Upload a QR image to decode...</div>
          </div>`;
        $('#qsFile', root).onchange = async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          try {
            await loadLib('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
            const img = new Image();
            img.onload = () => {
              const c = document.createElement('canvas');
              c.width = img.width; c.height = img.height;
              const ctx = c.getContext('2d');
              ctx.drawImage(img, 0, 0);
              const d = ctx.getImageData(0, 0, c.width, c.height);
              const code = window.jsQR(d.data, d.width, d.height);
              $('#qsOut', root).textContent = code ? code.data : 'No QR code detected in image.';
            };
            img.src = URL.createObjectURL(f);
          } catch (err) { $('#qsOut', root).textContent = err.message; }
        };
      }
    },
    {
      id: 'barcode-gen', name: 'Barcode Generator (Code128)', icon: '🏷️', category: 'QR, OCR & Media',
      keywords: 'barcode code128 generator png',
      desc: 'Generate downloadable Code128 barcodes from any text or SKU.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="row" style="margin-bottom:12px">
              <input id="bcIn" type="text" value="ITEM-2026-001" style="flex:1" />
              <button class="btn btn-primary btn-sm" id="bcGen">Generate</button>
              <button class="btn btn-sm" id="bcDl">Download PNG</button>
            </div>
            <div style="background:#fff;padding:16px;border-radius:8px;text-align:center">
              <canvas id="bcCan"></canvas>
            </div>
          </div>`;
        const draw = async () => {
          await loadLib('https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js');
          window.JsBarcode($('#bcCan', root), $('#bcIn', root).value || '1234', { format: 'CODE128', displayValue: true });
        };
        $('#bcGen', root).onclick = draw;
        $('#bcDl', root).onclick = () => $('#bcCan', root).toBlob((b) => b && dlBlob(b, 'barcode.png'));
        draw();
      }
    }
  ];
})();
