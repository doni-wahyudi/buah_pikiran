import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  DOLL_COUNT,
  INITIAL_COINS,
  COIN_QUESTS,
  WORLD_BOUNDS,
  isInsideChuteZone
} from '../utils/clawQuests';
import { renderClawMachine3D } from '../utils/claw3DRenderer';

const START_X = WORLD_BOUNDS.chuteX;
const START_Z = WORLD_BOUNDS.chuteZ;
const REST_Y = 1.24;
const TURN_SECONDS = 30;

const NUDGE_STEP = 0.068; // Crisp micro-step on quick tap or single arrow press
const MAX_MOVE_SPEED = 1.24; // Controlled 3D gantry cruise speed (world units / sec)
const MOVE_ACCEL = 11.0; // Snappy acceleration
const BRAKE_DECEL = 16.5; // Firm mechanical rail brake so trolley stops cleanly without sliding too far
const MAX_CABLE_RAD = (38 * Math.PI) / 180;
const MAX_HEAD_RAD = (26 * Math.PI) / 180;
const DEFAULT_PITCH = 0.19;
const MIN_PITCH = 0.05;
const MAX_PITCH = 0.56;
const MAX_YAW = 1.32; // +/- 76deg smooth drag-orbit around the 3D cabinet
const SIDE_VIEW_YAW = 0.54; // ~31deg 3D camera peek to inspect Z depth alignment
const SIDE_VIEW_PITCH = 0.24;

function PrizeBadgeArt({ id, size = 46 }) {
  const uid = `bp-badge-${id}`;
  if (id === 'knight') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-body`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFD0D9" />
            <stop offset="45%" stopColor="#FF758F" />
            <stop offset="100%" stopColor="#C93351" />
          </radialGradient>
          <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={`${uid}-leaf`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D9F99D" />
            <stop offset="100%" stopColor="#65A30D" />
          </linearGradient>
        </defs>
        <path d="M96 8 L106 13 L91 50 L81 45 Z" fill={`url(#${uid}-metal)`} stroke="#5C2A1A" strokeWidth="2" />
        <rect x="75" y="42" width="22" height="6" rx="3" fill="#FFC700" stroke="#5C2A1A" strokeWidth="1.6" transform="rotate(24 75 42)" />
        <path d="M58 27 C55 13, 39 14, 43 27 Z" fill="#84CC16" stroke="#5C2A1A" strokeWidth="1.6" />
        <path d="M58 27 C64 12, 80 14, 75 27 Z" fill={`url(#${uid}-leaf)`} stroke="#5C2A1A" strokeWidth="1.6" />
        <path
          d="M60 28 C33 24 17 44 19 70 C21 96 44 110 60 103 C76 110 99 96 101 70 C103 44 87 24 60 28 Z"
          fill={`url(#${uid}-body)`}
          stroke="#5C2A1A"
          strokeWidth="2.4"
        />
        <ellipse cx="42" cy="46" rx="11" ry="6" fill="rgba(255,255,255,0.42)" transform="rotate(-28 42 46)" />
        <ellipse cx="48" cy="61" rx="7" ry="9" fill="#FFFFFF" />
        <ellipse cx="72" cy="61" rx="7" ry="9" fill="#FFFFFF" />
        <circle cx="49" cy="62" r="4.5" fill="#4A2511" />
        <circle cx="73" cy="62" r="4.5" fill="#4A2511" />
        <circle cx="50.8" cy="59.5" r="1.8" fill="#FFFFFF" />
        <circle cx="74.8" cy="59.5" r="1.8" fill="#FFFFFF" />
        <ellipse cx="35" cy="71" rx="6" ry="3.5" fill="rgba(255,59,92,0.42)" />
        <ellipse cx="85" cy="71" rx="6" ry="3.5" fill="rgba(255,59,92,0.42)" />
        <path d="M53 73 Q60 81 67 73 Z" fill="#991B1B" />
        <path d="M26 84 Q60 95 94 82" stroke="#5C2A1A" strokeWidth="6" strokeLinecap="round" />
        <rect x="52" y="81" width="16" height="12" rx="3" fill="#FFC700" stroke="#5C2A1A" strokeWidth="1.8" />
        <path d="M18 70 L48 70 C49 94 39 111 33 118 C27 111 17 94 18 70 Z" fill={`url(#${uid}-metal)`} stroke="#5C2A1A" strokeWidth="2.2" />
        <path d="M33 74 L33 112" stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'researcher') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-body`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFD0D9" />
            <stop offset="45%" stopColor="#FF758F" />
            <stop offset="100%" stopColor="#C93351" />
          </radialGradient>
          <linearGradient id={`${uid}-lens`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
        </defs>
        <path d="M60 26 C57 13, 42 14, 46 26 Z" fill="#84CC16" stroke="#5C2A1A" strokeWidth="1.6" />
        <path d="M60 26 C64 13, 79 14, 75 26 Z" fill="#A3E635" stroke="#5C2A1A" strokeWidth="1.6" />
        <path
          d="M60 28 C33 24 17 44 19 70 C21 96 44 110 60 103 C76 110 99 96 101 70 C103 44 87 24 60 28 Z"
          fill={`url(#${uid}-body)`}
          stroke="#5C2A1A"
          strokeWidth="2.4"
        />
        <ellipse cx="42" cy="45" rx="11" ry="6" fill="rgba(255,255,255,0.38)" transform="rotate(-28 42 45)" />
        <circle cx="46" cy="56" r="12" fill={`url(#${uid}-lens)`} stroke="#B45309" strokeWidth="3" />
        <circle cx="74" cy="56" r="12" fill={`url(#${uid}-lens)`} stroke="#B45309" strokeWidth="3" />
        <line x1="58" y1="56" x2="62" y2="56" stroke="#B45309" strokeWidth="3" />
        <circle cx="46" cy="56" r="4" fill="#4A2511" />
        <circle cx="74" cy="56" r="4" fill="#4A2511" />
        <circle cx="43" cy="52" r="2.2" fill="rgba(255,255,255,0.85)" />
        <circle cx="71" cy="52" r="2.2" fill="rgba(255,255,255,0.85)" />
        <path d="M53 74 Q60 80 67 74" stroke="#5C2A1A" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="65" y="76" width="32" height="24" rx="5" fill="#92400E" stroke="#5C2A1A" strokeWidth="2.2" />
        <rect x="76" y="84" width="10" height="6" rx="2" fill="#FFC700" stroke="#5C2A1A" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === 'orange') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-citrus`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFD8B8" />
            <stop offset="42%" stopColor="#FF7A45" />
            <stop offset="100%" stopColor="#C2410C" />
          </radialGradient>
        </defs>
        <path d="M60 28 C64 13, 82 14, 77 29 C70 29, 64 28, 60 28 Z" fill="#84CC16" stroke="#5C2A1A" strokeWidth="2" />
        <circle cx="60" cy="68" r="39" fill={`url(#${uid}-citrus)`} stroke="#5C2A1A" strokeWidth="2.4" />
        <ellipse cx="44" cy="49" rx="11" ry="6" fill="rgba(255,255,255,0.44)" transform="rotate(-32 44 49)" />
        <ellipse cx="48" cy="64" rx="6.5" ry="8.5" fill="#FFFFFF" />
        <ellipse cx="72" cy="64" rx="6.5" ry="8.5" fill="#FFFFFF" />
        <circle cx="49" cy="65" r="4.2" fill="#4A2511" />
        <circle cx="73" cy="65" r="4.2" fill="#4A2511" />
        <circle cx="50.5" cy="62.5" r="1.7" fill="#FFFFFF" />
        <circle cx="74.5" cy="62.5" r="1.7" fill="#FFFFFF" />
        <path d="M52 78 Q60 85 68 78" stroke="#5C2A1A" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'banana') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-b1`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
          <linearGradient id={`${uid}-b2`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FFC700" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <path
          d="M78 22 C89 50 70 86 25 94 C17 94 13 84 23 78 C55 69 70 46 66 26 Z"
          fill={`url(#${uid}-b1)`}
          stroke="#5C2A1A"
          strokeWidth="2.4"
        />
        <path
          d="M89 30 C103 60 81 101 33 109 C23 109 19 98 29 92 C64 81 80 54 76 32 Z"
          fill={`url(#${uid}-b2)`}
          stroke="#5C2A1A"
          strokeWidth="2.4"
        />
        <path d="M78 46 Q74 75 44 92" stroke="rgba(255,255,255,0.6)" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="56" cy="79" r="6" fill="#FFFFFF" stroke="#5C2A1A" strokeWidth="1.6" />
        <circle cx="71" cy="76" r="6" fill="#FFFFFF" stroke="#5C2A1A" strokeWidth="1.6" />
        <circle cx="56.8" cy="79.5" r="3" fill="#4A2511" />
        <circle cx="71.8" cy="76.5" r="3" fill="#4A2511" />
        <circle cx="57.8" cy="78" r="1.2" fill="#FFFFFF" />
        <circle cx="72.8" cy="75" r="1.2" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-buddy`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFD0D9" />
          <stop offset="45%" stopColor="#FF758F" />
          <stop offset="100%" stopColor="#C93351" />
        </radialGradient>
      </defs>
      <path d="M60 28 C57 15, 42 16, 46 28 Z" fill="#84CC16" stroke="#5C2A1A" strokeWidth="1.6" />
      <path d="M60 28 C64 15, 79 16, 75 28 Z" fill="#A3E635" stroke="#5C2A1A" strokeWidth="1.6" />
      <path
        d="M60 30 C34 26 19 46 21 71 C23 96 45 109 60 102 C75 109 97 96 99 71 C101 46 86 26 60 30 Z"
        fill={`url(#${uid}-buddy)`}
        stroke="#5C2A1A"
        strokeWidth="2.4"
      />
      <ellipse cx="43" cy="48" rx="11" ry="6" fill="rgba(255,255,255,0.42)" transform="rotate(-28 43 48)" />
      <ellipse cx="48" cy="64" rx="6.8" ry="8.8" fill="#FFFFFF" />
      <ellipse cx="72" cy="64" rx="6.8" ry="8.8" fill="#FFFFFF" />
      <circle cx="49" cy="65" r="4.3" fill="#4A2511" />
      <circle cx="73" cy="65" r="4.3" fill="#4A2511" />
      <circle cx="50.6" cy="62.5" r="1.7" fill="#FFFFFF" />
      <circle cx="74.6" cy="62.5" r="1.7" fill="#FFFFFF" />
      <ellipse cx="36" cy="74" rx="6.5" ry="3.8" fill="rgba(255,59,92,0.48)" />
      <ellipse cx="84" cy="74" rx="6.5" ry="3.8" fill="rgba(255,59,92,0.48)" />
      <path d="M52 76 Q60 85 68 76 Z" fill="#991B1B" />
    </svg>
  );
}

export default function HeroClawMachine({ onNavigate, clawState }) {
  const {
    prizes,
    setPrizes,
    caughtIds,
    setCaughtIds,
    coins,
    completedQuestIds,
    onSpendCoin,
    onBonusRefill,
    onResetPile
  } = clawState;

  const [turnTimeLeft, setTurnTimeLeft] = useState(null);
  const [lastCaught, setLastCaught] = useState(null);
  const [showEarnPanel, setShowEarnPanel] = useState(false);
  const [isRotatedView, setIsRotatedView] = useState(false);
  const [isDraggingCam, setIsDraggingCam] = useState(false);
  const [isDraggingJoy, setIsDraggingJoy] = useState(false);
  const [hoverControl, setHoverControl] = useState(null);
  const [phaseState, setPhaseState] = useState('idle');
  const [hasSlipped, setHasSlipped] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    'Grab the 3D joystick (or arrow keys) to aim, press the 3D DROP button (or Space), or drag the glass to rotate.'
  );

  const shellRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const backdropImgRef = useRef(null);
  const hitTargetsRef = useRef({});
  const hoverControlRef = useRef(null);
  const isRotatedViewRef = useRef(false);
  const canvasSizeRef = useRef({ width: 720, height: 460 });
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  const prizesRef = useRef(prizes);
  const caughtIdsRef = useRef(caughtIds);
  const coinsRef = useRef(coins);
  const showEarnPanelRef = useRef(false);
  const lastCaughtRef = useRef(null);
  const reducedMotionRef = useRef(false);

  // Dual-axis (X + Z) input tracking + 3D joystick & camera orbit pointer tracking
  const moveDirRef = useRef({ x: 0, z: 0 });
  const pressedKeysRef = useRef(new Set());
  const pointerDirRef = useRef({ x: 0, z: 0 });
  const moveStartRef = useRef({ time: 0, x: START_X, z: START_Z, dx: 0, dz: 0 });
  const nudgeTargetRef = useRef(null); // { x, z } | null
  const dragCamRef = useRef({ active: false, pointerId: null, lastX: 0, lastY: 0, lastTime: 0 });
  const dragJoyRef = useRef({ active: false, pointerId: null, originX: 0, originY: 0 });

  // Complete 3D physical simulation state
  const simRef = useRef({
    clawX: START_X,
    clawZ: START_Z,
    clawY: REST_Y,
    velX: 0,
    velZ: 0,
    dropTargetY: 0.34,
    dropSwingTilt: 0,
    // 3D compound spherical pendulum (cable + loose pincer head in X and Z)
    cableAngleX: 0,
    cableAngVelX: 0,
    cableAngleZ: 0,
    cableAngVelZ: 0,
    headAngleX: 0,
    headAngVelX: 0,
    headAngleZ: 0,
    headAngVelZ: 0,
    clawOpen: 28,
    phase: 'idle', // 'idle' | 'dropping' | 'closing' | 'lifting' | 'returning' | 'releasing'
    phaseTimer: 0,
    grabbedId: null,
    gripShaky: false,
    willSlip: false,
    slipStage: null,
    slipThreshold: 0,
    releaseX: START_X,
    releaseY: REST_Y,
    releaseZ: START_Z,
    releaseVelY: 0,
    slipped: null, // { id, artId, x, y, z, velY, rot, targetX, targetZ, targetY }
    turnTimer: null,
    camYaw: 0,
    targetCamYaw: 0,
    camVelYaw: 0,
    camPitch: DEFAULT_PITCH,
    targetCamPitch: DEFAULT_PITCH,
    camVelPitch: 0,
    // Live 3D console control states (tilting joystick + spring-loaded 3D arcade buttons)
    joyX: 0,
    joyZ: 0,
    dropBtnPress: 0,
    viewBtnPress: 0,
    shuffleBtnPress: 0,
    dollSquash: {} // { [id]: { squash, vel, rock, rockVel } } for tactile heavy landing/bump physics
  });

  useEffect(() => {
    prizesRef.current = prizes;
  }, [prizes]);

  useEffect(() => {
    caughtIdsRef.current = caughtIds;
  }, [caughtIds]);

  useEffect(() => {
    coinsRef.current = coins;
  }, [coins]);

  useEffect(() => {
    showEarnPanelRef.current = showEarnPanel;
  }, [showEarnPanel]);

  useEffect(() => {
    lastCaughtRef.current = lastCaught;
  }, [lastCaught]);

  useEffect(() => {
    isRotatedViewRef.current = isRotatedView;
  }, [isRotatedView]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = mq.matches;
      const onChange = (e) => {
        reducedMotionRef.current = e.matches;
      };
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvasSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const s = simRef.current;
    const grabbedPrize = prizesRef.current.find((p) => p.id === s.grabbedId) || null;
    const isBusyNow = s.phase !== 'idle';
    const allCaughtNow = caughtIdsRef.current.length >= DOLL_COUNT;
    const controlsDisabledNow = isBusyNow || allCaughtNow || coinsRef.current <= 0;

    hitTargetsRef.current =
      renderClawMachine3D(ctx, width, height, {
        backdropImage: backdropImgRef.current,
        camYaw: s.camYaw,
        camPitch: s.camPitch,
        clawX: s.clawX,
        clawY: s.clawY,
        clawZ: s.clawZ,
        cableAngleX: s.cableAngleX,
        cableAngleZ: s.cableAngleZ,
        headAngleX: s.headAngleX,
        headAngleZ: s.headAngleZ,
        clawOpen: s.clawOpen,
        phase: s.phase,
        grabbedId: s.grabbedId,
        grabbedPrize,
        gripShaky: s.gripShaky,
        releaseX: s.releaseX,
        releaseY: s.releaseY,
        releaseZ: s.releaseZ,
        slippedPrize: s.slipped,
        dollSquash: s.dollSquash,
        joyX: s.joyX,
        joyZ: s.joyZ,
        dropBtnPress: s.dropBtnPress,
        viewBtnPress: s.viewBtnPress,
        shuffleBtnPress: s.shuffleBtnPress,
        hoverControl: hoverControlRef.current,
        isDraggingJoystick: dragJoyRef.current.active,
        isRotatedView: isRotatedViewRef.current,
        isBusy: isBusyNow,
        controlsDisabled: controlsDisabledNow,
        coins: coinsRef.current,
        prizes: prizesRef.current,
        caughtIds: caughtIdsRef.current
      }) || {};
  }, []);

  // Keep canvas crisp on mount and resize
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvasSizeRef.current = { width: rect.width, height: rect.height };
        drawFrame();
      }
    };

    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(stage);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [drawFrame]);

  // Load backlit Japanese pastel arcade backdrop illustration
  useEffect(() => {
    const img = new Image();
    img.decoding = 'async';
    img.src = `${import.meta.env.BASE_URL}images/claw-stage-backdrop.svg`;
    img.onload = () => {
      backdropImgRef.current = img;
      drawFrame();
    };
  }, [drawFrame]);

  // Redraw immediately when prizes, caught list, coins, or rotated state updates while idle
  useEffect(() => {
    drawFrame();
  }, [prizes, caughtIds, coins, isRotatedView, drawFrame]);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const setPhaseSafe = useCallback((nextPhase) => {
    simRef.current.phase = nextPhase;
    setPhaseState(nextPhase);
  }, []);

  const triggerDropInternal = useCallback(
    (reason = 'manual') => {
      const s = simRef.current;
      if (s.phase !== 'idle') return;
      if (caughtIdsRef.current.length >= DOLL_COUNT) return;
      if (coinsRef.current <= 0) {
        setStatusMessage('Out of coins! Visit other pages on Buah Pikiran to earn more coins.');
        return;
      }

      const remainingCoins = onSpendCoin();
      coinsRef.current = remainingCoins;

      setShowEarnPanel(false);
      const tiltMag =
        Math.hypot(s.cableAngleX, s.cableAngleZ) +
        Math.hypot(s.headAngleX, s.headAngleZ) * 0.5;
      s.dropSwingTilt = tiltMag * (180 / Math.PI);

      // Subtle mechanical winch unlock jolt
      if (!reducedMotionRef.current) {
        s.cableAngVelX += (Math.random() - 0.5) * 1.1;
        s.cableAngVelZ += (Math.random() - 0.5) * 1.1;
        s.headAngVelX += (Math.random() - 0.5) * 1.8;
        s.headAngVelZ += (Math.random() - 0.5) * 1.8;
      }

      // Calibrate 3D drop depth to top-mound vs floor dolls underneath (clawX, clawZ)
      const available = prizesRef.current.filter((p) => !caughtIdsRef.current.includes(p.id));
      const overTop = available.some(
        (p) => p.layer === 'top' && Math.hypot(p.x - s.clawX, p.z - s.clawZ) <= 0.22
      );
      s.dropTargetY = overTop ? 0.50 : 0.34;

      moveDirRef.current = { x: 0, z: 0 };
      pointerDirRef.current = { x: 0, z: 0 };
      pressedKeysRef.current.clear();
      nudgeTargetRef.current = null;
      s.turnTimer = null;
      setTurnTimeLeft(null);
      s.phaseTimer = 0;
      setPhaseSafe('dropping');
      setStatusMessage(
        reason === 'timeout'
          ? 'Time up! Auto-dropping 3D claw...'
          : 'Dropping 3D claw... watch the swing!'
      );
    },
    [onSpendCoin, setPhaseSafe]
  );

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;
    lastTimeRef.current = performance.now();

    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const s = simRef.current;
      const reduced = reducedMotionRef.current;
      const speedMult = reduced ? 2.0 : 1;
      const prevVelX = s.velX;
      const prevVelZ = s.velZ;

      // Silky 3D camera yaw & pitch orbit with smooth release inertia (instant under reduced motion)
      if (reduced) {
        s.camYaw = s.targetCamYaw;
        s.camPitch = s.targetCamPitch;
        s.camVelYaw = 0;
        s.camVelPitch = 0;
      } else {
        if (!dragCamRef.current.active && (Math.abs(s.camVelYaw) > 0.002 || Math.abs(s.camVelPitch) > 0.002)) {
          s.targetCamYaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, s.targetCamYaw + s.camVelYaw * dt));
          s.targetCamPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, s.targetCamPitch + s.camVelPitch * dt));
          const decay = Math.exp(-7.2 * dt);
          s.camVelYaw *= decay;
          s.camVelPitch *= decay;
          if (Math.abs(s.camVelYaw) < 0.002) s.camVelYaw = 0;
          if (Math.abs(s.camVelPitch) < 0.002) s.camVelPitch = 0;
          const rotated =
            Math.abs(s.targetCamYaw) > 0.05 || Math.abs(s.targetCamPitch - DEFAULT_PITCH) > 0.04;
          setIsRotatedView((prev) => (prev === rotated ? prev : rotated));
        }

        const lerpRate = 1 - Math.exp(-(dragCamRef.current.active ? 22 : 12) * dt);
        s.camYaw += (s.targetCamYaw - s.camYaw) * lerpRate;
        s.camPitch += (s.targetCamPitch - s.camPitch) * lerpRate;
        if (Math.abs(s.targetCamYaw - s.camYaw) < 0.0008) {
          s.camYaw = s.targetCamYaw;
        }
        if (Math.abs(s.targetCamPitch - s.camPitch) < 0.0008) {
          s.camPitch = s.targetCamPitch;
        }
      }

      // Tumbling slipped doll falling back onto the 3D plushie mound
      if (s.slipped) {
        s.slipped.velY -= 4.2 * speedMult * dt;
        s.slipped.y += s.slipped.velY * dt;
        if (!reduced) {
          s.slipped.rot += 4.6 * dt;
        }
        s.slipped.x += (s.slipped.targetX - s.slipped.x) * Math.min(1, 5.5 * dt);
        s.slipped.z += (s.slipped.targetZ - s.slipped.z) * Math.min(1, 5.5 * dt);

        if (s.slipped.y <= s.slipped.targetY + 0.14) {
          const landed = s.slipped;
          s.slipped = null;
          setHasSlipped(false);
          if (!reduced) {
            // Heavy plushie landing thud: compresses downward then springs back into a settled rest!
            s.dollSquash[landed.id] = {
              squash: -0.24,
              vel: 0.4,
              rock: (Math.random() < 0.5 ? -1 : 1) * 0.24,
              rockVel: 0
            };
          }
          setPrizes((prev) => {
            const updated = prev.map((p) =>
              p.id === landed.id
                ? {
                    ...p,
                    x: +landed.targetX.toFixed(3),
                    z: +landed.targetZ.toFixed(3),
                    y: landed.targetY,
                    tilt: reduced ? 0 : +((Math.random() - 0.5) * 0.72).toFixed(3)
                  }
                : p
            );
            prizesRef.current = updated;
            return updated;
          });
        }
      }

      if (s.phase === 'idle') {
        const maxSpeed = MAX_MOVE_SPEED * speedMult;
        const accel = MOVE_ACCEL * speedMult;
        const brake = BRAKE_DECEL * speedMult;
        const dirX = moveDirRef.current.x;
        const dirZ = moveDirRef.current.z;

        if (dirX !== 0 || dirZ !== 0) {
          nudgeTargetRef.current = null;
          const mag = Math.hypot(dirX, dirZ);
          const scale = mag > 1 ? 1 / mag : 1;
          const tx = dirX * scale;
          const tz = dirZ * scale;

          if (Math.abs(tx) > 0.01) {
            const targetVx = tx * maxSpeed;
            if (Math.abs(targetVx - s.velX) <= accel * dt) {
              s.velX = targetVx;
            } else {
              s.velX += Math.sign(targetVx - s.velX) * accel * dt;
            }
          } else {
            const dec = Math.sign(s.velX) * brake * dt;
            s.velX = Math.abs(dec) >= Math.abs(s.velX) ? 0 : s.velX - dec;
          }

          if (Math.abs(tz) > 0.01) {
            const targetVz = tz * maxSpeed;
            if (Math.abs(targetVz - s.velZ) <= accel * dt) {
              s.velZ = targetVz;
            } else {
              s.velZ += Math.sign(targetVz - s.velZ) * accel * dt;
            }
          } else {
            const dec = Math.sign(s.velZ) * brake * dt;
            s.velZ = Math.abs(dec) >= Math.abs(s.velZ) ? 0 : s.velZ - dec;
          }
        } else if (nudgeTargetRef.current !== null) {
          const dx = nudgeTargetRef.current.x - s.clawX;
          const dz = nudgeTargetRef.current.z - s.clawZ;
          if (Math.hypot(dx, dz) <= 0.004) {
            s.clawX = nudgeTargetRef.current.x;
            s.clawZ = nudgeTargetRef.current.z;
            s.velX = 0;
            s.velZ = 0;
            nudgeTargetRef.current = null;
          } else {
            const desX = Math.sign(dx) * Math.min(maxSpeed * 0.72, Math.abs(dx) * 17);
            const desZ = Math.sign(dz) * Math.min(maxSpeed * 0.72, Math.abs(dz) * 17);
            s.velX += (desX - s.velX) * Math.min(1, 25 * dt);
            s.velZ += (desZ - s.velZ) * Math.min(1, 25 * dt);
          }
        } else {
          const decX = Math.sign(s.velX) * brake * dt;
          s.velX = Math.abs(decX) >= Math.abs(s.velX) ? 0 : s.velX - decX;
          const decZ = Math.sign(s.velZ) * brake * dt;
          s.velZ = Math.abs(decZ) >= Math.abs(s.velZ) ? 0 : s.velZ - decZ;
        }

        s.clawX += s.velX * dt;
        s.clawZ += s.velZ * dt;

        // X wall bumper hits kick the 3D hanging claw
        if (s.clawX <= WORLD_BOUNDS.minX) {
          s.clawX = WORLD_BOUNDS.minX;
          if (s.velX < -0.15 && !reduced) {
            s.cableAngVelX += Math.min(3.5, Math.abs(s.velX) * 2.8);
            s.headAngVelX += Math.min(4.2, Math.abs(s.velX) * 3.4);
          }
          if (s.velX < 0) s.velX = 0;
        } else if (s.clawX >= WORLD_BOUNDS.maxX) {
          s.clawX = WORLD_BOUNDS.maxX;
          if (s.velX > 0.15 && !reduced) {
            s.cableAngVelX -= Math.min(3.5, Math.abs(s.velX) * 2.8);
            s.headAngVelX -= Math.min(4.2, Math.abs(s.velX) * 3.4);
          }
          if (s.velX > 0) s.velX = 0;
        }

        // Z wall bumper hits kick the 3D hanging claw forward/backward
        if (s.clawZ <= WORLD_BOUNDS.minZ) {
          s.clawZ = WORLD_BOUNDS.minZ;
          if (s.velZ < -0.15 && !reduced) {
            s.cableAngVelZ += Math.min(3.5, Math.abs(s.velZ) * 2.8);
            s.headAngVelZ += Math.min(4.2, Math.abs(s.velZ) * 3.4);
          }
          if (s.velZ < 0) s.velZ = 0;
        } else if (s.clawZ >= WORLD_BOUNDS.maxZ) {
          s.clawZ = WORLD_BOUNDS.maxZ;
          if (s.velZ > 0.15 && !reduced) {
            s.cableAngVelZ -= Math.min(3.5, Math.abs(s.velZ) * 2.8);
            s.headAngVelZ -= Math.min(4.2, Math.abs(s.velZ) * 3.4);
          }
          if (s.velZ > 0) s.velZ = 0;
        }

        s.clawOpen += (28 - s.clawOpen) * Math.min(1, 10 * dt);

        if (s.turnTimer !== null && !reduced) {
          s.turnTimer = Math.max(0, s.turnTimer - dt);
          const ceilSec = Math.ceil(s.turnTimer);
          setTurnTimeLeft((prev) => (prev === ceilSec ? prev : ceilSec));
          if (s.turnTimer <= 0) {
            triggerDropInternal('timeout');
          }
        }
      } else if (s.phase === 'dropping') {
        s.velX *= Math.max(0, 1 - 12 * dt);
        s.velZ *= Math.max(0, 1 - 12 * dt);
        s.clawX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, s.clawX + s.velX * dt));
        s.clawZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, s.clawZ + s.velZ * dt));
        s.clawOpen += (44 - s.clawOpen) * Math.min(1, 12 * dt);
        s.clawY -= 1.28 * speedMult * dt;

        if (s.clawY <= s.dropTargetY) {
          s.clawY = s.dropTargetY;
          s.velX = 0;
          s.velZ = 0;
          if (!reduced) {
            s.cableAngVelX += (Math.random() - 0.5) * 2.2;
            s.cableAngVelZ += (Math.random() - 0.5) * 2.2;
            s.headAngVelX += (Math.random() - 0.5) * 3.6;
            s.headAngVelZ += (Math.random() - 0.5) * 3.6;
          }
          s.phaseTimer = 0;
          setPhaseSafe('closing');
        }
      } else if (s.phase === 'closing') {
        s.phaseTimer += dt * speedMult;
        s.clawOpen += (11 - s.clawOpen) * Math.min(1, 15 * dt);

        if (s.phaseTimer >= 0.34) {
          // Exact 3D claw tip projection including both cable swing and loose head whip
          const cableLen = Math.max(0.14, 1.39 - s.clawY);
          const effectiveX = reduced
            ? s.clawX
            : s.clawX + Math.sin(s.cableAngleX) * cableLen + Math.sin(s.cableAngleX + s.headAngleX) * 0.22;
          const effectiveZ = reduced
            ? s.clawZ
            : s.clawZ + Math.sin(s.cableAngleZ) * cableLen + Math.sin(s.cableAngleZ + s.headAngleZ) * 0.22;

          const available = prizesRef.current.filter((p) => !caughtIdsRef.current.includes(p.id));
          let best = null;
          let bestScore = Infinity;
          let bestDist = Infinity;

          for (const p of available) {
            const dist = Math.hypot(p.x - effectiveX, p.z - effectiveZ);
            const layerBias = p.layer === 'top' ? 0 : 0.04;
            const score = dist + layerBias;
            if (score < bestScore) {
              bestScore = score;
              bestDist = dist;
              best = p;
            }
          }

          const swingPenalty = !reduced && s.dropSwingTilt > 5.0 ? 0.14 : 0;
          const buriedPenalty =
            best &&
            best.layer !== 'top' &&
            available.some(
              (other) =>
                other.id !== best.id &&
                other.layer === 'top' &&
                Math.hypot(other.x - best.x, other.z - best.z) < 0.24
            )
              ? 0.14
              : 0;

          if (best && bestDist <= 0.115) {
            // Pinpoint 3D center alignment: ~28% hold on calm exposed doll, ~72%+ dramatic slip
            const slipChance = Math.min(0.92, 0.72 + swingPenalty + buriedPenalty);
            const willSlip = Math.random() < slipChance;
            s.grabbedId = best.id;
            s.gripShaky = willSlip;
            s.willSlip = willSlip;
            s.slipStage = Math.random() < 0.48 ? 'lifting' : 'returning';
            s.slipThreshold =
              s.slipStage === 'lifting'
                ? 0.72 + Math.random() * 0.34
                : 0.28 + Math.random() * 0.48;
            setStatusMessage(
              willSlip
                ? `Hooked ${best.name}! Weak 3D prongs straining...`
                : `Dead-center 3D lock on ${best.name}! Lifting up...`
            );
          } else if (best && bestDist <= 0.225) {
            // Off-center 3D snag: 92%+ slip rate
            const slipChance = Math.min(0.96, 0.92 + swingPenalty * 0.3);
            const willSlip = Math.random() < slipChance;
            s.grabbedId = best.id;
            s.gripShaky = true;
            s.willSlip = willSlip;
            s.slipStage = Math.random() < 0.62 ? 'lifting' : 'returning';
            s.slipThreshold =
              s.slipStage === 'lifting'
                ? 0.64 + Math.random() * 0.32
                : 0.32 + Math.random() * 0.45;
            setStatusMessage(`Clipped the edge of ${best.name}... prongs slipping!`);
          } else if (best && bestDist <= 0.34) {
            // Near-miss 3D knock shifts doll in (x, z) and kicks the loose claw
            s.grabbedId = null;
            const nx = best.x - effectiveX;
            const nz = best.z - effectiveZ;
            const nLen = Math.max(0.001, Math.hypot(nx, nz));
            let nudgedX = Math.max(-1.04, Math.min(1.04, +(best.x + (nx / nLen) * 0.14).toFixed(3)));
            let nudgedZ = Math.max(-0.62, Math.min(0.56, +(best.z + (nz / nLen) * 0.12).toFixed(3)));
            if (isInsideChuteZone(nudgedX, nudgedZ)) {
              nudgedX = best.x;
              nudgedZ = best.z;
            }
            if (!reduced) {
              s.cableAngVelX -= (nx / nLen) * 2.2;
              s.cableAngVelZ -= (nz / nLen) * 2.2;
              s.headAngVelX -= (nx / nLen) * 3.5;
              s.headAngVelZ -= (nz / nLen) * 3.5;
              s.dollSquash[best.id] = {
                squash: -0.14,
                vel: 0.2,
                rock: Math.sign(nx || 1) * 0.28,
                rockVel: 0
              };
            }
            setPrizes((prev) => {
              const updated = prev.map((p) =>
                p.id === best.id
                  ? { ...p, x: nudgedX, z: nudgedZ, tilt: reduced ? 0 : +((Math.random() - 0.5) * 0.7).toFixed(3) }
                  : p
              );
              prizesRef.current = updated;
              return updated;
            });
            setStatusMessage(`Knocked ${best.name} aside! Use Side View to check front/back depth.`);
          } else {
            s.grabbedId = null;
            setStatusMessage('Empty 3D grab! Watch the floor shadow and try Side View to line up.');
          }

          s.phaseTimer = 0;
          setPhaseSafe('lifting');
        }
      } else if (s.phase === 'lifting') {
        const liftSpeed = s.grabbedId ? (s.gripShaky ? 0.62 : 0.78) : 1.15;
        s.clawY += liftSpeed * speedMult * dt;

        if (s.grabbedId && s.willSlip) {
          s.clawOpen += (22 - s.clawOpen) * Math.min(1, 2.8 * dt);
        }

        if (s.grabbedId && s.willSlip && s.slipStage === 'lifting' && s.clawY >= s.slipThreshold) {
          const slippedItem = prizesRef.current.find((p) => p.id === s.grabbedId);
          let landX = Math.max(-1.04, Math.min(1.04, s.clawX + (Math.random() - 0.5) * 0.24));
          let landZ = Math.max(-0.62, Math.min(0.56, s.clawZ + (Math.random() - 0.5) * 0.18));
          if (isInsideChuteZone(landX, landZ)) {
            landX = -0.50;
          }
          s.slipped = {
            id: s.grabbedId,
            artId: slippedItem?.artId || 'knight',
            x: s.clawX,
            y: s.clawY - 0.24,
            z: s.clawZ,
            velY: -0.25,
            rot: 0,
            targetX: landX,
            targetZ: landZ,
            targetY: slippedItem?.y || 0
          };
          setHasSlipped(true);
          s.grabbedId = null;
          s.willSlip = false;
          s.gripShaky = false;
          s.clawOpen = 42;
          if (!reduced) {
            s.cableAngVelX += (Math.random() - 0.5) * 4.4;
            s.cableAngVelZ += (Math.random() - 0.5) * 4.0;
            s.headAngVelX += (Math.random() - 0.5) * 6.5;
            s.headAngVelZ += (Math.random() - 0.5) * 6.0;
          }
          if (slippedItem) {
            setStatusMessage(`Slipped! ${slippedItem.name} tumbled back onto the 3D pile.`);
          }
        }

        if (s.clawY >= REST_Y) {
          s.clawY = REST_Y;
          if (!reduced) {
            s.cableAngVelX += (Math.random() - 0.5) * 1.4;
            s.cableAngVelZ += (Math.random() - 0.5) * 1.2;
          }
          if (s.grabbedId) {
            setPhaseSafe('returning');
          } else {
            setPhaseSafe('idle');
            if (coinsRef.current <= 0 && caughtIdsRef.current.length < DOLL_COUNT) {
              setStatusMessage('Out of coins! Explore more of Buah Pikiran to earn extra coins.');
            }
          }
        }
      } else if (s.phase === 'returning') {
        const dx = WORLD_BOUNDS.chuteX - s.clawX;
        const dz = WORLD_BOUNDS.chuteZ - s.clawZ;
        const dist = Math.hypot(dx, dz);
        const returnSpeed = 0.85 * speedMult;

        if (s.grabbedId && s.willSlip) {
          s.clawOpen += (24 - s.clawOpen) * Math.min(1, 2.6 * dt);
        }

        if (
          s.grabbedId &&
          s.willSlip &&
          s.slipStage === 'returning' &&
          dist <= s.slipThreshold &&
          !isInsideChuteZone(s.clawX, s.clawZ)
        ) {
          const slippedItem = prizesRef.current.find((p) => p.id === s.grabbedId);
          s.slipped = {
            id: s.grabbedId,
            artId: slippedItem?.artId || 'knight',
            x: s.clawX,
            y: REST_Y - 0.24,
            z: s.clawZ,
            velY: -0.3,
            rot: 0,
            targetX: Math.max(-1.04, Math.min(1.04, s.clawX)),
            targetZ: Math.max(-0.62, Math.min(0.56, s.clawZ)),
            targetY: 0
          };
          setHasSlipped(true);
          s.grabbedId = null;
          s.willSlip = false;
          s.gripShaky = false;
          s.clawOpen = 42;
          s.velX = 0;
          s.velZ = 0;
          setPhaseSafe('idle');
          if (!reduced) {
            s.cableAngVelX += (Math.random() - 0.5) * 4.6;
            s.cableAngVelZ += (Math.random() - 0.5) * 4.2;
            s.headAngVelX += (Math.random() - 0.5) * 6.8;
          }
          if (slippedItem) {
            setStatusMessage(
              coinsRef.current <= 0
                ? `${slippedItem.name} slipped right before the chute! Explore pages for more coins.`
                : `${slippedItem.name} slipped right before the chute! Brutal arcade prongs.`
            );
          }
        } else if (dist <= 0.02) {
          s.clawX = WORLD_BOUNDS.chuteX;
          s.clawZ = WORLD_BOUNDS.chuteZ;
          s.velX = 0;
          s.velZ = 0;
          s.phaseTimer = 0;
          s.releaseX = WORLD_BOUNDS.chuteX;
          s.releaseY = REST_Y - 0.24;
          s.releaseZ = WORLD_BOUNDS.chuteZ;
          s.releaseVelY = -0.2;
          setPhaseSafe('releasing');
        } else {
          const stepDist = Math.min(dist, returnSpeed * dt);
          const stepX = (dx / dist) * stepDist;
          const stepZ = (dz / dist) * stepDist;
          s.velX = stepX / dt;
          s.velZ = stepZ / dt;
          s.clawX += stepX;
          s.clawZ += stepZ;
        }
      } else if (s.phase === 'releasing') {
        s.phaseTimer += dt * speedMult;
        s.clawOpen += (44 - s.clawOpen) * Math.min(1, 14 * dt);
        s.releaseVelY -= 4.4 * speedMult * dt;
        s.releaseY += s.releaseVelY * dt;

        if (s.releaseY <= 0.18) {
          const deliveredId = s.grabbedId;
          const deliveredPrize = prizesRef.current.find((p) => p.id === deliveredId);
          s.grabbedId = null;
          s.gripShaky = false;
          s.willSlip = false;
          s.releaseY = REST_Y;
          setPhaseSafe('idle');

          if (deliveredPrize) {
            const nextCaught = caughtIdsRef.current.includes(deliveredId)
              ? caughtIdsRef.current
              : [...caughtIdsRef.current, deliveredId];
            caughtIdsRef.current = nextCaught;
            setCaughtIds(nextCaught);
            setLastCaught(deliveredPrize);
            const remaining = DOLL_COUNT - nextCaught.length;
            if (remaining === 0) {
              setStatusMessage(`Legendary! You cleared all ${DOLL_COUNT} 3D dolls!`);
            } else if (coinsRef.current <= 0) {
              setStatusMessage(`Won ${deliveredPrize.name}! Visit more pages to earn extra coins.`);
            } else {
              setStatusMessage(
                `Won ${deliveredPrize.name}! ${remaining} dolls left, ${coinsRef.current} coin${
                  coinsRef.current === 1 ? '' : 's'
                } left.`
              );
            }
          }
        }
      }

      // True 3D Compound Spherical Pendulum Physics (sub-stepped for ultra-smooth, unstable real-life swing)
      const accelX = (s.velX - prevVelX) / dt;
      const accelZ = (s.velZ - prevVelZ) / dt;

      if (reduced) {
        s.cableAngleX = 0;
        s.cableAngVelX = 0;
        s.cableAngleZ = 0;
        s.cableAngVelZ = 0;
        s.headAngleX = 0;
        s.headAngVelX = 0;
        s.headAngleZ = 0;
        s.headAngVelZ = 0;
      } else {
        const subSteps = Math.max(1, Math.ceil(dt / 0.008));
        const h = dt / subSteps;
        const g = 11.4;
        const cableLength = 0.22 + (1.39 - s.clawY) * 0.78;
        const cableDamp = s.grabbedId ? 1.12 : 0.84;
        const driveX = Math.max(-7.5, Math.min(7.5, accelX * 0.62));
        const driveZ = Math.max(-7.5, Math.min(7.5, accelZ * 0.62));

        for (let i = 0; i < subSteps; i += 1) {
          const rattleX =
            s.gripShaky && s.grabbedId
              ? Math.sin(now * 0.043) * 14 + Math.sin(now * 0.097) * 8
              : 0;
          const rattleZ =
            s.gripShaky && s.grabbedId
              ? Math.cos(now * 0.039) * 12 + Math.sin(now * 0.089) * 7
              : 0;

          // X-axis cable + loose head
          const alphaX =
            -(g / cableLength) * Math.sin(s.cableAngleX) -
            (driveX / cableLength) * Math.cos(s.cableAngleX) -
            cableDamp * s.cableAngVelX;
          s.cableAngVelX += alphaX * h;
          s.cableAngleX += s.cableAngVelX * h;
          if (s.cableAngleX > MAX_CABLE_RAD) {
            s.cableAngleX = MAX_CABLE_RAD;
            if (s.cableAngVelX > 0) s.cableAngVelX *= -0.45;
          } else if (s.cableAngleX < -MAX_CABLE_RAD) {
            s.cableAngleX = -MAX_CABLE_RAD;
            if (s.cableAngVelX < 0) s.cableAngVelX *= -0.45;
          }

          const headAlphaX = -52 * Math.sin(s.headAngleX) - alphaX * 0.44 - 3.0 * s.headAngVelX + rattleX;
          s.headAngVelX += headAlphaX * h;
          s.headAngleX += s.headAngVelX * h;
          if (s.headAngleX > MAX_HEAD_RAD) {
            s.headAngleX = MAX_HEAD_RAD;
            if (s.headAngVelX > 0) s.headAngVelX *= -0.4;
          } else if (s.headAngleX < -MAX_HEAD_RAD) {
            s.headAngleX = -MAX_HEAD_RAD;
            if (s.headAngVelX < 0) s.headAngVelX *= -0.4;
          }

          // Z-axis cable + loose head
          const alphaZ =
            -(g / cableLength) * Math.sin(s.cableAngleZ) -
            (driveZ / cableLength) * Math.cos(s.cableAngleZ) -
            cableDamp * s.cableAngVelZ;
          s.cableAngVelZ += alphaZ * h;
          s.cableAngleZ += s.cableAngVelZ * h;
          if (s.cableAngleZ > MAX_CABLE_RAD) {
            s.cableAngleZ = MAX_CABLE_RAD;
            if (s.cableAngVelZ > 0) s.cableAngVelZ *= -0.45;
          } else if (s.cableAngleZ < -MAX_CABLE_RAD) {
            s.cableAngleZ = -MAX_CABLE_RAD;
            if (s.cableAngVelZ < 0) s.cableAngVelZ *= -0.45;
          }

          const headAlphaZ = -52 * Math.sin(s.headAngleZ) - alphaZ * 0.44 - 3.0 * s.headAngVelZ + rattleZ;
          s.headAngVelZ += headAlphaZ * h;
          s.headAngleZ += s.headAngVelZ * h;
          if (s.headAngleZ > MAX_HEAD_RAD) {
            s.headAngleZ = MAX_HEAD_RAD;
            if (s.headAngVelZ > 0) s.headAngVelZ *= -0.4;
          } else if (s.headAngleZ < -MAX_HEAD_RAD) {
            s.headAngleZ = -MAX_HEAD_RAD;
            if (s.headAngVelZ < 0) s.headAngVelZ *= -0.4;
          }
        }
      }

      // Heavy spring-damped squash & rock recovery for landed or bumped plushies
      const squashKeys = Object.keys(s.dollSquash);
      if (squashKeys.length > 0) {
        if (reduced) {
          s.dollSquash = {};
        } else {
          const sSteps = Math.max(1, Math.ceil(dt / 0.016));
          const sh = dt / sSteps;
          squashKeys.forEach((id) => {
            const imp = s.dollSquash[id];
            for (let k = 0; k < sSteps; k += 1) {
              const sqAccel = -145 * imp.squash - 15 * imp.vel;
              imp.vel += sqAccel * sh;
              imp.squash += imp.vel * sh;
              const rkAccel = -85 * imp.rock - 11 * imp.rockVel;
              imp.rockVel += rkAccel * sh;
              imp.rock += imp.rockVel * sh;
            }
            if (
              Math.abs(imp.squash) < 0.002 &&
              Math.abs(imp.vel) < 0.01 &&
              Math.abs(imp.rock) < 0.002 &&
              Math.abs(imp.rockVel) < 0.01
            ) {
              delete s.dollSquash[id];
            }
          });
        }
      }

      // Smooth 3D arcade console controls animation (joystick tilt + spring-loaded buttons)
      const targetJoyX = s.phase === 'idle' ? moveDirRef.current.x : 0;
      const targetJoyZ = s.phase === 'idle' ? moveDirRef.current.z : 0;
      if (reduced) {
        s.joyX = targetJoyX;
        s.joyZ = targetJoyZ;
        s.dropBtnPress = 0;
        s.viewBtnPress = 0;
        s.shuffleBtnPress = 0;
      } else {
        const joyLerp = 1 - Math.exp(-18 * dt);
        s.joyX += (targetJoyX - s.joyX) * joyLerp;
        s.joyZ += (targetJoyZ - s.joyZ) * joyLerp;
        if (Math.abs(targetJoyX - s.joyX) < 0.004) s.joyX = targetJoyX;
        if (Math.abs(targetJoyZ - s.joyZ) < 0.004) s.joyZ = targetJoyZ;

        const btnDecay = Math.exp(-12 * dt);
        s.dropBtnPress = s.dropBtnPress < 0.01 ? 0 : s.dropBtnPress * btnDecay;
        s.viewBtnPress = s.viewBtnPress < 0.01 ? 0 : s.viewBtnPress * btnDecay;
        s.shuffleBtnPress = s.shuffleBtnPress < 0.01 ? 0 : s.shuffleBtnPress * btnDecay;
      }

      drawFrame();

      const isSettled =
        s.phase === 'idle' &&
        moveDirRef.current.x === 0 &&
        moveDirRef.current.z === 0 &&
        nudgeTargetRef.current === null &&
        Math.abs(s.velX) < 0.005 &&
        Math.abs(s.velZ) < 0.005 &&
        s.turnTimer === null &&
        s.slipped === null &&
        Object.keys(s.dollSquash).length === 0 &&
        Math.abs(s.joyX) < 0.005 &&
        Math.abs(s.joyZ) < 0.005 &&
        s.dropBtnPress === 0 &&
        s.viewBtnPress === 0 &&
        s.shuffleBtnPress === 0 &&
        Math.abs(s.camYaw - s.targetCamYaw) < 0.001 &&
        Math.abs(s.camPitch - s.targetCamPitch) < 0.001 &&
        Math.abs(s.camVelYaw) < 0.002 &&
        Math.abs(s.camVelPitch) < 0.002 &&
        Math.abs(s.cableAngleX) < 0.0025 &&
        Math.abs(s.cableAngVelX) < 0.01 &&
        Math.abs(s.cableAngleZ) < 0.0025 &&
        Math.abs(s.cableAngVelZ) < 0.01 &&
        Math.abs(s.headAngleX) < 0.003 &&
        Math.abs(s.headAngVelX) < 0.01 &&
        Math.abs(s.headAngleZ) < 0.003 &&
        Math.abs(s.headAngVelZ) < 0.01 &&
        Math.abs(s.clawOpen - 28) < 0.2;

      if (isSettled) {
        s.velX = 0;
        s.velZ = 0;
        s.cableAngleX = 0;
        s.cableAngVelX = 0;
        s.cableAngleZ = 0;
        s.cableAngVelZ = 0;
        s.headAngleX = 0;
        s.headAngVelX = 0;
        s.headAngleZ = 0;
        s.headAngVelZ = 0;
        s.clawOpen = 28;
        drawFrame();
        rafRef.current = null;
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [drawFrame, setCaughtIds, setPhaseSafe, setPrizes, triggerDropInternal]);

  const startMove = useCallback(
    (dx, dz) => {
      const s = simRef.current;
      if (s.phase !== 'idle') return;
      if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
      setShowEarnPanel(false);
      nudgeTargetRef.current = null;
      moveDirRef.current = { x: dx, z: dz };
      moveStartRef.current = { time: performance.now(), x: s.clawX, z: s.clawZ, dx, dz };

      if (s.turnTimer === null && !reducedMotionRef.current) {
        s.turnTimer = TURN_SECONDS;
        setTurnTimeLeft(TURN_SECONDS);
      }
      ensureLoop();
    },
    [ensureLoop]
  );

  const stopMove = useCallback(
    (axis) => {
      const s = simRef.current;
      const heldMs = performance.now() - moveStartRef.current.time;
      const movedDist = Math.hypot(s.clawX - moveStartRef.current.x, s.clawZ - moveStartRef.current.z);
      const prevDx = moveStartRef.current.dx;
      const prevDz = moveStartRef.current.dz;

      if (axis === 'x') {
        moveDirRef.current = { ...moveDirRef.current, x: 0 };
      } else if (axis === 'z') {
        moveDirRef.current = { ...moveDirRef.current, z: 0 };
      } else {
        moveDirRef.current = { x: 0, z: 0 };
      }

      // Crisp micro-nudge on quick tap or brief key press without over-sliding
      if (
        s.phase === 'idle' &&
        moveDirRef.current.x === 0 &&
        moveDirRef.current.z === 0 &&
        (prevDx !== 0 || prevDz !== 0) &&
        heldMs < 130 &&
        movedDist < NUDGE_STEP * 0.75
      ) {
        nudgeTargetRef.current = {
          x: Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, moveStartRef.current.x + prevDx * NUDGE_STEP)),
          z: Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, moveStartRef.current.z + prevDz * NUDGE_STEP))
        };
        ensureLoop();
      }
    },
    [ensureLoop]
  );

  const handleSteerKeyClick = useCallback(
    (dx, dz, e) => {
      if (e.detail !== 0) return;
      const s = simRef.current;
      if (s.phase !== 'idle') return;
      if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
      setShowEarnPanel(false);
      if (s.turnTimer === null && !reducedMotionRef.current) {
        s.turnTimer = TURN_SECONDS;
        setTurnTimeLeft(TURN_SECONDS);
      }
      const base = nudgeTargetRef.current || { x: s.clawX, z: s.clawZ };
      nudgeTargetRef.current = {
        x: Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, base.x + dx * NUDGE_STEP)),
        z: Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, base.z + dz * NUDGE_STEP))
      };
      ensureLoop();
    },
    [ensureLoop]
  );

  const handleDrop = useCallback(() => {
    if (!reducedMotionRef.current) {
      simRef.current.dropBtnPress = 1;
    }
    triggerDropInternal('manual');
    ensureLoop();
  }, [triggerDropInternal, ensureLoop]);

  const toggleSideView = useCallback(() => {
    const s = simRef.current;
    if (!reducedMotionRef.current) {
      s.viewBtnPress = 1;
    }
    s.camVelYaw = 0;
    s.camVelPitch = 0;
    const isCurrentlyRotated =
      Math.abs(s.targetCamYaw) > 0.05 || Math.abs(s.targetCamPitch - DEFAULT_PITCH) > 0.04;
    if (isCurrentlyRotated) {
      s.targetCamYaw = 0;
      s.targetCamPitch = DEFAULT_PITCH;
      isRotatedViewRef.current = false;
      setIsRotatedView(false);
    } else {
      s.targetCamYaw = SIDE_VIEW_YAW;
      s.targetCamPitch = SIDE_VIEW_PITCH;
      isRotatedViewRef.current = true;
      setIsRotatedView(true);
    }
    ensureLoop();
  }, [ensureLoop]);

  const hitTest3DControl = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const targets = hitTargetsRef.current || {};
    const order = ['joystick', 'dropBtn', 'viewBtn', 'shuffleBtn', 'coinSlot'];
    let bestKey = null;
    let bestDist = Infinity;
    for (const key of order) {
      const t = targets[key];
      if (!t) continue;
      const dist = Math.hypot(x - t.sx, y - t.sy);
      if (dist <= t.hitRadius && dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    return bestKey;
  }, []);

  const handleShufflePile = useCallback(() => {
    if (simRef.current.phase !== 'idle') return;
    if (!reducedMotionRef.current) {
      simRef.current.shuffleBtnPress = 1;
    }
    onResetPile();
    setLastCaught(null);
    setHasSlipped(false);
    moveDirRef.current = { x: 0, z: 0 };
    pointerDirRef.current = { x: 0, z: 0 };
    pressedKeysRef.current.clear();
    nudgeTargetRef.current = null;
    const s = simRef.current;
    s.slipped = null;
    s.dollSquash = {};
    s.turnTimer = null;
    s.clawX = START_X;
    s.clawZ = START_Z;
    s.clawY = REST_Y;
    s.velX = 0;
    s.velZ = 0;
    s.cableAngleX = 0;
    s.cableAngVelX = 0;
    s.cableAngleZ = 0;
    s.cableAngVelZ = 0;
    s.headAngleX = 0;
    s.headAngVelX = 0;
    s.headAngleZ = 0;
    s.headAngVelZ = 0;
    setTurnTimeLeft(null);
    ensureLoop();
    drawFrame();
    setStatusMessage(`Shuffled a fresh 3D pile of ${DOLL_COUNT} dolls! Coins carry over.`);
  }, [drawFrame, ensureLoop, onResetPile]);

  const handleCanvasPointerDown = useCallback(
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const hit = hitTest3DControl(e.clientX, e.clientY);

      if (hit === 'dropBtn') {
        if (coinsRef.current <= 0 && simRef.current.phase === 'idle' && caughtIdsRef.current.length < DOLL_COUNT) {
          setShowEarnPanel(true);
        } else {
          handleDrop();
        }
        return;
      }
      if (hit === 'viewBtn') {
        toggleSideView();
        return;
      }
      if (hit === 'shuffleBtn') {
        handleShufflePile();
        return;
      }
      if (hit === 'coinSlot') {
        setShowEarnPanel((prev) => !prev);
        return;
      }
      if (hit === 'joystick') {
        if (simRef.current.phase !== 'idle') return;
        if (coinsRef.current <= 0) {
          setShowEarnPanel(true);
          return;
        }
        if (caughtIdsRef.current.length >= DOLL_COUNT) return;
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const joyTarget = hitTargetsRef.current.joystick;
        dragJoyRef.current = {
          active: true,
          pointerId: e.pointerId,
          originX: rect.left + (joyTarget?.baseSx ?? e.clientX - rect.left),
          originY: rect.top + (joyTarget?.baseSy ?? e.clientY - rect.top)
        };
        setIsDraggingJoy(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
        return;
      }

      // Default: drag anywhere on the 3D cabinet glass to orbit the entire claw machine!
      simRef.current.camVelYaw = 0;
      simRef.current.camVelPitch = 0;
      dragCamRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTime: performance.now()
      };
      setIsDraggingCam(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [handleDrop, handleShufflePile, hitTest3DControl, toggleSideView]
  );

  const handleCanvasPointerMove = useCallback(
    (e) => {
      // 1. Active 3D Joystick Dragging (camera-relative steering so pulling stick moves claw in exact screen direction!)
      const joy = dragJoyRef.current;
      if (joy.active && joy.pointerId === e.pointerId) {
        const dx = e.clientX - joy.originX;
        const dy = e.clientY - joy.originY;
        const dist = Math.hypot(dx, dy);
        const deadZone = 7;
        const maxPull = 34;

        if (dist <= deadZone) {
          pointerDirRef.current = { x: 0, z: 0 };
          if (pressedKeysRef.current.size === 0) {
            moveDirRef.current = { x: 0, z: 0 };
          }
        } else {
          const pull = Math.min(1, (dist - deadZone) / (maxPull - deadZone));
          const sx = (dx / dist) * pull;
          const sy = (dy / dist) * pull;
          const cosY = Math.cos(simRef.current.camYaw);
          const sinY = Math.sin(simRef.current.camYaw);
          // Rotate screen pull by inverse camera yaw so joystick feels 100% intuitive from any 3D angle
          const wx = Math.max(-1, Math.min(1, sx * cosY + sy * sinY));
          const wz = Math.max(-1, Math.min(1, -sx * sinY + sy * cosY));
          pointerDirRef.current = { x: wx, z: wz };
          if (simRef.current.phase === 'idle' && coinsRef.current > 0 && caughtIdsRef.current.length < DOLL_COUNT) {
            setShowEarnPanel(false);
            nudgeTargetRef.current = null;
            moveDirRef.current = { x: wx, z: wz };
            if (simRef.current.turnTimer === null && !reducedMotionRef.current) {
              simRef.current.turnTimer = TURN_SECONDS;
              setTurnTimeLeft(TURN_SECONDS);
            }
            ensureLoop();
          }
        }
        return;
      }

      // 2. Active 3D Camera Orbit Dragging
      const drag = dragCamRef.current;
      if (drag.active && drag.pointerId === e.pointerId) {
        const now = performance.now();
        const dtSec = Math.max(0.008, (now - drag.lastTime) / 1000);
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.lastTime = now;

        const s = simRef.current;
        const dYaw = -dx * 0.0082;
        const dPitch = dy * 0.0052;
        s.targetCamYaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, s.targetCamYaw + dYaw));
        s.targetCamPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, s.targetCamPitch + dPitch));
        s.camVelYaw = Math.max(-2.6, Math.min(2.6, (dYaw / dtSec) * 0.42));
        s.camVelPitch = Math.max(-1.6, Math.min(1.6, (dPitch / dtSec) * 0.35));

        const rotated =
          Math.abs(s.targetCamYaw) > 0.05 || Math.abs(s.targetCamPitch - DEFAULT_PITCH) > 0.04;
        isRotatedViewRef.current = rotated;
        setIsRotatedView((prev) => (prev === rotated ? prev : rotated));
        ensureLoop();
        return;
      }

      // 3. Idle Hover Highlight over 3D Console Controls
      const hit = hitTest3DControl(e.clientX, e.clientY);
      if (hoverControlRef.current !== hit) {
        hoverControlRef.current = hit;
        setHoverControl(hit);
        drawFrame();
      }
    },
    [drawFrame, ensureLoop, hitTest3DControl, startMove]
  );

  const handleCanvasPointerEnd = useCallback(
    (e) => {
      const joy = dragJoyRef.current;
      if (joy.active && joy.pointerId === e.pointerId) {
        dragJoyRef.current = { active: false, pointerId: null, originX: 0, originY: 0 };
        pointerDirRef.current = { x: 0, z: 0 };
        setIsDraggingJoy(false);
        if (pressedKeysRef.current.size === 0) {
          moveDirRef.current = { x: 0, z: 0 };
        }
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        ensureLoop();
        return;
      }

      const drag = dragCamRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      if (performance.now() - drag.lastTime > 90) {
        simRef.current.camVelYaw = 0;
        simRef.current.camVelPitch = 0;
      }
      dragCamRef.current = { active: false, pointerId: null, lastX: 0, lastY: 0, lastTime: 0 };
      setIsDraggingCam(false);
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      ensureLoop();
    },
    [ensureLoop, stopMove]
  );

  const handleCanvasPointerLeave = useCallback(() => {
    if (!dragCamRef.current.active && !dragJoyRef.current.active && hoverControlRef.current !== null) {
      hoverControlRef.current = null;
      setHoverControl(null);
      drawFrame();
    }
  }, [drawFrame]);

  const handleCanvasDoubleClick = useCallback(
    (e) => {
      if (hitTest3DControl(e.clientX, e.clientY)) return;
      const s = simRef.current;
      s.camVelYaw = 0;
      s.camVelPitch = 0;
      s.targetCamYaw = 0;
      s.targetCamPitch = DEFAULT_PITCH;
      isRotatedViewRef.current = false;
      setIsRotatedView(false);
      ensureLoop();
    },
    [ensureLoop, hitTest3DControl]
  );

  const handleQuestAction = (quest) => {
    setShowEarnPanel(false);
    if (quest.scrollTargetId) {
      const target = document.getElementById(quest.scrollTargetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      onNavigate(quest.targetPage, quest.params || {});
    }
  };

  // Global 4-way keyboard controls (active whenever claw machine is visible in viewport)
  useEffect(() => {
    const isTypingTarget = (target) => {
      if (!target || typeof target.tagName !== 'string') return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const getKeyVector = (key) => {
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') return { axis: 'x', val: -1 };
      if (key === 'ArrowRight' || key === 'd' || key === 'D') return { axis: 'x', val: 1 };
      if (key === 'ArrowUp' || key === 'w' || key === 'W') return { axis: 'z', val: -1 };
      if (key === 'ArrowDown' || key === 's' || key === 'S') return { axis: 'z', val: 1 };
      return null;
    };

    const resolveKeyDir = () => {
      let x = 0;
      let z = 0;
      pressedKeysRef.current.forEach((k) => {
        const vec = getKeyVector(k);
        if (!vec) return;
        if (vec.axis === 'x') x = vec.val;
        if (vec.axis === 'z') z = vec.val;
      });
      return { x, z };
    };

    const isVisibleInViewport = () => {
      const el = shellRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.bottom > 80 && rect.top < window.innerHeight - 40;
    };

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;

      if (e.key === 'Escape') {
        if (showEarnPanelRef.current) {
          e.preventDefault();
          setShowEarnPanel(false);
        } else if (lastCaughtRef.current) {
          e.preventDefault();
          setLastCaught(null);
        }
        return;
      }

      if (!isVisibleInViewport()) return;

      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        if (!e.repeat) toggleSideView();
        return;
      }

      const vec = getKeyVector(e.key);
      if (vec) {
        if (showEarnPanelRef.current) return;
        if (simRef.current.phase !== 'idle') return;
        if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
        e.preventDefault();
        if (e.repeat) return;
        pressedKeysRef.current.add(e.key);
        const next = resolveKeyDir();
        startMove(next.x, next.z);
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (showEarnPanelRef.current) return;
        const tag = e.target?.tagName?.toLowerCase();
        const isNativeControl = tag === 'button' || tag === 'a';
        if (!isNativeControl && simRef.current.phase === 'idle') {
          if (coinsRef.current > 0 && caughtIdsRef.current.length < DOLL_COUNT) {
            e.preventDefault();
            if (!e.repeat) handleDrop();
          }
        }
      }
    };

    const onKeyUp = (e) => {
      const vec = getKeyVector(e.key);
      if (!vec) return;
      pressedKeysRef.current.delete(e.key);
      const next = resolveKeyDir();
      if (next.x !== 0 || next.z !== 0) {
        startMove(next.x, next.z);
      } else if (pointerDirRef.current.x === 0 && pointerDirRef.current.z === 0) {
        stopMove();
      }
    };

    const clearInputs = () => {
      pressedKeysRef.current.clear();
      pointerDirRef.current = { x: 0, z: 0 };
      moveDirRef.current = { x: 0, z: 0 };
      dragCamRef.current = { active: false, pointerId: null, lastX: 0, lastY: 0, lastTime: 0 };
      dragJoyRef.current = { active: false, pointerId: null, originX: 0, originY: 0 };
      setIsDraggingCam(false);
      setIsDraggingJoy(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [handleDrop, startMove, stopMove, toggleSideView]);

  const isBusy = phaseState !== 'idle';
  const allCaught = caughtIds.length === DOLL_COUNT;
  const outOfCoins = coins <= 0 && !allCaught && !isBusy && !hasSlipped;
  const controlsDisabled = isBusy || allCaught || coins <= 0;
  const timerUrgent = turnTimeLeft !== null && turnTimeLeft <= 5;
  const unclaimedQuests = COIN_QUESTS.filter((q) => !completedQuestIds.includes(q.id));
  const allQuestsCompleted = unclaimedQuests.length === 0;

  return (
    <div
      ref={shellRef}
      className="claw-hero-shell"
      role="region"
      aria-label="Buah Pikiran 3D arcade claw machine with 14 randomly generated dolls. Use Left, Right, Up, and Down arrow keys to aim in 3D, press Space to drop, press V to toggle Side View, and explore pages on the site to earn coins."
    >
      {/* Top Hero Headline */}
      <div style={{ marginBottom: '1rem' }}>
        <h1
          style={{
            fontSize: 'clamp(2.8rem, 5.5vw, 4.2rem)',
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1.04,
            color: '#4A2511',
            marginBottom: '0.25rem'
          }}
        >
          Hello!
        </h1>
        <p
          style={{
            fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
            fontWeight: 800,
            color: '#4A2511',
            fontFamily: 'var(--font-heading)',
            lineHeight: 1.15
          }}
        >
          We Are Buah Pikiran
        </p>
      </div>

      {/* 3D Interactive Arcade Claw Machine Cabinet */}
      <div className="claw-cabinet">
        <div className="claw-cabinet-top">
          <span className="claw-cabinet-title">3D CLAW ARCADE</span>
          <div className="claw-hud-group">
            {turnTimeLeft !== null && (
              <span
                className={`claw-timer-pill ${timerUrgent ? 'is-urgent' : ''}`}
                aria-live="polite"
              >
                {timerUrgent ? `Hurry ${turnTimeLeft}s` : `${turnTimeLeft}s`}
              </span>
            )}
            <button
              type="button"
              className="claw-coin-pill claw-coin-btn claw-focus-ring"
              aria-expanded={showEarnPanel}
              onClick={() => setShowEarnPanel((prev) => !prev)}
              title="See how to earn more coins by exploring the website"
            >
              {coins} {coins === 1 ? 'Coin' : 'Coins'}{!allQuestsCompleted ? ' +' : ''}
            </button>
            <span className="claw-score-readout" aria-live="polite">
              {caughtIds.length}/{DOLL_COUNT}
            </span>
          </div>
        </div>

        {/* True 3D Perspective Canvas Viewport */}
        <div ref={stageRef} className="claw-stage claw-stage-3d">
          <canvas
            ref={canvasRef}
            className={`claw-3d-canvas ${isDraggingCam || isDraggingJoy ? 'is-dragging' : ''} ${
              hoverControl && hoverControl !== 'joystick' ? 'is-pointing' : ''
            }`}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerEnd}
            onPointerCancel={handleCanvasPointerEnd}
            onPointerLeave={handleCanvasPointerLeave}
            onDoubleClick={handleCanvasDoubleClick}
            aria-label="Interactive 3D claw machine with projecting arcade console. Drag the 3D coral joystick or use arrow keys to steer, click the 3D yellow DROP button or press Space to drop, click 3D VIEW or MIX buttons, click the 3D coin slot to earn coins, or drag the glass cabinet to rotate the 3D view."
          />

          {/* Victory Empty-Cabinet Overlay */}
          {allCaught && !isBusy && (
            <div className="claw-overlay-box">
              <p className="claw-overlay-heading">All {DOLL_COUNT} 3D dolls caught!</p>
              <button
                type="button"
                onClick={handleShufflePile}
                className="wireframe-btn-peach claw-focus-ring"
                style={{ minHeight: '44px', padding: '10px 24px', fontSize: '0.95rem' }}
              >
                Play Again
              </button>
            </div>
          )}

          {/* Out-of-Coins OR Manual "Earn Coins" Site-Exploration Overlay */}
          {(outOfCoins || (showEarnPanel && !isBusy && !allCaught)) && (
            <div className="claw-overlay-box claw-quest-overlay">
              <div className="claw-quest-header">
                <p className="claw-overlay-heading" style={{ textAlign: 'left', fontSize: '0.98rem' }}>
                  {outOfCoins
                    ? allQuestsCompleted
                      ? 'You explored all of Buah Pikiran!'
                      : 'Out of coins! Explore our site to earn more:'
                    : `Earn Coins (${completedQuestIds.length}/${COIN_QUESTS.length} visited)`}
                </p>
                {!outOfCoins && (
                  <button
                    type="button"
                    onClick={() => setShowEarnPanel(false)}
                    className="claw-quest-close claw-focus-ring"
                    aria-label="Close earn coins panel"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                      <line x1="6" y1="6" x2="18" y2="18" />
                      <line x1="18" y1="6" x2="6" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              {allQuestsCompleted ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem', width: '100%' }}>
                  <p style={{ fontSize: '0.86rem', color: '#4A2511', fontWeight: 500 }}>
                    You unlocked every website coin reward. Claim a bonus refill anytime.
                  </p>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                      type="button"
                      onClick={() => {
                        onBonusRefill();
                        setShowEarnPanel(false);
                        setStatusMessage(`Claimed +${INITIAL_COINS} explorer bonus coins! Ready to drop.`);
                      }}
                      className="wireframe-btn-peach claw-focus-ring"
                      style={{ minHeight: '44px', padding: '10px 20px', fontSize: '0.92rem' }}
                    >
                      Bonus Refill (+{INITIAL_COINS} Coins)
                    </button>
                    <button
                      type="button"
                      onClick={handleShufflePile}
                      className="claw-reset-btn claw-focus-ring"
                    >
                      New Random Pile
                    </button>
                  </div>
                </div>
              ) : (
                <div className="claw-quest-grid">
                  {[...COIN_QUESTS]
                    .sort(
                      (a, b) =>
                        Number(completedQuestIds.includes(a.id)) -
                        Number(completedQuestIds.includes(b.id))
                    )
                    .map((quest) => {
                      const done = completedQuestIds.includes(quest.id);
                      return (
                        <button
                          key={quest.id}
                          type="button"
                          disabled={done}
                          onClick={() => handleQuestAction(quest)}
                          className={`claw-quest-btn claw-focus-ring ${done ? 'is-done' : ''}`}
                        >
                          <span className="claw-quest-btn-label">
                            {done ? `Done: ${quest.actionLabel}` : quest.actionLabel}
                          </span>
                          <span className="claw-quest-reward">
                            {done ? 'Claimed' : `+${quest.reward}`}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Slim Arcade Status Ticker + Keyboard-Accessible Screen-Reader Controls (3D controls live directly on the machine console!) */}
        <div className="claw-status-bar">
          <p className="claw-status-text" role="status" aria-live="polite">
            {statusMessage}
          </p>
          <div className="sr-only" role="group" aria-label="Keyboard fallback controls for 3D claw machine">
            <button type="button" disabled={controlsDisabled} onClick={(e) => handleSteerKeyClick(0, -1, e)}>
              Move Claw Back
            </button>
            <button type="button" disabled={controlsDisabled} onClick={(e) => handleSteerKeyClick(-1, 0, e)}>
              Move Claw Left
            </button>
            <button type="button" disabled={controlsDisabled} onClick={(e) => handleSteerKeyClick(0, 1, e)}>
              Move Claw Forward
            </button>
            <button type="button" disabled={controlsDisabled} onClick={(e) => handleSteerKeyClick(1, 0, e)}>
              Move Claw Right
            </button>
            <button type="button" disabled={controlsDisabled} onClick={handleDrop}>
              Drop Claw
            </button>
            <button type="button" aria-pressed={isRotatedView} onClick={toggleSideView}>
              {isRotatedView ? 'Reset View' : 'Side View'}
            </button>
            <button type="button" disabled={isBusy} onClick={handleShufflePile}>
              Shuffle Pile
            </button>
          </div>
        </div>
      </div>

      {/* Caught Prize Reveal Strip */}
      {lastCaught && (
        <div className="claw-prize-card">
          <div className="claw-prize-card-left">
            <div className="claw-prize-badge-icon">
              <PrizeBadgeArt id={lastCaught.artId} size={44} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div className="claw-prize-card-label">Caught from the chute</div>
              <div className="claw-prize-card-name">{lastCaught.name}</div>
              <p className="claw-prize-card-desc">{lastCaught.tagline}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => onNavigate(lastCaught.targetPage)}
              className="wireframe-btn-peach claw-focus-ring"
              style={{ minHeight: '44px', padding: '10px 22px', fontSize: '0.95rem' }}
            >
              {lastCaught.ctaLabel}
            </button>
            <button
              type="button"
              onClick={() => setLastCaught(null)}
              className="claw-reset-btn claw-focus-ring"
              aria-label="Dismiss caught mascot card"
              style={{ width: '44px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
