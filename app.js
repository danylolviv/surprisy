(function () {
  'use strict';

  // ===== CONFIG =====
  const TOTAL_BALLOONS = 15;
  const PUZZLE_SIZE = 3;
  const SNOW_REVEAL_DELAY = 4000;
  const PUZZLE_SOLVE_DELAY = 20000;

  // ===== STATE =====
  let currentScreen = 0;
  let balloonsPopped = 0;
  let balloonSpawnTimer = null;
  let snowAnimationId = null;
  let confettiAnimationId = null;
  let puzzleSolveTimeout = null;
  let scratchInitialized = false;
  let puzzleInitialized = false;

  const screens = document.querySelectorAll('.screen');

  // ===== BIRTHDAY MESSAGE =====
  const messageLines = [
    { type: 'greeting', text: 'Валентино, дорога!' },
    { type: 'paragraph', text: 'З Днем народження тебе, моя подруго! Я так щасливий, що доля колись звела нас \u2014 і тепер маю подругу, яка не тільки розумна й щира, а ще й вміє з такою впертістю і вогником йти до своїх цілей.' },
    { type: 'paragraph', text: 'Твоя зосередженість на IELTS останнім часом \u2014 це просто вау. Я навіть не сумніваюсь, що ти його \u201cвізьмеш\u201d, бо якщо хтось і може, то це ти. Ти маєш той внутрішній драйв, що рухає тебе вперед навіть коли важко, і це надихає всіх навколо.' },
    { type: 'paragraph', text: 'Пам\u2019ятаєш, як ти приїхала сюди три роки тому? І от зараз \u2014 твоя перша справжня данська зима, така, що буває раз на десять років! Я тут уже одинадцятий рік, і скажу чесно \u2014 навіть для мене це приємна несподіванка. Якось воно символічно, ні? Наче саме небо вирішило підкинути тобі цей красивий подарунок на день народження.' },
    { type: 'paragraph', text: 'Хай цей рік принесе тобі ще більше тепла, світла, нових звершень і добрих людей поруч. І хай кожна твоя мрія має такий самий чіткий фокус, як твій погляд, коли ти готуєшся до IELTS :)' },
    { type: 'paragraph', text: 'Залишайся собою, Валентинко \u2014 іди вперед з усмішкою, і нехай ця данська зима запам\u2019ятається не тільки снігом, а й новим розділом твого життя.' },
  ];

  // ===== SCREEN MANAGEMENT =====
  function showScreen(index) {
    screens.forEach(function (s, i) {
      s.classList.toggle('active', i === index);
    });
    currentScreen = index;
    localStorage.setItem('surprisy-progress', index);
    initScreen(index);
  }

  function nextScreen() {
    showScreen(currentScreen + 1);
  }

  function initScreen(index) {
    switch (index) {
      case 0: initEnvelope(); break;
      case 1: initBalloons(); break;
      case 2: initGift(); break;
      case 3: initScratch(); break;
      case 4: initPuzzle(); break;
      case 5: initSnow(); break;
      case 6: initMessage(); break;
    }
  }

  // ===== SCREEN 1: ENVELOPE =====
  function initEnvelope() {
    createFloatingHearts();
    var envelope = document.getElementById('envelope');
    envelope.addEventListener('click', function handler() {
      envelope.removeEventListener('click', handler);
      envelope.classList.add('open');
      setTimeout(function () {
        envelope.classList.add('fly-away');
      }, 800);
      setTimeout(function () {
        nextScreen();
      }, 1500);
    });
  }

  function createFloatingHearts() {
    var container = document.getElementById('hearts-bg');
    if (container.children.length > 0) return;
    var symbols = ['\u2665', '\u2661', '\u2764'];
    for (var i = 0; i < 20; i++) {
      var heart = document.createElement('span');
      heart.className = 'heart';
      heart.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      heart.style.left = Math.random() * 100 + '%';
      heart.style.animationDelay = Math.random() * 8 + 's';
      heart.style.animationDuration = (5 + Math.random() * 5) + 's';
      heart.style.fontSize = (14 + Math.random() * 22) + 'px';
      heart.style.color = ['#e74c3c', '#c0392b', '#ff6b9d', '#e91e63'][Math.floor(Math.random() * 4)];
      container.appendChild(heart);
    }
  }

  // ===== SCREEN 2: BALLOONS =====
  function initBalloons() {
    var area = document.getElementById('balloon-area');
    if (area.children.length > 0) return;
    balloonsPopped = 0;
    updateBalloonCounter();

    var colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6bb5', '#9b59b6', '#ff8c42', '#00bcd4'];
    for (var i = 0; i < TOTAL_BALLOONS; i++) {
      (function (idx) {
        setTimeout(function () { spawnBalloon(colors, area); }, idx * 400);
      })(i);
    }

    document.getElementById('btn-after-balloons').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      nextScreen();
    });
  }

  function spawnBalloon(colors, area) {
    var balloon = document.createElement('div');
    balloon.className = 'balloon';
    var color = colors[Math.floor(Math.random() * colors.length)];
    balloon.style.background = 'radial-gradient(circle at 30% 30%, ' + lighten(color) + ', ' + color + ')';
    balloon.style.left = (5 + Math.random() * 85) + '%';
    var duration = 5 + Math.random() * 4;
    balloon.style.animationDuration = duration + 's';
    balloon.style.animationDelay = Math.random() * 0.5 + 's';

    balloon.addEventListener('click', function (e) {
      e.stopPropagation();
      popBalloon(balloon, color);
    });

    // Respawn balloon when it floats off screen
    balloon.addEventListener('animationiteration', function () {
      balloon.style.left = (5 + Math.random() * 85) + '%';
    });

    area.appendChild(balloon);
  }

  function lighten(hex) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    r = Math.min(255, r + 60);
    g = Math.min(255, g + 60);
    b = Math.min(255, b + 60);
    return '#' + [r, g, b].map(function (c) { return c.toString(16).padStart(2, '0'); }).join('');
  }

  function popBalloon(balloon, color) {
    if (balloon.classList.contains('popping')) return;
    balloon.classList.add('popping');
    balloon.style.pointerEvents = 'none';
    balloonsPopped++;
    updateBalloonCounter();
    createPopParticles(balloon, color);

    setTimeout(function () { balloon.remove(); }, 400);

    if (balloonsPopped >= TOTAL_BALLOONS) {
      setTimeout(function () {
        var reveal = document.getElementById('balloon-reveal');
        reveal.classList.remove('hidden');
        animateBirthdayText();
      }, 500);
    }
  }

  function createPopParticles(balloon, color) {
    var rect = balloon.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var area = document.getElementById('balloon-area');

    for (var i = 0; i < 8; i++) {
      var particle = document.createElement('div');
      particle.className = 'pop-particle';
      particle.style.background = color;
      particle.style.left = cx + 'px';
      particle.style.top = cy + 'px';
      var angle = (Math.PI * 2 / 8) * i;
      var dist = 30 + Math.random() * 40;
      var tx = Math.cos(angle) * dist;
      var ty = Math.sin(angle) * dist;
      particle.style.setProperty('animation',
        'none');
      particle.offsetHeight; // reflow
      particle.style.setProperty('animation',
        'particleBurst 0.5s ease-out forwards');
      particle.style.setProperty('--tx', tx + 'px');
      particle.style.setProperty('--ty', ty + 'px');
      // Manually animate via transform
      particle.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(0.3)', opacity: 0 }
      ], { duration: 500, easing: 'ease-out', fill: 'forwards' });
      area.appendChild(particle);
      (function (p) {
        setTimeout(function () { p.remove(); }, 600);
      })(particle);
    }
  }

  function updateBalloonCounter() {
    var counter = document.getElementById('balloon-counter');
    counter.textContent = balloonsPopped + ' / ' + TOTAL_BALLOONS;
  }

  function animateBirthdayText() {
    var el = document.getElementById('birthday-text');
    var text = '\u0417 \u0414\u043d\u0435\u043c \u041d\u0430\u0440\u043e\u0434\u0436\u0435\u043d\u043d\u044f!';
    el.textContent = '';
    for (var i = 0; i < text.length; i++) {
      (function (idx) {
        setTimeout(function () {
          el.textContent += text[idx];
        }, idx * 80);
      })(i);
    }
  }

  // ===== SCREEN 3: GIFT =====
  function initGift() {
    var box = document.getElementById('gift-box');
    var lid = document.getElementById('gift-lid');

    box.addEventListener('click', function handler() {
      box.removeEventListener('click', handler);
      lid.classList.add('open');
      document.getElementById('gift-hint').style.display = 'none';

      setTimeout(function () {
        document.getElementById('gift-scene').classList.add('hidden');
        document.getElementById('photo-1').classList.remove('hidden');
      }, 900);
    });

    document.getElementById('btn-after-gift').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      nextScreen();
    });
  }

  // ===== SCREEN 4: SCRATCH CARD =====
  function initScratch() {
    if (scratchInitialized) return;
    scratchInitialized = true;

    var canvas = document.getElementById('scratch-canvas');
    var wrapper = document.getElementById('scratch-wrapper');
    var ctx = canvas.getContext('2d');

    // Wait for image to load to get proper dimensions
    var photo = document.getElementById('scratch-photo');

    function setup() {
      var rect = wrapper.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;

      // Draw golden overlay
      var grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      grad.addColorStop(0, '#d4af37');
      grad.addColorStop(0.3, '#f5d060');
      grad.addColorStop(0.6, '#d4af37');
      grad.addColorStop(1, '#b8941f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Add sparkle pattern
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      for (var i = 0; i < 80; i++) {
        var x = Math.random() * rect.width;
        var y = Math.random() * rect.height;
        ctx.beginPath();
        ctx.arc(x, y, 1 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Add "Scratch here" text
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 20px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('Scratch here!', rect.width / 2, rect.height / 2);
    }

    if (photo.complete) {
      setup();
    } else {
      photo.onload = setup;
    }

    // Scratch logic
    var scratching = false;

    function scratch(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();
    }

    function getPos(e) {
      var rect = canvas.getBoundingClientRect();
      var touch = e.touches ? e.touches[0] : e;
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      };
    }

    function checkReveal() {
      var imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var total = imageData.data.length / 4;
      var cleared = 0;
      for (var i = 3; i < imageData.data.length; i += 4) {
        if (imageData.data[i] === 0) cleared++;
      }
      if (cleared / total > 0.4) {
        revealScratch();
      }
    }

    function revealScratch() {
      wrapper.classList.add('revealed');
      document.getElementById('scratch-hint').style.display = 'none';
      document.getElementById('scratch-done').classList.remove('hidden');
    }

    canvas.addEventListener('mousedown', function (e) {
      scratching = true;
      var pos = getPos(e);
      scratch(pos.x, pos.y);
    });
    canvas.addEventListener('mousemove', function (e) {
      if (!scratching) return;
      var pos = getPos(e);
      scratch(pos.x, pos.y);
    });
    canvas.addEventListener('mouseup', function () {
      scratching = false;
      checkReveal();
    });
    canvas.addEventListener('mouseleave', function () {
      if (scratching) {
        scratching = false;
        checkReveal();
      }
    });

    // Touch events
    canvas.addEventListener('touchstart', function (e) {
      e.preventDefault();
      scratching = true;
      var pos = getPos(e);
      scratch(pos.x, pos.y);
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      e.preventDefault();
      if (!scratching) return;
      var pos = getPos(e);
      scratch(pos.x, pos.y);
    }, { passive: false });
    canvas.addEventListener('touchend', function (e) {
      e.preventDefault();
      scratching = false;
      checkReveal();
    }, { passive: false });

    document.getElementById('btn-after-scratch').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      nextScreen();
    });
  }

  // ===== SCREEN 5: SLIDING PUZZLE =====
  function initPuzzle() {
    if (puzzleInitialized) return;
    puzzleInitialized = true;

    var grid = document.getElementById('puzzle-grid');
    var wrapper = document.getElementById('puzzle-wrapper');
    var wrapperSize = wrapper.getBoundingClientRect().width;
    var tileSize = wrapperSize / PUZZLE_SIZE;

    // State: array[9] where value is the tile's original position (0-7), and 8 is empty
    var state = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var tiles = [];

    // Shuffle until solvable
    shuffle(state);
    while (!isSolvable(state)) {
      shuffle(state);
    }

    // Create tile elements
    for (var i = 0; i < 9; i++) {
      if (state[i] === 8) continue; // empty tile

      var tile = document.createElement('div');
      tile.className = 'puzzle-tile';
      tile.dataset.value = state[i];

      // Background position to show correct portion of image
      var origCol = state[i] % PUZZLE_SIZE;
      var origRow = Math.floor(state[i] / PUZZLE_SIZE);
      tile.style.backgroundPosition = (-origCol * tileSize) + 'px ' + (-origRow * tileSize) + 'px';
      tile.style.backgroundSize = wrapperSize + 'px ' + wrapperSize + 'px';
      tile.style.width = tileSize + 'px';
      tile.style.height = tileSize + 'px';

      // Position based on current state
      var curCol = i % PUZZLE_SIZE;
      var curRow = Math.floor(i / PUZZLE_SIZE);
      tile.style.left = (curCol * tileSize) + 'px';
      tile.style.top = (curRow * tileSize) + 'px';

      (function (t) {
        t.addEventListener('click', function () { handleTileClick(t); });
      })(tile);

      grid.appendChild(tile);
      tiles.push(tile);
    }

    function getEmptyIndex() {
      return state.indexOf(8);
    }

    function handleTileClick(tile) {
      var tileValue = parseInt(tile.dataset.value);
      var tileIdx = state.indexOf(tileValue);
      var emptyIdx = getEmptyIndex();

      var tileCol = tileIdx % PUZZLE_SIZE;
      var tileRow = Math.floor(tileIdx / PUZZLE_SIZE);
      var emptyCol = emptyIdx % PUZZLE_SIZE;
      var emptyRow = Math.floor(emptyIdx / PUZZLE_SIZE);

      // Check adjacency
      var dx = Math.abs(tileCol - emptyCol);
      var dy = Math.abs(tileRow - emptyRow);
      if ((dx === 1 && dy === 0) || (dx === 0 && dy === 1)) {
        // Swap
        state[emptyIdx] = tileValue;
        state[tileIdx] = 8;

        // Animate tile to new position
        tile.style.left = (emptyCol * tileSize) + 'px';
        tile.style.top = (emptyRow * tileSize) + 'px';

        if (checkWin()) {
          onPuzzleComplete();
        }
      }
    }

    function checkWin() {
      for (var i = 0; i < 9; i++) {
        if (state[i] !== i) return false;
      }
      return true;
    }

    function onPuzzleComplete() {
      // Show complete image overlay
      document.getElementById('puzzle-overlay').classList.remove('hidden');
      document.getElementById('puzzle-done').classList.remove('hidden');
      document.querySelector('.puzzle-btns').classList.add('hidden');
    }

    // Hint button
    document.getElementById('btn-hint').addEventListener('click', function () {
      var hint = document.createElement('div');
      hint.className = 'puzzle-hint-overlay';
      hint.innerHTML = '<img src="images/3.jpg" alt="Hint">';
      wrapper.appendChild(hint);
      setTimeout(function () { hint.remove(); }, 2000);
    });

    // Show solve button after delay
    setTimeout(function () {
      document.getElementById('btn-solve').classList.remove('hidden');
    }, PUZZLE_SOLVE_DELAY);

    // Solve button
    document.getElementById('btn-solve').addEventListener('click', function () {
      autoSolve();
    });

    function autoSolve() {
      // Animate to solved state
      state = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      tiles.forEach(function (tile) {
        var val = parseInt(tile.dataset.value);
        var col = val % PUZZLE_SIZE;
        var row = Math.floor(val / PUZZLE_SIZE);
        tile.style.left = (col * tileSize) + 'px';
        tile.style.top = (row * tileSize) + 'px';
      });
      setTimeout(function () { onPuzzleComplete(); }, 400);
    }

    document.getElementById('btn-after-puzzle').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      nextScreen();
    });
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }

  function isSolvable(state) {
    // Count inversions (excluding empty tile = 8)
    var inversions = 0;
    for (var i = 0; i < state.length; i++) {
      if (state[i] === 8) continue;
      for (var j = i + 1; j < state.length; j++) {
        if (state[j] === 8) continue;
        if (state[i] > state[j]) inversions++;
      }
    }
    // For odd-sized grid (3x3), solvable if inversions is even
    return inversions % 2 === 0;
  }

  // ===== SCREEN 6: SNOWFALL =====
  function initSnow() {
    var canvas = document.getElementById('snow-canvas');
    var ctx = canvas.getContext('2d');
    var snowflakes = [];

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // Create initial snowflakes
    for (var i = 0; i < 80; i++) {
      snowflakes.push(createSnowflake(true));
    }

    function createSnowflake(randomY) {
      return {
        x: Math.random() * canvas.width,
        y: randomY ? Math.random() * canvas.height : -10,
        r: 1 + Math.random() * 3.5,
        speed: 0.5 + Math.random() * 1.5,
        wind: -0.3 + Math.random() * 0.6,
        opacity: 0.4 + Math.random() * 0.6
      };
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      snowflakes.forEach(function (flake) {
        flake.y += flake.speed;
        flake.x += flake.wind + Math.sin(flake.y * 0.01) * 0.3;

        if (flake.y > canvas.height + 10) {
          flake.y = -10;
          flake.x = Math.random() * canvas.width;
        }
        if (flake.x < -10) flake.x = canvas.width + 10;
        if (flake.x > canvas.width + 10) flake.x = -10;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + flake.opacity + ')';
        ctx.fill();
      });

      snowAnimationId = requestAnimationFrame(animate);
    }

    animate();

    // Click to create burst
    canvas.addEventListener('click', function (e) {
      for (var i = 0; i < 15; i++) {
        snowflakes.push({
          x: e.clientX + (Math.random() - 0.5) * 60,
          y: e.clientY + (Math.random() - 0.5) * 60,
          r: 1 + Math.random() * 4,
          speed: 0.3 + Math.random() * 1,
          wind: -0.5 + Math.random() * 1,
          opacity: 0.5 + Math.random() * 0.5
        });
      }
    });

    // Touch to create burst
    canvas.addEventListener('touchstart', function (e) {
      var touch = e.touches[0];
      for (var i = 0; i < 15; i++) {
        snowflakes.push({
          x: touch.clientX + (Math.random() - 0.5) * 60,
          y: touch.clientY + (Math.random() - 0.5) * 60,
          r: 1 + Math.random() * 4,
          speed: 0.3 + Math.random() * 1,
          wind: -0.5 + Math.random() * 1,
          opacity: 0.5 + Math.random() * 0.5
        });
      }
    });

    // Show continue button after delay
    setTimeout(function () {
      document.getElementById('btn-after-snow').classList.remove('hidden');
    }, SNOW_REVEAL_DELAY);

    document.getElementById('btn-after-snow').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      if (snowAnimationId) cancelAnimationFrame(snowAnimationId);
      nextScreen();
    });
  }

  // ===== SCREEN 7: MESSAGE + CONFETTI =====
  function initMessage() {
    renderMessage();
    startConfetti();
  }

  function renderMessage() {
    var container = document.getElementById('message-body');
    if (container.children.length > 0) return;

    messageLines.forEach(function (line, i) {
      var el = document.createElement('p');
      if (line.type === 'greeting') {
        el.className = 'message-greeting';
      } else {
        el.className = 'message-paragraph';
        el.style.animationDelay = (0.3 + i * 0.4) + 's';
      }
      el.textContent = line.text;
      container.appendChild(el);
    });

    // Restart button
    document.getElementById('btn-restart').addEventListener('click', function handler() {
      this.removeEventListener('click', handler);
      localStorage.removeItem('surprisy-progress');
      if (confettiAnimationId) cancelAnimationFrame(confettiAnimationId);
      // Reset states for re-init
      scratchInitialized = false;
      puzzleInitialized = false;
      balloonsPopped = 0;
      // Clear generated content
      document.getElementById('balloon-area').innerHTML = '';
      document.getElementById('balloon-reveal').classList.add('hidden');
      document.getElementById('gift-scene').classList.remove('hidden');
      document.getElementById('photo-1').classList.add('hidden');
      document.getElementById('gift-lid').classList.remove('open');
      document.getElementById('gift-hint').style.display = '';
      document.getElementById('puzzle-grid').innerHTML = '';
      document.getElementById('puzzle-overlay').classList.add('hidden');
      document.getElementById('puzzle-done').classList.add('hidden');
      document.querySelector('.puzzle-btns').classList.remove('hidden');
      document.getElementById('btn-solve').classList.add('hidden');
      document.getElementById('btn-after-snow').classList.add('hidden');
      document.getElementById('envelope').classList.remove('open', 'fly-away');
      document.getElementById('scratch-done').classList.add('hidden');
      document.getElementById('scratch-hint').style.display = '';
      var scratchWrapper = document.getElementById('scratch-wrapper');
      scratchWrapper.classList.remove('revealed');
      showScreen(0);
    });
  }

  function startConfetti() {
    var canvas = document.getElementById('confetti-canvas');
    var ctx = canvas.getContext('2d');
    var particles = [];

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    var colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6bb5', '#9b59b6', '#ff8c42', '#00bcd4', '#e91e63', '#f1c40f'];

    // Create initial burst
    for (var i = 0; i < 120; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height * 0.3 - canvas.height * 0.1,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 2 + 1,
        w: 4 + Math.random() * 6,
        h: 8 + Math.random() * 10,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 8,
        opacity: 1
      });
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(function (p) {
        p.y += p.vy;
        p.x += p.vx;
        p.vy += 0.03; // gravity
        p.vx *= 0.999;
        p.rotation += p.rotSpeed;

        if (p.y > canvas.height) {
          p.opacity -= 0.02;
        }

        if (p.opacity <= 0) return;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation * Math.PI / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      // Remove dead particles and add new ones occasionally
      particles = particles.filter(function (p) { return p.opacity > 0; });

      if (particles.length < 40 && Math.random() < 0.3) {
        particles.push({
          x: Math.random() * canvas.width,
          y: -20,
          vx: (Math.random() - 0.5) * 2,
          vy: Math.random() * 1.5 + 0.5,
          w: 4 + Math.random() * 6,
          h: 8 + Math.random() * 10,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * 360,
          rotSpeed: (Math.random() - 0.5) * 8,
          opacity: 1
        });
      }

      confettiAnimationId = requestAnimationFrame(animate);
    }

    animate();
  }

  // ===== INITIALIZE =====
  var savedProgress = parseInt(localStorage.getItem('surprisy-progress') || '0', 10);
  if (savedProgress >= screens.length) savedProgress = 0;
  showScreen(savedProgress);

})();
