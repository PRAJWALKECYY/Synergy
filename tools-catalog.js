(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);

  function dlBlob(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }

  window.CATALOG_TOOLS = [
    // --- 01 Images (6) ---
    {
      id: 'image-flip', name: 'Image Flip (H / V)', icon: '🪞', category: 'Images',
      keywords: 'image flip mirror horizontal vertical png',
      desc: 'Mirror images horizontally or vertically in one click and download PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="flFile" accept="image/*" /><div class="row" style="margin:12px 0"><button class="btn btn-sm" id="flH">Flip Horizontal</button><button class="btn btn-sm" id="flV">Flip Vertical</button><button class="btn btn-primary btn-sm" id="flDl">Download PNG</button></div><canvas id="flCan" style="max-width:100%;border:1px solid var(--edge);border-radius:8px"></canvas></div>`;
        let img = null, fh = 1, fv = 1; const c = $('#flCan', root);
        const draw = () => {
          if (!img) return;
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.save(); ctx.translate(fh < 0 ? c.width : 0, fv < 0 ? c.height : 0); ctx.scale(fh, fv);
          ctx.drawImage(img, 0, 0); ctx.restore();
        };
        $('#flFile', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; fh = 1; fv = 1; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
        $('#flH', root).onclick = () => { fh *= -1; draw(); };
        $('#flV', root).onclick = () => { fv *= -1; draw(); };
        $('#flDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'flipped.png'));
      }
    },
    {
      id: 'image-border', name: 'Image Border & Rounded Corners', icon: '🖼️', category: 'Images',
      keywords: 'image border frame rounded corners png',
      desc: 'Add colored borders or rounded transparent corners to any image.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ibFile" accept="image/*" /><div class="grid-3" style="margin:12px 0"><div><label class="field-label">Corner Radius (px)</label><input id="ibR" type="number" value="24" min="0" /></div><div><label class="field-label">Border (px)</label><input id="ibB" type="number" value="12" min="0" /></div><div><label class="field-label">Color</label><input id="ibC" type="color" value="#3554f5" style="height:40px" /></div></div><button class="btn btn-primary btn-sm" id="ibDl" style="margin-bottom:12px">Download PNG</button><canvas id="ibCan" style="max-width:100%;display:block"></canvas></div>`;
        let img = null; const c = $('#ibCan', root);
        const draw = () => {
          if (!img) return;
          const r = +$('#ibR', root).value || 0, b = +$('#ibB', root).value || 0;
          c.width = img.width + b * 2; c.height = img.height + b * 2;
          const ctx = c.getContext('2d');
          ctx.fillStyle = $('#ibC', root).value;
          ctx.beginPath(); ctx.roundRect(0, 0, c.width, c.height, r + b); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(b, b, img.width, img.height, r); ctx.clip();
          ctx.drawImage(img, b, b); ctx.restore();
        };
        $('#ibFile', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
        ['#ibR','#ibB','#ibC'].forEach((s) => $(s, root).oninput = draw);
        $('#ibDl', root).onclick = () => c.toBlob((bl) => bl && dlBlob(bl, 'framed.png'));
      }
    },
    {
      id: 'image-pixelate', name: 'Image Pixelate / Mosaic', icon: '🟦', category: 'Images',
      keywords: 'image pixelate mosaic blur censor',
      desc: 'Apply adjustable mosaic pixelation blocks to images locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="pxFile" accept="image/*" /><div class="row" style="margin:12px 0"><label>Block Size: <input id="pxS" type="range" min="4" max="48" value="14" style="width:160px" /></label><button class="btn btn-primary btn-sm" id="pxDl">Download PNG</button></div><canvas id="pxCan" style="max-width:100%;border-radius:8px"></canvas></div>`;
        let img = null; const c = $('#pxCan', root);
        const draw = () => {
          if (!img) return;
          const s = Math.max(2, +$('#pxS', root).value || 14);
          c.width = img.width; c.height = img.height;
          const tmp = document.createElement('canvas');
          tmp.width = Math.max(1, Math.floor(img.width / s)); tmp.height = Math.max(1, Math.floor(img.height / s));
          tmp.getContext('2d').drawImage(img, 0, 0, tmp.width, tmp.height);
          const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, 0, 0, c.width, c.height);
        };
        $('#pxFile', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
        $('#pxS', root).oninput = draw;
        $('#pxDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'pixelated.png'));
      }
    },
    {
      id: 'image-ascii', name: 'Image to ASCII Art', icon: '🔤', category: 'Images',
      keywords: 'image ascii art text converter',
      desc: 'Convert any photo into copyable ASCII character art locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="asFile" accept="image/*" /><pre id="asOut" class="output-box" style="font-size:8px;line-height:1;margin-top:12px">Upload an image...</pre></div>`;
        const ramp = '@%#*+=-:. ';
        $('#asFile', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const w = 90, h = Math.max(1, Math.round((img.height / img.width) * w * 0.5));
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
            const d = ctx.getImageData(0, 0, w, h).data;
            let out = '';
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                const lum = (0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2]) / 255;
                out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
              }
              out += '\n';
            }
            $('#asOut', root).textContent = out;
          };
          img.src = URL.createObjectURL(f);
        };
      }
    },
    {
      id: 'placeholder-img', name: 'Placeholder Image Generator', icon: '📐', category: 'Images',
      keywords: 'placeholder image png svg dummy dimensions',
      desc: 'Generate custom-sized placeholder PNG graphics with label text and colors.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-3"><div><label class="field-label">Width</label><input id="phW" type="number" value="800" /></div><div><label class="field-label">Height</label><input id="phH" type="number" value="400" /></div><div><label class="field-label">Color</label><input id="phC" type="color" value="#a9b5ef" style="height:40px" /></div></div><button class="btn btn-primary btn-sm" id="phDl" style="margin:12px 0">Download PNG</button><canvas id="phCan" style="max-width:100%;border-radius:8px;display:block"></canvas></div>`;
        const c = $('#phCan', root);
        const draw = () => {
          const w = Math.min(2000, Math.max(50, +$('#phW', root).value || 800)), h = Math.min(2000, Math.max(50, +$('#phH', root).value || 400));
          c.width = w; c.height = h;
          const ctx = c.getContext('2d'); ctx.fillStyle = $('#phC', root).value; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#2a2723'; ctx.font = `bold ${Math.max(18, Math.round(w / 16))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${w} × ${h}`, w / 2, h / 2);
        };
        ['#phW','#phH','#phC'].forEach((s) => $(s, root).oninput = draw);
        $('#phDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, `placeholder-${c.width}x${c.height}.png`));
        draw();
      }
    },
    {
      id: 'webcam-photo', name: 'Webcam Photo Capture', icon: '📸', category: 'Images',
      keywords: 'webcam camera snapshot photo png',
      desc: 'Capture snapshots directly from your webcam and download as PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" id="wcStart">Start Camera</button><button class="btn btn-sm" id="wcSnap">Take Photo &amp; Download</button></div><video id="wcVid" autoplay playsinline style="width:100%;max-height:320px;background:#000;border-radius:8px"></video></div>`;
        const v = $('#wcVid', root);
        $('#wcStart', root).onclick = async () => { try { v.srcObject = await navigator.mediaDevices.getUserMedia({ video: true }); } catch (e) { alert(e.message); } };
        $('#wcSnap', root).onclick = () => { if (!v.videoWidth) return; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob((b) => b && dlBlob(b, 'webcam.png')); };
      }
    },

    // --- 02 PDF (3) ---
    {
      id: 'pdf-reverse', name: 'PDF Reverse Page Order', icon: '🔃', category: 'PDF',
      keywords: 'pdf reverse flip pages order',
      desc: 'Flip the page order of any PDF from last to first locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="rvFile" accept="application/pdf" /><div id="rvSt" class="output-box" style="margin-top:12px">Select a PDF to reverse its pages...</div></div>`;
        $('#rvFile', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
          if (!window.PDFLib) await new Promise((r) => { s.onload = r; document.head.appendChild(s); });
          const src = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          const out = await window.PDFLib.PDFDocument.create();
          const idx = src.getPageIndices().reverse();
          (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
          dlBlob(new Blob([await out.save()], { type: 'application/pdf' }), f.name.replace(/\.pdf$/i, '') + '-reversed.pdf');
          $('#rvSt', root).textContent = `Reversed ${idx.length} pages and downloaded.`;
        };
      }
    },
    {
      id: 'pdf-page-nums', name: 'PDF Page Numbers Stamp', icon: '🔢', category: 'PDF',
      keywords: 'pdf page numbers stamp footer',
      desc: 'Stamp sequential page numbers (1, 2, 3...) at the bottom of every PDF page.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="pnFile" accept="application/pdf" /><div id="pnSt" class="output-box" style="margin-top:12px">Select a PDF to number its pages...</div></div>`;
        $('#pnFile', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
          if (!window.PDFLib) await new Promise((r) => { s.onload = r; document.head.appendChild(s); });
          const doc = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          const pages = doc.getPages();
          pages.forEach((p, i) => { const { width } = p.getSize(); p.drawText(`${i + 1} / ${pages.length}`, { x: width / 2 - 14, y: 20, size: 11 }); });
          dlBlob(new Blob([await doc.save()], { type: 'application/pdf' }), f.name.replace(/\.pdf$/i, '') + '-numbered.pdf');
          $('#pnSt', root).textContent = `Numbered ${pages.length} pages and downloaded.`;
        };
      }
    },
    {
      id: 'text-to-pdf', name: 'Text to PDF Generator', icon: '📄', category: 'PDF',
      keywords: 'text to pdf document create',
      desc: 'Turn plain text into a clean downloadable A4 PDF document locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="tpIn" rows="8">Hello from Synergy!\n\nType or paste any text here to export it as a PDF file locally.</textarea><button class="btn btn-primary btn-sm" id="tpDl" style="margin-top:12px">Download PDF</button></div>`;
        $('#tpDl', root).onclick = async () => {
          const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
          if (!window.PDFLib) await new Promise((r) => { s.onload = r; document.head.appendChild(s); });
          const doc = await window.PDFLib.PDFDocument.create();
          let page = doc.addPage([595, 842]), y = 790;
          for (const line of $('#tpIn', root).value.split(/\r?\n/)) {
            if (y < 50) { page = doc.addPage([595, 842]); y = 790; }
            page.drawText(line.slice(0, 95), { x: 45, y, size: 12 });
            y -= 18;
          }
          dlBlob(new Blob([await doc.save()], { type: 'application/pdf' }), 'document.pdf');
        };
      }
    },

    // --- 03 Data (3) ---
    {
      id: 'tsv-csv', name: 'TSV ↔ CSV Converter', icon: '📋', category: 'Data',
      keywords: 'tsv csv tab delimiter spreadsheet',
      desc: 'Convert tab-separated TSV data to CSV and back.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="tcIn" class="mono" rows="5">name\tage\nAlice\t30\nBob\t25</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="tc2c">TSV → CSV</button><button class="btn btn-sm" id="tc2t">CSV → TSV</button></div><div id="tcOut" class="output-box"></div></div>`;
        $('#tc2c', root).onclick = () => { $('#tcOut', root).textContent = $('#tcIn', root).value.split(/\r?\n/).map((l) => l.split('\t').join(',')).join('\n'); };
        $('#tc2t', root).onclick = () => { $('#tcOut', root).textContent = $('#tcIn', root).value.split(/\r?\n/).map((l) => l.split(',').join('\t')).join('\n'); };
      }
    },
    {
      id: 'json-to-ts', name: 'JSON → TypeScript Interfaces', icon: '📘', category: 'Data',
      keywords: 'json typescript interface types generator',
      desc: 'Generate clean TypeScript interface definitions from sample JSON.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="jtIn" class="mono" rows="5">{"id":1,"name":"Synergy","active":true,"tags":["fast","local"]}</textarea><div id="jtOut" class="output-box" style="margin-top:12px"></div></div>`;
        const infer = (v) => Array.isArray(v) ? `${v.length ? infer(v[0]) : 'unknown'}[]` : v === null ? 'null' : typeof v;
        const upd = () => {
          try {
            const obj = JSON.parse($('#jtIn', root).value);
            const lines = Object.entries(obj).map(([k, v]) => `  ${k}: ${infer(v)};`);
            $('#jtOut', root).textContent = `export interface RootObject {\n${lines.join('\n')}\n}`;
          } catch (e) { $('#jtOut', root).textContent = e.message; }
        };
        $('#jtIn', root).oninput = upd; upd();
      }
    },
    {
      id: 'stats-calc', name: 'Statistics & StdDev Calculator', icon: '📈', category: 'Data',
      keywords: 'statistics mean median mode standard deviation variance',
      desc: 'Compute count, sum, mean, median, and standard deviation from numbers.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input id="stIn" type="text" class="mono" value="10, 20, 25, 30, 40, 55" /><div id="stOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const nums = $('#stIn', root).value.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n)).sort((a, b) => a - b);
          if (!nums.length) return ($('#stOut', root).textContent = 'Enter numbers...');
          const sum = nums.reduce((a, b) => a + b, 0), mean = sum / nums.length;
          const med = nums.length % 2 ? nums[(nums.length - 1) / 2] : (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2;
          const sd = Math.sqrt(nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / nums.length);
          $('#stOut', root).textContent = `Count: ${nums.length} | Sum: ${sum}\nMean: ${mean.toFixed(3)} | Median: ${med}\nMin: ${nums[0]} | Max: ${nums[nums.length - 1]}\nStd Dev (pop): ${sd.toFixed(4)}`;
        };
        $('#stIn', root).oninput = upd; upd();
      }
    },

    // --- 04 Developer (5) ---
    {
      id: 'nanoid-gen', name: 'NanoID & API Secret Generator', icon: '🔑', category: 'Developer',
      keywords: 'nanoid secret api key token generator',
      desc: 'Generate compact URL-safe NanoIDs and high-entropy API secrets.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" id="naGen">Generate 5 NanoIDs</button><button class="btn btn-sm" id="naSec">32-char Secret</button></div><div id="naOut" class="output-box"></div></div>`;
        const alpha = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-';
        const mk = (len) => [...crypto.getRandomValues(new Uint8Array(len))].map((b) => alpha[b % alpha.length]).join('');
        $('#naGen', root).onclick = () => { $('#naOut', root).textContent = Array.from({ length: 5 }, () => mk(21)).join('\n'); };
        $('#naSec', root).onclick = () => { $('#naOut', root).textContent = 'sk_' + mk(32); };
        $('#naGen', root).click();
      }
    },
    {
      id: 'http-status', name: 'HTTP Status Code Lookup', icon: '📶', category: 'Developer',
      keywords: 'http status code 200 404 500 401 403',
      desc: 'Search HTTP status codes (1xx–5xx) and their meanings.',
      render: (root) => {
        const CODES = [[200,'OK'],[201,'Created'],[204,'No Content'],[301,'Moved Permanently'],[302,'Found'],[304,'Not Modified'],[400,'Bad Request'],[401,'Unauthorized'],[403,'Forbidden'],[404,'Not Found'],[409,'Conflict'],[429,'Too Many Requests'],[500,'Internal Server Error'],[502,'Bad Gateway'],[503,'Service Unavailable']];
        root.innerHTML = `<div class="panel"><input id="hsIn" type="text" placeholder="Filter (e.g. 404 or forbidden)..." /><div id="hsOut" class="output-box" style="margin-top:10px"></div></div>`;
        const upd = () => { const q = $('#hsIn', root).value.toLowerCase(); $('#hsOut', root).textContent = CODES.filter(([c, m]) => `${c} ${m}`.toLowerCase().includes(q)).map(([c, m]) => `${c} — ${m}`).join('\n'); };
        $('#hsIn', root).oninput = upd; upd();
      }
    },
    {
      id: 'chmod-calc', name: 'Linux chmod Calculator', icon: '🐧', category: 'Developer',
      keywords: 'chmod linux permissions 755 644 rwx',
      desc: 'Convert rwx permission checkboxes into octal chmod numbers.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-3">${['Owner','Group','Public'].map((g, gi) => `<div><strong>${g}</strong><br><label><input type="checkbox" data-g="${gi}" data-v="4" checked /> Read (4)</label><br><label><input type="checkbox" data-g="${gi}" data-v="2" ${gi===0?'checked':''} /> Write (2)</label><br><label><input type="checkbox" data-g="${gi}" data-v="1" checked /> Execute (1)</label></div>`).join('')}</div><div id="chOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { const v = [0,0,0]; root.querySelectorAll('[data-g]').forEach((c) => { if (c.checked) v[c.dataset.g] += +c.dataset.v; }); $('#chOut', root).textContent = `Octal: ${v.join('')} | chmod ${v.join('')} file`; };
        root.querySelectorAll('[data-g]').forEach((c) => c.onchange = upd); upd();
      }
    },
    {
      id: 'utm-builder', name: 'UTM Builder & Tracking Cleaner', icon: '🔗', category: 'Developer',
      keywords: 'utm builder url cleaner tracking fbclid gclid',
      desc: 'Build UTM campaign links or strip tracking parameters from URLs.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-3"><div><label class="field-label">URL</label><input id="utUrl" type="text" value="https://example.com" /></div><div><label class="field-label">Source</label><input id="utSrc" type="text" value="newsletter" /></div><div><label class="field-label">Campaign</label><input id="utCmp" type="text" value="launch" /></div></div><div id="utOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { try { const u = new URL($('#utUrl', root).value); u.searchParams.set('utm_source', $('#utSrc', root).value); u.searchParams.set('utm_campaign', $('#utCmp', root).value); $('#utOut', root).textContent = u.toString(); } catch (e) { $('#utOut', root).textContent = e.message; } };
        ['#utUrl','#utSrc','#utCmp'].forEach((s) => $(s, root).oninput = upd); upd();
      }
    },
    {
      id: 'git-commit', name: 'Conventional Commit Builder', icon: '🌿', category: 'Developer',
      keywords: 'git commit conventional feat fix',
      desc: 'Format clean Conventional Commit messages with type, scope, and summary.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-3"><div><label class="field-label">Type</label><select id="gcT"><option>feat</option><option>fix</option><option>docs</option><option>refactor</option><option>chore</option></select></div><div><label class="field-label">Scope</label><input id="gcS" type="text" placeholder="auth" /></div><div><label class="field-label">Summary</label><input id="gcM" type="text" value="add local vault support" /></div></div><div id="gcOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { const sc = $('#gcS', root).value.trim(); $('#gcOut', root).textContent = `${$('#gcT', root).value}${sc ? `(${sc})` : ''}: ${$('#gcM', root).value}`; };
        ['#gcT','#gcS','#gcM'].forEach((s) => $(s, root).oninput = upd); upd();
      }
    },

    // --- 05 Text (2) ---
    {
      id: 'text-redactor', name: 'PII Text Redactor', icon: '🕵️', category: 'Text',
      keywords: 'redact pii email phone mask privacy',
      desc: 'Automatically mask emails, phone numbers, and IP addresses in pasted text.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="trIn" rows="5">Contact john.doe@example.com or call 555-123-4567 from 192.168.1.10.</textarea><div id="trOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          $('#trOut', root).textContent = $('#trIn', root).value
            .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL]')
            .replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[PHONE]')
            .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[IP]');
        };
        $('#trIn', root).oninput = upd; upd();
      }
    },
    {
      id: 'reading-time', name: 'Keyword & Word Frequency', icon: '📊', category: 'Text',
      keywords: 'word frequency keyword density text analyzer',
      desc: 'Analyze word frequency and spot the most repeated words in your draft.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="kwIn" rows="5">Fast local tools run locally in your browser. Local tools mean zero uploads.</textarea><div id="kwOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const counts = {};
          ($('#kwIn', root).value.toLowerCase().match(/[a-z0-9]+/g) || []).forEach((w) => { counts[w] = (counts[w] || 0) + 1; });
          $('#kwOut', root).textContent = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([w, c]) => `${w.padEnd(16)} ${c}`).join('\n');
        };
        $('#kwIn', root).oninput = upd; upd();
      }
    },

    // --- 06 Design (2) ---
    {
      id: 'clamp-gen', name: 'CSS clamp() Fluid Typography', icon: '📐', category: 'Design',
      keywords: 'css clamp fluid typography responsive font',
      desc: 'Generate CSS clamp() formulas that scale smoothly between mobile and desktop.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Min Font (px)</label><input id="clMin" type="number" value="18" /></div><div><label class="field-label">Max Font (px)</label><input id="clMax" type="number" value="44" /></div></div><div id="clOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const min = +$('#clMin', root).value || 16, max = +$('#clMax', root).value || 32;
          const slope = ((max - min) / (1200 - 375)) * 100;
          const intercept = min - (slope / 100) * 375;
          $('#clOut', root).textContent = `font-size: clamp(${min}px, ${intercept.toFixed(2)}px + ${slope.toFixed(2)}vw, ${max}px);`;
        };
        $('#clMin', root).oninput = upd; $('#clMax', root).oninput = upd; upd();
      }
    },
    {
      id: 'golden-ratio', name: 'Golden Ratio Calculator', icon: '🌀', category: 'Design',
      keywords: 'golden ratio 1.618 design proportions',
      desc: 'Compute balanced layout and typography sizes scaled by 1.618.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><label class="field-label">Base Value (px)</label><input id="grIn" type="number" value="100" /><div id="grOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { const v = +$('#grIn', root).value || 100; $('#grOut', root).textContent = `Smaller (÷ 1.618): ${(v / 1.618).toFixed(2)}\nBase:              ${v}\nLarger (× 1.618):  ${(v * 1.618).toFixed(2)}`; };
        $('#grIn', root).oninput = upd; upd();
      }
    },

    // --- 07 Files (2) ---
    {
      id: 'file-compare', name: 'Duplicate & File Compare', icon: '🔍', category: 'Files',
      keywords: 'file compare duplicate sha256 hash',
      desc: 'Drop multiple files to compare exact byte sizes and SHA-256 hashes.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="fcFiles" multiple /><div id="fcOut" class="output-box" style="margin-top:12px">Select 2+ files to compare...</div></div>`;
        $('#fcFiles', root).onchange = async (e) => {
          const lines = []; const seen = new Map();
          for (const f of e.target.files) {
            const buf = await crypto.subtle.digest('SHA-256', await f.arrayBuffer());
            const h = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
            const dup = seen.has(h) ? ` [DUPLICATE of ${seen.get(h)}]` : '';
            seen.set(h, f.name);
            lines.push(`${f.name} (${f.size} B) — ${h.slice(0, 16)}...${dup}`);
          }
          $('#fcOut', root).textContent = lines.join('\n');
        };
      }
    },
    {
      id: 'file-encrypt', name: 'AES-256 File Encrypt / Decrypt', icon: '🔒', category: 'Files',
      keywords: 'encrypt decrypt file aes gcm password',
      desc: 'Encrypt any local file into a .enc file with a passphrase, or decrypt it back.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="feFile" /><label class="field-label" style="margin-top:10px">Passphrase</label><input id="fePass" type="text" placeholder="Passphrase..." /><div class="row" style="margin-top:12px"><button class="btn btn-primary btn-sm" id="feEnc">Encrypt → .enc</button><button class="btn btn-sm" id="feDec">Decrypt .enc</button></div><div id="feSt" class="output-box" style="margin-top:12px"></div></div>`;
        const derive = async (p, s) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: 100000, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        $('#feEnc', root).onclick = async () => {
          const f = $('#feFile', root).files[0]; if (!f) return;
          const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await derive($('#fePass', root).value, salt);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await f.arrayBuffer()));
          const out = new Uint8Array(28 + ct.length); out.set(salt, 0); out.set(iv, 16); out.set(ct, 28);
          dlBlob(new Blob([out]), f.name + '.enc'); $('#feSt', root).textContent = 'Encrypted and downloaded!';
        };
        $('#feDec', root).onclick = async () => {
          try {
            const f = $('#feFile', root).files[0]; if (!f) return;
            const raw = new Uint8Array(await f.arrayBuffer());
            const key = await derive($('#fePass', root).value, raw.slice(0, 16));
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, key, raw.slice(28));
            dlBlob(new Blob([pt]), f.name.replace(/\.enc$/i, '') || 'decrypted'); $('#feSt', root).textContent = 'Decrypted and downloaded!';
          } catch { $('#feSt', root).textContent = 'Decryption failed (wrong passphrase).'; }
        };
      }
    },

    // --- 08 Utilities (4) ---
    {
      id: 'vcard-qr', name: 'vCard Contact QR Generator', icon: '📇', category: 'Utilities',
      keywords: 'vcard contact qr code business card',
      desc: 'Generate a scannable vCard QR code that saves directly to phone contacts.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Full Name</label><input id="vcN" type="text" value="Alex Morgan" /><label class="field-label" style="margin-top:8px">Phone</label><input id="vcP" type="text" value="+15551234567" /><label class="field-label" style="margin-top:8px">Email</label><input id="vcE" type="text" value="alex@example.com" /></div><div style="display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;padding:12px"><canvas id="vcCan" width="200" height="200"></canvas></div></div></div>`;
        const draw = () => {
          const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
          const render = () => {
            const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${$('#vcN', root).value}\nTEL:${$('#vcP', root).value}\nEMAIL:${$('#vcE', root).value}\nEND:VCARD`;
            const qr = window.qrcode(0, 'M'); qr.addData(vcard); qr.make();
            const c = $('#vcCan', root), ctx = c.getContext('2d'), cnt = qr.getModuleCount(), cell = 180 / cnt;
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 200, 200); ctx.fillStyle = '#000';
            for (let r = 0; r < cnt; r++) for (let col = 0; col < cnt; col++) if (qr.isDark(r, col)) ctx.fillRect(10 + col * cell, 10 + r * cell, Math.ceil(cell), Math.ceil(cell));
          };
          if (window.qrcode) render(); else { s.onload = render; document.head.appendChild(s); }
        };
        ['#vcN','#vcP','#vcE'].forEach((x) => $(x, root).oninput = draw); draw();
      }
    },
    {
      id: 'prime-gcd', name: 'Prime, GCD & LCM Calculator', icon: '🔢', category: 'Utilities',
      keywords: 'prime factors gcd lcm math',
      desc: 'Check primality, factorize integers, and compute GCD & LCM.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Number A</label><input id="pgA" type="number" value="48" /></div><div><label class="field-label">Number B</label><input id="pgB" type="number" value="180" /></div></div><div id="pgOut" class="output-box" style="margin-top:12px"></div></div>`;
        const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
        const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
        const upd = () => { const a = Math.abs(+$('#pgA', root).value || 1), b = Math.abs(+$('#pgB', root).value || 1), g = gcd(a, b); $('#pgOut', root).textContent = `GCD(${a}, ${b}) = ${g}\nLCM(${a}, ${b}) = ${(a * b) / g}\n${a} is ${isPrime(a)?'Prime':'Composite'} | ${b} is ${isPrime(b)?'Prime':'Composite'}`; };
        $('#pgA', root).oninput = upd; $('#pgB', root).oninput = upd; upd();
      }
    },
    {
      id: 'working-days', name: 'Working / Business Days Counter', icon: '📅', category: 'Utilities',
      keywords: 'working business days weekdays date count',
      desc: 'Count weekday business days between two calendar dates.',
      render: (root) => {
        const d1 = new Date().toISOString().slice(0, 10), d2 = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Start</label><input id="wdA" type="date" value="${d1}" /></div><div><label class="field-label">End</label><input id="wdB" type="date" value="${d2}" /></div></div><div id="wdOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          let a = new Date($('#wdA', root).value), b = new Date($('#wdB', root).value), count = 0;
          if (isNaN(a) || isNaN(b) || a > b) return;
          for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) if (d.getDay() !== 0 && d.getDay() !== 6) count++;
          $('#wdOut', root).textContent = `Business Days (Mon–Fri): ${count}`;
        };
        $('#wdA', root).oninput = upd; $('#wdB', root).oninput = upd; upd();
      }
    },
    {
      id: 'dice-picker', name: 'Random Picker & Dice Roller', icon: '🎯', category: 'Utilities',
      keywords: 'random picker winner shuffle dice roll',
      desc: 'Pick a random winner from a list or roll virtual dice.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="dpIn" rows="4">Alice\nBob\nCharlie\nDana</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="dpPick">Pick Winner</button><button class="btn btn-sm" id="dpD6">Roll d6</button><button class="btn btn-sm" id="dpD20">Roll d20</button></div><div id="dpOut" class="output-box"></div></div>`;
        $('#dpPick', root).onclick = () => { const l = $('#dpIn', root).value.split(/\r?\n/).filter(Boolean); $('#dpOut', root).textContent = l.length ? `Winner: ${l[Math.floor(Math.random() * l.length)]}` : 'Empty'; };
        $('#dpD6', root).onclick = () => { $('#dpOut', root).textContent = `d6: ${Math.floor(Math.random() * 6) + 1}`; };
        $('#dpD20', root).onclick = () => { $('#dpOut', root).textContent = `d20: ${Math.floor(Math.random() * 20) + 1}`; };
      }
    },

    // --- 09 Business (3) ---
    {
      id: 'roas-roi', name: 'ROI & ROAS Marketing Calculator', icon: '📊', category: 'Business',
      keywords: 'roi roas ad spend revenue marketing calculator',
      desc: 'Calculate Return on Investment (ROI) and Return on Ad Spend (ROAS).',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Ad Spend / Cost ($)</label><input id="rrC" type="number" value="500" /></div><div><label class="field-label">Revenue ($)</label><input id="rrR" type="number" value="2200" /></div></div><div id="rrOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { const c = +$('#rrC', root).value || 1, r = +$('#rrR', root).value || 0; $('#rrOut', root).textContent = `Net Profit: $${(r - c).toFixed(2)}\nROAS: ${(r / c).toFixed(2)}x\nROI: ${(((r - c) / c) * 100).toFixed(1)}%`; };
        $('#rrC', root).oninput = upd; $('#rrR', root).oninput = upd; upd();
      }
    },
    {
      id: 'vat-salary', name: 'VAT & Salary Converter', icon: '💼', category: 'Business',
      keywords: 'vat tax salary hourly monthly annual pay',
      desc: 'Add/extract VAT and convert annual salary to hourly, weekly, and monthly rates.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Annual Salary ($)</label><input id="vsS" type="number" value="65000" /></div><div><label class="field-label">VAT Rate (%)</label><input id="vsV" type="number" value="13" /></div></div><div id="vsOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { const s = +$('#vsS', root).value || 0, v = +$('#vsV', root).value || 0; $('#vsOut', root).textContent = `Monthly: $${(s/12).toFixed(2)} | Weekly: $${(s/52).toFixed(2)} | Hourly (40h): $${(s/2080).toFixed(2)}\nWith ${v}% VAT on $100: $${(100*(1+v/100)).toFixed(2)}`; };
        $('#vsS', root).oninput = upd; $('#vsV', root).oninput = upd; upd();
      }
    },
    {
      id: 'amount-words', name: 'Number to Words Converter', icon: '💵', category: 'Business',
      keywords: 'number amount words check invoice',
      desc: 'Spell out integers as formal English words for checks and invoices.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input id="awIn" type="number" value="1450" /><div id="awOut" class="output-box" style="margin-top:12px"></div></div>`;
        const ones = ['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
        const tens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
        const w = (n) => n < 20 ? ones[n] : n < 100 ? tens[Math.floor(n/10)] + (n%10 ? '-' + ones[n%10] : '') : n < 1000 ? ones[Math.floor(n/100)] + ' hundred' + (n%100 ? ' ' + w(n%100) : '') : n < 1e6 ? w(Math.floor(n/1000)) + ' thousand' + (n%1000 ? ' ' + w(n%1000) : '') : String(n);
        const upd = () => { const n = Math.max(0, Math.floor(+$('#awIn', root).value || 0)); $('#awOut', root).textContent = n === 0 ? 'zero' : w(n); };
        $('#awIn', root).oninput = upd; upd();
      }
    },

    // --- 10 Social (1) ---
    {
      id: 'thread-splitter', name: 'X / Threads Post Splitter', icon: '🧵', category: 'Social',
      keywords: 'thread splitter twitter x 280 characters',
      desc: 'Split long drafts into numbered posts under 280 characters.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="thIn" rows="5">Here is a long post that needs to be split cleanly into numbered thread posts without cutting words in half so you can paste each part straight into X or Threads.</textarea><div id="thOut" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const words = $('#thIn', root).value.trim().split(/\s+/), chunks = []; let cur = '';
          for (const w of words) {
            if ((cur + ' ' + w).trim().length > 265) { chunks.push(cur.trim()); cur = w; }
            else cur = (cur + ' ' + w).trim();
          }
          if (cur) chunks.push(cur);
          $('#thOut', root).textContent = chunks.map((c, i) => `[${i + 1}/${chunks.length}] ${c}`).join('\n\n');
        };
        $('#thIn', root).oninput = upd; upd();
      }
    },

    // --- 11 Security (2) ---
    {
      id: 'passphrase-gen', name: 'Passphrase & PIN Generator', icon: '🛡️', category: 'Security',
      keywords: 'passphrase diceware words pin generator',
      desc: 'Generate memorable multi-word passphrases and random numeric PINs.',
      render: (root) => {
        const WORDS = ['amber','anchor','atlas','beacon','breeze','canyon','cedar','cloud','comet','coral','delta','ember','falcon','forest','glacier','harbor','horizon','ivory','jasper','lagoon','lantern','meadow','meteor','nebula','oasis','orbit','pebble','phoenix','quartz','river','saffron','summit','timber','velvet','voyage','willow'];
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" id="ppW">4-Word Passphrase</button><button class="btn btn-sm" id="ppP">6-Digit PIN</button></div><div id="ppOut" class="output-box"></div></div>`;
        $('#ppW', root).onclick = () => { $('#ppOut', root).textContent = [...crypto.getRandomValues(new Uint32Array(4))].map((n) => WORDS[n % WORDS.length]).join('-'); };
        $('#ppP', root).onclick = () => { $('#ppOut', root).textContent = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => n % 10).join(''); };
        $('#ppW', root).click();
      }
    },
    {
      id: 'totp-gen', name: 'TOTP 2FA Code Generator', icon: '📲', category: 'Security',
      keywords: 'totp 2fa authenticator code base32',
      desc: 'Generate live 6-digit TOTP 2FA codes from any Base32 secret locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><label class="field-label">Base32 Secret</label><input id="ttSec" type="text" class="mono" value="JBSWY3DPEHPK3PXP" /><div id="ttOut" class="timer-display" style="font-size:2.4rem">------</div></div>`;
        const b32 = (s) => {
          const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
          for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += alpha.indexOf(c).toString(2).padStart(5, '0');
          const bytes = []; for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
          return new Uint8Array(bytes);
        };
        const upd = async () => {
          if (!document.body.contains(root)) return;
          try {
            const key = await crypto.subtle.importKey('raw', b32($('#ttSec', root).value), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
            const epoch = Math.floor(Date.now() / 30000);
            const buf = new ArrayBuffer(8); new DataView(buf).setUint32(4, epoch);
            const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
            const off = hmac[hmac.length - 1] & 0xf;
            const code = (((hmac[off] & 0x7f) << 24) | (hmac[off+1] << 16) | (hmac[off+2] << 8) | hmac[off+3]) % 1000000;
            $('#ttOut', root).textContent = String(code).padStart(6, '0');
          } catch { $('#ttOut', root).textContent = 'Invalid'; }
        };
        $('#ttSec', root).oninput = upd; upd();
        const tm = setInterval(() => { if (!document.body.contains(root)) clearInterval(tm); else upd(); }, 1000);
      }
    },

    // --- 12 Media (2) ---
    {
      id: 'screen-recorder', name: 'Screen Recorder (WebM)', icon: '🖥️', category: 'Media',
      keywords: 'screen recorder capture desktop tab webm',
      desc: 'Record your screen, window, or browser tab locally and save as WebM.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" id="srStart">Start Screen Recording</button><button class="btn btn-sm" id="srStop" disabled>Stop &amp; Save</button></div><video id="srVid" controls style="width:100%;max-height:300px;background:#000;border-radius:8px"></video></div>`;
        let rec = null, chunks = [];
        $('#srStart', root).onclick = async () => {
          try {
            const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            chunks = []; rec = new MediaRecorder(st);
            rec.ondataavailable = (e) => chunks.push(e.data);
            rec.onstop = () => { const b = new Blob(chunks, { type: 'video/webm' }); $('#srVid', root).src = URL.createObjectURL(b); dlBlob(b, 'recording.webm'); st.getTracks().forEach((t) => t.stop()); };
            rec.start(); $('#srStart', root).disabled = true; $('#srStop', root).disabled = false;
          } catch (e) { alert(e.message); }
        };
        $('#srStop', root).onclick = () => { rec?.stop(); $('#srStart', root).disabled = false; $('#srStop', root).disabled = true; };
      }
    },
    {
      id: 'metronome', name: 'Web Audio Metronome', icon: '🎵', category: 'Media',
      keywords: 'metronome bpm tempo music audio',
      desc: 'Steady musical click track from 40 to 240 BPM using Web Audio API.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><label class="field-label">Tempo (<span id="mtBpmV">120</span> BPM)</label><input id="mtBpm" type="range" min="40" max="240" value="120" /><div class="row" style="margin-top:12px"><button class="btn btn-primary btn-sm" id="mtStart">Start</button><button class="btn btn-sm" id="mtStop">Stop</button></div></div>`;
        let tm = null, ctx = null;
        const click = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.04); };
        $('#mtBpm', root).oninput = (e) => { $('#mtBpmV', root).textContent = e.target.value; if (tm) { clearInterval(tm); tm = setInterval(click, 60000 / +e.target.value); } };
        $('#mtStart', root).onclick = () => { if (tm) return; click(); tm = setInterval(click, 60000 / +$('#mtBpm', root).value); };
        $('#mtStop', root).onclick = () => { clearInterval(tm); tm = null; };
      }
    }
  ];
})();
