(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const dlBlob = (blob, name) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  };

  const PACK = [];

  // 1. Image Format Converters (10)
  [
    ['jpg-to-png','JPG → PNG','image/png','png'],['png-to-jpg','PNG → JPG','image/jpeg','jpg'],
    ['jpg-to-webp','JPG → WebP','image/webp','webp'],['png-to-webp','PNG → WebP','image/webp','webp'],
    ['webp-to-jpg','WebP → JPG','image/jpeg','jpg'],['webp-to-png','WebP → PNG','image/png','png'],
    ['avif-to-jpg','AVIF → JPG','image/jpeg','jpg'],['avif-to-png','AVIF → PNG','image/png','png'],
    ['bmp-to-png','BMP → PNG','image/png','png'],['gif-to-png','GIF → PNG','image/png','png']
  ].forEach(([id, name, mime, ext]) => {
    PACK.push({
      id, name, icon: '🔄', category: 'Images',
      keywords: `${name.toLowerCase()} image convert ${ext}`,
      desc: `Convert images to ${ext.toUpperCase()} locally in your browser with zero uploads.`,
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="icF" accept="image/*" /><div id="icSt" class="output-box" style="margin-top:12px">Select an image to convert to ${ext.toUpperCase()}...</div></div>`;
        $('#icF', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d');
            if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
            ctx.drawImage(img, 0, 0);
            c.toBlob((b) => { dlBlob(b, f.name.replace(/\.[^.]+$/, '') + '.' + ext); $('#icSt', root).textContent = `Converted ${f.name} → .${ext} (${(b.size/1024).toFixed(1)} KB)`; }, mime, 0.92);
          };
          img.src = URL.createObjectURL(f);
        };
      }
    });
  });

  // 2. Image Effects & Canvas Tools (12)
  [
    ['grayscale-image','Grayscale Image','grayscale(100%)'],['sepia-filter','Sepia Filter','sepia(100%)'],
    ['invert-image','Invert Image (Negative)','invert(100%)'],['blur-image','Blur Image','blur(6px)'],
    ['hue-shift','Hue Shift (90°)','hue-rotate(90deg)'],['saturate-image','Vibrant Boost','saturate(180%)'],
    ['contrast-boost','High Contrast','contrast(160%)'],['brighten-image','Brighten Photo','brightness(130%)']
  ].forEach(([id, name, filter]) => {
    PACK.push({
      id, name, icon: '🎨', category: 'Images',
      keywords: `${name.toLowerCase()} image filter effect`,
      desc: `Apply ${name} locally to any photo and export as PNG.`,
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="efF" accept="image/*" /><button class="btn btn-primary btn-sm" id="efDl" style="margin:12px 0">Download PNG</button><canvas id="efC" style="max-width:100%;display:block;border-radius:8px"></canvas></div>`;
        const c = $('#efC', root);
        $('#efF', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => { c.width = img.width; c.height = img.height; const ctx = c.getContext('2d'); ctx.filter = filter; ctx.drawImage(img, 0, 0); };
          img.src = URL.createObjectURL(f);
        };
        $('#efDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, `${id}.png`));
      }
    });
  });

  PACK.push(
    {
      id: 'image-dimensions', name: 'Image Dimensions & Info', icon: '📏', category: 'Images',
      keywords: 'image dimensions width height aspect ratio size',
      desc: 'Check pixel width, height, aspect ratio, and file size of any image.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="idF" accept="image/*" /><div id="idO" class="output-box" style="margin-top:12px">Select an image...</div></div>`;
        $('#idF', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const gcd = (a, b) => b ? gcd(b, a % b) : a, g = gcd(img.width, img.height);
            $('#idO', root).textContent = `File: ${f.name}\nSize: ${(f.size/1024).toFixed(1)} KB (${f.type})\nDimensions: ${img.width} × ${img.height} px\nAspect Ratio: ${img.width/g}:${img.height/g}`;
          };
          img.src = URL.createObjectURL(f);
        };
      }
    },
    {
      id: 'remove-white-bg', name: 'Remove White Background', icon: '✂️', category: 'Images',
      keywords: 'remove white background transparent png signature',
      desc: 'Turn solid white or near-white backgrounds transparent in PNGs.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="rwF" accept="image/*" /><div class="row" style="margin:12px 0"><label>Tolerance: <input id="rwT" type="range" min="5" max="80" value="30" style="width:150px" /></label><button class="btn btn-primary btn-sm" id="rwDl">Download Transparent PNG</button></div><canvas id="rwC" style="max-width:100%;border:1px solid var(--edge);border-radius:8px"></canvas></div>`;
        let img = null; const c = $('#rwC', root);
        const draw = () => {
          if (!img) return; c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
          const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data, thr = 255 - (+$('#rwT', root).value || 30);
          for (let i = 0; i < d.length; i += 4) if (d[i] >= thr && d[i+1] >= thr && d[i+2] >= thr) d[i+3] = 0;
          ctx.putImageData(id, 0, 0);
        };
        $('#rwF', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
        $('#rwT', root).oninput = draw;
        $('#rwDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'transparent.png'));
      }
    },
    {
      id: 'meme-generator', name: 'Meme & Caption Generator', icon: '😂', category: 'Images',
      keywords: 'meme caption text image overlay png',
      desc: 'Add bold top and bottom captions onto any image and download PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="mmF" accept="image/*" /><div class="grid-2" style="margin:12px 0"><input id="mmTop" type="text" value="WHEN CODE WORKS" /><input id="mmBot" type="text" value="ON THE FIRST TRY" /></div><button class="btn btn-primary btn-sm" id="mmDl" style="margin-bottom:12px">Download PNG</button><canvas id="mmC" style="max-width:100%;display:block"></canvas></div>`;
        let img = null; const c = $('#mmC', root);
        const draw = () => {
          if (!img) return; c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
          const sz = Math.max(24, Math.round(c.width / 12));
          ctx.font = `900 ${sz}px Impact, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(3, sz / 10);
          const put = (t, y) => { ctx.strokeText(t, c.width / 2, y); ctx.fillText(t, c.width / 2, y); };
          put($('#mmTop', root).value.toUpperCase(), sz + 12);
          put($('#mmBot', root).value.toUpperCase(), c.height - 18);
        };
        $('#mmF', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
        ['#mmTop','#mmBot'].forEach((s) => $(s, root).oninput = draw);
        $('#mmDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'meme.png'));
      }
    },
    {
      id: 'color-extractor', name: 'Image Color & Palette Extractor', icon: '🎨', category: 'Images',
      keywords: 'color extractor palette dominant hex image',
      desc: 'Extract top dominant HEX color swatches from any uploaded photo.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ceF" accept="image/*" /><div id="ceOut" class="stat-grid" style="margin-top:14px"></div></div>`;
        $('#ceF', root).onchange = (e) => {
          const f = e.target.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas'); c.width = 40; c.height = 40;
            const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 40, 40);
            const d = ctx.getImageData(0, 0, 40, 40).data, counts = {};
            for (let i = 0; i < d.length; i += 4) {
              const q = (v) => (Math.round(v / 32) * 32).toString(16).padStart(2, '0');
              const hex = `#${q(d[i])}${q(d[i+1])}${q(d[i+2])}`;
              counts[hex] = (counts[hex] || 0) + 1;
            }
            const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
            $('#ceOut', root).innerHTML = top.map(([hex]) => `<div class="stat-box" style="background:${hex};color:#fff;text-shadow:0 1px 3px #000"><strong class="mono">${hex}</strong></div>`).join('');
          };
          img.src = URL.createObjectURL(f);
        };
      }
    }
  );

  // 3. PDF Extra Tools (6)
  const ensurePdfLib = async () => {
    if (window.PDFLib) return;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  };
  PACK.push(
    {
      id: 'pdf-to-text', name: 'PDF to Text Extractor', icon: '📝', category: 'PDF',
      keywords: 'pdf to text extract selectable',
      desc: 'Extract selectable text page by page from any PDF locally.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ptF" accept="application/pdf" /><textarea id="ptO" rows="10" style="margin-top:12px" placeholder="Extracted text..."></textarea></div>`;
        $('#ptF', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          if (!window.pdfjsLib) {
            await new Promise((r) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'; s.onload = r; document.head.appendChild(s); });
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
          }
          const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
          let txt = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const tc = await (await pdf.getPage(i)).getTextContent();
            txt += `--- Page ${i} ---\n` + tc.items.map((x) => x.str).join(' ') + '\n\n';
          }
          $('#ptO', root).value = txt;
        };
      }
    },
    {
      id: 'pdf-remove-meta', name: 'PDF Remove Metadata', icon: '🧹', category: 'PDF',
      keywords: 'pdf remove strip metadata author title',
      desc: 'Clear title, author, subject, and producer tags from a PDF.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="pmF" accept="application/pdf" /><div id="pmO" class="output-box" style="margin-top:12px">Select a PDF...</div></div>`;
        $('#pmF', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return; await ensurePdfLib();
          const doc = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setCreator(''); doc.setProducer('');
          dlBlob(new Blob([await doc.save()], { type: 'application/pdf' }), f.name.replace(/\.pdf$/i, '') + '-clean.pdf');
          $('#pmO', root).textContent = 'Metadata stripped and clean PDF downloaded.';
        };
      }
    },
    {
      id: 'pdf-odd-even', name: 'PDF Extract Odd / Even Pages', icon: '📑', category: 'PDF',
      keywords: 'pdf odd even pages extract filter',
      desc: 'Keep only odd or even pages from a PDF and download.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="poF" accept="application/pdf" /><div class="row" style="margin-top:12px"><button class="btn btn-primary btn-sm" id="poOdd">Extract Odd Pages</button><button class="btn btn-sm" id="poEven">Extract Even Pages</button></div></div>`;
        const run = async (isOdd) => {
          const f = $('#poF', root).files[0]; if (!f) return; await ensurePdfLib();
          const src = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          const out = await window.PDFLib.PDFDocument.create();
          const idx = src.getPageIndices().filter((i) => isOdd ? i % 2 === 0 : i % 2 === 1);
          (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
          dlBlob(new Blob([await out.save()], { type: 'application/pdf' }), f.name.replace(/\.pdf$/i, '') + (isOdd ? '-odd.pdf' : '-even.pdf'));
        };
        $('#poOdd', root).onclick = () => run(true);
        $('#poEven', root).onclick = () => run(false);
      }
    },
    {
      id: 'pdf-duplicate', name: 'PDF Duplicate Pages', icon: '📄', category: 'PDF',
      keywords: 'pdf duplicate clone pages',
      desc: 'Clone every page in a PDF consecutively and export.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="pdF" accept="application/pdf" /><div id="pdO" class="output-box" style="margin-top:12px">Select a PDF...</div></div>`;
        $('#pdF', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return; await ensurePdfLib();
          const src = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          const out = await window.PDFLib.PDFDocument.create();
          const idx = src.getPageIndices().flatMap((i) => [i, i]);
          (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
          dlBlob(new Blob([await out.save()], { type: 'application/pdf' }), f.name.replace(/\.pdf$/i, '') + '-doubled.pdf');
          $('#pdO', root).textContent = `Doubled to ${idx.length} pages.`;
        };
      }
    }
  );

  // 4. Data Tools (6)
  PACK.push(
    {
      id: 'json-minify', name: 'JSON Minifier', icon: '🗜️', category: 'Data',
      keywords: 'json minify compress compact',
      desc: 'Strip whitespace and indentation from JSON payloads.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="jmI" class="mono" rows="5">{\n  "hello": "world",\n  "items": [1, 2, 3]\n}</textarea><div id="jmO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { try { $('#jmO', root).textContent = JSON.stringify(JSON.parse($('#jmI', root).value)); } catch (e) { $('#jmO', root).textContent = e.message; } };
        $('#jmI', root).oninput = upd; upd();
      }
    },
    {
      id: 'json-escape', name: 'JSON String Escape / Unescape', icon: '💬', category: 'Data',
      keywords: 'json escape unescape string literal',
      desc: 'Escape quotes and newlines for JSON strings or unescape them back.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="jeI" class="mono" rows="4">Line 1\n"Quoted"</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="jeE">Escape</button><button class="btn btn-sm" id="jeU">Unescape</button></div><div id="jeO" class="output-box"></div></div>`;
        $('#jeE', root).onclick = () => { $('#jeO', root).textContent = JSON.stringify($('#jeI', root).value); };
        $('#jeU', root).onclick = () => { try { $('#jeO', root).textContent = JSON.parse($('#jeI', root).value); } catch (e) { $('#jeO', root).textContent = e.message; } };
      }
    },
    {
      id: 'json-to-sql', name: 'JSON → SQL INSERT Generator', icon: '🗄️', category: 'Data',
      keywords: 'json sql insert table query',
      desc: 'Convert a JSON array of objects into SQL INSERT statements.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input id="jsTbl" type="text" value="users" style="margin-bottom:10px" /><textarea id="jsDat" class="mono" rows="4">[{"id":1,"name":"Alice"},{"id":2,"name":"Bob"}]</textarea><div id="jsRes" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          try {
            const arr = JSON.parse($('#jsDat', root).value), tbl = $('#jsTbl', root).value || 'table';
            $('#jsRes', root).textContent = arr.map((r) => `INSERT INTO ${tbl} (${Object.keys(r).join(', ')}) VALUES (${Object.values(r).map((v) => typeof v === 'string' ? `'${v.replace(/'/g,"''")}'` : v).join(', ')});`).join('\n');
          } catch (e) { $('#jsRes', root).textContent = e.message; }
        };
        $('#jsTbl', root).oninput = upd; $('#jsDat', root).oninput = upd; upd();
      }
    },
    {
      id: 'csv-cleaner', name: 'CSV Cleaner & Deduplicator', icon: '🧹', category: 'Data',
      keywords: 'csv clean deduplicate blank rows',
      desc: 'Trim whitespace, drop blank rows, and remove duplicate CSV rows.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="ccI" class="mono" rows="5">name,age\nAlice,30\nAlice,30\n\nBob, 25 </textarea><div id="ccO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const seen = new Set();
          $('#ccO', root).textContent = $('#ccI', root).value.split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim()).join(',')).filter((l) => l && !seen.has(l) && seen.add(l)).join('\n');
        };
        $('#ccI', root).oninput = upd; upd();
      }
    }
  );

  // 5. Developer Tools (12)
  PACK.push(
    {
      id: 'hex-text', name: 'Text ↔ Hex Encoder / Decoder', icon: '0x', category: 'Developer',
      keywords: 'hex hexadecimal encode decode utf8',
      desc: 'Convert UTF-8 text to hexadecimal bytes and decode hex back.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="hxI" class="mono" rows="4">Hello</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="hxE">Text → Hex</button><button class="btn btn-sm" id="hxD">Hex → Text</button></div><div id="hxO" class="output-box"></div></div>`;
        $('#hxE', root).onclick = () => { $('#hxO', root).textContent = [...new TextEncoder().encode($('#hxI', root).value)].map((b) => b.toString(16).padStart(2,'0')).join(' '); };
        $('#hxD', root).onclick = () => { try { $('#hxO', root).textContent = new TextDecoder().decode(new Uint8Array($('#hxI', root).value.trim().split(/\s+/).map((h) => parseInt(h, 16)))); } catch { $('#hxO', root).textContent = 'Invalid hex'; } };
      }
    },
    {
      id: 'binary-text', name: 'Text ↔ Binary Converter', icon: '01', category: 'Developer',
      keywords: 'binary 8bit text encode decode',
      desc: 'Convert plain text to 8-bit binary strings and back.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="bnI" class="mono" rows="4">Hi</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="bnE">Text → Binary</button><button class="btn btn-sm" id="bnD">Binary → Text</button></div><div id="bnO" class="output-box"></div></div>`;
        $('#bnE', root).onclick = () => { $('#bnO', root).textContent = [...new TextEncoder().encode($('#bnI', root).value)].map((b) => b.toString(2).padStart(8,'0')).join(' '); };
        $('#bnD', root).onclick = () => { try { $('#bnO', root).textContent = new TextDecoder().decode(new Uint8Array($('#bnI', root).value.trim().split(/\s+/).map((b) => parseInt(b, 2)))); } catch { $('#bnO', root).textContent = 'Invalid binary'; } };
      }
    },
    {
      id: 'morse-code', name: 'Morse Code Translator', icon: '📡', category: 'Developer',
      keywords: 'morse code dots dashes translate',
      desc: 'Translate English text to International Morse code and back.',
      render: (root) => {
        const M = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.' };
        const R = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k]));
        root.innerHTML = `<div class="panel"><textarea id="mrI" class="mono" rows="3">SOS</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="mrE">Text → Morse</button><button class="btn btn-sm" id="mrD">Morse → Text</button></div><div id="mrO" class="output-box"></div></div>`;
        $('#mrE', root).onclick = () => { $('#mrO', root).textContent = $('#mrI', root).value.toUpperCase().split(' ').map((w) => [...w].map((c) => M[c]||'').filter(Boolean).join(' ')).join(' / '); };
        $('#mrD', root).onclick = () => { $('#mrO', root).textContent = $('#mrI', root).value.trim().split(' / ').map((w) => w.split(' ').map((c) => R[c]||'').join('')).join(' '); };
      }
    },
    {
      id: 'rot13', name: 'ROT13 / Caesar Cipher', icon: '🔁', category: 'Developer',
      keywords: 'rot13 caesar cipher shift',
      desc: 'Apply or reverse ROT13 Caesar letter substitution cipher.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="r13I" rows="4">Hello Synergy</textarea><div id="r13O" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { $('#r13O', root).textContent = $('#r13I', root).value.replace(/[a-zA-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - (c <= 'Z' ? 65 : 97) + 13) % 26) + (c <= 'Z' ? 65 : 97))); };
        $('#r13I', root).oninput = upd; upd();
      }
    },
    {
      id: 'html-playground', name: 'HTML / CSS Live Playground', icon: '🧪', category: 'Developer',
      keywords: 'html css playground live preview sandbox',
      desc: 'Edit HTML & CSS together and preview the live rendered result.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><textarea id="hpIn" class="mono" rows="10"><style>h2{color:#3554f5;font-family:sans-serif}</style>\n<h2>Live HTML Sandbox</h2>\n<p>Edit me!</p></textarea><iframe id="hpOut" sandbox="allow-same-origin" style="width:100%;height:230px;border:1px solid var(--edge);border-radius:8px;background:#fff"></iframe></div></div>`;
        const upd = () => { $('#hpOut', root).srcdoc = $('#hpIn', root).value; };
        $('#hpIn', root).oninput = upd; upd();
      }
    },
    {
      id: 'css-minifier', name: 'CSS Minifier & Formatter', icon: '🎨', category: 'Developer',
      keywords: 'css minify compress stylesheet',
      desc: 'Strip comments and whitespace from CSS stylesheets.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="cmI" class="mono" rows="5">/* Card */\n.box {\n  padding: 16px;\n  color: #2a2723;\n}</textarea><div id="cmO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { $('#cmO', root).textContent = $('#cmI', root).value.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,])\s*/g,'$1').replace(/;}/g,'}').trim(); };
        $('#cmI', root).oninput = upd; upd();
      }
    },
    {
      id: 'sql-formatter', name: 'SQL Query Formatter', icon: '🗄️', category: 'Developer',
      keywords: 'sql format prettify query',
      desc: 'Format SQL queries with clean line breaks and uppercase keywords.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="sqI" class="mono" rows="4">select id, name from users where active = 1 order by id desc limit 10;</textarea><div id="sqO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { let s = $('#sqI', root).value.replace(/\s+/g,' ').trim(); ['SELECT','FROM','WHERE','JOIN','GROUP BY','ORDER BY','LIMIT','AND','OR'].forEach((k) => { s = s.replace(new RegExp(`\\b${k}\\b`,'gi'), `\n${k}`); }); $('#sqO', root).textContent = s.trim(); };
        $('#sqI', root).oninput = upd; upd();
      }
    },
    {
      id: 'ip-converter', name: 'IPv4 to Int / Hex / Binary', icon: '🌐', category: 'Developer',
      keywords: 'ip ipv4 binary hex integer converter',
      desc: 'Convert IPv4 addresses between dotted-quad, 32-bit integer, hex, and binary.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input id="ipI" type="text" class="mono" value="192.168.1.1" /><div id="ipO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => {
          const p = $('#ipI', root).value.trim().split('.').map(Number);
          if (p.length !== 4 || p.some((x) => isNaN(x) || x < 0 || x > 255)) return ($('#ipO', root).textContent = 'Invalid IPv4');
          const int = ((p[0]<<24)|(p[1]<<16)|(p[2]<<8)|p[3]) >>> 0;
          $('#ipO', root).textContent = `Integer: ${int}\nHex:     0x${int.toString(16).padStart(8,'0')}\nBinary:  ${p.map((x) => x.toString(2).padStart(8,'0')).join('.')}`;
        };
        $('#ipI', root).oninput = upd; upd();
      }
    },
    {
      id: 'regex-escape', name: 'Regex Escape Tool', icon: '.*', category: 'Developer',
      keywords: 'regex escape literal string',
      desc: 'Escape regex metacharacters in literal strings safely.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input id="reI" type="text" class="mono" value="https://example.com/path?a=1&b=(test)" /><div id="reO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { $('#reO', root).textContent = $('#reI', root).value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
        $('#reI', root).oninput = upd; upd();
      }
    }
  );

  // 6. Text Tools (8)
  PACK.push(
    {
      id: 'lorem-ipsum', name: 'Lorem Ipsum Generator', icon: '📜', category: 'Text',
      keywords: 'lorem ipsum placeholder dummy text',
      desc: 'Generate Lorem Ipsum placeholder paragraphs for mockups.',
      render: (root) => {
        const b = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><label>Paragraphs: <input id="liN" type="number" value="3" min="1" max="20" style="width:80px" /></label><button class="btn btn-primary btn-sm" id="liG">Generate</button></div><div id="liO" class="output-box"></div></div>`;
        const g = () => { $('#liO', root).textContent = Array.from({ length: Math.min(20, Math.max(1, +$('#liN', root).value || 3)) }, () => b).join('\n\n'); };
        $('#liG', root).onclick = g; g();
      }
    },
    {
      id: 'line-numbers', name: 'Add Line Numbers & Prefix/Suffix', icon: '🔢', category: 'Text',
      keywords: 'line numbers prefix suffix wrap',
      desc: 'Add sequential line numbers or custom prefix/suffix to every line.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="lnI" rows="5">apple\nbanana\ncherry</textarea><div class="row" style="margin-top:10px"><button class="btn btn-primary btn-sm" id="lnNum">Number Lines</button><button class="btn btn-sm" id="lnRev">Reverse Lines</button><button class="btn btn-sm" id="lnShuf">Shuffle Lines</button></div></div>`;
        $('#lnNum', root).onclick = () => { const t = $('#lnI', root); t.value = t.value.split(/\r?\n/).map((l, i) => `${i + 1}. ${l}`).join('\n'); };
        $('#lnRev', root).onclick = () => { const t = $('#lnI', root); t.value = t.value.split(/\r?\n/).reverse().join('\n'); };
        $('#lnShuf', root).onclick = () => { const t = $('#lnI', root); t.value = t.value.split(/\r?\n/).sort(() => Math.random() - 0.5).join('\n'); };
      }
    },
    {
      id: 'markdown-to-html', name: 'Markdown → HTML Converter', icon: '📝', category: 'Text',
      keywords: 'markdown to html convert',
      desc: 'Convert Markdown text into clean HTML code ready to copy.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="mhI" class="mono" rows="5"># Heading\n\n**Bold** and *italic* text.</textarea><div id="mhO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { $('#mhO', root).textContent = esc($('#mhI', root).value).replace(/^# (.*)$/gm,'<h1>$1</h1>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>'); };
        $('#mhI', root).oninput = upd; upd();
      }
    },
    {
      id: 'smart-quotes', name: 'Smart Quotes & Whitespace Visualizer', icon: '❝', category: 'Text',
      keywords: 'smart quotes curly straight whitespace',
      desc: 'Convert straight quotes to curly quotes or reveal hidden tabs/spaces.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><textarea id="sqtI" rows="4">"Hello" — it's\ta test.</textarea><div class="row" style="margin:10px 0"><button class="btn btn-primary btn-sm" id="sqtCurly">Curly Quotes</button><button class="btn btn-sm" id="sqtVis">Show Whitespace</button></div><div id="sqtO" class="output-box"></div></div>`;
        $('#sqtCurly', root).onclick = () => { $('#sqtO', root).textContent = $('#sqtI', root).value.replace(/(^|\s)"/g,'$1“').replace(/"/g,'”').replace(/(^|\s)'/g,'$1‘').replace(/'/g,'’'); };
        $('#sqtVis', root).onclick = () => { $('#sqtO', root).textContent = $('#sqtI', root).value.replace(/ /g,'·').replace(/\t/g,'→   ').replace(/\n/g,'↵\n'); };
      }
    }
  );

  // 7. Utilities & Business Extra Calculators (10)
  [
    ['tip-calc','Tip & Split Bill Calculator','Utilities','Bill ($)',80,'Tip (%)',15,(b,p)=>`Tip: $${(b*p/100).toFixed(2)}\nTotal: $${(b*(1+p/100)).toFixed(2)}`],
    ['discount-calc','Discount Calculator','Utilities','List Price ($)',120,'Discount (%)',25,(p,d)=>`Savings: $${(p*d/100).toFixed(2)}\nFinal Price: $${(p*(1-d/100)).toFixed(2)}`],
    ['pct-change','Percentage Change Calculator','Utilities','Initial Value',100,'Final Value',145,(a,b)=>`Change: ${a?(((b-a)/a)*100).toFixed(2):0}% (${b-a>=0?'+':''}${(b-a).toFixed(2)})`],
    ['fuel-cost','Trip Fuel Cost Calculator','Utilities','Distance (km)',300,'Fuel Price ($/L)',1.6,(d,p)=>`At 7.5 L/100km: ${(d*0.075).toFixed(1)} L\nCost: $${(d*0.075*p).toFixed(2)}`],
    ['rule-72','Rule of 72 Doubling Time','Utilities','Annual Return (%)',8,'Principal ($)',10000,(r,p)=>`Years to Double: ${(72/Math.max(0.1,r)).toFixed(1)} yrs\nDoubled Value: $${(p*2).toLocaleString()}`],
    ['cagr-calc','CAGR Investment Calculator','Business','Start Value ($)',1000,'End Value ($)',2500,(a,b)=>`5-Year CAGR: ${((Math.pow(b/Math.max(1,a),1/5)-1)*100).toFixed(2)}%`],
    ['ctr-cpm','CTR & CPC Ad Calculator','Business','Ad Spend ($)',500,'Clicks',250,(s,c)=>`CPC: $${c?(s/c).toFixed(2):0}\nAt 10,000 impr: CTR ${(c/100).toFixed(2)}% | CPM $${(s/10).toFixed(2)}`],
    ['markup-calc','Markup & Margin Calculator','Business','Unit Cost ($)',60,'Selling Price ($)',100,(c,p)=>`Profit: $${(p-c).toFixed(2)}\nMargin: ${p?(((p-c)/p)*100).toFixed(1):0}% | Markup: ${c?(((p-c)/c)*100).toFixed(1):0}%`]
  ].forEach(([id, name, cat, l1, v1, l2, v2, fn]) => {
    PACK.push({
      id, name, icon: '🧮', category: cat,
      keywords: `${name.toLowerCase()} calculator math`,
      desc: `Calculate ${name.toLowerCase()} instantly in your browser.`,
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">${l1}</label><input id="cA" type="number" value="${v1}" /></div><div><label class="field-label">${l2}</label><input id="cB" type="number" value="${v2}" /></div></div><div id="cO" class="output-box" style="margin-top:12px"></div></div>`;
        const upd = () => { $('#cO', root).textContent = fn(+$('#cA', root).value || 0, +$('#cB', root).value || 0); };
        $('#cA', root).oninput = upd; $('#cB', root).oninput = upd; upd();
      }
    });
  });

  // 8. BMI & Calorie Calculator
  PACK.push({
    id: 'bmi-calc', name: 'BMI & Daily Calorie Calculator', icon: '🏃', category: 'Utilities',
    keywords: 'bmi bmr calories health fitness',
    desc: 'Compute Body Mass Index and estimated daily maintenance calories.',
    render: (root) => {
      root.innerHTML = `<div class="panel"><div class="grid-3"><div><label class="field-label">Weight (kg)</label><input id="bmW" type="number" value="70" /></div><div><label class="field-label">Height (cm)</label><input id="bmH" type="number" value="175" /></div><div><label class="field-label">Age</label><input id="bmA" type="number" value="25" /></div></div><div id="bmO" class="output-box" style="margin-top:12px"></div></div>`;
      const upd = () => { const w = +$('#bmW', root).value||0, h = (+$('#bmH', root).value||1)/100, a = +$('#bmA', root).value||25; const bmi = w/(h*h), bmr = 10*w+6.25*(h*100)-5*a+5; $('#bmO', root).textContent = `BMI: ${bmi.toFixed(1)}\nBMR: ${Math.round(bmr)} kcal/day | Active: ${Math.round(bmr*1.55)} kcal/day`; };
      ['#bmW','#bmH','#bmA'].forEach((s) => $(s, root).oninput = upd); upd();
    }
  });

  window.PACK_TOOLS = PACK;
})();
