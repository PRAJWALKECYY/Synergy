(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function dlBlob(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }

  window.JELLY_TOOLS = [
    // --- 01 Images ---
    {
      id: 'image-filters', name: 'Image Filters & Adjustments', icon: '🎞️', category: 'Images',
      keywords: 'image filter brightness contrast grayscale blur sepia',
      desc: 'Apply brightness, contrast, saturation, grayscale, and blur filters to photos locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="ifFile" accept="image/*" />
            <div class="grid-3" style="margin:12px 0">
              <div><label class="field-label">Brightness (<span id="ifBrV">100</span>%)</label><input id="ifBr" type="range" min="30" max="200" value="100" /></div>
              <div><label class="field-label">Contrast (<span id="ifCtV">100</span>%)</label><input id="ifCt" type="range" min="30" max="200" value="100" /></div>
              <div><label class="field-label">Grayscale (<span id="ifGrV">0</span>%)</label><input id="ifGr" type="range" min="0" max="100" value="0" /></div>
            </div>
            <div class="row" style="margin-bottom:12px">
              <button class="btn btn-primary btn-sm" id="ifDl">Download Filtered PNG</button>
            </div>
            <canvas id="ifCan" style="max-width:100%;border:1px solid var(--edge);border-radius:8px"></canvas>
          </div>`;
        let img = null;
        const c = $('#ifCan', root);
        const draw = () => {
          if (!img) return;
          const br = $('#ifBr', root).value, ct = $('#ifCt', root).value, gr = $('#ifGr', root).value;
          $('#ifBrV', root).textContent = br; $('#ifCtV', root).textContent = ct; $('#ifGrV', root).textContent = gr;
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.filter = `brightness(${br}%) contrast(${ct}%) grayscale(${gr}%)`;
          ctx.drawImage(img, 0, 0);
        };
        $('#ifFile', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f);
        };
        ['#ifBr', '#ifCt', '#ifGr'].forEach((s) => $(s, root).oninput = draw);
        $('#ifDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'filtered.png'));
      }
    },
    {
      id: 'svg-to-png', name: 'SVG to PNG Rasterizer', icon: '📐', category: 'Images',
      keywords: 'svg to png rasterize vector export',
      desc: 'Convert SVG code or files into high-resolution PNG images locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="spIn" class="mono" rows="5"><svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#3554f5"/></svg></textarea>
            <div class="row" style="margin:12px 0">
              <label>Scale: <input id="spScale" type="number" value="2" min="1" max="8" style="width:70px" /></label>
              <button class="btn btn-primary btn-sm" id="spDl">Render &amp; Download PNG</button>
            </div>
          </div>`;
        $('#spDl', root).onclick = () => {
          const blob = new Blob([$('#spIn', root).value], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            const sc = Math.max(1, +$('#spScale', root).value || 1);
            const c = document.createElement('canvas');
            c.width = (img.width || 256) * sc; c.height = (img.height || 256) * sc;
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            c.toBlob((b) => b && dlBlob(b, 'vector.png'));
            URL.revokeObjectURL(url);
          };
          img.src = url;
        };
      }
    },

    // --- 03 Data ---
    {
      id: 'json-flatten', name: 'JSON Flattener', icon: '🌿', category: 'Data',
      keywords: 'json flatten dot notation nested object',
      desc: 'Flatten deeply nested JSON objects into dot-notation key/value pairs.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="jfIn" class="mono" rows="5">{"user":{"name":"Alex","addr":{"city":"NYC","zip":10001}},"roles":["admin","dev"]}</textarea>
            <div id="jfOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const flat = (obj, pre = '', out = {}) => {
          for (const [k, v] of Object.entries(obj || {})) {
            const p = pre ? `${pre}.${k}` : k;
            if (v && typeof v === 'object') flat(v, p, out);
            else out[p] = v;
          }
          return out;
        };
        const upd = () => {
          try { $('#jfOut', root).textContent = JSON.stringify(flat(JSON.parse($('#jfIn', root).value)), null, 2); }
          catch (e) { $('#jfOut', root).textContent = e.message; }
        };
        $('#jfIn', root).oninput = upd; upd();
      }
    },

    // --- 04 Developer ---
    {
      id: 'curl-fetch', name: 'cURL → JS fetch() Converter', icon: '⚡', category: 'Developer',
      keywords: 'curl fetch javascript api request converter',
      desc: 'Convert a cURL command into a ready-to-use JavaScript fetch() snippet.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="cfIn" class="mono" rows="4">curl -X POST https://api.example.com/items -H "Content-Type: application/json" -d '{"name":"test"}'</textarea>
            <div id="cfOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const s = $('#cfIn', root).value;
          const url = (s.match(/https?:\/\/[^\s'"]+/) || ['https://api.example.com'])[0];
          const method = (s.match(/-X\s+([A-Z]+)/i) || [, s.includes(' -d ') ? 'POST' : 'GET'])[1].toUpperCase();
          const hdrs = [...s.matchAll(/-H\s+['"]([^'"]+)['"]/g)].map((m) => m[1].split(/:\s*/));
          const body = (s.match(/(?:-d|--data)\s+['"]([^'"]+)['"]/) || [])[1];
          const opts = { method };
          if (hdrs.length) opts.headers = Object.fromEntries(hdrs);
          if (body) opts.body = body;
          $('#cfOut', root).textContent = `const res = await fetch(${JSON.stringify(url)}, ${JSON.stringify(opts, null, 2)});\nconst data = await res.json();`;
        };
        $('#cfIn', root).oninput = upd; upd();
      }
    },
    {
      id: 'html-entity', name: 'HTML Entity Encoder / Decoder', icon: '&;', category: 'Developer',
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

    // --- 05 Text ---
    {
      id: 'extract-emails-urls', name: 'Email & URL Extractor', icon: '🧲', category: 'Text',
      keywords: 'extract emails urls links regex text',
      desc: 'Pull all unique email addresses or URLs out of any block of text.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <textarea id="eeIn" rows="5">Reach us at hello@example.com or support@synergy.dev. Visit https://example.com and https://github.com</textarea>
            <div class="row" style="margin:10px 0">
              <button class="btn btn-primary btn-sm" id="eeEmails">Extract Emails</button>
              <button class="btn btn-sm" id="eeUrls">Extract URLs</button>
            </div>
            <div id="eeOut" class="output-box"></div>
          </div>`;
        $('#eeEmails', root).onclick = () => {
          const m = [...new Set($('#eeIn', root).value.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])];
          $('#eeOut', root).textContent = m.join('\n') || 'No emails found.';
        };
        $('#eeUrls', root).onclick = () => {
          const m = [...new Set($('#eeIn', root).value.match(/https?:\/\/[^\s"'<>]+/g) || [])];
          $('#eeOut', root).textContent = m.join('\n') || 'No URLs found.';
        };
        $('#eeEmails', root).click();
      }
    },

    // --- 06 Design ---
    {
      id: 'css-shadow-glass', name: 'CSS Box-Shadow & Glass Studio', icon: '🪟', category: 'Design',
      keywords: 'css box shadow glassmorphism blur generator',
      desc: 'Design soft box-shadows and frosted-glass cards visually.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Y Offset</label><input id="csY" type="range" min="0" max="40" value="12" /></div>
              <div><label class="field-label">Blur</label><input id="csB" type="range" min="0" max="60" value="24" /></div>
              <div><label class="field-label">Opacity</label><input id="csO" type="range" min="0.05" max="0.5" step="0.05" value="0.15" /></div>
            </div>
            <div id="csPrev" style="width:200px;height:100px;margin:24px auto;background:var(--surface);border:1px solid var(--edge);border-radius:12px;display:grid;place-items:center">Preview Card</div>
            <div id="csOut" class="output-box"></div>
          </div>`;
        const upd = () => {
          const sh = `0px ${$('#csY', root).value}px ${$('#csB', root).value}px rgba(0, 0, 0, ${$('#csO', root).value})`;
          $('#csPrev', root).style.boxShadow = sh;
          $('#csOut', root).textContent = `box-shadow: ${sh};`;
        };
        ['#csY', '#csB', '#csO'].forEach((s) => $(s, root).oninput = upd); upd();
      }
    },
    {
      id: 'type-scale', name: 'Typography Scale Calculator', icon: '🔡', category: 'Design',
      keywords: 'typography font scale ratio rem px design',
      desc: 'Generate a modular heading & body font-size scale (Minor Third, Golden Ratio, etc.).',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2" style="margin-bottom:12px">
              <div><label class="field-label">Base (px)</label><input id="tsB" type="number" value="16" /></div>
              <div><label class="field-label">Ratio</label>
                <select id="tsR">
                  <option value="1.2">1.200 — Minor Third</option>
                  <option value="1.25" selected>1.250 — Major Third</option>
                  <option value="1.333">1.333 — Perfect Fourth</option>
                  <option value="1.618">1.618 — Golden Ratio</option>
                </select>
              </div>
            </div>
            <div id="tsOut" class="output-box"></div>
          </div>`;
        const upd = () => {
          const b = +$('#tsB', root).value || 16, r = +$('#tsR', root).value || 1.25;
          const names = ['Body', 'H5', 'H4', 'H3', 'H2', 'H1'];
          $('#tsOut', root).textContent = names.map((n, i) => {
            const px = b * Math.pow(r, i);
            return `${n.padEnd(5)} ${px.toFixed(1)}px  (${(px / b).toFixed(3)}rem)`;
          }).reverse().join('\n');
        };
        $('#tsB', root).oninput = upd; $('#tsR', root).onchange = upd; upd();
      }
    },

    // --- 07 Files ---
    {
      id: 'file-hex', name: 'File Magic-Bytes & Hex Inspector', icon: '🔬', category: 'Files',
      keywords: 'hex dump magic bytes file signature inspector',
      desc: 'Inspect the first 256 bytes (magic header & hex dump) of any local file.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="fhFile" />
            <div id="fhOut" class="output-box" style="margin-top:12px">Select any file to inspect its header bytes...</div>
          </div>`;
        $('#fhFile', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const bytes = new Uint8Array(await f.slice(0, 256).arrayBuffer());
          const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ');
          const ascii = [...bytes].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
          $('#fhOut', root).textContent = `File: ${f.name} (${f.size.toLocaleString()} bytes)\nType: ${f.type || 'unknown'}\n\nHex (first 256B):\n${hex}\n\nASCII:\n${ascii}`;
        };
      }
    },
    {
      id: 'file-sha256', name: 'File SHA-256 Checksum Verifier', icon: '✅', category: 'Files',
      keywords: 'file checksum sha256 sha512 verify hash',
      desc: 'Compute SHA-256 checksum of any local file using WebCrypto.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="fsFile" />
            <div id="fsOut" class="output-box" style="margin-top:12px">Choose a file to compute its SHA-256 hash...</div>
          </div>`;
        $('#fsFile', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          $('#fsOut', root).textContent = 'Hashing...';
          const buf = await crypto.subtle.digest('SHA-256', await f.arrayBuffer());
          const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
          $('#fsOut', root).textContent = `File: ${f.name}\nSHA-256: ${hex}`;
        };
      }
    },

    // --- 09 Business ---
    {
      id: 'margin-breakeven', name: 'Profit Margin & Break-Even', icon: '📈', category: 'Business',
      keywords: 'profit margin markup break even business calculator',
      desc: 'Calculate gross profit, margin %, markup %, and break-even units.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Unit Cost ($)</label><input id="mbC" type="number" value="40" /></div>
              <div><label class="field-label">Sale Price ($)</label><input id="mbP" type="number" value="100" /></div>
              <div><label class="field-label">Fixed Costs ($)</label><input id="mbF" type="number" value="1200" /></div>
            </div>
            <div id="mbOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const c = +$('#mbC', root).value || 0, p = +$('#mbP', root).value || 0, f = +$('#mbF', root).value || 0;
          const prof = p - c;
          const be = prof > 0 ? Math.ceil(f / prof) : '∞';
          $('#mbOut', root).textContent = `Profit/Unit: $${prof.toFixed(2)}\nMargin:      ${p ? ((prof / p) * 100).toFixed(1) : 0}%\nMarkup:      ${c ? ((prof / c) * 100).toFixed(1) : 0}%\nBreak-Even:  ${be} units`;
        };
        ['#mbC', '#mbP', '#mbF'].forEach((s) => $(s, root).oninput = upd); upd();
      }
    },

    // --- 10 Social ---
    {
      id: 'og-preview', name: 'Open Graph / Social Card Generator', icon: '📣', category: 'Social',
      keywords: 'open graph og meta social twitter card preview',
      desc: 'Preview social link cards and generate copy-ready Open Graph <meta> tags.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Title</label><input id="ogT" type="text" value="Synergy — Free Local Tools" /></div>
              <div><label class="field-label">URL</label><input id="ogU" type="text" value="https://prajwalkc.com.np" /></div>
            </div>
            <label class="field-label" style="margin-top:10px">Description</label>
            <input id="ogD" type="text" value="Fast browser-local tools with zero uploads." />
            <div id="ogOut" class="output-box" style="margin-top:12px"></div>
          </div>`;
        const upd = () => {
          const t = esc($('#ogT', root).value), u = esc($('#ogU', root).value), d = esc($('#ogD', root).value);
          $('#ogOut', root).textContent = `<meta property="og:title" content="${t}" />\n<meta property="og:description" content="${d}" />\n<meta property="og:url" content="${u}" />\n<meta name="twitter:card" content="summary_large_image" />`;
        };
        ['#ogT', '#ogU', '#ogD'].forEach((s) => $(s, root).oninput = upd); upd();
      }
    },
    {
      id: 'social-avatar', name: 'Circle Avatar Cropper', icon: '👤', category: 'Social',
      keywords: 'avatar circle profile picture png crop',
      desc: 'Crop any photo into a crisp circular transparent PNG avatar.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="avFile" accept="image/*" />
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="avDl">Download Circle PNG</button>
            </div>
            <canvas id="avCan" width="256" height="256" style="border:1px solid var(--edge);border-radius:50%"></canvas>
          </div>`;
        const c = $('#avCan', root);
        $('#avFile', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, 256, 256);
            ctx.save();
            ctx.beginPath(); ctx.arc(128, 128, 128, 0, Math.PI * 2); ctx.clip();
            const s = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
            ctx.restore();
          };
          img.src = URL.createObjectURL(f);
        };
        $('#avDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'avatar.png'));
      }
    },

    // --- 11 Security ---
    {
      id: 'aes-encrypt', name: 'AES-GCM Text Encryptor', icon: '🔐', category: 'Security',
      keywords: 'aes gcm encrypt decrypt secret password',
      desc: 'Encrypt and decrypt sensitive text with a passphrase using WebCrypto AES-256-GCM.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Passphrase</label>
            <input id="aePass" type="text" placeholder="Secret passphrase..." />
            <label class="field-label" style="margin-top:10px">Text or Encrypted Payload</label>
            <textarea id="aeIn" class="mono" rows="4" placeholder="Enter plaintext or base64 ciphertext..."></textarea>
            <div class="row" style="margin:10px 0">
              <button class="btn btn-primary btn-sm" id="aeEnc">Encrypt</button>
              <button class="btn btn-sm" id="aeDec">Decrypt</button>
            </div>
            <div id="aeOut" class="output-box"></div>
          </div>`;
        const derive = async (pass, salt) => {
          const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
          return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        };
        $('#aeEnc', root).onclick = async () => {
          try {
            const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
            const key = await derive($('#aePass', root).value, salt);
            const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode($('#aeIn', root).value)));
            const out = new Uint8Array(28 + ct.length);
            out.set(salt, 0); out.set(iv, 16); out.set(ct, 28);
            $('#aeOut', root).textContent = btoa(String.fromCharCode(...out));
          } catch (e) { $('#aeOut', root).textContent = e.message; }
        };
        $('#aeDec', root).onclick = async () => {
          try {
            const raw = Uint8Array.from(atob($('#aeIn', root).value.trim()), (c) => c.charCodeAt(0));
            const key = await derive($('#aePass', root).value, raw.slice(0, 16));
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, key, raw.slice(28));
            $('#aeOut', root).textContent = new TextDecoder().decode(pt);
          } catch { $('#aeOut', root).textContent = 'Decryption failed (wrong passphrase or corrupted data).'; }
        };
      }
    },

    // --- 12 Media ---
    {
      id: 'tone-gen', name: 'Tone & White Noise Generator', icon: '🔊', category: 'Media',
      keywords: 'audio tone frequency hz white noise web audio',
      desc: 'Play pure sine/square test tones (Hz) or white noise via Web Audio API.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Frequency (<span id="tgHzV">440</span> Hz)</label><input id="tgHz" type="range" min="100" max="2000" value="440" /></div>
              <div><label class="field-label">Volume</label><input id="tgVol" type="range" min="0.02" max="0.4" step="0.02" value="0.1" /></div>
            </div>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="tgPlay">Play Tone</button>
              <button class="btn btn-sm" id="tgStop">Stop</button>
            </div>
          </div>`;
        let ctx = null, osc = null, gain = null;
        $('#tgHz', root).oninput = (e) => { $('#tgHzV', root).textContent = e.target.value; if (osc) osc.frequency.value = +e.target.value; };
        $('#tgVol', root).oninput = (e) => { if (gain) gain.gain.value = +e.target.value; };
        $('#tgPlay', root).onclick = () => {
          if (osc) return;
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          osc = ctx.createOscillator(); gain = ctx.createGain();
          osc.frequency.value = +$('#tgHz', root).value;
          gain.gain.value = +$('#tgVol', root).value;
          osc.connect(gain).connect(ctx.destination);
          osc.start();
        };
        $('#tgStop', root).onclick = () => { if (osc) { osc.stop(); osc = null; ctx.close(); } };
      }
    },
    {
      id: 'video-frame', name: 'Video Frame Extractor', icon: '🎬', category: 'Media',
      keywords: 'video frame capture screenshot mp4 webm png',
      desc: 'Scrub to any frame in a local video file and export it as a PNG.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="vfFile" accept="video/*" />
            <video id="vfVid" controls style="width:100%;max-height:300px;margin-top:12px;border-radius:8px;background:#000"></video>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm" id="vfSnap">Capture Frame as PNG</button>
            </div>
          </div>`;
        const v = $('#vfVid', root);
        $('#vfFile', root).onchange = (e) => { const f = e.target.files[0]; if (f) v.src = URL.createObjectURL(f); };
        $('#vfSnap', root).onclick = () => {
          if (!v.videoWidth) return;
          const c = document.createElement('canvas');
          c.width = v.videoWidth; c.height = v.videoHeight;
          c.getContext('2d').drawImage(v, 0, 0);
          c.toBlob((b) => b && dlBlob(b, 'frame.png'));
        };
      }
    }
  ];
})();
