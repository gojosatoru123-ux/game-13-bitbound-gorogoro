import React, { useEffect, useRef, useState } from 'react';
import { TILES, LOGO, LOGO_2, DEAD } from '../game/constants';
import { timestamp, overlap, t2p, p2t, bound } from '../game/helpers';
import MapClass from '../game/engine/Map';
import Tileset from '../game/engine/Tileset';
import Anim from '../game/engine/Anim';
import Player from '../game/engine/Player';
import { LVL } from '../game/levels';
import { GameState, Entity } from '../game/types';
import { soundManager } from '../game/engine/SoundManager';
import { ArrowLeft, ArrowRight, ArrowUp, Play } from 'lucide-react';

const GameCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  const [savedProgress, setSavedProgress] = useState<{m: number, x: number, y: number} | null>(null);
  const playerRef = useRef<Player | null>(null);
  const gameRef = useRef<GameState | null>(null);

  const requestFullscreen = () => {
    if (isTouch && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };
  
  // Game objects refs to avoid re-renders
  const objectsRef = useRef<{
    doors: Entity[];
    checkpoints: Entity[];
    ladders: Entity[];
    traps: Entity[];
    enemies: Entity[];
    bars: Entity[];
    keys: Entity[];
    arrows: Entity[];
    coins: Entity[];
    gems: Entity[];
    genies: Entity[];
    exit: Entity;
    ground: number[];
    collision: number[];
  }>({
    doors: [],
    checkpoints: [],
    ladders: [],
    traps: [],
    enemies: [],
    bars: [],
    keys: [],
    arrows: [],
    coins: [],
    gems: [],
    genies: [],
    exit: { x: 0, y: 0, w: 0, h: 0 },
    ground: [],
    collision: []
  });

  const tilesetsRef = useRef<{
    map: Tileset | null;
    logo: Tileset | null;
    logo2: Tileset | null;
    dead: Tileset | null;
  }>({
    map: null,
    logo: null,
    logo2: null,
    dead: null
  });

  const initGame = (lvlIndex: number = 0, pX: number = 60, pY: number = 104) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentLvl = LVL[lvlIndex] || LVL[0];
    const ground = currentLvl.layers[0].data || [];
    const collision = currentLvl.layers[1].data || [];
    const objects = currentLvl.layers[2].objects || [];

    objectsRef.current.ground = ground;
    objectsRef.current.collision = collision;
    objectsRef.current.doors = [];
    objectsRef.current.checkpoints = [];
    objectsRef.current.ladders = [];
    objectsRef.current.traps = [];
    objectsRef.current.enemies = [];
    objectsRef.current.bars = [];
    objectsRef.current.keys = [];
    objectsRef.current.arrows = [];
    objectsRef.current.coins = [];
    objectsRef.current.gems = [];
    objectsRef.current.genies = [];

    objects.forEach((obj: any) => {
      const entity: Entity = { ...obj };
      switch (obj.n) {
        case 'gl':
          entity.g = obj.properties?.find((p: any) => p.n === 'h')?.value;
          objectsRef.current.genies.push(entity);
          break;
        case 'exit':
          objectsRef.current.exit = entity;
          break;
        case 'd':
          entity.g = obj.properties?.find((p: any) => p.n === 'g')?.value;
          entity.pX = obj.properties?.find((p: any) => p.n === 'pX')?.value;
          entity.pY = obj.properties?.find((p: any) => p.n === 'pY')?.value;
          objectsRef.current.doors.push(entity);
          break;
        case 'cp':
          entity.y = obj.y - 8;
          entity.no = obj.t;
          const cpLvl = obj.properties?.find((p: any) => p.n === 'm')?.value;
          entity.m = cpLvl;
          const effectiveLvl = cpLvl !== undefined ? cpLvl : lvlIndex;
          entity.active = playerRef.current?.c.m === effectiveLvl && playerRef.current?.c.c === Number(entity.no);
          objectsRef.current.checkpoints.push(entity);
          break;
        case 'ld':
          entity.y = obj.y - 8;
          objectsRef.current.ladders.push(entity);
          break;
        case 't':
          entity.y = obj.y - 8;
          objectsRef.current.traps.push(entity);
          break;
        case 'e':
          entity.y = obj.y - 8;
          entity.dx = 0; entity.dy = 0; entity.ddx = 0; entity.ddy = 0;
          entity.mdx = obj.properties?.find((p: any) => p.n === 'm')?.value || 10;
          entity.mdy = 0;
          entity.l = obj.properties?.find((p: any) => p.n === 'l')?.value === 1;
          entity.r = obj.properties?.find((p: any) => p.n === 'r')?.value === 1;
          entity.enemy = true;
          entity.f = (entity.mdx || 10) / (1 / 20);
          entity.a = (entity.mdx || 10) / (1 / 10);
          objectsRef.current.enemies.push(entity);
          break;
        case 'b':
          entity.y = obj.y - 8;
          entity.k = obj.properties?.find((p: any) => p.n === 'k')?.value;
          entity.cX = obj.properties?.find((p: any) => p.n === 'cX')?.value;
          entity.cY = obj.properties?.find((p: any) => p.n === 'cY')?.value;
          objectsRef.current.bars.push(entity);
          break;
        case 'k':
          entity.y = obj.y - 8;
          entity.k = obj.properties?.find((p: any) => p.n === 'k')?.value;
          if (!playerRef.current?.k.includes(entity.k!)) objectsRef.current.keys.push(entity);
          break;
        case 'g':
          entity.y = obj.y - 8;
          entity.h = obj.properties?.find((p: any) => p.n === 'h')?.value;
          if (!playerRef.current?.g.includes(entity.h!)) objectsRef.current.gems.push(entity);
          break;
        case 'a':
          entity.y = obj.y - 8;
          entity.l = obj.properties?.find((p: any) => p.n === 'l')?.value === 1;
          entity.r = obj.properties?.find((p: any) => p.n === 'r')?.value === 1;
          entity.sX = obj.properties?.find((p: any) => p.n === 'sX')?.value;
          entity.sY = obj.properties?.find((p: any) => p.n === 'sY')?.value;
          objectsRef.current.arrows.push(entity);
          break;
        case 'c':
          entity.y = obj.y - 8;
          entity.c = obj.properties?.find((p: any) => p.n === 'c')?.value;
          if (!playerRef.current?.cs.includes(entity.c!)) objectsRef.current.coins.push(entity);
          break;
      }
    });

    if (!tilesetsRef.current.map) {
      tilesetsRef.current.map = new Tileset(TILES, 8, 8, 18, ctx);
      tilesetsRef.current.logo = new Tileset(LOGO, 8, 8, 18, ctx);
      tilesetsRef.current.logo2 = new Tileset(LOGO_2, 8, 8, 18, ctx);
      tilesetsRef.current.dead = new Tileset(DEAD, 8, 8, 18, ctx);
    }

    if (!playerRef.current) {
      const anims = {
        idle: new Anim(tilesetsRef.current.map!, ['0,4', '0,4', '0,4', '0,4', '1,4', '6,4', '6,4', '6,4', '6,4', '7,4'], 300),
        left: new Anim(tilesetsRef.current.map!, ['5,4', '4,4', '5,4', '4,4'], 100),
        right: new Anim(tilesetsRef.current.map!, ['2,4', '3,4', '2,4', '3,4'], 100),
        dead: new Anim(tilesetsRef.current.map!, ['10,4'], 50),
        climb: new Anim(tilesetsRef.current.map!, ['8,4', '9,4'], 200)
      };
      playerRef.current = new Player(anims, 'idle', pX, pY, lvlIndex);
    } else {
      playerRef.current.x = pX;
      playerRef.current.y = pY;
      playerRef.current.dx = 0;
      playerRef.current.dy = 0;
      playerRef.current.ddx = 0;
      playerRef.current.ddy = 0;
      playerRef.current.jm = false;
      playerRef.current.fal = false;
      playerRef.current.djd = false;
      
      // If we are entering a new level (not just respawning at a checkpoint), update the default checkpoint
      if (playerRef.current.c.m !== lvlIndex) {
        playerRef.current.c.m = lvlIndex;
        playerRef.current.c.x = pX;
        playerRef.current.c.y = pY;
        playerRef.current.c.c = 0; // Reset checkpoint index for new level
        localStorage.setItem('bitbound_progress', JSON.stringify({ m: lvlIndex, x: pX, y: pY }));
      }
      if (playerRef.current.cS === 'dead') {
        playerRef.current.cS = 'idle';
      }
    }

    const newMap = new MapClass(ground, tilesetsRef.current.map!);
    const newState: GameState = {
      lvl: lvlIndex,
      currentMap: newMap,
      backgroundColor: '#000',
      fps: 0,
      lastfps: 0,
      fpsTimer: timestamp(),
      state: (gameRef.current?.state === 'play' || gameRef.current?.state === 'dead') ? 'play' : 'menu',
      shake: 0,
      particles: [],
      message: null
    };
    gameRef.current = newState;
    setGameState(newState);
    soundManager.startMusic(lvlIndex);
  };

  useEffect(() => {
    const saved = localStorage.getItem('bitbound_progress');
    if (saved) {
      try {
        setSavedProgress(JSON.parse(saved));
      } catch (e) {}
    }
    initGame();
    setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!playerRef.current) return;
      switch (e.keyCode) {
        case 37: playerRef.current.l = true; break;
        case 39: playerRef.current.r = true; break;
        case 38: playerRef.current.j = true; break;
        case 32: 
          playerRef.current.st = true;
          soundManager.resume();
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!playerRef.current) return;
      switch (e.keyCode) {
        case 37: playerRef.current.l = false; break;
        case 39: playerRef.current.r = false; break;
        case 38: 
          playerRef.current.j = false;
          playerRef.current.jm = false;
          break;
        case 32: playerRef.current.st = false; break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let requestRef: number;
    let dt = 0;
    let last = timestamp();
    const step = 1 / 100;

    const frame = () => {
      const now = timestamp();
      dt = dt + Math.min(1, (now - last) / 1000);
      while (dt > step) {
        dt = dt - step;
        update(step);
      }
      render();
      last = now;
      requestRef = requestAnimationFrame(frame);
    };

    const update = (mod: number) => {
      const game = gameRef.current;
      const player = playerRef.current;
      if (!game || !player) return;

      if (game.state === 'play') {
        updateEntity(player, mod);
        if (checkDoors()) return;
        updateCheckpoints();
        checkLadders();
        checkTraps();
        checkBars();
        checkKeys();
        checkCoins();
        checkGems();
        checkGenies();
        updateEnemies(mod);
        updateArrows();
        checkExit();
        updateParticles();
      } else if (game.state === 'dead') {
        updateParticles();
        // Only allow respawn after a short delay to prevent accidental instant respawn
        if (player.st && (timestamp() - (game.respawnTimer || 0) > 800)) {
          initGame(player.c.m, player.c.x, player.c.y);
        }
      } else if (game.state === 'menu') {
        if (player.st) {
          requestFullscreen();
          const saved = localStorage.getItem('bitbound_progress');
          if (saved) {
            try {
              const prog = JSON.parse(saved);
              initGame(prog.m, prog.x, prog.y);
            } catch (e) {
              initGame(0, 60, 104);
            }
          } else {
            initGame(0, 60, 104);
          }
          if (gameRef.current) {
            gameRef.current.state = 'play';
            setGameState({ ...gameRef.current });
          }
          soundManager.resume();
        }
      }

      if (timestamp() - game.fpsTimer > 1000) {
        game.lastfps = game.fps;
        game.fps = 0;
        game.fpsTimer = timestamp();
      }
      game.fps++;
    };

    const createParticles = (x: number, y: number, color: string, count: number = 5) => {
      if (!gameRef.current) return;
      for (let i = 0; i < count; i++) {
        gameRef.current.particles.push({
          x,
          y,
          dx: (Math.random() - 0.5) * 2,
          dy: (Math.random() - 0.5) * 2 - 1,
          life: 20 + Math.random() * 20,
          color,
          size: 1 + Math.random() * 1
        });
      }
    };

    const updateParticles = () => {
      if (!gameRef.current) return;
      gameRef.current.particles = gameRef.current.particles.filter(p => {
        p.x += p.dx;
        p.y += p.dy;
        p.dy += 0.05;
        p.life--;
        return p.life > 0;
      });
    };

    const checkGenies = () => {
      const player = playerRef.current;
      if (!player) return;
      objectsRef.current.genies = objectsRef.current.genies.filter(genie => {
        if (overlap(player.x, player.y, 8, 8, genie.x, genie.y, 8, 8)) {
          player.s += 50;
          createParticles(genie.x + 4, genie.y + 4, '#00FFFF', 10);
          soundManager.playGenie();
          if (gameRef.current) {
            const hints = [
              "AI HINT: SEEK THE HIDDEN KEY!",
              "AI HINT: WATCH OUT FOR TRAPS!",
              "AI HINT: GEMS ARE THE GOAL!",
              "AI HINT: CLIMB TO NEW HEIGHTS!"
            ];
            gameRef.current.message = hints[(genie.g || 1) % hints.length];
            setTimeout(() => {
              if (gameRef.current) gameRef.current.message = null;
            }, 3000);
          }
          return false;
        }
        return true;
      });
    };

    const updateEntity = (entity: any, mod: number) => {
      if (!entity.enemy) entity.cS = 'idle';

      const wasleft = (entity.dx || 0) < 0;
      const wasright = (entity.dx || 0) > 0;
      const falling = entity.fal;
      const friction = (entity.f || 0) * (falling ? 0.5 : 1);
      const accel = (entity.a || 0) * (falling ? 0.5 : 1);

      entity.ddx = 0;
      entity.ddy = 470.4;

      if (entity.l) {
        if (!entity.enemy) entity.cS = 'left';
        entity.ddx = entity.ddx - accel;
      } else if (wasleft) {
        entity.ddx = entity.ddx + friction;
      }

      if (entity.r) {
        if (!entity.enemy) entity.cS = 'right';
        entity.ddx = entity.ddx + accel;
      } else if (wasright) {
        entity.ddx = entity.ddx - friction;
      }

      if (entity.cli) {
        if (!entity.enemy) entity.cS = 'climb';
        entity.djd = false;
        if (entity.j) {
          entity.ddy = entity.ddy - (entity.i || 0);
          entity.jm = false;
          entity.mdy = 30;
        }
      } else {
        entity.mdy = 8 * 20;
        if (entity.j && !entity.jm) {
          if (!falling) {
            entity.ddy = entity.ddy - (entity.i || 0);
            entity.jm = true;
            entity.djd = false;
            if (!entity.enemy) soundManager.playJump();
          } else if (!entity.djd) {
            entity.dy = -(entity.i || 0) / 100;
            entity.jm = true;
            entity.djd = true;
            if (!entity.enemy) soundManager.playJump();
          }
        }
      }

      entity.x = (entity.x || 0) + mod * (entity.dx || 0);
      entity.y = (entity.y || 0) + mod * (entity.dy || 0);
      entity.dx = bound((entity.dx || 0) + mod * entity.ddx, -(entity.mdx || 0), (entity.mdx || 0));
      entity.dy = bound((entity.dy || 0) + mod * entity.ddy, -(entity.mdy || 0), (entity.mdy || 0));

      if ((wasleft && entity.dx > 0) || (wasright && entity.dx < 0)) {
        entity.dx = 0;
      }

      const tx = p2t(entity.x);
      const ty = p2t(entity.y);
      const nx = entity.x % 8;
      const ny = entity.y % 8;

      const cell = cellAvailable(entity.x, entity.y);
      const cellright = cellAvailable(entity.x + 8, entity.y);
      const celldown = cellAvailable(entity.x, entity.y + 8);
      const celldiag = cellAvailable(entity.x + 8, entity.y + 8);

      if (entity.dy > 0) {
        if ((celldown && !cell) || (celldiag && !cellright && nx)) {
          entity.y = t2p(ty);
          entity.dy = 0;
          entity.fal = false;
          entity.jm = false;
          entity.djd = false;
        }
      } else if (entity.dy < 0) {
        if ((cell && !celldown) || (cellright && !celldiag && nx)) {
          entity.y = t2p(ty + 1);
          entity.dy = 0;
        }
      }

      if (entity.dx > 0) {
        if ((cellright && !cell) || (celldiag && !celldown && ny)) {
          entity.x = t2p(tx);
          entity.dx = 0;
        }
      } else if (entity.dx < 0) {
        if ((cell && !cellright) || (celldown && !celldiag && ny)) {
          entity.x = t2p(tx + 1);
          entity.dx = 0;
        }
      }

      if (entity.enemy) {
        if (entity.l && (cell || !celldown)) {
          entity.l = false;
          entity.r = true;
        } else if (entity.r && (cellright || !celldiag)) {
          entity.r = false;
          entity.l = true;
        }
      }

      entity.fal = !(celldown || (nx && celldiag));
      
      // Void check: kill player if they fall too far out of bounds
      if (!entity.enemy && (entity.y > 140 || entity.x < -20 || entity.x > 148)) {
        killPlayer();
      }

      if (!entity.enemy) updateAnimation(entity.sA[entity.cS]);
    };

    const cellAvailable = (x: number, y: number) => {
      const px = Math.floor(x);
      const py = Math.floor(y);
      if (px < 0 || px >= 128 || py < 0 || py >= 128) return false;
      return objectsRef.current.collision[p2t(x) + p2t(y) * 16] > 0;
    };

    const updateAnimation = (anim: Anim) => {
      if (timestamp() - anim.fT > anim.fD) {
        if (anim.cF < anim.f.length - 1) {
          anim.cF++;
        } else {
          anim.cF = 0;
        }
        anim.fT = timestamp();
      }
    };

    const checkDoors = () => {
      const player = playerRef.current;
      if (!player) return false;
      for (const door of objectsRef.current.doors) {
        // Use a smaller bounding box (center 2x2) for the player to prevent immediate re-triggering
        // when spawning at the edge of a new level.
        if (overlap(player.x + 3, player.y + 3, 2, 2, door.x, door.y, door.w, door.h)) {
          soundManager.playDoor();
          initGame(door.g, door.pX, door.pY);
          return true;
        }
      }
      return false;
    };

    const updateCheckpoints = () => {
      const player = playerRef.current;
      if (!player) return;
      for (const cp of objectsRef.current.checkpoints) {
        if (overlap(player.x, player.y, 8, 8, cp.x, cp.y, cp.w, cp.h)) {
          if (!cp.active) {
            // Deactivate other checkpoints in this level
            objectsRef.current.checkpoints.forEach(c => c.active = false);
            cp.active = true;
            soundManager.playCheckpoint();
            player.c.m = cp.m !== undefined ? cp.m : gameRef.current?.lvl || 0;
            player.c.c = Number(cp.no);
            player.c.x = cp.x;
            player.c.y = cp.y;
            player.c.n = 1;
            try {
              localStorage.setItem('bitbound_progress', JSON.stringify({ m: player.c.m, x: player.c.x, y: player.c.y }));
            } catch (e) {}
          }
        }
      }
    };

    const checkLadders = () => {
      const player = playerRef.current;
      if (!player) return;
      let onLadder = false;
      for (const ladder of objectsRef.current.ladders) {
        if (overlap(player.x, player.y, 8, 8, ladder.x, ladder.y, ladder.w, ladder.h)) {
          onLadder = true;
          break;
        }
      }
      player.cli = onLadder;
    };

    const checkTraps = () => {
      const player = playerRef.current;
      if (!player) return;
      for (const trap of objectsRef.current.traps) {
        if (overlap(player.x, player.y, 8, 8, trap.x, trap.y, trap.w, trap.h)) {
          killPlayer();
          break;
        }
      }
    };

    const checkBars = () => {
      const player = playerRef.current;
      if (!player) return;
      for (const bar of objectsRef.current.bars) {
        if (player.k.includes(bar.k!)) {
          objectsRef.current.collision[bar.cX! + bar.cY! * 16] = 0;
        }
      }
    };

    const checkKeys = () => {
      const player = playerRef.current;
      if (!player) return;
      for (let i = objectsRef.current.keys.length - 1; i >= 0; i--) {
        const key = objectsRef.current.keys[i];
        if (overlap(player.x, player.y, 8, 8, key.x, key.y, key.w, key.h)) {
          if (!player.k.includes(key.k!)) {
            player.k.push(key.k!);
            soundManager.playKey();
            objectsRef.current.keys.splice(i, 1);
          }
        }
      }
    };

    const checkCoins = () => {
      const player = playerRef.current;
      if (!player) return;
      for (let i = objectsRef.current.coins.length - 1; i >= 0; i--) {
        const coin = objectsRef.current.coins[i];
        if (overlap(player.x, player.y, 8, 8, coin.x, coin.y, coin.w, coin.h)) {
          if (!player.cs.includes(coin.c!)) {
            player.cs.push(coin.c!);
            player.s += 2;
            createParticles(coin.x + 4, coin.y + 4, '#FFD700');
            soundManager.playCoin();
            objectsRef.current.coins.splice(i, 1);
          }
        }
      }
    };

    const checkGems = () => {
      const player = playerRef.current;
      if (!player) return;
      for (let i = objectsRef.current.gems.length - 1; i >= 0; i--) {
        const gem = objectsRef.current.gems[i];
        if (overlap(player.x, player.y, 8, 8, gem.x, gem.y, gem.w, gem.h)) {
          if (!player.g.includes(gem.h!)) {
            player.g.push(gem.h!);
            createParticles(gem.x + 4, gem.y + 4, '#FF00FF', 8);
            soundManager.playGem();
            objectsRef.current.gems.splice(i, 1);
          }
        }
      }
      if (player.g.length === 4) player.win = true;
    };

    const updateEnemies = (mod: number) => {
      const player = playerRef.current;
      if (!player) return;
      for (const enemy of objectsRef.current.enemies) {
        if (overlap(player.x, player.y, 8, 8, enemy.x, enemy.y, enemy.w, enemy.h)) {
          killPlayer();
          return;
        }
        updateEntity(enemy, mod);
      }
    };

    const updateArrows = () => {
      const player = playerRef.current;
      const game = gameRef.current;
      if (!player || !game) return;
      for (const arrow of objectsRef.current.arrows) {
        if (overlap(player.x, player.y, 8, 8, arrow.x, arrow.y, arrow.w, arrow.h)) {
          killPlayer();
          break;
        } else {
          arrow.x = game.fps % 100 ? (arrow.l ? arrow.x! - 0.6 : arrow.x! + 0.6) : arrow.x!;
          if (arrow.x < 0 || arrow.x > 128) arrow.x = arrow.sX;
        }
      }
    };

    const checkExit = () => {
      const player = playerRef.current;
      const game = gameRef.current;
      if (!player || !game) return;
      if (player.win && game.lvl === 0) {
        const exit = objectsRef.current.exit;
        if (overlap(player.x, player.y, 8, 8, exit.x, exit.y, exit.w, exit.h)) {
          game.state = 'win';
          soundManager.playWin();
          setGameState({ ...game });
        }
      }
    };

    const killPlayer = () => {
      const player = playerRef.current;
      const game = gameRef.current;
      if (!player || !game || game.state === 'dead') return;
      
      player.d += 1;
      game.shake = 8;
      createParticles(player.x + 4, player.y + 4, '#FF0000', 15);
      soundManager.playDeath();
      
      player.cS = 'dead';
      game.state = 'dead';
      player.dx = 0;
      player.dy = 0;
      player.ddx = 0;
      player.ddy = 0;
      game.respawnTimer = timestamp();
      
      setGameState({ ...game });
    };

    const render = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const game = gameRef.current;
      if (!ctx || !game) return;

      ctx.fillStyle = game.backgroundColor;
      ctx.fillRect(0, 0, 128, 128);

      ctx.save();
      if (game.shake && game.shake > 0) {
        ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
        game.shake *= 0.8;
        if (game.shake < 0.1) game.shake = 0;
      }

      drawMap(ctx);
      drawCheckpoints(ctx);
      drawLadders(ctx);
      drawTraps(ctx);
      drawEnemies(ctx);
      drawBars(ctx);
      drawKeys(ctx);
      drawArrows(ctx);
      drawCoins(ctx);
      drawGems(ctx);
      drawPlayer(ctx);

      // Draw particles
      game.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });

      ctx.restore();

      if (game.state === 'menu') drawLogo(ctx);
      if (game.state === 'dead') drawGameOver(ctx);
      if (game.state === 'win') drawWin(ctx);
      if (game.message) drawMessage(ctx, game.message);
    };

    const drawMessage = (ctx: CanvasRenderingContext2D, msg: string) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 110, 128, 18);
      ctx.fillStyle = '#00FFFF';
      ctx.font = '6px "Press Start 2P"';
      ctx.textAlign = 'center';
      ctx.fillText(msg, 64, 122);
    };

    const drawElement = (ctx: CanvasRenderingContext2D, aX: number, aY: number, pX: number, pY: number) => {
      if (!tilesetsRef.current.map) return;
      ctx.drawImage(tilesetsRef.current.map.i, aX * 8, aY * 8, 8, 8, pX, pY, 8, 8);
    };

    const drawMap = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      const game = gameRef.current;
      if (!player || !game) return;
      objectsRef.current.ground.forEach((tileId, i) => {
        let assetX = (tileId - 1) % 22;
        let assetY = Math.floor(tileId / 22);
        if (assetX === 8 && assetY === 1) assetX = game.fps >= 51 ? 7 : assetX;
        else if (assetX === 10 && assetY === 1) assetX = game.fps >= 51 ? 9 : assetX;
        if (player.win && assetX <= 15 && assetX >= 12 && assetY <= 3) assetX += 6;
        drawElement(ctx, assetX, assetY, (i % 16) * 8, Math.floor(i / 16) * 8);
      });

      if (game.lvl === 0 && player.g.length && !player.win) {
        player.g.forEach(gemId => {
          let aX = 0, pX = 0, pY = 0;
          switch (gemId) {
            case 1: aX = 20; pX = 56; pY = 104; break;
            case 2: aX = 19; pX = 64; pY = 96; break;
            case 3: aX = 21; pX = 64; pY = 104; break;
            case 4: aX = 18; pX = 56; pY = 96; break;
          }
          drawElement(ctx, aX, 4, pX, pY);
        });
      }
    };

    const drawCheckpoints = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game) return;
      objectsRef.current.checkpoints.forEach(cp => {
        let assetX = (cp.g! - 1) % 22;
        if (cp.active) assetX = game.fps >= 51 ? 9 : 10;
        drawElement(ctx, assetX, Math.floor(cp.g! / 22), cp.x, cp.y);
      });
    };

    const drawLadders = (ctx: CanvasRenderingContext2D) => {
      objectsRef.current.ladders.forEach(ld => {
        drawElement(ctx, (ld.g! - 1) % 22, Math.floor(ld.g! / 22), ld.x, ld.y);
      });
    };

    const drawTraps = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game) return;
      objectsRef.current.traps.forEach(trap => {
        let assetX = (trap.g! - 1) % 22;
        if (assetX === 11) assetX = game.fps >= 51 ? 10 : assetX;
        drawElement(ctx, assetX, Math.floor(trap.g! / 22), trap.x, trap.y);
      });
    };

    const drawEnemies = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game) return;
      objectsRef.current.enemies.forEach(enemy => {
        let assetY = Math.floor(enemy.g! / 22);
        if (enemy.l) assetY += 1;
        drawElement(ctx, game.fps >= 51 ? 16 : 17, assetY, enemy.x, enemy.y);
      });
    };

    const drawBars = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      if (!player) return;
      objectsRef.current.bars.forEach(bar => {
        drawElement(ctx, player.k.includes(bar.k!) ? 1 : (bar.g! - 1) % 22, Math.floor(bar.g! / 22), bar.x, bar.y);
      });
    };

    const drawKeys = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      if (!player) return;
      objectsRef.current.keys.forEach(key => {
        if (!player.k.includes(key.k!)) drawElement(ctx, (key.g! - 1) % 22, Math.floor(key.g! / 22), key.x, key.y);
      });
    };

    const drawArrows = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game) return;
      objectsRef.current.arrows.forEach(arrow => {
        drawElement(ctx, arrow.l ? (game.fps >= 51 ? 15 : 14) : (game.fps >= 51 ? 16 : 17), Math.floor(arrow.g! / 22), arrow.x!, arrow.y);
      });
    };

    const drawCoins = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      const game = gameRef.current;
      if (!player || !game) return;
      objectsRef.current.coins.forEach(coin => {
        if (!player.cs.includes(coin.c!)) drawElement(ctx, game.fps >= 51 ? 3 : 2, Math.floor(coin.g! / 22), coin.x, coin.y);
      });
    };

    const drawGems = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      if (!player) return;
      objectsRef.current.gems.forEach(gem => {
        if (!player.g.includes(gem.h!)) drawElement(ctx, (gem.g! - 1) % 22, Math.floor(gem.g! / 23), gem.x, gem.y);
      });
    };

    const drawPlayer = (ctx: CanvasRenderingContext2D) => {
      const player = playerRef.current;
      if (!player || !tilesetsRef.current.logo2) return;
      const anim = player.sA[player.cS];
      const frame = anim.f[anim.cF].split(',');
      ctx.drawImage(anim.t.i, Number(frame[0]) * 8, Number(frame[1]) * 8, 8, 8, player.x, player.y, 8, 8);
      if (player.c.n > 0) {
        ctx.drawImage(tilesetsRef.current.logo2.i, 0, 8, 32, 8, player.x - 12, player.y - 12, 32, 8);
        player.c.n++;
        if (player.c.n > 80) player.c.n = 0;
      }
    };

    const drawLogo = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game || !tilesetsRef.current.logo || !tilesetsRef.current.logo2) return;
      if (game.fps >= 51) ctx.drawImage(tilesetsRef.current.logo2.i, 0, 0, 160, 8, 128 - 22.8 * 4.55, 85, 80, 8);
      ctx.drawImage(tilesetsRef.current.logo.i, 0, 0, 32, 24, 128 - 24.5 * 4.55, 10, 32 * 3, 24 * 3);
    };

    const drawGameOver = (ctx: CanvasRenderingContext2D) => {
      const game = gameRef.current;
      if (!game || !tilesetsRef.current.dead || !tilesetsRef.current.logo2) return;
      if (game.fps >= 51) ctx.drawImage(tilesetsRef.current.logo2.i, 0, 16, 160, 8, 128 - 22.8 * 4.55, 85, 80, 8);
      ctx.drawImage(tilesetsRef.current.dead.i, 0, 0, 32, 8, 128 - 24.5 * 4.55, 36, 32 * 3, 8 * 3);
    };

    const drawWin = (ctx: CanvasRenderingContext2D) => {
      if (!tilesetsRef.current.logo2) return;
      ctx.drawImage(tilesetsRef.current.logo2.i, 0, 24, 160, 8, 128 - 25.8 * 4.55, 60, 120, 8);
      ctx.drawImage(tilesetsRef.current.logo2.i, 0, 32, 160, 8, 128 - 23.8 * 4.55, 80, 120, 8);
    };

    requestRef = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(requestRef);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full bg-[#0f0f11] overflow-hidden p-4">
      <div className="relative w-full max-w-[512px] aspect-square">
        <canvas
          ref={canvasRef}
          width={128}
          height={128}
          className="w-full h-full image-pixelated border-4 border-[#1a1a1e] rounded-lg shadow-2xl"
          style={{ imageRendering: 'pixelated' }}
        />
        {gameState?.state === 'menu' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-auto bg-black/80 z-50">
            <div className="text-white text-4xl font-mono mb-10 text-center animate-pulse drop-shadow-[0_4px_0_rgba(255,255,255,0.2)]">BITBOUND</div>
            <div className="flex flex-col gap-6">
              {savedProgress && savedProgress.m > 0 && (
                <button 
                  className="px-8 py-3 bg-[#4CAF50] text-white font-mono text-sm uppercase tracking-widest border-[4px] border-b-[8px] border-[#2E7D32] active:border-b-[4px] active:translate-y-[4px] hover:bg-[#43A047] transition-all"
                  onClick={() => {
                    requestFullscreen();
                    initGame(savedProgress.m, savedProgress.x, savedProgress.y);
                    if (gameRef.current) {
                      gameRef.current.state = 'play';
                      setGameState({ ...gameRef.current });
                    }
                    soundManager.resume();
                  }}
                >
                  CONTINUE (LVL {savedProgress.m})
                </button>
              )}
              <button 
                className="px-8 py-3 bg-[#2196F3] text-white font-mono text-sm uppercase tracking-widest border-[4px] border-b-[8px] border-[#1565C0] active:border-b-[4px] active:translate-y-[4px] hover:bg-[#1E88E5] transition-all"
                onClick={() => {
                  requestFullscreen();
                  initGame(0, 60, 104);
                  if (gameRef.current) {
                    gameRef.current.state = 'play';
                    setGameState({ ...gameRef.current });
                  }
                  soundManager.resume();
                }}
              >
                NEW GAME
              </button>
            </div>
            {isTouch && <div className="text-gray-400 text-[10px] font-mono mt-12 tracking-widest">TAP A BUTTON TO START</div>}
            {!isTouch && <div className="text-gray-400 text-xs font-mono mt-12 tracking-widest">PRESS SPACE TO CONTINUE</div>}
          </div>
        )}

        {/* Mobile Controls */}
        {isTouch && (
          <div className="absolute inset-x-0 bottom-[-140px] md:bottom-[-160px] pointer-events-none flex flex-col justify-end">
            <div className="flex justify-between items-end w-full pointer-events-auto px-2">
              {/* Left/Right D-Pad */}
              <div className="flex gap-3">
                <button
                  className="w-14 h-14 md:w-16 md:h-16 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center active:bg-white/30 transition-colors border border-white/20 touch-none"
                  onPointerDown={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.l = true; }}
                  onPointerUp={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.l = false; }}
                  onPointerLeave={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.l = false; }}
                >
                  <ArrowLeft className="text-white w-7 h-7" />
                </button>
                <button
                  className="w-14 h-14 md:w-16 md:h-16 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center active:bg-white/30 transition-colors border border-white/20 touch-none"
                  onPointerDown={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.r = true; }}
                  onPointerUp={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.r = false; }}
                  onPointerLeave={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.r = false; }}
                >
                  <ArrowRight className="text-white w-7 h-7" />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 items-end">
                <button
                  className="w-14 h-14 md:w-16 md:h-16 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center active:bg-white/30 transition-colors border border-white/20 touch-none"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (playerRef.current) {
                      playerRef.current.st = true;
                      soundManager.resume();
                    }
                  }}
                  onPointerUp={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.st = false; }}
                  onPointerLeave={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.st = false; }}
                >
                  <Play className="text-white w-7 h-7" />
                </button>
                <button
                  className="w-18 h-18 md:w-20 md:h-20 bg-blue-500/30 backdrop-blur-md rounded-full flex items-center justify-center active:bg-blue-500/50 transition-colors border border-blue-500/40 touch-none"
                  onPointerDown={(e) => { e.preventDefault(); if (playerRef.current) playerRef.current.j = true; }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    if (playerRef.current) {
                      playerRef.current.j = false;
                      playerRef.current.jm = false;
                    }
                  }}
                  onPointerLeave={(e) => {
                    e.preventDefault();
                    if (playerRef.current) {
                      playerRef.current.j = false;
                      playerRef.current.jm = false;
                    }
                  }}
                >
                  <ArrowUp className="text-white w-9 h-9" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className={`mt-4 md:mt-8 text-gray-500 font-mono text-xs flex flex-col items-center gap-2 ${isTouch ? 'pt-32' : ''}`}>
        <div className="flex gap-4">
          <span>LVL: {gameState?.lvl}</span>
          <span>DEATHS: {playerRef.current?.d || 0}</span>
          <span>GEMS: {playerRef.current?.g.length || 0}/4</span>
        </div>
        {!isTouch && (
          <div className="flex gap-8 opacity-50">
            <span className="flex items-center gap-2"><kbd className="bg-[#1a1a1e] px-2 py-1 rounded border border-gray-700">ARROWS</kbd> MOVE</span>
            <span className="flex items-center gap-2"><kbd className="bg-[#1a1a1e] px-2 py-1 rounded border border-gray-700">SPACE</kbd> JUMP / START</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameCanvas;
