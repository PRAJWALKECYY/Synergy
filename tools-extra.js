(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const loadedScripts = new Map();

  function loadScript(url) {
    if (loadedScripts.has(url)) return loadedScripts.get(url);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${url}`));
      document.head.appendChild(s);
    });
    loadedScripts.set(url, p);
    return p;
  }

  const CDN = {
    pdfLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    pdfJs: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
    pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
    docx: 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.min.js',
    xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
    qrcode: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
    jszip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
    tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
  };

  async function ensurePdfJs() {
    await loadScript(CDN.pdfJs);
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  window.EXTRA_TOOLS = [
    // --- Category: PDF & Documents ---
    {
      id: 'pdf-to-word',
      name: 'PDF to Word (.docx)',
      icon: '📄',
      category: 'PDF & Documents',
      keywords: 'pdf word docx convert extract text document',
      desc: 'Extract text from a PDF and generate an editable .docx Word file 100% locally in your browser.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="p2wDrop">
              Click or drop a PDF file to convert to .docx
              <input type="file" id="p2wFile" accept="application/pdf" hidden />
            </label>
            <div id="p2wStatus" class="output-box" style="margin-top:12px">Waiting for PDF... (Note: extracts text & paragraphs locally; complex multi-column layouts may simplify.)</div>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm hidden" id="p2wDl">Download .docx</button>
            </div>
          </div>`;
        let outBlob = null;
        let outName = 'converted.docx';
        const st = $('#p2wStatus', root);
        const dl = $('#p2wDl', root);

        const handleFile = async (file) => {
          if (!file) return;
          dl.classList.add('hidden');
          st.textContent = 'Loading PDF & DOCX engines...';
          try {
            await Promise.all([ensurePdfJs(), loadScript(CDN.docx)]);
            st.textContent = 'Reading PDF pages...';
            const buf = await file.arrayBuffer();
            const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
            const { Document, Packer, Paragraph, TextRun } = window.docx;
            const children = [];

            for (let i = 1; i <= pdf.numPages; i++) {
              st.textContent = `Extracting page ${i} of ${pdf.numPages}...`;
              const page = await pdf.getPage(i);
              const tc = await page.getTextContent();
              const lines = [];
              let curLine = [];
              let lastY = null;
              for (const item of tc.items) {
                const y = Math.round(item.transform[5]);
                if (lastY !== null && Math.abs(y - lastY) > 6) {
                  lines.push(curLine.join(' '));
                  curLine = [];
                }
                curLine.push(item.str);
                lastY = y;
              }
              if (curLine.length) lines.push(curLine.join(' '));
              for (const ln of lines) {
                if (ln.trim()) children.push(new Paragraph({ children: [new TextRun(ln)] }));
              }
              if (i < pdf.numPages) children.push(new Paragraph({ text: '' }));
            }

            const doc = new Document({ sections: [{ children }] });
            outBlob = await Packer.toBlob(doc);
            outName = file.name.replace(/\.pdf$/i, '') + '.docx';
            st.textContent = `Done! Extracted ${pdf.numPages} page(s). Ready to download ${outName}.`;
            dl.classList.remove('hidden');
          } catch (e) {
            st.textContent = `Error: ${e.message}`;
          }
        };

        $('#p2wFile', root).onchange = (e) => handleFile(e.target.files[0]);
        const drop = $('#p2wDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); handleFile(e.dataTransfer.files[0]); };
        dl.onclick = () => outBlob && downloadBlob(outBlob, outName);
      }
    },
    {
      id: 'pdf-merge',
      name: 'PDF Merger',
      icon: '📚',
      category: 'PDF & Documents',
      keywords: 'pdf merge combine join files',
      desc: 'Combine multiple PDF files into a single PDF document locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="pmDrop">
              Select or drop 2 or more PDF files
              <input type="file" id="pmFiles" accept="application/pdf" multiple hidden />
            </label>
            <div id="pmList" class="output-box" style="margin-top:12px">No PDFs selected.</div>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="pmRun">Merge & Download</button>
              <button class="btn btn-sm" id="pmClear">Clear</button>
            </div>
          </div>`;
        let files = [];
        const list = $('#pmList', root);
        const update = () => {
          list.textContent = files.length ? files.map((f, i) => `${i + 1}. ${f.name} (${(f.size / 1024).toFixed(1)} KB)`).join('\n') : 'No PDFs selected.';
        };
        const addFiles = (fl) => { files.push(...[...fl].filter((f) => f.type === 'application/pdf' || f.name.endsWith('.pdf'))); update(); };
        $('#pmFiles', root).onchange = (e) => addFiles(e.target.files);
        const drop = $('#pmDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); addFiles(e.dataTransfer.files); };
        $('#pmClear', root).onclick = () => { files = []; update(); };
        $('#pmRun', root).onclick = async () => {
          if (files.length < 2) return (list.textContent = 'Please select at least 2 PDF files.');
          try {
            await loadScript(CDN.pdfLib);
            const merged = await window.PDFLib.PDFDocument.create();
            for (const f of files) {
              const src = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
              const pages = await merged.copyPages(src, src.getPageIndices());
              pages.forEach((p) => merged.addPage(p));
            }
            const bytes = await merged.save();
            downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'merged.pdf');
          } catch (e) { list.textContent = `Error: ${e.message}`; }
        };
      }
    },
    {
      id: 'pdf-split',
      name: 'PDF Splitter & Extractor',
      icon: '✂️',
      category: 'PDF & Documents',
      keywords: 'pdf split extract pages range',
      desc: 'Extract specific pages or page ranges (e.g. 1-3, 5) from a PDF.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="psDrop">
              Click or drop a PDF file
              <input type="file" id="psFile" accept="application/pdf" hidden />
            </label>
            <div style="margin-top:12px">
              <label class="field-label">Pages to Extract (e.g. 1-3, 5, 7)</label>
              <input id="psRange" type="text" class="mono" value="1" placeholder="1-3, 5" />
            </div>
            <div id="psStatus" class="output-box" style="margin-top:12px">No PDF loaded.</div>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm" id="psRun">Extract & Download PDF</button>
            </div>
          </div>`;
        let file = null;
        let totalPages = 0;
        const st = $('#psStatus', root);
        const load = async (f) => {
          if (!f) return;
          file = f;
          await loadScript(CDN.pdfLib);
          const doc = await window.PDFLib.PDFDocument.load(await f.arrayBuffer());
          totalPages = doc.getPageCount();
          st.textContent = `Loaded ${f.name} (${totalPages} pages).`;
        };
        $('#psFile', root).onchange = (e) => load(e.target.files[0]);
        const drop = $('#psDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); load(e.dataTransfer.files[0]); };

        $('#psRun', root).onclick = async () => {
          if (!file) return (st.textContent = 'Load a PDF first.');
          try {
            const indices = new Set();
            for (const part of $('#psRange', root).value.split(',')) {
              const p = part.trim();
              if (!p) continue;
              if (p.includes('-')) {
                const [a, b] = p.split('-').map((n) => parseInt(n.trim(), 10));
                for (let i = Math.max(1, a); i <= Math.min(totalPages, b); i++) indices.add(i - 1);
              } else {
                const n = parseInt(p, 10);
                if (n >= 1 && n <= totalPages) indices.add(n - 1);
              }
            }
            if (!indices.size) return (st.textContent = 'No valid pages in range.');
            const src = await window.PDFLib.PDFDocument.load(await file.arrayBuffer());
            const out = await window.PDFLib.PDFDocument.create();
            const pages = await out.copyPages(src, [...indices]);
            pages.forEach((p) => out.addPage(p));
            downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), 'extracted.pdf');
          } catch (e) { st.textContent = `Error: ${e.message}`; }
        };
      }
    },
    {
      id: 'images-to-pdf',
      name: 'Images to PDF',
      icon: '🗂️',
      category: 'PDF & Documents',
      keywords: 'jpg png images to pdf converter',
      desc: 'Combine one or more JPG/PNG images into a single PDF document.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="i2pDrop">
              Click or drop JPG / PNG images
              <input type="file" id="i2pFiles" accept="image/png,image/jpeg" multiple hidden />
            </label>
            <div id="i2pList" class="output-box" style="margin-top:12px">No images selected.</div>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-primary btn-sm" id="i2pRun">Create PDF</button>
              <button class="btn btn-sm" id="i2pClear">Clear</button>
            </div>
          </div>`;
        let files = [];
        const list = $('#i2pList', root);
        const upd = () => { list.textContent = files.length ? files.map((f, i) => `${i + 1}. ${f.name}`).join('\n') : 'No images selected.'; };
        const add = (fl) => { files.push(...[...fl]); upd(); };
        $('#i2pFiles', root).onchange = (e) => add(e.target.files);
        const drop = $('#i2pDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); add(e.dataTransfer.files); };
        $('#i2pClear', root).onclick = () => { files = []; upd(); };
        $('#i2pRun', root).onclick = async () => {
          if (!files.length) return;
          try {
            await loadScript(CDN.pdfLib);
            const doc = await window.PDFLib.PDFDocument.create();
            for (const f of files) {
              const bytes = await f.arrayBuffer();
              const img = f.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
              const page = doc.addPage([img.width, img.height]);
              page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
            }
            downloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), 'images.pdf');
          } catch (e) { list.textContent = `Error: ${e.message}`; }
        };
      }
    },
    {
      id: 'pdf-to-images',
      name: 'PDF to Images (ZIP)',
      icon: '🖼️',
      category: 'PDF & Documents',
      keywords: 'pdf to png jpg images export',
      desc: 'Render every page of a PDF into PNG images and download them as a .zip.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="p2iDrop">
              Click or drop a PDF file
              <input type="file" id="p2iFile" accept="application/pdf" hidden />
            </label>
            <div id="p2iSt" class="output-box" style="margin-top:12px">Waiting for PDF...</div>
          </div>`;
        const st = $('#p2iSt', root);
        const run = async (f) => {
          if (!f) return;
          try {
            st.textContent = 'Loading PDF.js & JSZip...';
            await Promise.all([ensurePdfJs(), loadScript(CDN.jszip)]);
            const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
            const zip = new window.JSZip();
            for (let i = 1; i <= pdf.numPages; i++) {
              st.textContent = `Rendering page ${i} of ${pdf.numPages}...`;
              const page = await pdf.getPage(i);
              const vp = page.getViewport({ scale: 2 });
              const c = document.createElement('canvas');
              c.width = vp.width; c.height = vp.height;
              await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
              const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
              zip.file(`page-${String(i).padStart(3, '0')}.png`, blob);
            }
            st.textContent = 'Zipping images...';
            const zBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zBlob, f.name.replace(/\.pdf$/i, '') + '-pages.zip');
            st.textContent = `Done! Downloaded ${pdf.numPages} PNG page(s) in ZIP.`;
          } catch (e) { st.textContent = `Error: ${e.message}`; }
        };
        $('#p2iFile', root).onchange = (e) => run(e.target.files[0]);
        const drop = $('#p2iDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); run(e.dataTransfer.files[0]); };
      }
    },
    {
      id: 'csv-excel',
      name: 'CSV / JSON ↔ Excel (.xlsx)',
      icon: '📊',
      category: 'PDF & Documents',
      keywords: 'csv json excel xlsx spreadsheet converter',
      desc: 'Convert CSV or JSON into an Excel .xlsx file, or inspect an .xlsx file as JSON/CSV.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="field-label">Paste CSV or JSON Array (or upload .xlsx)</label>
            <textarea id="xlIn" class="mono" rows="6" placeholder='[{"name":"Alice","score":95},{"name":"Bob","score":88}]'></textarea>
            <div class="row" style="margin:12px 0">
              <button class="btn btn-primary btn-sm" id="xlToXlsx">Export as .xlsx</button>
              <label class="btn btn-sm" style="cursor:pointer">
                Upload .xlsx → JSON <input type="file" id="xlFile" accept=".xlsx,.xls,.csv" hidden />
              </label>
            </div>
            <div id="xlOut" class="output-box"></div>
          </div>`;
        const inp = $('#xlIn', root);
        const out = $('#xlOut', root);
        $('#xlToXlsx', root).onclick = async () => {
          try {
            await loadScript(CDN.xlsx);
            const raw = inp.value.trim();
            let wb;
            if (raw.startsWith('[') || raw.startsWith('{')) {
              const data = JSON.parse(raw);
              const ws = window.XLSX.utils.json_to_sheet(Array.isArray(data) ? data : [data]);
              wb = window.XLSX.utils.book_new();
              window.XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
            } else {
              wb = window.XLSX.read(raw, { type: 'string' });
            }
            window.XLSX.writeFile(wb, 'export.xlsx');
            out.textContent = 'Exported export.xlsx!';
          } catch (e) { out.textContent = `Error: ${e.message}`; }
        };
        $('#xlFile', root).onchange = async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          await loadScript(CDN.xlsx);
          const wb = window.XLSX.read(await f.arrayBuffer(), { type: 'array' });
          const first = wb.SheetNames[0];
          const json = window.XLSX.utils.sheet_to_json(wb.Sheets[first]);
          out.textContent = JSON.stringify(json, null, 2);
        };
      }
    },

    // --- Category: QR, OCR & Media ---
    {
      id: 'qr-generator',
      name: 'QR Code Generator (URL / Wi-Fi)',
      icon: '📱',
      category: 'QR, OCR & Media',
      keywords: 'qr code generator wifi url text png',
      desc: 'Generate scannable PNG QR codes for URLs, plain text, or Wi-Fi networks.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div>
                <label class="field-label">Mode</label>
                <select id="qrMode">
                  <option value="text">URL or Text</option>
                  <option value="wifi">Wi-Fi Network</option>
                </select>
                <div id="qrTextWrap" style="margin-top:10px">
                  <label class="field-label">URL or Text</label>
                  <input id="qrVal" type="text" value="https://example.com" />
                </div>
                <div id="qrWifiWrap" class="hidden" style="margin-top:10px">
                  <label class="field-label">Wi-Fi SSID</label>
                  <input id="qrSsid" type="text" placeholder="MyNetwork" />
                  <label class="field-label" style="margin-top:8px">Password</label>
                  <input id="qrPass" type="text" placeholder="Password" />
                </div>
                <div class="row" style="margin-top:12px">
                  <button class="btn btn-primary btn-sm" id="qrGen">Generate</button>
                  <button class="btn btn-sm" id="qrDl">Download PNG</button>
                </div>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;padding:16px">
                <canvas id="qrCanvas" width="220" height="220"></canvas>
              </div>
            </div>
          </div>`;
        const mode = $('#qrMode', root);
        const canvas = $('#qrCanvas', root);
        mode.onchange = () => {
          $('#qrTextWrap', root).classList.toggle('hidden', mode.value !== 'text');
          $('#qrWifiWrap', root).classList.toggle('hidden', mode.value !== 'wifi');
          renderQr();
        };
        const renderQr = async () => {
          try {
            await loadScript(CDN.qrcode);
            const payload = mode.value === 'wifi'
              ? `WIFI:T:WPA;S:${$('#qrSsid', root).value};P:${$('#qrPass', root).value};;`
              : ($('#qrVal', root).value || 'https://example.com');
            const qr = window.qrcode(0, 'M');
            qr.addData(payload);
            qr.make();
            const count = qr.getModuleCount();
            const size = 220;
            const pad = 12;
            const cell = (size - pad * 2) / count;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, size, size);
            ctx.fillStyle = '#000000';
            for (let r = 0; r < count; r++) {
              for (let c = 0; c < count; c++) {
                if (qr.isDark(r, c)) {
                  ctx.fillRect(Math.floor(pad + c * cell), Math.floor(pad + r * cell), Math.ceil(cell), Math.ceil(cell));
                }
              }
            }
          } catch (e) {
            canvas.parentElement.innerHTML = `<span class="status-err">QR Error: ${e.message}</span>`;
          }
        };
        $('#qrVal', root).oninput = renderQr;
        $('#qrSsid', root).oninput = renderQr;
        $('#qrPass', root).oninput = renderQr;
        $('#qrGen', root).onclick = renderQr;
        $('#qrDl', root).onclick = () => canvas.toBlob((b) => b && downloadBlob(b, 'qrcode.png'));
        renderQr();
      }
    },
    {
      id: 'translator',
      name: 'Language Translator',
      icon: '🌐',
      category: 'Text & Writing',
      keywords: 'translate translator language english spanish french hindi nepali japanese chinese',
      desc: 'Translate text between 25+ languages instantly using the MyMemory translation API.',
      render: (root) => {
        const LANGS = [
          ['en','English'],['es','Spanish'],['fr','French'],['de','German'],['it','Italian'],
          ['pt','Portuguese'],['ru','Russian'],['hi','Hindi'],['ne','Nepali'],['ja','Japanese'],
          ['ko','Korean'],['zh-CN','Chinese (Simplified)'],['ar','Arabic'],['tr','Turkish'],
          ['nl','Dutch'],['pl','Polish'],['vi','Vietnamese'],['th','Thai'],['id','Indonesian'],
          ['bn','Bengali'],['ur','Urdu'],['ta','Tamil'],['uk','Ukrainian'],['sv','Swedish']
        ];
        const opts = (sel) => LANGS.map(([c, n]) => `<option value="${c}" ${c === sel ? 'selected' : ''}>${n}</option>`).join('');
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2" style="margin-bottom:12px">
              <div><label class="field-label">From</label><select id="trFrom">${opts('en')}</select></div>
              <div><label class="field-label">To</label><select id="trTo">${opts('es')}</select></div>
            </div>
            <div class="grid-2">
              <div>
                <label class="field-label">Source Text</label>
                <textarea id="trIn" rows="6" placeholder="Type text to translate...">Hello, how are you today?</textarea>
              </div>
              <div>
                <label class="field-label">Translation</label>
                <textarea id="trOut" rows="6" readonly placeholder="Translation appears here..."></textarea>
              </div>
            </div>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="trGo">Translate</button>
              <button class="btn btn-sm" id="trSwap">⇄ Swap Languages</button>
              <button class="btn btn-sm" id="trCopy">Copy Translation</button>
              <span id="trSt" style="color:var(--text-muted);font-size:0.82rem"></span>
            </div>
          </div>`;
        const run = async () => {
          const text = $('#trIn', root).value.trim();
          const from = $('#trFrom', root).value;
          const to = $('#trTo', root).value;
          if (!text) return;
          if (from === to) { $('#trOut', root).value = text; return; }
          $('#trSt', root).textContent = 'Translating...';
          try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from + '|' + to)}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.responseStatus !== 200) throw new Error(data.responseDetails || 'Translation failed');
            $('#trOut', root).value = data.responseData.translatedText;
            $('#trSt', root).textContent = 'Done';
          } catch (e) {
            $('#trSt', root).textContent = `Error: ${e.message}`;
          }
        };
        $('#trGo', root).onclick = run;
        $('#trSwap', root).onclick = () => {
          const a = $('#trFrom', root).value, b = $('#trTo', root).value;
          $('#trFrom', root).value = b; $('#trTo', root).value = a;
          const out = $('#trOut', root).value;
          if (out) $('#trIn', root).value = out;
          run();
        };
        $('#trCopy', root).onclick = () => navigator.clipboard?.writeText($('#trOut', root).value);
        run();
      }
    },
    {
      id: 'image-ocr',
      name: 'Image to Text (OCR)',
      icon: '🔍',
      category: 'QR, OCR & Media',
      keywords: 'ocr image to text screenshot extract tesseract',
      desc: 'Extract readable text from screenshots or photos locally using Tesseract.js.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="ocrDrop">
              Click or drop an image (PNG, JPG) to extract text
              <input type="file" id="ocrFile" accept="image/*" hidden />
            </label>
            <div id="ocrSt" style="margin:10px 0;color:var(--text-muted);font-size:0.85rem">Idle</div>
            <textarea id="ocrOut" rows="8" placeholder="Extracted text will appear here..."></textarea>
          </div>`;
        const st = $('#ocrSt', root);
        const out = $('#ocrOut', root);
        const run = async (f) => {
          if (!f) return;
          st.textContent = 'Loading OCR engine (first run downloads ~2MB language model)...';
          await loadScript(CDN.tesseract);
          const res = await window.Tesseract.recognize(f, 'eng', {
            logger: (m) => { if (m.status) st.textContent = `${m.status} (${Math.round((m.progress || 0) * 100)}%)`; }
          });
          out.value = res.data.text;
          st.textContent = 'Done!';
        };
        $('#ocrFile', root).onchange = (e) => run(e.target.files[0]);
        const drop = $('#ocrDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); run(e.dataTransfer.files[0]); };
      }
    },
    {
      id: 'image-converter',
      name: 'Image Format & Rotate Tool',
      icon: '🔄',
      category: 'QR, OCR & Media',
      keywords: 'webp png jpg convert rotate flip image',
      desc: 'Convert between PNG, JPEG, and WebP or rotate images 90° locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="icFile" accept="image/*" />
            <div class="row" style="margin:12px 0">
              <button class="btn btn-sm" id="icRot">Rotate 90°</button>
              <select id="icFmt" style="width:auto">
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
              <button class="btn btn-primary btn-sm" id="icDl">Download</button>
            </div>
            <canvas id="icCanvas" style="max-width:100%;border:1px solid var(--border);border-radius:8px"></canvas>
          </div>`;
        let img = null;
        let angle = 0;
        const canvas = $('#icCanvas', root);
        const draw = () => {
          if (!img) return;
          const swap = angle % 180 !== 0;
          canvas.width = swap ? img.height : img.width;
          canvas.height = swap ? img.width : img.height;
          const ctx = canvas.getContext('2d');
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((angle * Math.PI) / 180);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        };
        $('#icFile', root).onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          angle = 0;
          img = new Image();
          img.onload = draw;
          img.src = URL.createObjectURL(f);
        };
        $('#icRot', root).onclick = () => { angle = (angle + 90) % 360; draw(); };
        $('#icDl', root).onclick = () => {
          const fmt = $('#icFmt', root).value;
          canvas.toBlob((b) => b && downloadBlob(b, `converted.${fmt.split('/')[1]}`), fmt, 0.92);
        };
      }
    },
    {
      id: 'audio-tts',
      name: 'Voice Recorder & Text-to-Speech',
      icon: '🎙️',
      category: 'QR, OCR & Media',
      keywords: 'voice recorder microphone audio tts text to speech',
      desc: 'Record microphone audio to download, or speak any text aloud using browser TTS.',
      render: (root) => {
        root.innerHTML = `
          <div class="grid-2">
            <div class="panel">
              <h3 style="margin-top:0">Voice Recorder</h3>
              <div class="row">
                <button class="btn btn-primary btn-sm" id="vrStart">Start Recording</button>
                <button class="btn btn-sm" id="vrStop" disabled>Stop</button>
              </div>
              <audio id="vrAudio" controls style="width:100%;margin-top:12px"></audio>
            </div>
            <div class="panel">
              <h3 style="margin-top:0">Text-to-Speech</h3>
              <textarea id="ttsIn" rows="4">Hello! This runs completely locally in your browser.</textarea>
              <div class="row" style="margin-top:10px">
                <button class="btn btn-primary btn-sm" id="ttsSpeak">Speak</button>
                <button class="btn btn-sm" id="ttsStop">Stop</button>
              </div>
            </div>
          </div>`;
        let rec = null;
        let chunks = [];
        $('#vrStart', root).onclick = async () => {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            chunks = [];
            rec = new MediaRecorder(stream);
            rec.ondataavailable = (e) => chunks.push(e.data);
            rec.onstop = () => {
              const blob = new Blob(chunks, { type: 'audio/webm' });
              $('#vrAudio', root).src = URL.createObjectURL(blob);
              stream.getTracks().forEach((t) => t.stop());
            };
            rec.start();
            $('#vrStart', root).disabled = true;
            $('#vrStop', root).disabled = false;
          } catch (e) { alert('Microphone access denied: ' + e.message); }
        };
        $('#vrStop', root).onclick = () => {
          if (rec && rec.state !== 'inactive') rec.stop();
          $('#vrStart', root).disabled = false;
          $('#vrStop', root).disabled = true;
        };
        $('#ttsSpeak', root).onclick = () => {
          speechSynthesis.cancel();
          speechSynthesis.speak(new SpeechSynthesisUtterance($('#ttsIn', root).value));
        };
        $('#ttsStop', root).onclick = () => speechSynthesis.cancel();
      }
    },

    // --- Category: Developer & Data (extra) ---
    {
      id: 'zip-tool',
      name: 'ZIP Archive Creator & Inspector',
      icon: '🗜️',
      category: 'Developer & Data',
      keywords: 'zip archive compress extract files',
      desc: 'Bundle multiple files into a .zip download or inspect the contents of an existing .zip.',
      render: (root) => {
        root.innerHTML = `
          <div class="grid-2">
            <div class="panel">
              <h3 style="margin-top:0">Create .zip</h3>
              <input type="file" id="zpFiles" multiple />
              <div class="row" style="margin-top:12px">
                <button class="btn btn-primary btn-sm" id="zpMake">Download archive.zip</button>
              </div>
            </div>
            <div class="panel">
              <h3 style="margin-top:0">Inspect .zip</h3>
              <input type="file" id="zpIn" accept=".zip" />
              <div id="zpList" class="output-box" style="margin-top:12px">Select a .zip file...</div>
            </div>
          </div>`;
        $('#zpMake', root).onclick = async () => {
          const fl = $('#zpFiles', root).files;
          if (!fl.length) return;
          await loadScript(CDN.jszip);
          const zip = new window.JSZip();
          for (const f of fl) zip.file(f.name, f);
          downloadBlob(await zip.generateAsync({ type: 'blob' }), 'archive.zip');
        };
        $('#zpIn', root).onchange = async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          await loadScript(CDN.jszip);
          const zip = await window.JSZip.loadAsync(await f.arrayBuffer());
          $('#zpList', root).textContent = Object.keys(zip.files).join('\n') || 'Empty zip';
        };
      }
    },

    // --- Category: Time & Converters (extra) ---
    {
      id: 'loan-emi',
      name: 'Loan / EMI & Compound Interest',
      icon: '💰',
      category: 'Time & Converters',
      keywords: 'loan emi mortgage compound interest finance calculator',
      desc: 'Calculate monthly loan EMI, total interest payable, and compound investment growth.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Principal ($)</label><input id="lnP" type="number" value="10000" /></div>
              <div><label class="field-label">Annual Rate (%)</label><input id="lnR" type="number" value="7.5" step="0.1" /></div>
              <div><label class="field-label">Years</label><input id="lnY" type="number" value="5" /></div>
            </div>
            <div id="lnOut" class="output-box" style="margin-top:14px"></div>
          </div>`;
        const upd = () => {
          const P = parseFloat($('#lnP', root).value) || 0;
          const r = (parseFloat($('#lnR', root).value) || 0) / 100 / 12;
          const n = Math.max(1, (parseFloat($('#lnY', root).value) || 1) * 12);
          const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
          const tot = emi * n;
          const compound = P * Math.pow(1 + (parseFloat($('#lnR', root).value) || 0) / 100, parseFloat($('#lnY', root).value) || 0);
          $('#lnOut', root).textContent =
            `Loan Monthly EMI: $${emi.toFixed(2)}\nTotal Payment:    $${tot.toFixed(2)}\nTotal Interest:   $${(tot - P).toFixed(2)}\n---\nIf Invested (Compound Annually): $${compound.toFixed(2)}`;
        };
        ['#lnP', '#lnR', '#lnY'].forEach((s) => $(s, root).oninput = upd);
        upd();
      }
    },
    {
      id: 'age-date',
      name: 'Age & Date Difference Calculator',
      icon: '📅',
      category: 'Time & Converters',
      keywords: 'age date difference days between birthday',
      desc: 'Find the exact difference in years, months, and days between any two dates.',
      render: (root) => {
        const today = new Date().toISOString().slice(0, 10);
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2">
              <div><label class="field-label">Start Date (or Birthdate)</label><input id="dtA" type="date" value="2000-01-01" /></div>
              <div><label class="field-label">End Date</label><input id="dtB" type="date" value="${today}" /></div>
            </div>
            <div id="dtOut" class="output-box" style="margin-top:14px"></div>
          </div>`;
        const upd = () => {
          const a = new Date($('#dtA', root).value);
          const b = new Date($('#dtB', root).value);
          if (isNaN(a) || isNaN(b)) return;
          const days = Math.round(Math.abs(b - a) / 86400000);
          const yrs = Math.floor(days / 365.2425);
          const remDays = Math.round(days - yrs * 365.2425);
          $('#dtOut', root).textContent = `Total Days: ${days.toLocaleString()} days\nApprox: ${yrs} years, ${remDays} days (${Math.floor(days / 7).toLocaleString()} weeks)`;
        };
        $('#dtA', root).oninput = upd;
        $('#dtB', root).oninput = upd;
        upd();
      }
    },

    // --- Category: Design & Everyday (extra) ---
    {
      id: 'css-gradient-shadow',
      name: 'CSS Gradient & Shadow Builder',
      icon: '✨',
      category: 'Design & Everyday',
      keywords: 'css gradient linear box shadow generator ui',
      desc: 'Visually design CSS linear gradients and copy the generated CSS rule.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-3">
              <div><label class="field-label">Color 1</label><input id="cg1" type="color" value="#58a6ff" style="height:40px;padding:2px" /></div>
              <div><label class="field-label">Color 2</label><input id="cg2" type="color" value="#a371f7" style="height:40px;padding:2px" /></div>
              <div><label class="field-label">Angle (<span id="cgAngV">135</span>°)</label><input id="cgAng" type="range" min="0" max="360" value="135" /></div>
            </div>
            <div id="cgPrev" style="height:120px;border-radius:10px;margin:16px 0;border:1px solid var(--border)"></div>
            <div id="cgCss" class="output-box"></div>
          </div>`;
        const upd = () => {
          const c1 = $('#cg1', root).value;
          const c2 = $('#cg2', root).value;
          const a = $('#cgAng', root).value;
          $('#cgAngV', root).textContent = a;
          const bg = `linear-gradient(${a}deg, ${c1}, ${c2})`;
          $('#cgPrev', root).style.background = bg;
          $('#cgCss', root).textContent = `background: ${bg};`;
        };
        ['#cg1', '#cg2', '#cgAng'].forEach((s) => $(s, root).oninput = upd);
        upd();
      }
    },
    {
      id: 'pdf-sign',
      name: 'Sign PDF (Draw Signature)',
      icon: '✍️',
      category: 'PDF & Documents',
      keywords: 'pdf sign signature draw document',
      desc: 'Draw your signature and stamp it onto any PDF page locally in your browser.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <label class="dropzone" id="sgDrop">
              Click or drop a PDF file to sign
              <input type="file" id="sgFile" accept="application/pdf" hidden />
            </label>
            <div class="grid-2" style="margin-top:14px">
              <div>
                <label class="field-label">Draw Signature</label>
                <canvas id="sgPad" width="360" height="140" style="width:100%;background:#fff;border-radius:8px;border:1px solid var(--border);touch-action:none;cursor:crosshair"></canvas>
                <div class="row" style="margin-top:8px">
                  <button class="btn btn-sm" id="sgClear">Clear Signature</button>
                </div>
              </div>
              <div>
                <label class="field-label">Page Number (1 = first, 0 = last)</label>
                <input id="sgPage" type="number" value="0" min="0" />
                <label class="field-label" style="margin-top:10px">Placement</label>
                <select id="sgPos">
                  <option value="br">Bottom Right</option>
                  <option value="bl">Bottom Left</option>
                  <option value="bc">Bottom Center</option>
                </select>
                <button class="btn btn-primary btn-sm" id="sgApply" style="margin-top:14px;width:100%;justify-content:center">Sign &amp; Download PDF</button>
              </div>
            </div>
            <div id="sgSt" class="output-box" style="margin-top:12px">Load a PDF and draw your signature above.</div>
          </div>`;
        let pdfFile = null;
        const pad = $('#sgPad', root);
        const ctx = pad.getContext('2d');
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        let drawing = false;
        const pt = (e) => {
          const r = pad.getBoundingClientRect();
          const t = e.touches ? e.touches[0] : e;
          return { x: (t.clientX - r.left) * (pad.width / r.width), y: (t.clientY - r.top) * (pad.height / r.height) };
        };
        pad.onpointerdown = (e) => { drawing = true; const p = pt(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
        pad.onpointermove = (e) => { if (!drawing) return; const p = pt(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
        pad.onpointerup = () => { drawing = false; };
        $('#sgClear', root).onclick = () => ctx.clearRect(0, 0, pad.width, pad.height);
        const setFile = (f) => { if (f) { pdfFile = f; $('#sgSt', root).textContent = `Loaded: ${f.name}`; } };
        $('#sgFile', root).onchange = (e) => setFile(e.target.files[0]);
        const drop = $('#sgDrop', root);
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('dragover'); };
        drop.ondragleave = () => drop.classList.remove('dragover');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('dragover'); setFile(e.dataTransfer.files[0]); };

        $('#sgApply', root).onclick = async () => {
          if (!pdfFile) return ($('#sgSt', root).textContent = 'Please load a PDF first.');
          try {
            $('#sgSt', root).textContent = 'Signing PDF...';
            await loadScript(CDN.pdfLib);
            const doc = await window.PDFLib.PDFDocument.load(await pdfFile.arrayBuffer());
            const pngUrl = pad.toDataURL('image/png');
            const sigImg = await doc.embedPng(pngUrl);
            const pages = doc.getPages();
            const pNum = parseInt($('#sgPage', root).value, 10) || 0;
            const page = pNum === 0 ? pages[pages.length - 1] : pages[Math.min(pages.length - 1, Math.max(0, pNum - 1))];
            const { width } = page.getSize();
            const sigW = 150, sigH = 58;
            const pos = $('#sgPos', root).value;
            const x = pos === 'bl' ? 40 : pos === 'bc' ? (width - sigW) / 2 : width - sigW - 40;
            page.drawImage(sigImg, { x, y: 36, width: sigW, height: sigH });
            downloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), pdfFile.name.replace(/\.pdf$/i, '') + '-signed.pdf');
            $('#sgSt', root).textContent = 'Done! Signed PDF downloaded.';
          } catch (e) { $('#sgSt', root).textContent = `Error: ${e.message}`; }
        };
      }
    },
    {
      id: 'image-crop',
      name: 'Image Cropper',
      icon: '✂️',
      category: 'QR, OCR & Media',
      keywords: 'image crop resize aspect square png jpg',
      desc: 'Crop images to 1:1 square, 16:9, 4:3, or custom pixel bounds locally.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <input type="file" id="crpFile" accept="image/*" />
            <div class="grid-3" style="margin:12px 0">
              <div><label class="field-label">Preset</label>
                <select id="crpPreset">
                  <option value="1:1">1:1 Square</option>
                  <option value="16:9">16:9 Widescreen</option>
                  <option value="4:3">4:3 Standard</option>
                  <option value="9:16">9:16 Portrait</option>
                </select>
              </div>
              <div><label class="field-label">Zoom / Scale (<span id="crpScaleV">100</span>%)</label><input id="crpScale" type="range" min="40" max="100" value="100" /></div>
              <div style="display:flex;align-items:end"><button class="btn btn-primary btn-sm" id="crpDl" style="width:100%;justify-content:center">Download Cropped PNG</button></div>
            </div>
            <canvas id="crpCan" style="max-width:100%;border:1px solid var(--border);border-radius:8px;display:block;margin:0 auto"></canvas>
          </div>`;
        let img = null;
        const c = $('#crpCan', root);
        const draw = () => {
          if (!img) return;
          const [rw, rh] = $('#crpPreset', root).value.split(':').map(Number);
          const scale = (+$('#crpScale', root).value || 100) / 100;
          $('#crpScaleV', root).textContent = Math.round(scale * 100);
          let cw = img.width, ch = Math.round((cw * rh) / rw);
          if (ch > img.height) { ch = img.height; cw = Math.round((ch * rw) / rh); }
          cw = Math.round(cw * scale);
          ch = Math.round(ch * scale);
          const sx = Math.round((img.width - cw) / 2);
          const sy = Math.round((img.height - ch) / 2);
          c.width = cw; c.height = ch;
          c.getContext('2d').drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);
        };
        $('#crpFile', root).onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          img = new Image();
          img.onload = draw;
          img.src = URL.createObjectURL(f);
        };
        $('#crpPreset', root).onchange = draw;
        $('#crpScale', root).oninput = draw;
        $('#crpDl', root).onclick = () => c.toBlob((b) => b && downloadBlob(b, 'cropped.png'));
      }
    }
  ];
})();
