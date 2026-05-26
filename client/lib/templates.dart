class ProjectTemplate {
  final String id;
  final String title;
  final String emoji;
  final String description;
  final String initialPrompt;
  final String initialHtml;

  const ProjectTemplate({
    required this.id,
    required this.title,
    required this.emoji,
    required this.description,
    required this.initialPrompt,
    required this.initialHtml,
  });
}

const templates = [
  ProjectTemplate(
    id: 'homepage',
    title: '个人主页',
    emoji: '🎨',
    description: '做一个酷炫的自我介绍页面',
    initialPrompt: '帮我做一个个人主页，我叫[你的名字]，我喜欢[你的爱好]。要有好看的背景和动画效果。',
    initialHtml: '''<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>我的主页</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      background: rgba(255,255,255,0.95);
      border-radius: 24px;
      padding: 48px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 400px;
      animation: float 3s ease-in-out infinite;
    }
    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }
    .avatar {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea, #764ba2);
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
    }
    h1 { color: #333; margin-bottom: 8px; }
    p { color: #666; margin-bottom: 16px; }
    .tags { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
    .tag {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="avatar">🙂</div>
    <h1>你好，我是小明</h1>
    <p>🌟 欢迎来到我的个人主页！<br>我喜欢编程、画画和踢足球</p>
    <div class="tags">
      <span class="tag">💻 编程</span>
      <span class="tag">🎨 画画</span>
      <span class="tag">⚽ 足球</span>
    </div>
  </div>
</body>
</html>''',
  ),
  ProjectTemplate(
    id: 'counter',
    title: '点击计数器',
    emoji: '🎮',
    description: '做一个有趣的点击计数游戏',
    initialPrompt: '帮我做一个点击计数器，按钮要大大圆圆的，每点一次数字加1，要有好看的粒子爆炸效果。',
    initialHtml: '''<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>点击计数器</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      background: #1a1a2e;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
      overflow: hidden;
      user-select: none;
    }
    .container { text-align: center; }
    .count {
      font-size: 80px;
      color: white;
      font-weight: bold;
      margin-bottom: 30px;
      text-shadow: 0 0 30px rgba(124,77,255,0.5);
    }
    .btn {
      width: 150px;
      height: 150px;
      border-radius: 50%;
      border: none;
      background: linear-gradient(135deg, #7C4DFF, #448AFF);
      color: white;
      font-size: 48px;
      cursor: pointer;
      box-shadow: 0 10px 40px rgba(124,77,255,0.4);
      transition: transform 0.1s;
      position: relative;
      z-index: 1;
    }
    .btn:active { transform: scale(0.9); }
    .particle {
      position: absolute;
      pointer-events: none;
      animation: pop 0.6s ease-out forwards;
      font-size: 24px;
      z-index: 0;
    }
    @keyframes pop {
      0% { opacity: 1; transform: translate(0, 0) scale(1); }
      100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="count" id="count">0</div>
    <button class="btn" id="btn">👆</button>
  </div>
  <script>
    let count = 0;
    const emojis = ['✨','🌟','💫','⭐','🔥','💜','💙','🎉'];
    btn.addEventListener('click', (e) => {
      count++;
      countEl.textContent = count;
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('span');
        p.className = 'particle';
        p.textContent = emojis[i % emojis.length];
        p.style.left = e.clientX + 'px';
        p.style.top = e.clientY + 'px';
        p.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px');
        p.style.setProperty('--dy', (Math.random() - 0.5) * 200 + 'px');
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 600);
      }
    });
  </script>
</body>
</html>''',
  ),
  ProjectTemplate(
    id: 'clock',
    title: '数字时钟',
    emoji: '⏰',
    description: '一个漂亮的实时时钟',
    initialPrompt: '帮我做一个漂亮的数字时钟，背景要深色的，数字要大要清晰，还要显示日期。',
    initialHtml: '''<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>数字时钟</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Courier New', monospace;
    }
    .clock {
      text-align: center;
      padding: 60px 80px;
      background: rgba(255,255,255,0.05);
      border-radius: 24px;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.1);
    }
    .time {
      font-size: 96px;
      color: #7C4DFF;
      font-weight: bold;
      text-shadow: 0 0 40px rgba(124,77,255,0.6);
      letter-spacing: 8px;
    }
    .date {
      font-size: 24px;
      color: rgba(255,255,255,0.7);
      margin-top: 16px;
    }
    .seconds {
      display: inline-block;
      width: 100px;
      font-size: 48px;
      color: rgba(255,255,255,0.4);
    }
  </style>
</head>
<body>
  <div class="clock">
    <div class="time" id="time">00:00</div>
    <div class="date" id="date"></div>
  </div>
  <script>
    function update() {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      const s = String(now.getSeconds()).padStart(2, '0');
      time.innerHTML = h + ':' + m + '<span class="seconds">' + s + '</span>';
      date.textContent = now.getFullYear() + '年' + (now.getMonth()+1) + '月' + now.getDate() + '日 ' + ['日','一','二','三','四','五','六'][now.getDay()] + '曜日';
    }
    update();
    setInterval(update, 1000);
  </script>
</body>
</html>''',
  ),
  ProjectTemplate(
    id: 'draw',
    title: '彩虹画板',
    emoji: '🌈',
    description: '用鼠标画画的简易画板',
    initialPrompt: '帮我做一个可以鼠标画画的画板，画笔要彩虹色的，有清除按钮。',
    initialHtml: '''<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>彩虹画板</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      background: #1a1a2e;
      display: flex;
      flex-direction: column;
      align-items: center;
      font-family: system-ui, -apple-system, sans-serif;
      overflow: hidden;
    }
    .toolbar {
      padding: 12px 24px;
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .color-dot {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      transition: transform 0.2s;
    }
    .color-dot:hover, .color-dot.active { transform: scale(1.3); border-color: white; }
    .btn {
      background: #7C4DFF;
      color: white;
      border: none;
      padding: 8px 20px;
      border-radius: 20px;
      cursor: pointer;
      font-size: 14px;
    }
    .btn:hover { background: #9B6FFF; }
    canvas { flex: 1; cursor: crosshair; }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="color-dot active" style="background:#FF6B6B" data-color="#FF6B6B"></div>
    <div class="color-dot" style="background:#FFA94D" data-color="#FFA94D"></div>
    <div class="color-dot" style="background:#FFD43B" data-color="#FFD43B"></div>
    <div class="color-dot" style="background:#69DB7C" data-color="#69DB7C"></div>
    <div class="color-dot" style="background:#4DABF7" data-color="#4DABF7"></div>
    <div class="color-dot" style="background:#9775FA" data-color="#9775FA"></div>
    <div class="color-dot" style="background:#F783AC" data-color="#F783AC"></div>
    <button class="btn" onclick="clearCanvas()">🗑 清除</button>
  </div>
  <canvas id="c"></canvas>
  <script>
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    let color = '#FF6B6B';
    let drawing = false;

    function resize() { c.width = window.innerWidth; c.height = window.innerHeight - 60; }
    resize();
    window.addEventListener('resize', resize);

    document.querySelectorAll('.color-dot').forEach(d => {
      d.addEventListener('click', () => {
        document.querySelectorAll('.color-dot').forEach(x => x.classList.remove('active'));
        d.classList.add('active');
        color = d.dataset.color;
      });
    });

    c.addEventListener('mousedown', e => { drawing = true; ctx.beginPath(); ctx.moveTo(e.offsetX, e.offsetY); });
    c.addEventListener('mousemove', e => {
      if (!drawing) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineTo(e.offsetX, e.offsetY);
      ctx.stroke();
    });
    c.addEventListener('mouseup', () => drawing = false);
    c.addEventListener('mouseleave', () => drawing = false);

    // Touch support
    c.addEventListener('touchstart', e => { e.preventDefault(); const t = e.touches[0]; drawing = true; ctx.beginPath(); ctx.moveTo(t.clientX, t.clientY - 60); });
    c.addEventListener('touchmove', e => { e.preventDefault(); if (!drawing) return; const t = e.touches[0]; ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineTo(t.clientX, t.clientY - 60); ctx.stroke(); });
    c.addEventListener('touchend', () => drawing = false);

    function clearCanvas() { ctx.clearRect(0, 0, c.width, c.height); }
  </script>
</body>
</html>''',
  ),
  ProjectTemplate(
    id: 'emoji',
    title: '表情生成器',
    emoji: '🐱',
    description: '随机生成各种有趣的表情',
    initialPrompt: '帮我做一个表情生成器，点击按钮随机生成不同的卡通表情，要有可爱的动画效果。',
    initialHtml: '''<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>表情生成器</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      background: linear-gradient(135deg, #f093fb, #f5576c, #4facfe);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .container { text-align: center; }
    .emoji-box {
      background: white;
      border-radius: 32px;
      padding: 60px;
      margin-bottom: 30px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.2);
      animation: pop 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    }
    @keyframes pop {
      0% { transform: scale(0.5); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
    .emoji { font-size: 120px; }
    .emoji-name { font-size: 28px; color: #333; margin-top: 12px; font-weight: 600; }
    .btn {
      background: white;
      border: none;
      padding: 16px 40px;
      font-size: 20px;
      border-radius: 30px;
      cursor: pointer;
      box-shadow: 0 8px 30px rgba(0,0,0,0.15);
      transition: transform 0.2s, box-shadow 0.2s;
      font-weight: 600;
      color: #555;
    }
    .btn:hover { transform: translateY(-3px); box-shadow: 0 12px 40px rgba(0,0,0,0.2); }
    .btn:active { transform: translateY(0); }
  </style>
</head>
<body>
  <div class="container">
    <div class="emoji-box" id="box">
      <div class="emoji" id="emoji">🐱</div>
      <div class="emoji-name" id="name">小猫猫</div>
    </div>
    <button class="btn" onclick="generate()">🎲 换一个！</button>
  </div>
  <script>
    const emojis = [
      ['🐱','小猫猫'],['🐶','小狗狗'],['🐼','大熊猫'],['🦊','小狐狸'],['🐰','小兔子'],
      ['🐨','考拉'],['🐸','小青蛙'],['🦄','独角兽'],['🐙','小章鱼'],['🐣','小鸡仔'],
      ['🦋','蝴蝶'],['🐳','鲸鱼'],['🦖','小恐龙'],['🐝','小蜜蜂'],['🐞','瓢虫'],
      ['😊','微笑'],['🤩','星星眼'],['😎','墨镜酷'],['🥳','派对脸'],['🤖','机器人'],
    ];
    function generate() {
      const i = Math.floor(Math.random() * emojis.length);
      const box = document.getElementById('box');
      box.style.animation = 'none';
      box.offsetHeight;
      box.style.animation = 'pop 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
      document.getElementById('emoji').textContent = emojis[i][0];
      document.getElementById('name').textContent = emojis[i][1];
    }
  </script>
</body>
</html>''',
  ),
];
