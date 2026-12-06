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

  // Helper: write AudioBuffer to downloadable WAV Blob
  function audioBufferToWav(buffer) {
    const numCh = buffer.numberOfChannels, len = buffer.length * numCh * 2 + 44;
    const arr = new ArrayBuffer(len), view = new DataView(arr);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); view.setUint32(4, len - 8, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numCh, true);
    view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true); view.setUint16(34, 16, true); ws(36, 'data');
    view.setUint32(40, len - 44, true);
    let pos = 44;
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numCh; ch++) {
        const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
        view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        pos += 2;
      }
    }
    return new Blob([arr], { type: 'audio/wav' });
  }

  const SOCIAL_DIMS = {
    'youtube-thumbnail-image': [1280, 720], 'instagram-post-image': [1080, 1080],
    'instagram-story-image': [1080, 1920], 'x-post-image': [1600, 900],
    'x-header-image': [1500, 500], 'linkedin-post-image': [1200, 627],
    'linkedin-banner-image': [1584, 396], 'youtube-banner-image': [2560, 1440],
    'social-image-maker': [1200, 630], 'social-image-resizer': [1080, 1080]
  };

  function renderSocialCanvas(root, tool) {
    const [dw, dh] = SOCIAL_DIMS[tool.id] || [1200, 630];
    root.innerHTML = `
      <div class="panel">
        <div class="grid-3" style="margin-bottom:12px">
          <div><label class="field-label">Headline Text</label><input id="scT" type="text" value="${esc(tool.name)}" /></div>
          <div><label class="field-label">Gradient Start</label><input id="scC1" type="color" value="#3554f5" style="height:40px" /></div>
          <div><label class="field-label">Gradient End</label><input id="scC2" type="color" value="#a9b5ef" style="height:40px" /></div>
        </div>
        <div class="row" style="margin-bottom:12px">
          <input type="file" id="scBg" accept="image/*" />
          <button class="btn btn-primary btn-sm" id="scDl">Download ${dw}×${dh} PNG</button>
        </div>
        <canvas id="scCan" width="${dw}" height="${dh}" style="max-width:100%;border:1px solid var(--edge);border-radius:8px"></canvas>
      </div>`;
    let img = null; const c = $('#scCan', root);
    const draw = () => {
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, dw, dh);
      g.addColorStop(0, $('#scC1', root).value); g.addColorStop(1, $('#scC2', root).value);
      ctx.fillStyle = g; ctx.fillRect(0, 0, dw, dh);
      if (img) {
        const sc = Math.max(dw / img.width, dh / img.height);
        ctx.globalAlpha = 0.5;
        ctx.drawImage(img, (dw - img.width * sc) / 2, (dh - img.height * sc) / 2, img.width * sc, img.height * sc);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(dw / 18)}px Inter, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText($('#scT', root).value, dw / 2, dh / 2);
    };
    $('#scBg', root).onchange = (e) => { const f = e.target.files[0]; if (!f) return; img = new Image(); img.onload = draw; img.src = URL.createObjectURL(f); };
    ['#scT','#scC1','#scC2'].forEach((s) => $(s, root).oninput = draw);
    $('#scDl', root).onclick = () => c.toBlob((b) => b && dlBlob(b, `${tool.id}.png`));
    draw();
  }

  function renderBusinessDoc(root, tool) {
    const title = tool.name.replace(' Generator', '').toUpperCase();
    root.innerHTML = `
      <div class="panel">
        <div class="grid-3">
          <div><label class="field-label">Issuer / Company</label><input id="bdF" type="text" value="Acme Studio" /></div>
          <div><label class="field-label">Recipient / Client</label><input id="bdT" type="text" value="Client Corp" /></div>
          <div><label class="field-label">Tax (%)</label><input id="bdX" type="number" value="10" /></div>
        </div>
        <label class="field-label" style="margin-top:10px">Line Items (Description | Qty | Unit Price)</label>
        <textarea id="bdI" class="mono" rows="4">Consulting Service | 2 | 150\nProject Deliverable | 1 | 400</textarea>
        <div class="row" style="margin:12px 0"><button class="btn btn-primary btn-sm" id="bdP">Print / Save ${esc(title)} PDF</button></div>
        <div id="bdPrev" class="output-box" style="background:#fff;color:#111;padding:20px"></div>
      </div>`;
    const upd = () => {
      const rows = $('#bdI', root).value.split(/\r?\n/).filter(Boolean).map((l) => {
        const [d='', q=1, p=0] = l.split('|').map((s) => s.trim());
        return { d, q, p: +p||0, sub: (+q||0)*(+p||0) };
      });
      const sub = rows.reduce((a, r) => a + r.sub, 0), tax = sub * ((+$('#bdX', root).value||0)/100);
      $('#bdPrev', root).innerHTML = `<h2 style="margin:0 0 12px">${esc(title)}</h2><p><strong>From:</strong> ${esc($('#bdF', root).value)} &nbsp;|&nbsp; <strong>To:</strong> ${esc($('#bdT', root).value)}</p><table style="width:100%;border-collapse:collapse"><tr style="border-bottom:1px solid #ccc;text-align:left"><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>${rows.map((r)=>`<tr><td>${esc(r.d)}</td><td>${esc(r.q)}</td><td>$${r.p.toFixed(2)}</td><td>$${r.sub.toFixed(2)}</td></tr>`).join('')}</table><div style="text-align:right;margin-top:12px">Subtotal: $${sub.toFixed(2)}<br>Tax: $${tax.toFixed(2)}<br><strong>Total: $${(sub+tax).toFixed(2)}</strong></div>`;
    };
    ['#bdF','#bdT','#bdX','#bdI'].forEach((s) => $(s, root).oninput = upd);
    $('#bdP', root).onclick = () => { const w = window.open('','_blank'); w.document.write(`<html><body style="font-family:sans-serif;padding:30px">${$('#bdPrev', root).innerHTML}</body></html>`); w.document.close(); w.print(); };
    upd();
  }

  function renderAudioStudio(root, tool) {
    root.innerHTML = `
      <div class="panel">
        <input type="file" id="auF" accept="audio/*" />
        <div class="grid-3" style="margin:12px 0">
          <div><label class="field-label">Gain (<span id="auGV">1.0</span>x)</label><input id="auG" type="range" min="0.2" max="2.5" step="0.1" value="${tool.id==='audio-volume'?'1.5':'1.0'}" /></div>
          <div><label class="field-label">Speed (<span id="auSV">1.0</span>x)</label><input id="auS" type="range" min="0.5" max="2.0" step="0.1" value="${tool.id==='audio-speed'?'1.2':'1.0'}" /></div>
          <div style="display:flex;align-items:end;gap:8px"><label><input type="checkbox" id="auRev" ${tool.id==='reverse-audio'?'checked':''} /> Reverse</label><button class="btn btn-primary btn-sm" id="auDl">Export WAV</button></div>
        </div>
        <div id="auSt" class="output-box">Load an MP3, WAV, or OGG audio file to inspect &amp; process locally...</div>
      </div>`;
    let decoded = null;
    $('#auG', root).oninput = (e) => { $('#auGV', root).textContent = e.target.value; };
    $('#auS', root).oninput = (e) => { $('#auSV', root).textContent = e.target.value; };
    $('#auF', root).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      decoded = await ctx.decodeAudioData(await f.arrayBuffer());
      $('#auSt', root).textContent = `Loaded ${f.name}\nDuration: ${decoded.duration.toFixed(2)}s | Sample Rate: ${decoded.sampleRate} Hz | Channels: ${decoded.numberOfChannels}`;
    };
    $('#auDl', root).onclick = () => {
      if (!decoded) return;
      const gain = +$('#auG', root).value || 1, rev = $('#auRev', root).checked;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const out = ctx.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        const src = decoded.getChannelData(ch), dst = out.getChannelData(ch);
        for (let i = 0; i < src.length; i++) dst[i] = Math.max(-1, Math.min(1, src[rev ? src.length - 1 - i : i] * gain));
      }
      dlBlob(audioBufferToWav(out), `${tool.id}.wav`);
    };
  }

  function renderUnitOrMath(root, tool) {
    const id = tool.id;
    const UNITS = {
      'length-converter': [['m',1],['km',1000],['cm',0.01],['mm',0.001],['mi',1609.344],['yd',0.9144],['ft',0.3048],['in',0.0254]],
      'weight-converter': [['kg',1],['g',0.001],['mg',1e-6],['lb',0.453592],['oz',0.0283495],['ton',1000]],
      'speed-converter':  [['m/s',1],['km/h',1/3.6],['mph',0.44704],['knot',0.514444]],
      'area-converter':   [['m²',1],['km²',1e6],['ha',10000],['acre',4046.86],['ft²',0.092903]],
      'volume-converter': [['L',1],['mL',0.001],['m³',1000],['gal',3.78541],['fl oz',0.0295735]],
      'bytes-converter':  [['B',1],['KB',1024],['MB',1048576],['GB',1073741824],['TB',1099511627776]]
    };
    if (UNITS[id]) {
      const list = UNITS[id], opts = list.map(([u]) => `<option value="${u}">${u}</option>`).join('');
      root.innerHTML = `<div class="panel"><div class="grid-3"><div><label class="field-label">Value</label><input id="uv" type="number" value="10" /></div><div><label class="field-label">From</label><select id="uf">${opts}</select></div><div><label class="field-label">To</label><select id="ut">${opts}</select></div></div><div id="uo" class="output-box" style="margin-top:12px"></div></div>`;
      $('#ut', root).selectedIndex = 1;
      const upd = () => {
        const v = +$('#uv', root).value || 0, f = list.find(([u]) => u === $('#uf', root).value)[1], t = list.find(([u]) => u === $('#ut', root).value)[1];
        $('#uo', root).textContent = `${v} ${$('#uf', root).value} = ${((v * f) / t).toFixed(6).replace(/\.?0+$/,'')} ${$('#ut', root).value}`;
      };
      ['#uv','#uf','#ut'].forEach((s) => $(s, root).oninput = upd); upd();
      return;
    }
    root.innerHTML = `<div class="panel"><label class="field-label">Math / Expression Input</label><input id="scI" type="text" class="mono" value="Math.sqrt(144) + Math.pow(2, 5)" /><div id="scO" class="output-box" style="margin-top:12px"></div></div>`;
    const upd = () => {
      try {
        const v = $('#scI', root).value;
        if (!/^[0-9+\-*/().,\sMathsqrtpowcossintanlogPIEabsceilfloorround]+$/.test(v)) throw new Error('Math expressions only');
        $('#scO', root).textContent = `Result: ${Function(`"use strict";return (${v})`)()}`;
      } catch (e) { $('#scO', root).textContent = e.message; }
    };
    $('#scI', root).oninput = upd; upd();
  }

  function renderTextTransform(root, tool) {
    root.innerHTML = `<div class="panel"><textarea id="txI" rows="6">Line one   with extra   spaces\nLine two #tag @user\nLine one   with extra   spaces</textarea><div id="txO" class="output-box" style="margin-top:12px"></div></div>`;
    const id = tool.id;
    const upd = () => {
      const v = $('#txI', root).value;
      let out = v;
      if (id.includes('empty')) out = v.split(/\r?\n/).filter((l) => l.trim()).join('\n');
      else if (id.includes('trim')) out = v.split(/\r?\n/).map((l) => l.trim()).join('\n');
      else if (id.includes('extra-spaces')) out = v.replace(/[ \t]+/g, ' ');
      else if (id.includes('strip-html')) out = new DOMParser().parseFromString(v, 'text/html').body.textContent || '';
      else if (id.includes('hashtag')) out = [...new Set(v.match(/#[a-zA-Z0-9_]+/g) || [])].join('\n') || 'No hashtags';
      else if (id.includes('mention')) out = [...new Set(v.match(/@[a-zA-Z0-9_]+/g) || [])].join('\n') || 'No mentions';
      else if (id.includes('phone')) out = [...new Set(v.match(/\+?\d[\d\s\-()]{7,}\d/g) || [])].join('\n') || 'No phone numbers';
      else if (id.includes('number')) out = (v.match(/-?\d+(\.\d+)?/g) || []).join(', ') || 'No numbers';
      else if (id.includes('toc')) out = v.split(/\r?\n/).filter((l) => /^#{1,4}\s/.test(l)).map((l) => l.replace(/^(#+)\s*(.*)/, (_, h, t) => `${'  '.repeat(h.length-1)}- ${t}`)).join('\n') || 'Add # Markdown headings...';
      else if (id.includes('camel')) out = v.trim().split(/[\s_-]+/).map((w,i)=>i?w[0].toUpperCase()+w.slice(1).toLowerCase():w.toLowerCase()).join('');
      else if (id.includes('pascal')) out = v.trim().split(/[\s_-]+/).map((w)=>w[0].toUpperCase()+w.slice(1).toLowerCase()).join('');
      else if (id.includes('snake')) out = v.trim().toLowerCase().replace(/[\s-]+/g,'_');
      else if (id.includes('kebab')) out = v.trim().toLowerCase().replace(/[\s_]+/g,'-');
      else if (id.includes('constant')) out = v.trim().toUpperCase().replace(/[\s-]+/g,'_');
      else if (id.includes('lowercase')) out = v.toLowerCase();
      else if (id.includes('uppercase')) out = v.toUpperCase();
      else out = `Words: ${v.trim()?v.trim().split(/\s+/).length:0} | Chars: ${v.length} | Lines: ${v.split(/\r?\n/).length}`;
      $('#txO', root).textContent = out;
    };
    $('#txI', root).oninput = upd; upd();
  }

  function renderDevOrData(root, tool, findTool) {
    const id = tool.id;
    if (id === 'http-client') {
      root.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:10px"><select id="hcM" style="width:auto"><option>GET</option><option>POST</option></select><input id="hcU" type="text" value="https://jsonplaceholder.typicode.com/todos/1" style="flex:1" /><button class="btn btn-primary btn-sm" id="hcGo">Send</button></div><div id="hcO" class="output-box">Click Send to test CORS-enabled endpoints...</div></div>`;
      $('#hcGo', root).onclick = async () => { try { const r = await fetch($('#hcU', root).value, { method: $('#hcM', root).value }); $('#hcO', root).textContent = `Status: ${r.status}\n\n${await r.text()}`; } catch (e) { $('#hcO', root).textContent = e.message; } };
      return;
    }
    if (id === 'keyboard-tester') {
      root.innerHTML = `<div class="panel"><p>Press any key on your keyboard:</p><div id="kbO" class="output-box">Waiting for keypress...</div></div>`;
      window.addEventListener('keydown', (e) => { if (document.body.contains(root)) $('#kbO', root).textContent = `key: "${e.key}" | code: "${e.code}" | keyCode: ${e.keyCode} | shift:${e.shiftKey} ctrl:${e.ctrlKey} alt:${e.altKey}`; });
      return;
    }
    if (id === 'user-agent' || id === 'browser-info') {
      root.innerHTML = `<div class="panel"><div class="output-box">${esc(`User-Agent: ${navigator.userAgent}\nViewport: ${window.innerWidth}×${window.innerHeight}\nScreen: ${screen.width}×${screen.height}\nLanguage: ${navigator.language}\nPlatform: ${navigator.platform}`)}</div></div>`;
      return;
    }
    if (id.includes('csv')) return findTool('json-csv')?.render(root);
    if (id.includes('json')) return findTool('json-formatter')?.render(root);
    if (id.includes('regex')) return findTool('regex-tester')?.render(root);
    if (id.includes('xml') || id.includes('yaml')) return findTool('xml-json')?.render(root);
    if (id.includes('base32') || id.includes('ascii') || id.includes('octal') || id.includes('unicode')) return findTool('hex-text')?.render(root);
    return findTool('json-formatter')?.render(root);
  }

  window.RESOLVE_JELLY_RENDER = (tool, findTool) => {
    if (tool.alias) {
      const target = findTool(tool.alias);
      if (target) return target.render;
    }
    const c = tool.category;
    if (c === 'Social' && SOCIAL_DIMS[tool.id]) return (root) => renderSocialCanvas(root, tool);
    if (c === 'Business' && (tool.id.includes('receipt') || tool.id.includes('quote') || tool.id.includes('order') || tool.id.includes('invoice') || tool.id.includes('bill') || tool.id.includes('expense') || tool.id.includes('slip') || tool.id.includes('credit'))) return (root) => renderBusinessDoc(root, tool);
    if (c === 'Media' && tool.id.includes('audio')) return (root) => renderAudioStudio(root, tool);
    if (c === 'Media') return (root) => findTool('video-frame')?.render(root);
    if (c === 'Images') return (root) => findTool(tool.id.includes('batch') ? 'batch-resize' : tool.id.includes('metadata') ? 'image-dimensions' : 'image-filters')?.render(root);
    if (c === 'PDF') return (root) => findTool(tool.id.includes('viewer') || tool.id.includes('screenshot') || tool.id.includes('presentation') ? 'pdf-to-images' : tool.id.includes('compress') ? 'pdf-remove-meta' : 'pdf-merge')?.render(root);
    if (c === 'Utilities') return (root) => renderUnitOrMath(root, tool);
    if (c === 'Text') return (root) => renderTextTransform(root, tool);
    if (c === 'Design') return (root) => findTool(tool.id.includes('svg') ? 'svg-min' : tool.id.includes('palette') ? 'color-contrast' : 'css-shadow-glass')?.render(root);
    if (c === 'Files') return (root) => findTool('file-hex')?.render(root);
    if (c === 'Security') return (root) => findTool(tool.id.includes('exif') ? 'exif-strip' : 'nanoid-gen')?.render(root);
    if (c === 'Data' || c === 'Developer') return (root) => renderDevOrData(root, tool, findTool);
    return (root) => renderTextTransform(root, tool);
  };
})();
