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
      id: 'cron-explainer', name: 'Cron Expression Explainer', icon: '🕒', category: 'Developer & Data',
      keywords: 'cron schedule expression parser',
      desc: 'Decode 5-field cron schedules into readable fields.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input id="crIn" type="text" class="mono" value="*/15 9-17 * * 1-5" />
            <div id="crOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const exp = (v, unit) => v === '*' ? `Every ${unit}` : v.startsWith('*/') ? `Every ${v.slice(2)} ${unit}(s)` : v;
        const upd = () => {
          const p = $('#crIn', root).value.trim().split(/\s+/);
          if (p.length !== 5) return ($('#crOut', root).textContent = 'Enter a standard 5-field cron (min hour dom mon dow).');
          $('#crOut', root).textContent = `Minute:       ${exp(p[0], 'minute')}\nHour:         ${exp(p[1], 'hour')}\nDay of Month: ${exp(p[2], 'day')}\nMonth:        ${exp(p[3], 'month')}\nDay of Week:  ${exp(p[4], 'weekday')}`;
        };
        $('#crIn', root).oninput = upd;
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
