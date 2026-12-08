
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const hpText = document.getElementById("hp");
const xpText = document.getElementById("xp");
const weaponText = document.getElementById("weapon");
const message = document.getElementById("message");

const W = 800;
const H = 450;
const WORLD = 2400;

let keys = {};
let camera = 0;
let gameOver = false;
let victory = false;
let frame = 0;

const player = {
  x: 70, y: 300,
  w: 30, h: 42,
  vx: 0, vy: 0,
  hp: 100, maxHp: 100,
  level: 1,
  xp: 0,
  nextXp: 30,
  attack: 10,
  facing: 1,
  grounded: false,
  attacking: 0,
  cooldown: 0,
  invincible: 0
};

const platforms = [
  {x: 0, y: 390, w: 700, h: 60},
  {x: 760, y: 390, w: 700, h: 60},
  {x: 1520, y: 390, w: 880, h: 60},
  {x: 300, y: 310, w: 110, h: 18},
  {x: 530, y: 270, w: 120, h: 18},
  {x: 900, y: 320, w: 130, h: 18},
  {x: 1250, y: 280, w: 120, h: 18}
];

const enemies = [
  {x: 400, y: 356, w: 30, h: 34, hp: 30, maxHp: 30, speed: 1, min: 350, max: 550, alive: true},
  {x: 850, y: 356, w: 30, h: 34, hp: 40, maxHp: 40, speed: 1.3, min: 800, max: 1100, alive: true},
  {x: 1300, y: 356, w: 30, h: 34, hp: 50, maxHp: 50, speed: 1.5, min: 1200, max: 1450, alive: true}
];

const boss = {
  x: 2070, y: 310,
  w: 90, h: 80,
  hp: 250,
  maxHp: 250,
  speed: 1.2,
  attackTimer: 0,
  alive: true
};

function updateUI() {
  levelText.textContent = "LEVEL " + player.level;
  hpText.textContent = "HP " + player.hp + "/" + player.maxHp;
  xpText.textContent = "EXP " + player.xp + "/" + player.nextXp;

  const weapons = [
    "木の剣",
    "鉄の剣",
    "炎の剣",
    "伝説の剣"
  ];

  weaponText.textContent =
    "武器：" + weapons[Math.min(player.level - 1, 3)];
}

function rectangle(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x - camera),
    Math.round(y),
    w, h
  );
}

function drawBackground() {
  ctx.fillStyle = "#78b9d5";
  ctx.fillRect(0, 0, W, H);

  // 太陽
  ctx.fillStyle = "#ffe58a";
  ctx.fillRect(650 - camera * 0.15, 55, 45, 45);

  // 遠くの山
  for (let i = 0; i < 6; i++) {
    const x = i * 350 - camera * 0.3;
    ctx.fillStyle = "#7199a8";
    ctx.beginPath();
    ctx.moveTo(x, 340);
    ctx.lineTo(x + 130, 150);
    ctx.lineTo(x + 260, 340);
    ctx.fill();
  }

  // 雲
  ctx.fillStyle = "#efffff";
  for (let i = 0; i < 8; i++) {
    const x = (i * 270 - camera * 0.5) % 1000;
    ctx.fillRect(x, 90 + (i % 3) * 35, 65, 16);
    ctx.fillRect(x + 15, 78 + (i % 3) * 35, 35, 16);
  }
}

function drawPlatforms() {
  platforms.forEach(p => {
    rectangle(p.x, p.y, p.w, p.h, "#76513b");
    rectangle(p.x, p.y, p.w, 10, "#4caf50");
  });
}

function drawPlayer() {
  if (player.invincible > 0 && frame % 8 < 4) return;

  const x = player.x - camera;
  const y = player.y;

  // 頭
  ctx.fillStyle = "#ffd1a4";
  ctx.fillRect(x + 7, y, 18, 15);

  // 髪
  ctx.fillStyle = "#503020";
  ctx.fillRect(x + 5, y, 22, 6);

  // 体
  ctx.fillStyle = "#2766b3";
  ctx.fillRect(x + 5, y + 15, 22, 17);

  // 足
  ctx.fillStyle = "#382b43";
  ctx.fillRect(x + 5, y + 32, 8, 10);
  ctx.fillRect(x + 19, y + 32, 8, 10);

  // 目
  ctx.fillStyle = "#222";
  ctx.fillRect(x + (player.facing === 1 ? 19 : 8), y + 8, 3, 3);

  // 剣
  if (player.attacking > 0) {
    ctx.fillStyle = "#fff3a0";
    const swordX = player.facing === 1 ? x + 25 : x - 22;
    ctx.fillRect(swordX, y + 16, 27, 7);
    ctx.fillStyle = "#8b542f";
    ctx.fillRect(swordX + 8, y + 23, 6, 5);
  }
}

function drawEnemy(e) {
  const x = e.x - camera;

  // スライム
  ctx.fillStyle = "#38c878";
  ctx.fillRect(x + 3, e.y + 10, 24, 20);
  ctx.fillRect(x, e.y + 20, 30, 14);

  ctx.fillStyle = "white";
  ctx.fillRect(x + 7, e.y + 16, 5, 6);
  ctx.fillRect(x + 19, e.y + 16, 5, 6);

  ctx.fillStyle = "#222";
  ctx.fillRect(x + 9, e.y + 18, 2, 3);
  ctx.fillRect(x + 21, e.y + 18, 2, 3);

  // HPバー
  ctx.fillStyle = "#333";
  ctx.fillRect(x, e.y - 8, 30, 5);
  ctx.fillStyle = "#ff5555";
  ctx.fillRect(x, e.y - 8, 30 * e.hp / e.maxHp, 5);
}

function drawBoss() {
  if (!boss.alive) return;

  const x = boss.x - camera;

  // ドラゴン
  ctx.fillStyle = "#693c99";
  ctx.fillRect(x + 15, boss.y + 15, 60, 65);
  ctx.fillRect(x, boss.y + 30, 90, 40);

  // 翼
  ctx.fillStyle = "#a65baf";
  ctx.fillRect(x - 15, boss.y + 10, 30, 35);
  ctx.fillRect(x + 75, boss.y + 10, 30, 35);

  // 目
  ctx.fillStyle = "#ffdf55";
  ctx.fillRect(x + 22, boss.y + 28, 9, 8);
  ctx.fillRect(x + 59, boss.y + 28, 9, 8);

  // HPバー
  ctx.fillStyle = "#333";
  ctx.fillRect(250, 25, 300, 18);
  ctx.fillStyle = "#e83f52";
  ctx.fillRect(250, 25, 300 * boss.hp / boss.maxHp, 18);

  ctx.fillStyle = "white";
  ctx.font = "14px monospace";
  ctx.fillText("DRAGON BOSS", 340, 19);
}

function overlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function gainXP(amount) {
  player.xp += amount;

  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level++;
    player.nextXp = Math.floor(player.nextXp * 1.5);
    player.maxHp += 20;
    player.hp = player.maxHp;
    player.attack += 5;

    message.textContent =
      "LEVEL UP! 攻撃力とHPが上がった！";
  }

  updateUI();
}

function damagePlayer(amount) {
  if (player.invincible > 0 || gameOver || victory) return;

  player.hp -= amount;
  player.invincible = 60;
  updateUI();

  if (player.hp <= 0) {
    player.hp = 0;
    gameOver = true;
    message.textContent = "GAME OVER！ Rキーで再挑戦";
    updateUI();
  }
}

function attack() {
  if (player.cooldown > 0 || gameOver || victory) return;

  player.attacking = 12;
  player.cooldown = 25;

  const sword = {
    x: player.facing === 1 ? player.x + player.w : player.x - 30,
    y: player.y + 10,
    w: 30,
    h: 28
  };

  enemies.forEach(e => {
    if (!e.alive) return;

    if (overlap(sword, e)) {
      e.hp -= player.attack;

      if (e.hp <= 0) {
        e.alive = false;
        gainXP(15);
        message.textContent = "敵を倒した！ EXP +15";
      }
    }
  });

  if (boss.alive && overlap(sword, boss)) {
    boss.hp -= player.attack;

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.alive = false;
      victory = true;
      message.textContent = "🎉 BOSS CLEAR！ 世界を救った！";
      gainXP(100);
    }
  }
}

function update() {
  if (gameOver || victory) return;

  frame++;

  if (player.cooldown > 0) player.cooldown--;
  if (player.attacking > 0) player.attacking--;
  if (player.invincible > 0) player.invincible--;

  // 左右移動
  player.vx = 0;

  if (keys["ArrowLeft"] || keys["a"]) {
    player.vx = -3;
    player.facing = -1;
  }

  if (keys["ArrowRight"] || keys["d"]) {
    player.vx = 3;
    player.facing = 1;
  }

  player.x += player.vx;
  player.x = Math.max(0, Math.min(WORLD - player.w, player.x));

  // ジャンプと重力
  player.vy += 0.55;
  player.y += player.vy;
  player.grounded = false;

  platforms.forEach(p => {
    if (
      player.x + player.w > p.x &&
      player.x < p.x + p.w &&
      player.y + player.h >= p.y &&
      player.y + player.h <= p.y + 20 &&
      player.vy >= 0
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  });

  // 落下したとき
  if (player.y > H + 100) {
    damagePlayer(25);
    player.x = Math.max(0, player.x - 100);
    player.y = 200;
    player.vy = 0;
  }

  // 敵の移動
  enemies.forEach(e => {
    if (!e.alive) return;

    e.x += e.speed;

    if (e.x < e.min || e.x > e.max) {
      e.speed *= -1;
    }

    if (overlap(player, e)) {
      damagePlayer(10);
    }
  });

  // ボスの動き
  if (boss.alive) {
    if (player.x > 1900) {
      boss.x += boss.x > player.x ? -boss.speed : boss.speed;
      boss.x = Math.max(1900, Math.min(2250, boss.x));
    }

    boss.attackTimer++;

    if (
      boss.attackTimer > 100 &&
      Math.abs(player.x - boss.x) < 110
    ) {
      damagePlayer(20);
      boss.attackTimer = 0;
    }

    if (overlap(player, boss)) {
      damagePlayer(15);
    }
  }

  // カメラ追従
  camera = Math.max(
    0,
    Math.min(WORLD - W, player.x - 300)
  );

  updateUI();
}

function draw() {
  drawBackground();
  drawPlatforms();

  enemies.forEach(e => {
    if (e.alive) drawEnemy(e);
  });

  drawBoss();
  drawPlayer();

  // ゴール案内
  ctx.fillStyle = "white";
  ctx.font = "15px monospace";
  ctx.fillText("BOSS AREA →", 650 - camera, 370);
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// キーボード操作
document.addEventListener("keydown", e => {
  keys[e.key] = true;

  if (e.code === "Space") {
    e.preventDefault();

    if (player.grounded && !gameOver && !victory) {
      player.vy = -11;
      player.grounded = false;
    }
  }

  if (e.key.toLowerCase() === "j") {
    attack();
  }

  if (e.key.toLowerCase() === "r" && (gameOver || victory)) {
    location.reload();
  }
});

document.addEventListener("keyup", e => {
  keys[e.key] = false;
});

updateUI();
loop();
