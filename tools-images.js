(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const dlBlob = (blob, name) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  };
  const ensureZip = async () => {
    if (window.JSZip) return;
    await new Promise((r, j) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      s.onload = r; s.onerror = j; document.head.appendChild(s);
    });
  };
  const loadImg = (f) => new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.src = URL.createObjectURL(f);
  });

  const IMGS = [];

  // 1. Batch Image Tools (4)
  IMGS.push(
    {
      id: 'batch-resize', name: 'Batch Resize Images (ZIP)', icon: '📦', category: 'Images',
      keywords: 'batch resize multiple images zip',
      desc: 'Resize multiple photos to a target max width and download as a ZIP.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="brF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><label>Max Width: <input id="brW" type="number" value="1200" style="width:100px" /></label><button class="btn btn-primary btn-sm" id="brGo">Resize &amp; Download ZIP</button></div><div id="brSt" class="output-box">Select multiple images...</div></div>`;
        $('#brGo', root).onclick = async () => {
          const files = [...$('#brF', root).files]; if (!files.length) return;
          await ensureZip(); const zip = new window.JSZip(); const maxW = +$('#brW', root).value || 1200;
          for (const f of files) {
            const img = await loadImg(f); const sc = img.width > maxW ? maxW / img.width : 1;
            const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            zip.file(f.name, await new Promise((r) => c.toBlob(r, 'image/png')));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'resized-images.zip');
          $('#brSt', root).textContent = `Resized ${files.length} image(s) into resized-images.zip.`;
        };
      }
    },
    {
      id: 'batch-convert', name: 'Batch Convert Images (ZIP)', icon: '🔄', category: 'Images',
      keywords: 'batch convert png jpg webp zip',
      desc: 'Convert multiple images to PNG, JPG, or WebP in one pass.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="bcF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><select id="bcFmt" style="width:auto"><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select><button class="btn btn-primary btn-sm" id="bcGo">Convert &amp; ZIP</button></div><div id="bcSt" class="output-box">Select multiple images...</div></div>`;
        $('#bcGo', root).onclick = async () => {
          const files = [...$('#bcF', root).files]; if (!files.length) return;
          await ensureZip(); const zip = new window.JSZip(); const fmt = $('#bcFmt', root).value; const ext = fmt.split('/')[1];
          for (const f of files) {
            const img = await loadImg(f); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d'); if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,c.width,c.height); }
            ctx.drawImage(img, 0, 0);
            zip.file(f.name.replace(/\.[^.]+$/, '') + '.' + ext, await new Promise((r) => c.toBlob(r, fmt, 0.9)));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'converted-images.zip');
          $('#bcSt', root).textContent = `Converted ${files.length} image(s) to .${ext}.`;
        };
      }
    },
    {
      id: 'batch-compress', name: 'Batch Compress Images (ZIP)', icon: '🗜️', category: 'Images',
      keywords: 'batch compress shrink webp jpg zip',
      desc: 'Compress multiple images at custom quality and download as a ZIP.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="bcpF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><label>Quality: <input id="bcpQ" type="range" min="0.2" max="0.95" step="0.05" value="0.7" style="width:140px" /></label><button class="btn btn-primary btn-sm" id="bcpGo">Compress &amp; ZIP</button></div><div id="bcpSt" class="output-box">Select multiple images...</div></div>`;
        $('#bcpGo', root).onclick = async () => {
          const files = [...$('#bcpF', root).files]; if (!files.length) return;
          await ensureZip(); const zip = new window.JSZip(); const q = +$('#bcpQ', root).value || 0.7;
          for (const f of files) {
            const img = await loadImg(f); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            c.getContext('2d').drawImage(img, 0, 0);
            zip.file(f.name.replace(/\.[^.]+$/, '') + '.webp', await new Promise((r) => c.toBlob(r, 'image/webp', q)));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'compressed-images.zip');
          $('#bcpSt', root).textContent = `Compressed ${files.length} image(s) into ZIP.`;
        };
      }
    },
    {
      id: 'batch-rotate', name: 'Batch Rotate Images (ZIP)', icon: '🔃', category: 'Images',
      keywords: 'batch rotate multiple images 90 180 zip',
      desc: 'Rotate multiple images by 90°, 180°, or 270° and export as ZIP.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="broF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><select id="broD" style="width:auto"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select><button class="btn btn-primary btn-sm" id="broGo">Rotate &amp; ZIP</button></div><div id="broSt" class="output-box">Select multiple images...</div></div>`;
        $('#broGo', root).onclick = async () => {
          const files = [...$('#broF', root).files]; if (!files.length) return;
          await ensureZip(); const zip = new window.JSZip(); const deg = +$('#broD', root).value || 90;
          for (const f of files) {
            const img = await loadImg(f); const swap = deg % 180 !== 0;
            const c = document.createElement('canvas'); c.width = swap ? img.height : img.width; c.height = swap ? img.width : img.height;
            const ctx = c.getContext('2d'); ctx.translate(c.width/2, c.height/2); ctx.rotate(deg * Math.PI / 180); ctx.drawImage(img, -img.width/2, -img.height/2);
            zip.file(f.name, await new Promise((r) => c.toBlob(r, 'image/png')));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'rotated-images.zip');
          $('#broSt', root).textContent = `Rotated ${files.length} image(s).`;
        };
      }
    }
  );

  // 2. Grid Splitter, Combiner, Contact Sheet, Sprite Sheet, Compare (5)
  IMGS.push(
    {
      id: 'image-split', name: 'Image Grid Splitter (ZIP)', icon: '⊞', category: 'Images',
      keywords: 'image split slice grid tiles carousel zip',
      desc: 'Slice any image into an R×C grid of tiles and download as a ZIP.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ispF" accept="image/*" /><div class="row" style="margin:12px 0"><label>Cols: <input id="ispC" type="number" value="3" min="1" max="10" style="width:70px" /></label><label>Rows: <input id="ispR" type="number" value="3" min="1" max="10" style="width:70px" /></label><button class="btn btn-primary btn-sm" id="ispGo">Split &amp; ZIP</button></div><div id="ispSt" class="output-box">Select an image...</div></div>`;
        $('#ispGo', root).onclick = async () => {
          const f = $('#ispF', root).files[0]; if (!f) return;
          await ensureZip(); const img = await loadImg(f); const cols = +$('#ispC', root).value || 3, rows = +$('#ispR', root).value || 3;
          const tw = Math.floor(img.width / cols), th = Math.floor(img.height / rows), zip = new window.JSZip();
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
            cv.getContext('2d').drawImage(img, c*tw, r*th, tw, th, 0, 0, tw, th);
            zip.file(`tile-${r+1}-${c+1}.png`, await new Promise((res) => cv.toBlob(res, 'image/png')));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'split-tiles.zip');
          $('#ispSt', root).textContent = `Created ${cols*rows} tiles in split-tiles.zip.`;
        };
      }
    },
    {
      id: 'image-combine', name: 'Image Combine / Screenshot Stitch', icon: '🧩', category: 'Images',
      keywords: 'image combine merge stitch vertical horizontal screenshots',
      desc: 'Combine multiple images or screenshots vertically or horizontally into one PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="icmF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><select id="icmD" style="width:auto"><option value="v">Stack Vertically</option><option value="h">Join Horizontally</option></select><button class="btn btn-primary btn-sm" id="icmGo">Combine &amp; Download PNG</button></div><canvas id="icmC" style="max-width:100%;border-radius:8px"></canvas></div>`;
        $('#icmGo', root).onclick = async () => {
          const files = [...$('#icmF', root).files]; if (!files.length) return;
          const imgs = await Promise.all(files.map(loadImg)), vert = $('#icmD', root).value === 'v';
          const c = $('#icmC', root);
          c.width = vert ? Math.max(...imgs.map((i) => i.width)) : imgs.reduce((a, i) => a + i.width, 0);
          c.height = vert ? imgs.reduce((a, i) => a + i.height, 0) : Math.max(...imgs.map((i) => i.height));
          const ctx = c.getContext('2d'); let off = 0;
          imgs.forEach((im) => { ctx.drawImage(im, vert ? 0 : off, vert ? off : 0); off += vert ? im.height : im.width; });
          c.toBlob((b) => b && dlBlob(b, 'combined.png'));
        };
      }
    },
    {
      id: 'contact-sheet', name: 'Contact Sheet / Sprite Sheet Maker', icon: '🗂️', category: 'Images',
      keywords: 'contact sheet sprite sheet grid thumbnails png',
      desc: 'Pack multiple images into a neat grid contact sheet or sprite sheet PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="csF" accept="image/*" multiple /><div class="row" style="margin:12px 0"><label>Columns: <input id="csCol" type="number" value="4" min="1" max="12" style="width:70px" /></label><button class="btn btn-primary btn-sm" id="csGo">Build &amp; Download PNG</button></div><canvas id="csC" style="max-width:100%"></canvas></div>`;
        $('#csGo', root).onclick = async () => {
          const files = [...$('#csF', root).files]; if (!files.length) return;
          const imgs = await Promise.all(files.map(loadImg)), cols = +$('#csCol', root).value || 4, sz = 220;
          const rows = Math.ceil(imgs.length / cols), c = $('#csC', root);
          c.width = cols * sz; c.height = rows * sz;
          const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          imgs.forEach((im, idx) => {
            const x = (idx % cols) * sz, y = Math.floor(idx / cols) * sz;
            const sc = Math.min((sz - 16) / im.width, (sz - 16) / im.height);
            ctx.drawImage(im, x + (sz - im.width * sc) / 2, y + (sz - im.height * sc) / 2, im.width * sc, im.height * sc);
          });
          c.toBlob((b) => b && dlBlob(b, 'contact-sheet.png'));
        };
      }
    },
    {
      id: 'image-compare', name: 'Image Compare (Side by Side)', icon: '⚖️', category: 'Images',
      keywords: 'image compare diff side by side',
      desc: 'Compare two images side by side with dimensions and file size readout.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="grid-2"><div><label class="field-label">Image A</label><input type="file" id="cpA" accept="image/*" /><img id="cpIA" style="max-width:100%;margin-top:8px;border-radius:8px" /></div><div><label class="field-label">Image B</label><input type="file" id="cpB" accept="image/*" /><img id="cpIB" style="max-width:100%;margin-top:8px;border-radius:8px" /></div></div></div>`;
        $('#cpA', root).onchange = (e) => { const f = e.target.files[0]; if (f) $('#cpIA', root).src = URL.createObjectURL(f); };
        $('#cpB', root).onchange = (e) => { const f = e.target.files[0]; if (f) $('#cpIB', root).src = URL.createObjectURL(f); };
      }
    },
    {
      id: 'image-viewer', name: 'Image Zoom & Pan Viewer', icon: '🔍', category: 'Images',
      keywords: 'image viewer zoom inspect pixel',
      desc: 'Inspect local images at 50%–400% zoom cleanly inside your browser.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ivF" accept="image/*" /><div class="row" style="margin:12px 0"><label>Zoom (<span id="ivZV">100</span>%): <input id="ivZ" type="range" min="25" max="400" value="100" style="width:180px" /></label></div><div style="overflow:auto;max-height:420px;border:1px solid var(--edge);border-radius:8px;padding:8px"><img id="ivI" style="transform-origin:top left" /></div></div>`;
        $('#ivF', root).onchange = (e) => { const f = e.target.files[0]; if (f) $('#ivI', root).src = URL.createObjectURL(f); };
        $('#ivZ', root).oninput = (e) => { $('#ivZV', root).textContent = e.target.value; $('#ivI', root).style.transform = `scale(${e.target.value / 100})`; };
      }
    }
  );

  // 3. Pixel-Level Filters & Artistic Effects (12)
  const makePixelTool = (id, name, desc, fn) => ({
    id, name, icon: '✨', category: 'Images', keywords: `${name.toLowerCase()} image effect filter`, desc,
    render: (root) => {
      root.innerHTML = `<div class="panel"><input type="file" id="pxF" accept="image/*" /><button class="btn btn-primary btn-sm" id="pxDl" style="margin:12px 0">Download PNG</button><canvas id="pxC" style="max-width:100%;display:block;border-radius:8px"></canvas></div>`;
      const c = $('#pxC', root);
      $('#pxF', root).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const img = await loadImg(f); c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
        const idata = ctx.getImageData(0, 0, c.width, c.height);
        fn(idata.data, c.width, c.height);
        ctx.putImageData(idata, 0, 0);
      };
      $('#pxDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, `${id}.png`));
    }
  });

  IMGS.push(
    makePixelTool('posterize-image', 'Posterize Image', 'Reduce tonal color levels to create bold flat poster artwork.', (d) => {
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i+k] = Math.round(d[i+k] / 64) * 64;
    }),
    makePixelTool('threshold-image', 'Threshold B&W Silhouette', 'Convert photos into crisp black-and-white silhouettes.', (d) => {
      for (let i = 0; i < d.length; i += 4) { const v = (0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]) > 128 ? 255 : 0; d[i]=d[i+1]=d[i+2]=v; }
    }),
    makePixelTool('solarize-image', 'Solarize Image', 'Partially invert tones above a brightness threshold for darkroom effects.', (d) => {
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) if (d[i+k] > 128) d[i+k] = 255 - d[i+k];
    }),
    makePixelTool('gamma-correction', 'Gamma Correction (Bright Midtones)', 'Apply smooth 1.6 gamma midtone lift without clipping highlights.', (d) => {
      const g = 1 / 1.6; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i+k] = Math.pow(d[i+k] / 255, g) * 255;
    }),
    makePixelTool('film-grain', 'Film Grain Overlay', 'Add subtle analog photographic film grain texture.', (d) => {
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 42; for (let k = 0; k < 3; k++) d[i+k] = Math.max(0, Math.min(255, d[i+k] + n)); }
    }),
    makePixelTool('duotone-generator', 'Duotone Image Generator', 'Map highlights and shadows onto cobalt blue & warm cream.', (d) => {
      for (let i = 0; i < d.length; i += 4) { const t = (0.299*d[i]+0.587*d[i+1]+0.114*d[i+2])/255; d[i]=53+t*194; d[i+1]=84+t*161; d[i+2]=245-t*5; }
    }),
    makePixelTool('edge-detection', 'Edge Detection Filter', 'Highlight outlines and contrast boundaries in photos.', (d, w, h) => {
      const src = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y*w+x)*4;
        for (let k = 0; k < 3; k++) {
          const val = 4*src[i+k] - src[i-4+k] - src[i+4+k] - src[i-w*4+k] - src[i+w*4+k];
          d[i+k] = Math.min(255, Math.abs(val) * 2);
        }
      }
    }),
    makePixelTool('emboss-image', 'Emboss 3D Relief Filter', 'Generate raised 3D relief textures from image edges.', (d, w, h) => {
      const src = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y*w+x)*4, tl = ((y-1)*w+(x-1))*4, br = ((y+1)*w+(x+1))*4;
        const g = 128 + (src[br] - src[tl]);
        d[i]=d[i+1]=d[i+2]=Math.max(0, Math.min(255, g));
      }
    }),
    makePixelTool('sharpen-image', 'Sharpen Image', 'Enhance edge crispness and fine detail clarity locally.', (d, w, h) => {
      const src = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y*w+x)*4;
        for (let k = 0; k < 3; k++) d[i+k] = Math.max(0, Math.min(255, 5*src[i+k] - src[i-4+k] - src[i+4+k] - src[i-w*4+k] - src[i+w*4+k]));
      }
    }),
    makePixelTool('vignette-effect', 'Vignette Effect', 'Darken photo edges with radial vignette falloff.', (d, w, h) => {
      const cx = w / 2, cy = h / 2, maxD = Math.hypot(cx, cy);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const f = 1 - 0.65 * Math.pow(Math.hypot(x - cx, y - cy) / maxD, 2);
        const i = (y*w+x)*4; d[i]*=f; d[i+1]*=f; d[i+2]*=f;
      }
    }),
    makePixelTool('color-blindness', 'Color Blindness Simulator (Protanopia)', 'Preview how images appear under red-blind protanopia vision.', (d) => {
      for (let i = 0; i < d.length; i += 4) { const r=d[i], g=d[i+1], b=d[i+2]; d[i]=0.567*r+0.433*g; d[i+1]=0.558*r+0.442*g; d[i+2]=0.242*g+0.758*b; }
    }),
    makePixelTool('green-screen', 'Green Screen Chroma Remover', 'Key out green chroma backgrounds into transparent PNGs.', (d) => {
      for (let i = 0; i < d.length; i += 4) if (d[i+1] > 110 && d[i+1] > d[i]*1.35 && d[i+1] > d[i+2]*1.35) d[i+3] = 0;
    })
  );

  // 4. Mockups, Icons, Captions, Redact, Base64, Textures (12)
  IMGS.push(
    {
      id: 'screenshot-studio', name: 'Screenshot Studio & Mockup Frame', icon: '🖥️', category: 'Images',
      keywords: 'screenshot studio macos browser frame shadow gradient',
      desc: 'Wrap screenshots inside gradient backdrops, window bars, and soft shadows.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ssF" accept="image/*" /><div class="row" style="margin:12px 0"><select id="ssStyle" style="width:auto"><option value="mac">macOS Window</option><option value="win">Windows Frame</option><option value="clean">Rounded Shadow</option></select><button class="btn btn-primary btn-sm" id="ssDl">Download PNG</button></div><canvas id="ssC" style="max-width:100%;border-radius:8px"></canvas></div>`;
        let img = null; const c = $('#ssC', root);
        const draw = () => {
          if (!img) return;
          const pad = 64, bar = $('#ssStyle', root).value === 'clean' ? 0 : 34;
          c.width = img.width + pad * 2; c.height = img.height + pad * 2 + bar;
          const ctx = c.getContext('2d');
          const g = ctx.createLinearGradient(0, 0, c.width, c.height);
          g.addColorStop(0, '#a9b5ef'); g.addColorStop(1, '#f3b1a8');
          ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
          ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(pad, pad, img.width, img.height + bar, 12); ctx.fill(); ctx.restore();
          if (bar) {
            ctx.fillStyle = '#efebe3'; ctx.beginPath(); ctx.roundRect(pad, pad, img.width, bar, [12,12,0,0]); ctx.fill();
            if ($('#ssStyle', root).value === 'mac') {
              ['#ef4444','#f59e0b','#22c55e'].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + 18 + i*18, pad + 17, 5, 0, Math.PI*2); ctx.fill(); });
            }
          }
          ctx.drawImage(img, pad, pad + bar);
        };
        $('#ssF', root).onchange = async (e) => { const f = e.target.files[0]; if (f) { img = await loadImg(f); draw(); } };
        $('#ssStyle', root).onchange = draw;
        $('#ssDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'mockup.png'));
      }
    },
    {
      id: 'app-icon-gen', name: 'App Icon Pack Generator (ZIP)', icon: '📱', category: 'Images',
      keywords: 'app icon ios android pwa favicon zip',
      desc: 'Export 16, 32, 64, 128, 180, 192, and 512px PNG icons in a ZIP.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="aiF" accept="image/*" /><div id="aiSt" class="output-box" style="margin-top:12px">Select a square logo image...</div></div>`;
        $('#aiF', root).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return; await ensureZip();
          const img = await loadImg(f), zip = new window.JSZip();
          for (const s of [16, 32, 64, 128, 180, 192, 512]) {
            const c = document.createElement('canvas'); c.width = s; c.height = s;
            c.getContext('2d').drawImage(img, 0, 0, s, s);
            zip.file(`icon-${s}x${s}.png`, await new Promise((r) => c.toBlob(r, 'image/png')));
          }
          dlBlob(await zip.generateAsync({ type: 'blob' }), 'app-icons.zip');
          $('#aiSt', root).textContent = 'Exported 7 icon sizes into app-icons.zip!';
        };
      }
    },
    {
      id: 'image-to-base64', name: 'Image to Base64 Data URI', icon: '🔗', category: 'Images',
      keywords: 'image base64 data uri html css',
      desc: 'Convert any PNG, JPG, SVG, or WebP image into a Base64 Data URI.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="ib6F" accept="image/*" /><textarea id="ib6O" class="mono" rows="6" style="margin-top:12px" readonly placeholder="Data URI appears here..."></textarea></div>`;
        $('#ib6F', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('#ib6O', root).value = r.result; }; r.readAsDataURL(f); };
      }
    },
    {
      id: 'add-caption', name: 'Add Caption Bar to Photo', icon: '💬', category: 'Images',
      keywords: 'add caption text bar below photo png',
      desc: 'Place a clean caption bar below any photo and export as PNG.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="acF" accept="image/*" /><div class="row" style="margin:12px 0"><input id="acT" type="text" value="My Photo Caption" style="flex:1" /><button class="btn btn-primary btn-sm" id="acDl">Download PNG</button></div><canvas id="acC" style="max-width:100%"></canvas></div>`;
        let img = null; const c = $('#acC', root);
        const draw = () => {
          if (!img) return; c.width = img.width; c.height = img.height + 56;
          const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0); ctx.fillStyle = '#2a2723'; ctx.font = '600 22px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText($('#acT', root).value, c.width / 2, img.height + 35);
        };
        $('#acF', root).onchange = async (e) => { const f = e.target.files[0]; if (f) { img = await loadImg(f); draw(); } };
        $('#acT', root).oninput = draw;
        $('#acDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'captioned.png'));
      }
    },
    {
      id: 'image-redact', name: 'Image Redact (Blackout Regions)', icon: '⬛', category: 'Images',
      keywords: 'image redact censor blackout draw sensitive',
      desc: 'Click and drag black redaction boxes over sensitive details in screenshots.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><input type="file" id="irF" accept="image/*" /><button class="btn btn-primary btn-sm" id="irDl" style="margin:12px 0">Download Redacted PNG</button><canvas id="irC" style="max-width:100%;cursor:crosshair;display:block;border:1px solid var(--edge)"></canvas></div>`;
        const c = $('#irC', root), ctx = c.getContext('2d'); let sx = 0, sy = 0, down = false;
        $('#irF', root).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const img = await loadImg(f); c.width = img.width; c.height = img.height; ctx.drawImage(img, 0, 0); };
        const pt = (e) => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) }; };
        c.onpointerdown = (e) => { down = true; const p = pt(e); sx = p.x; sy = p.y; };
        c.onpointerup = (e) => { if (!down) return; down = false; const p = pt(e); ctx.fillStyle = '#000'; ctx.fillRect(Math.min(sx,p.x), Math.min(sy,p.y), Math.abs(p.x-sx), Math.abs(p.y-sy)); };
        $('#irDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'redacted.png'));
      }
    },
    {
      id: 'pattern-gen', name: 'Seamless Pattern & Noise PNG', icon: '🏁', category: 'Images',
      keywords: 'pattern noise texture wallpaper png generator',
      desc: 'Generate geometric dot/grid patterns or subtle noise PNG wallpapers.',
      render: (root) => {
        root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:12px"><select id="ptT" style="width:auto"><option value="dots">Polka Dots</option><option value="grid">Graph Grid</option><option value="noise">Film Noise</option></select><input id="ptC1" type="color" value="#f7f5f0" style="width:48px;height:36px" /><input id="ptC2" type="color" value="#3554f5" style="width:48px;height:36px" /><button class="btn btn-primary btn-sm" id="ptDl">Download PNG</button></div><canvas id="ptCan" width="400" height="240" style="border:1px solid var(--edge);border-radius:8px"></canvas></div>`;
        const c = $('#ptCan', root), ctx = c.getContext('2d');
        const draw = () => {
          const t = $('#ptT', root).value, c1 = $('#ptC1', root).value, c2 = $('#ptC2', root).value;
          ctx.fillStyle = c1; ctx.fillRect(0, 0, 400, 240); ctx.fillStyle = c2; ctx.strokeStyle = c2;
          if (t === 'dots') { for (let y=12;y<240;y+=24) for (let x=12;x<400;x+=24) { ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill(); } }
          else if (t === 'grid') { for (let x=0;x<400;x+=24) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,240); ctx.stroke(); } for (let y=0;y<240;y+=24) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(400,y); ctx.stroke(); } }
          else { const id = ctx.getImageData(0,0,400,240), d = id.data; for (let i=0;i<d.length;i+=4) { const n=(Math.random()-0.5)*36; d[i]+=n; d[i+1]+=n; d[i+2]+=n; } ctx.putImageData(id,0,0); }
        };
        ['#ptT','#ptC1','#ptC2'].forEach((s) => $(s, root).oninput = draw);
        $('#ptDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, 'pattern.png'));
        draw();
      }
    }
  );

  window.IMAGE_TOOLS = IMGS;
})();
