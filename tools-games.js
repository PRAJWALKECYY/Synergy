(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);

  window.GAME_TOOLS = [
    {
      id: 'retro-emulator',
      name: 'Retro Console Emulator (BYO ROM)',
      icon: '🕹️',
      category: 'Games & Emulator',
      keywords: 'emulator nes snes gba gb genesis rom retro game',
      desc: 'Play your own legally owned NES, SNES, GB/GBA, or Sega Genesis ROMs locally in the browser via EmulatorJS.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel">
            <div class="grid-2" style="margin-bottom:12px">
              <div>
                <label class="field-label">Console Core</label>
                <select id="emCore">
                  <option value="nes">NES (.nes)</option>
                  <option value="snes">SNES (.smc, .sfc)</option>
                  <option value="gba">Game Boy Advance (.gba)</option>
                  <option value="gb">Game Boy / Color (.gb, .gbc)</option>
                  <option value="segaMD">Sega Genesis (.md, .bin)</option>
                </select>
              </div>
              <div>
                <label class="field-label">Load Your ROM File (100% Local)</label>
                <input type="file" id="emFile" accept=".nes,.smc,.sfc,.gba,.gb,.gbc,.md,.bin,.zip" />
              </div>
            </div>
            <div id="emStage" style="width:100%;height:480px;background:#000;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#8b949e;overflow:hidden">
              Select a console core and choose a local ROM file to start playing.
            </div>
          </div>`;

        $('#emFile', root).onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          const core = $('#emCore', root).value;
          const url = URL.createObjectURL(f);
          const stage = $('#emStage', root);
          stage.innerHTML = `<div id="ejsGame" style="width:100%;height:100%"></div>`;
          window.EJS_player = '#ejsGame';
          window.EJS_core = core;
          window.EJS_gameUrl = url;
          window.EJS_pathtodata = 'https://cdn.emulatorjs.org/stable/data/';
          const old = document.getElementById('ejsLoader');
          if (old) old.remove();
          const s = document.createElement('script');
          s.id = 'ejsLoader';
          s.src = 'https://cdn.emulatorjs.org/stable/data/loader.js';
          document.body.appendChild(s);
        };
      }
    },
    {
      id: 'arcade-platformer',
      name: 'Pixel Jump Platformer',
      icon: '🍄',
      category: 'Games & Emulator',
      keywords: 'platformer mario jump run coins game canvas',
      desc: 'Classic side-scrolling jump-and-run platformer. Use Arrow Keys / WASD + Space to jump!',
      render: (root) => {
        root.innerHTML = `
          <div class="panel" style="text-align:center">
            <div class="row" style="justify-content:space-between;margin-bottom:10px">
              <strong id="pfHud">Coins: 0 | Lives: 3</strong>
              <button class="btn btn-primary btn-sm" id="pfReset">Restart</button>
            </div>
            <canvas id="pfCan" width="680" height="320" style="max-width:100%;background:#1a2b4c;border-radius:8px;border:1px solid var(--border)"></canvas>
            <p style="color:var(--text-muted);font-size:0.82rem;margin:8px 0 0">Controls: A / D or Left / Right to move, W / Up / Space to jump. Stomp enemies from above!</p>
          </div>`;
        const c = $('#pfCan', root), ctx = c.getContext('2d');
        const keys = {};
        let p, plats, coins, enemies, goal, score, lives, won, raf;

        const init = () => {
          p = { x: 40, y: 220, w: 24, h: 28, vx: 0, vy: 0, grounded: false };
          plats = [
            { x: 0, y: 290, w: 320, h: 30 }, { x: 370, y: 290, w: 310, h: 30 },
            { x: 140, y: 225, w: 90, h: 16 }, { x: 270, y: 175, w: 90, h: 16 },
            { x: 420, y: 220, w: 100, h: 16 }, { x: 540, y: 160, w: 90, h: 16 }
          ];
          coins = [
            { x: 175, y: 195, got: false }, { x: 305, y: 145, got: false },
            { x: 460, y: 190, got: false }, { x: 575, y: 130, got: false }, { x: 500, y: 260, got: false }
          ];
          enemies = [
            { x: 200, y: 266, w: 24, h: 24, vx: 1.4, min: 100, max: 290, alive: true },
            { x: 440, y: 266, w: 24, h: 24, vx: -1.6, min: 380, max: 600, alive: true }
          ];
          goal = { x: 640, y: 230, w: 20, h: 60 };
          score = 0; lives = 3; won = false;
        };

        const loop = () => {
          if (!document.body.contains(c)) return;
          if (!won && lives > 0) {
            if (keys['ArrowLeft'] || keys['KeyA']) p.vx = -3.4;
            else if (keys['ArrowRight'] || keys['KeyD']) p.vx = 3.4;
            else p.vx *= 0.8;
            if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && p.grounded) { p.vy = -10.5; p.grounded = false; }
            p.vy += 0.52;
            p.x += p.vx;
            p.y += p.vy;
            p.grounded = false;

            for (const pl of plats) {
              if (p.x < pl.x + pl.w && p.x + p.w > pl.x && p.y + p.h > pl.y && p.y + p.h < pl.y + pl.h + 14 && p.vy >= 0) {
                p.y = pl.y - p.h; p.vy = 0; p.grounded = true;
              }
            }
            if (p.y > 350) { lives--; p.x = 40; p.y = 200; p.vy = 0; }
            p.x = Math.max(0, Math.min(c.width - p.w, p.x));

            for (const cn of coins) {
              if (!cn.got && Math.hypot(p.x + 12 - cn.x, p.y + 14 - cn.y) < 20) { cn.got = true; score++; }
            }
            for (const en of enemies) {
              if (!en.alive) continue;
              en.x += en.vx;
              if (en.x < en.min || en.x > en.max) en.vx *= -1;
              if (p.x < en.x + en.w && p.x + p.w > en.x && p.y < en.y + en.h && p.y + p.h > en.y) {
                if (p.vy > 0 && p.y + p.h - p.vy <= en.y + 10) { en.alive = false; p.vy = -8; score += 2; }
                else { lives--; p.x = 40; p.y = 200; p.vy = 0; }
              }
            }
            if (p.x + p.w > goal.x && p.y + p.h > goal.y) won = true;
          }

          ctx.clearRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#3fb950';
          plats.forEach((pl) => ctx.fillRect(pl.x, pl.y, pl.w, pl.h));
          ctx.fillStyle = '#f2cc60';
          coins.forEach((cn) => { if (!cn.got) { ctx.beginPath(); ctx.arc(cn.x, cn.y, 8, 0, Math.PI * 2); ctx.fill(); } });
          ctx.fillStyle = '#f85149';
          enemies.forEach((en) => { if (en.alive) ctx.fillRect(en.x, en.y, en.w, en.h); });
          ctx.fillStyle = '#ffd700';
          ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
          ctx.fillStyle = '#58a6ff';
          ctx.fillRect(p.x, p.y, p.w, p.h);

          if (won || lives <= 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 26px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(won ? `YOU WIN! Score: ${score}` : 'GAME OVER — Click Restart', c.width / 2, c.height / 2);
          }
          $('#pfHud', root).textContent = `Score: ${score} | Lives: ${Math.max(0, lives)}`;
          raf = requestAnimationFrame(loop);
        };

        const kd = (e) => {
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && document.body.contains(c)) e.preventDefault();
          keys[e.code] = true;
        };
        const ku = (e) => { keys[e.code] = false; };
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        $('#pfReset', root).onclick = init;
        init();
        raf = requestAnimationFrame(loop);
      }
    },
    {
      id: 'arcade-snake',
      name: 'Retro Snake',
      icon: '🐍',
      category: 'Games & Emulator',
      keywords: 'snake arcade game retro canvas',
      desc: 'Classic Snake arcade game with local high-score tracking.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel" style="text-align:center">
            <div class="row" style="justify-content:space-between;margin-bottom:10px">
              <strong id="snHud">Score: 0</strong>
              <button class="btn btn-primary btn-sm" id="snReset">Restart</button>
            </div>
            <canvas id="snCan" width="400" height="400" style="max-width:100%;background:#0b0f14;border:1px solid var(--border);border-radius:8px"></canvas>
          </div>`;
        const c = $('#snCan', root), ctx = c.getContext('2d'), G = 20;
        let snake, dir, food, score, alive;
        const init = () => {
          snake = [{ x: 10, y: 10 }];
          dir = { x: 1, y: 0 };
          food = { x: 15, y: 10 };
          score = 0; alive = true;
        };
        const step = () => {
          if (!document.body.contains(c)) return clearInterval(tm);
          if (!alive) return;
          const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
          if (head.x < 0 || head.y < 0 || head.x >= 20 || head.y >= 20 || snake.some((s) => s.x === head.x && s.y === head.y)) {
            alive = false;
            $('#snHud', root).textContent = `Game Over! Score: ${score}`;
            return;
          }
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            score++;
            food = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20) };
          } else snake.pop();
          ctx.clearRect(0, 0, 400, 400);
          ctx.fillStyle = '#f85149';
          ctx.fillRect(food.x * G, food.y * G, G - 2, G - 2);
          ctx.fillStyle = '#3fb950';
          snake.forEach((s) => ctx.fillRect(s.x * G, s.y * G, G - 2, G - 2));
          $('#snHud', root).textContent = `Score: ${score}`;
        };
        window.addEventListener('keydown', (e) => {
          if (!document.body.contains(c)) return;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
          if (e.key === 'ArrowUp' && dir.y !== 1) dir = { x: 0, y: -1 };
          if (e.key === 'ArrowDown' && dir.y !== -1) dir = { x: 0, y: 1 };
          if (e.key === 'ArrowLeft' && dir.x !== 1) dir = { x: -1, y: 0 };
          if (e.key === 'ArrowRight' && dir.x !== -1) dir = { x: 1, y: 0 };
        });
        $('#snReset', root).onclick = init;
        init();
        const tm = setInterval(step, 110);
      }
    },
    {
      id: 'arcade-blocks',
      name: 'Falling Blocks Puzzle',
      icon: '🧱',
      category: 'Games & Emulator',
      keywords: 'tetris blocks puzzle arcade game',
      desc: 'Classic falling-blocks puzzle. Arrow Left/Right to move, Up to rotate, Down to drop.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel" style="text-align:center">
            <div class="row" style="justify-content:space-between;margin-bottom:10px">
              <strong id="blHud">Score: 0</strong>
              <button class="btn btn-primary btn-sm" id="blReset">Restart</button>
            </div>
            <canvas id="blCan" width="240" height="440" style="background:#0b0f14;border:1px solid var(--border);border-radius:8px"></canvas>
          </div>`;
        const c = $('#blCan', root), ctx = c.getContext('2d'), S = 24, W = 10, H = 18;
        const SHAPES = [[[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]]];
        let board, cur, score;
        const spawn = () => {
          const sh = SHAPES[Math.floor(Math.random() * SHAPES.length)];
          cur = { m: sh, x: 3, y: 0 };
          if (collide(cur.m, cur.x, cur.y)) init();
        };
        const collide = (m, ox, oy) => m.some((r, y) => r.some((v, x) => v && (board[y + oy]?.[x + ox] !== 0)));
        const init = () => { board = Array.from({ length: H }, () => Array(W).fill(0)); score = 0; spawn(); };
        const merge = () => {
          cur.m.forEach((r, y) => r.forEach((v, x) => { if (v) board[y + cur.y][x + cur.x] = 1; }));
          board = board.filter((r) => !r.every(Boolean));
          while (board.length < H) { board.unshift(Array(W).fill(0)); score += 100; }
          spawn();
        };
        const draw = () => {
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#58a6ff';
          board.forEach((r, y) => r.forEach((v, x) => { if (v) ctx.fillRect(x * S, y * S, S - 2, S - 2); }));
          ctx.fillStyle = '#f2cc60';
          cur.m.forEach((r, y) => r.forEach((v, x) => { if (v) ctx.fillRect((cur.x + x) * S, (cur.y + y) * S, S - 2, S - 2); }));
          $('#blHud', root).textContent = `Score: ${score}`;
        };
        window.addEventListener('keydown', (e) => {
          if (!document.body.contains(c)) return;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
          if (e.key === 'ArrowLeft' && !collide(cur.m, cur.x - 1, cur.y)) cur.x--;
          if (e.key === 'ArrowRight' && !collide(cur.m, cur.x + 1, cur.y)) cur.x++;
          if (e.key === 'ArrowDown' && !collide(cur.m, cur.x, cur.y + 1)) cur.y++;
          if (e.key === 'ArrowUp') {
            const rot = cur.m[0].map((_, i) => cur.m.map((r) => r[i]).reverse());
            if (!collide(rot, cur.x, cur.y)) cur.m = rot;
          }
          draw();
        });
        $('#blReset', root).onclick = init;
        init(); draw();
        const tm = setInterval(() => {
          if (!document.body.contains(c)) return clearInterval(tm);
          if (!collide(cur.m, cur.x, cur.y + 1)) cur.y++; else merge();
          draw();
        }, 450);
      }
    },
    {
      id: 'arcade-2048',
      name: '2048 Puzzle',
      icon: '🔢',
      category: 'Games & Emulator',
      keywords: '2048 puzzle merge tiles game',
      desc: 'Slide and merge matching numbers with Arrow Keys to reach 2048.',
      render: (root) => {
        root.innerHTML = `
          <div class="panel" style="max-width:360px;margin:0 auto;text-align:center">
            <div class="row" style="justify-content:space-between;margin-bottom:10px">
              <strong id="g2Hud">Score: 0</strong>
              <button class="btn btn-primary btn-sm" id="g2Reset">New Game</button>
            </div>
            <div id="g2Grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:var(--bg-input);padding:10px;border-radius:10px"></div>
          </div>`;
        let g, score;
        const addTile = () => {
          const empty = [];
          g.forEach((v, i) => { if (!v) empty.push(i); });
          if (empty.length) g[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
        };
        const draw = () => {
          $('#g2Hud', root).textContent = `Score: ${score}`;
          $('#g2Grid', root).innerHTML = g.map((v) => `<div style="height:68px;display:flex;align-items:center;justify-content:center;border-radius:8px;font-weight:700;font-size:1.2rem;background:${v ? 'var(--accent-soft)' : 'var(--bg-card)'};border:1px solid var(--border)">${v || ''}</div>`).join('');
        };
        const slide = (arr) => {
          const nz = arr.filter(Boolean);
          for (let i = 0; i < nz.length - 1; i++) {
            if (nz[i] === nz[i + 1]) { nz[i] *= 2; score += nz[i]; nz.splice(i + 1, 1); }
          }
          while (nz.length < 4) nz.push(0);
          return nz;
        };
        const move = (dir) => {
          const before = g.join(',');
          for (let i = 0; i < 4; i++) {
            const line = [0, 1, 2, 3].map((j) => g[dir < 2 ? i * 4 + (dir === 0 ? j : 3 - j) : (dir === 2 ? j : 3 - j) * 4 + i]);
            const res = slide(line);
            [0, 1, 2, 3].forEach((j) => { g[dir < 2 ? i * 4 + (dir === 0 ? j : 3 - j) : (dir === 2 ? j : 3 - j) * 4 + i] = res[j]; });
          }
          if (g.join(',') !== before) { addTile(); draw(); }
        };
        const init = () => { g = Array(16).fill(0); score = 0; addTile(); addTile(); draw(); };
        window.addEventListener('keydown', (e) => {
          if (!document.body.contains($('#g2Grid', root))) return;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
          if (e.key === 'ArrowLeft') move(0);
          else if (e.key === 'ArrowRight') move(1);
          else if (e.key === 'ArrowUp') move(2);
          else if (e.key === 'ArrowDown') move(3);
        });
        $('#g2Reset', root).onclick = init;
        init();
      }
    }
  ];
})();
