import React, { useState, useRef, useEffect, useCallback } from 'react';
import ArrowIcon from './ArrowIcon';
import {
  DOLL_COUNT,
  INITIAL_COINS,
  COIN_QUESTS
} from '../utils/clawQuests';

const MIN_X = 12;
const MAX_X = 90;
const CHUTE_X = 12;
const START_X = 14;
const REST_Y = 13;
const TURN_SECONDS = 6;
const NUDGE_STEP = 1.6; // Fine micro-step for a quick tap or single arrow press
const MAX_MOVE_SPEED = 42; // Controlled horizontal cruise speed (% per sec)
const MOVE_ACCEL = 380; // Snappy initial response
const BRAKE_DECEL = 520; // Crisp mechanical brake so trolley stops without sliding too far
const RAD_TO_DEG = 180 / Math.PI;
const MAX_CABLE_RAD = (38 * Math.PI) / 180;
const MAX_HEAD_RAD = (26 * Math.PI) / 180;

function PrizeMascotArt({ id, size = 58 }) {
  if (id === 'knight') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <path d="M58 26 C56 14, 42 15, 45 26 Z" fill="#84CC16" />
        <path d="M58 26 C63 13, 78 14, 74 26 Z" fill="#A3E635" />
        <path d="M96 8 L104 12 L90 48 L82 44 Z" fill="#E2E8F0" stroke="#4A2511" strokeWidth="2" />
        <rect x="78" y="42" width="18" height="4" rx="2" fill="#FFC700" transform="rotate(24 78 42)" />
        <path
          d="M60 28 C34 24 18 44 20 69 C22 94 44 108 60 102 C76 108 98 94 100 69 C102 44 86 24 60 28 Z"
          fill="#FF6B81"
          stroke="#4A2511"
          strokeWidth="2.5"
        />
        <ellipse cx="49" cy="60" rx="6.5" ry="8.5" fill="#FFFFFF" />
        <ellipse cx="71" cy="60" rx="6.5" ry="8.5" fill="#FFFFFF" />
        <circle cx="50" cy="61" r="3.8" fill="#4A2511" />
        <circle cx="72" cy="61" r="3.8" fill="#4A2511" />
        <circle cx="51.5" cy="58.5" r="1.4" fill="#FFFFFF" />
        <circle cx="73.5" cy="58.5" r="1.4" fill="#FFFFFF" />
        <path d="M54 72 Q60 79 66 72 Z" fill="#991B1B" />
        <path d="M26 86 Q60 95 94 84" stroke="#4A2511" strokeWidth="5" strokeLinecap="round" />
        <rect x="55" y="84" width="10" height="8" rx="2" fill="#FFC700" />
        <path
          d="M20 72 L46 72 C47 93 38 108 33 114 C28 108 19 93 20 72 Z"
          fill="#CBD5E1"
          stroke="#4A2511"
          strokeWidth="2.5"
        />
        <line x1="33" y1="74" x2="33" y2="111" stroke="#64748B" strokeWidth="2" />
        <rect x="46" y="102" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
        <rect x="46" y="108" width="8" height="3.5" fill="#E11D48" />
        <rect x="66" y="102" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
        <rect x="66" y="108" width="8" height="3.5" fill="#E11D48" />
      </svg>
    );
  }

  if (id === 'researcher') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <path d="M60 26 C57 14, 44 15, 47 26 Z" fill="#84CC16" />
        <path d="M60 26 C64 14, 78 15, 74 26 Z" fill="#A3E635" />
        <path
          d="M60 28 C34 24 18 44 20 69 C22 94 44 108 60 102 C76 108 98 94 100 69 C102 44 86 24 60 28 Z"
          fill="#FF6B81"
          stroke="#4A2511"
          strokeWidth="2.5"
        />
        <circle cx="48" cy="54" r="11" fill="#E0F2FE" stroke="#4A2511" strokeWidth="2.8" />
        <circle cx="72" cy="54" r="11" fill="#E0F2FE" stroke="#4A2511" strokeWidth="2.8" />
        <line x1="59" y1="54" x2="61" y2="54" stroke="#4A2511" strokeWidth="2.8" />
        <circle cx="48" cy="54" r="3.5" fill="#4A2511" />
        <circle cx="72" cy="54" r="3.5" fill="#4A2511" />
        <path d="M55 72 Q60 77 65 72" stroke="#4A2511" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="66" y="76" width="28" height="22" rx="4" fill="#78350F" stroke="#4A2511" strokeWidth="2" />
        <rect x="77" y="83" width="6" height="4" rx="1" fill="#FFC700" />
        <rect x="46" y="102" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
        <rect x="46" y="108" width="8" height="3.5" fill="#E11D48" />
        <rect x="66" y="102" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
        <rect x="66" y="108" width="8" height="3.5" fill="#E11D48" />
      </svg>
    );
  }

  if (id === 'orange') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <path d="M60 28 C64 14, 80 15, 76 29 C69 29, 64 28, 60 28 Z" fill="#65A30D" stroke="#4A2511" strokeWidth="2" />
        <circle cx="60" cy="68" r="38" fill="#FF6A3D" stroke="#4A2511" strokeWidth="2.5" />
        <ellipse cx="48" cy="64" rx="6.5" ry="8.5" fill="#FFFFFF" stroke="#4A2511" strokeWidth="2" />
        <ellipse cx="70" cy="64" rx="6.5" ry="8.5" fill="#FFFFFF" stroke="#4A2511" strokeWidth="2" />
        <circle cx="49" cy="64" r="3.5" fill="#4A2511" />
        <circle cx="71" cy="64" r="3.5" fill="#4A2511" />
        <path d="M53 78 Q60 85 67 78" stroke="#4A2511" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="47" y="105" width="7" height="14" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
        <rect x="66" y="105" width="7" height="14" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
      </svg>
    );
  }

  if (id === 'banana') {
    return (
      <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
        <path
          d="M78 24 C89 50 70 86 26 94 C18 94 14 84 24 78 C55 69 70 46 66 28 Z"
          fill="#FFC700"
          stroke="#4A2511"
          strokeWidth="2.5"
        />
        <path
          d="M88 32 C102 60 81 100 34 108 C24 108 20 97 30 91 C64 81 80 54 76 34 Z"
          fill="#FBBF24"
          stroke="#4A2511"
          strokeWidth="2.5"
        />
        <circle cx="56" cy="82" r="6" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.8" />
        <circle cx="70" cy="78" r="6" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.8" />
        <circle cx="56" cy="82" r="2.8" fill="#4A2511" />
        <circle cx="70" cy="78" r="2.8" fill="#4A2511" />
        <path d="M60 92 Q65 96 70 91" stroke="#4A2511" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 120 130" fill="none" aria-hidden="true">
      <path d="M60 28 C57 16, 44 17, 47 28 Z" fill="#84CC16" />
      <path d="M60 28 C64 16, 78 17, 74 28 Z" fill="#A3E635" />
      <path
        d="M60 30 C35 26 20 46 22 70 C24 94 45 107 60 101 C75 107 96 94 98 70 C100 46 85 26 60 30 Z"
        fill="#FF6B81"
        stroke="#4A2511"
        strokeWidth="2.5"
      />
      <ellipse cx="49" cy="63" rx="6.5" ry="8" fill="#FFFFFF" />
      <ellipse cx="71" cy="63" rx="6.5" ry="8" fill="#FFFFFF" />
      <circle cx="50" cy="64" r="3.5" fill="#4A2511" />
      <circle cx="72" cy="64" r="3.5" fill="#4A2511" />
      <ellipse cx="38" cy="73" rx="4.5" ry="2.8" fill="#FF3B5C" opacity="0.55" />
      <ellipse cx="82" cy="73" rx="4.5" ry="2.8" fill="#FF3B5C" opacity="0.55" />
      <path d="M54 73 Q60 80 66 73 Z" fill="#991B1B" />
      <rect x="46" y="101" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
      <rect x="46" y="107" width="8" height="3.5" fill="#E11D48" />
      <rect x="66" y="101" width="8" height="17" rx="3" fill="#FFFFFF" stroke="#4A2511" strokeWidth="1.6" />
      <rect x="66" y="107" width="8" height="3.5" fill="#E11D48" />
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
  const [statusMessage, setStatusMessage] = useState(
    'Arrow keys (← →) to aim, ↓ or Space to drop. 3 coins, 6s per drop.'
  );

  const [renderState, setRenderState] = useState({
    clawX: START_X,
    clawY: REST_Y,
    clawTilt: 0,
    headTilt: 0,
    clawOpen: 28,
    phase: 'idle',
    grabbedId: null,
    gripShaky: false,
    releaseDropY: REST_Y,
    slippedPrize: null
  });

  const shellRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);
  const prizesRef = useRef(prizes);
  const caughtIdsRef = useRef(caughtIds);
  const coinsRef = useRef(coins);
  const moveDirRef = useRef(0);
  const pressedKeysRef = useRef(new Set());
  const pointerActiveDirRef = useRef(0);
  const moveStartRef = useRef({ time: 0, x: START_X, dir: 0 });
  const nudgeTargetXRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const showEarnPanelRef = useRef(false);
  const lastCaughtRef = useRef(null);

  const simRef = useRef({
    clawX: START_X,
    velX: 0,
    clawY: REST_Y,
    dropTargetY: 64,
    dropSwingTilt: 0,
    // Compound pendulum state (radians): hanging cable + loose-jointed pincer head
    cableAngle: 0,
    cableAngVel: 0,
    headAngle: 0,
    headAngVel: 0,
    clawOpen: 28,
    phase: 'idle',
    phaseTimer: 0,
    grabbedId: null,
    gripShaky: false,
    willSlip: false,
    slipStage: null,
    slipThreshold: 0,
    releaseDropY: REST_Y,
    releaseVelY: 0,
    slipped: null,
    turnTimer: null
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

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const syncRender = useCallback(() => {
    const s = simRef.current;
    setRenderState({
      clawX: s.clawX,
      clawY: s.clawY,
      clawTilt: s.cableAngle * RAD_TO_DEG,
      headTilt: s.headAngle * RAD_TO_DEG,
      clawOpen: s.clawOpen,
      phase: s.phase,
      grabbedId: s.grabbedId,
      gripShaky: s.gripShaky,
      releaseDropY: s.releaseDropY,
      slippedPrize: s.slipped
        ? { id: s.slipped.id, artId: s.slipped.artId, x: s.slipped.x, y: s.slipped.y, rot: s.slipped.rot }
        : null
    });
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
      s.dropSwingTilt =
        Math.abs(s.cableAngle * RAD_TO_DEG) + Math.abs(s.headAngle * RAD_TO_DEG) * 0.5;

      // Subtle mechanical release jolt when the winch unlocks
      if (!reducedMotionRef.current) {
        s.cableAngVel += (Math.random() - 0.5) * 1.1;
        s.headAngVel += (Math.random() - 0.5) * 1.8;
      }

      const available = prizesRef.current.filter((p) => !caughtIdsRef.current.includes(p.id));
      const nearTop = available.some((p) => p.layer === 'top' && Math.abs(p.x - s.clawX) <= 4.0);
      const nearMid = available.some((p) => p.layer === 'mid' && Math.abs(p.x - s.clawX) <= 4.0);
      s.dropTargetY = nearTop ? 53 : nearMid ? 59 : 66;

      moveDirRef.current = 0;
      pointerActiveDirRef.current = 0;
      pressedKeysRef.current.clear();
      nudgeTargetXRef.current = null;
      s.turnTimer = null;
      setTurnTimeLeft(null);
      s.phase = 'dropping';
      s.phaseTimer = 0;
      setStatusMessage(
        reason === 'timeout'
          ? 'Time up! Auto-dropping claw...'
          : 'Dropping claw... steady prongs!'
      );
    },
    [onSpendCoin]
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

      if (s.slipped) {
        s.slipped.velY += 245 * speedMult * dt;
        s.slipped.y += s.slipped.velY * dt;
        if (!reduced) {
          s.slipped.rot += 190 * dt;
        }
        s.slipped.x += (s.slipped.targetX - s.slipped.x) * Math.min(1, 5.5 * dt);

        if (s.slipped.y >= 78) {
          const landed = s.slipped;
          s.slipped = null;
          setPrizes((prev) => {
            const updated = prev.map((p) =>
              p.id === landed.id
                ? {
                    ...p,
                    x: +landed.targetX.toFixed(1),
                    tilt: reduced ? 0 : +((Math.random() - 0.5) * 44).toFixed(1)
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

        if (moveDirRef.current !== 0) {
          nudgeTargetXRef.current = null;
          s.velX += moveDirRef.current * accel * dt;
          s.velX = Math.max(-maxSpeed, Math.min(maxSpeed, s.velX));
        } else if (nudgeTargetXRef.current !== null) {
          const diff = nudgeTargetXRef.current - s.clawX;
          if (Math.abs(diff) <= 0.12) {
            s.clawX = nudgeTargetXRef.current;
            s.velX = 0;
            nudgeTargetXRef.current = null;
          } else {
            const desiredVel = Math.sign(diff) * Math.min(maxSpeed * 0.72, Math.abs(diff) * 16);
            s.velX += (desiredVel - s.velX) * Math.min(1, 24 * dt);
          }
        } else if (Math.abs(s.velX) > 0.2) {
          const decel = Math.sign(s.velX) * brake * dt;
          if (Math.abs(decel) >= Math.abs(s.velX)) {
            s.velX = 0;
          } else {
            s.velX -= decel;
          }
        } else {
          s.velX = 0;
        }

        s.clawX += s.velX * dt;
        if (s.clawX <= MIN_X) {
          s.clawX = MIN_X;
          if (s.velX < -4 && !reduced) {
            // Hard bumper hit kicks the hanging claw back hard
            s.cableAngVel += Math.min(3.4, Math.abs(s.velX) * 0.08);
            s.headAngVel += Math.min(4.0, Math.abs(s.velX) * 0.1);
          }
          if (s.velX < 0) s.velX = 0;
          if (nudgeTargetXRef.current !== null && nudgeTargetXRef.current <= MIN_X) {
            nudgeTargetXRef.current = null;
          }
        } else if (s.clawX >= MAX_X) {
          s.clawX = MAX_X;
          if (s.velX > 4 && !reduced) {
            s.cableAngVel -= Math.min(3.4, Math.abs(s.velX) * 0.08);
            s.headAngVel -= Math.min(4.0, Math.abs(s.velX) * 0.1);
          }
          if (s.velX > 0) s.velX = 0;
          if (nudgeTargetXRef.current !== null && nudgeTargetXRef.current >= MAX_X) {
            nudgeTargetXRef.current = null;
          }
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
        s.clawX = Math.max(MIN_X, Math.min(MAX_X, s.clawX + s.velX * dt));
        s.clawOpen += (42 - s.clawOpen) * Math.min(1, 12 * dt);
        s.clawY += 76 * speedMult * dt;
        if (s.clawY >= s.dropTargetY) {
          s.clawY = s.dropTargetY;
          s.velX = 0;
          if (!reduced) {
            // Sudden touchdown jolt when pincers hit the plushie pile
            s.cableAngVel += (Math.random() - 0.5) * 2.2;
            s.headAngVel += (Math.random() - 0.5) * 3.8;
          }
          s.phase = 'closing';
          s.phaseTimer = 0;
        }
      } else if (s.phase === 'closing') {
        s.phaseTimer += dt * speedMult;
        s.clawOpen += (11 - s.clawOpen) * Math.min(1, 15 * dt);

        if (s.phaseTimer >= 0.34) {
          // Real geometric grab offset from the swinging cable + loose pincer head
          const swingOffset = reduced
            ? 0
            : Math.sin(s.cableAngle) * (s.clawY * 0.34) + Math.sin(s.headAngle) * 1.9;
          const effectiveX = s.clawX + swingOffset;

          const available = prizesRef.current.filter((p) => !caughtIdsRef.current.includes(p.id));
          const layerPriority = { top: 0, mid: 1, floor: 2 };
          let best = null;
          let bestScore = Infinity;
          let bestDist = Infinity;

          for (const p of available) {
            const dist = Math.abs(p.x - effectiveX);
            const score = dist + layerPriority[p.layer] * 0.45;
            if (score < bestScore) {
              bestScore = score;
              bestDist = dist;
              best = p;
            }
          }

          const swingPenalty = !reduced && s.dropSwingTilt > 4.5 ? 0.14 : 0;
          const buriedPenalty =
            best &&
            best.layer !== 'top' &&
            available.some(
              (other) =>
                other.id !== best.id &&
                layerPriority[other.layer] < layerPriority[best.layer] &&
                Math.abs(other.x - best.x) < 5.5
            )
              ? 0.14
              : 0;

          if (best && bestDist <= 0.95) {
            const slipChance = Math.min(0.92, 0.76 + swingPenalty + buriedPenalty);
            const willSlip = Math.random() < slipChance;
            s.grabbedId = best.id;
            s.gripShaky = willSlip;
            s.willSlip = willSlip;
            s.slipStage = Math.random() < 0.48 ? 'lifting' : 'returning';
            s.slipThreshold =
              s.slipStage === 'lifting'
                ? 17 + Math.random() * 22
                : 15 + Math.random() * 26;
            setStatusMessage(
              willSlip
                ? `Hooked ${best.name}... weak arcade prongs shaking!`
                : `Pinpoint lock on ${best.name}! Holding tight...`
            );
          } else if (best && bestDist <= 2.45) {
            const slipChance = Math.min(0.97, 0.94 + swingPenalty * 0.3);
            const willSlip = Math.random() < slipChance;
            s.grabbedId = best.id;
            s.gripShaky = true;
            s.willSlip = willSlip;
            s.slipStage = Math.random() < 0.65 ? 'lifting' : 'returning';
            s.slipThreshold =
              s.slipStage === 'lifting'
                ? 22 + Math.random() * 22
                : 18 + Math.random() * 28;
            setStatusMessage(`Clipped the edge of ${best.name}... prongs losing grip!`);
          } else if (best && bestDist <= 6.5) {
            s.grabbedId = null;
            const nudgeDir = best.x >= effectiveX ? 1 : -1;
            const nudgedX = Math.max(29, Math.min(89, +(best.x + nudgeDir * 3.8).toFixed(1)));
            if (!reduced) {
              // Bumping a doll kicks the loose claw sideways
              s.cableAngVel -= nudgeDir * 2.1;
              s.headAngVel -= nudgeDir * 3.6;
            }
            setPrizes((prev) => {
              const updated = prev.map((p) =>
                p.id === best.id
                  ? { ...p, x: nudgedX, tilt: reduced ? 0 : +(nudgeDir * (20 + Math.random() * 14)).toFixed(1) }
                  : p
              );
              prizesRef.current = updated;
              return updated;
            });
            setStatusMessage(`Knocked ${best.name} sideways! Let the claw stop swinging and hit dead-center.`);
          } else {
            s.grabbedId = null;
            setStatusMessage('Empty grab! Steady the swing and aim directly over a top doll.');
          }

          s.phase = 'lifting';
          s.phaseTimer = 0;
        }
      } else if (s.phase === 'lifting') {
        const liftSpeed = s.grabbedId ? (s.gripShaky ? 36 : 46) : 68;
        s.clawY -= liftSpeed * speedMult * dt;

        if (s.grabbedId && s.willSlip) {
          s.clawOpen += (22 - s.clawOpen) * Math.min(1, 2.8 * dt);
        }

        if (s.grabbedId && s.willSlip && s.slipStage === 'lifting' && s.clawY <= s.slipThreshold) {
          const slippedItem = prizesRef.current.find((p) => p.id === s.grabbedId);
          const shift = (Math.random() - 0.5) * 9;
          const landX = Math.max(29, Math.min(89, s.clawX + shift));
          s.slipped = {
            id: s.grabbedId,
            artId: slippedItem?.artId || 'knight',
            x: s.clawX,
            y: s.clawY + 12,
            velY: 12,
            rot: 0,
            targetX: landX
          };
          s.grabbedId = null;
          s.willSlip = false;
          s.gripShaky = false;
          s.clawOpen = 40;
          if (!reduced) {
            // Sudden weight loss makes the empty claw recoil & whip
            s.cableAngVel += (Math.random() - 0.5) * 4.2;
            s.headAngVel += (Math.random() - 0.5) * 6.5;
          }
          if (slippedItem) {
            setStatusMessage(`Slipped! ${slippedItem.name} dropped right back onto the pile.`);
          }
        }

        if (s.clawY <= REST_Y) {
          s.clawY = REST_Y;
          if (!reduced) {
            s.cableAngVel += (Math.random() - 0.5) * 1.4;
          }
          if (s.grabbedId) {
            s.phase = 'returning';
          } else {
            s.phase = 'idle';
            if (coinsRef.current <= 0 && caughtIdsRef.current.length < DOLL_COUNT) {
              setStatusMessage('Out of coins! Read more of Buah Pikiran to earn extra coins.');
            }
          }
        }
      } else if (s.phase === 'returning') {
        const diff = CHUTE_X - s.clawX;
        const moveStep = Math.sign(diff) * Math.min(Math.abs(diff), 42 * speedMult * dt);
        s.velX = moveStep / dt;
        s.clawX += moveStep;

        if (s.grabbedId && s.willSlip) {
          s.clawOpen += (24 - s.clawOpen) * Math.min(1, 2.6 * dt);
        }

        if (s.grabbedId && s.willSlip && s.slipStage === 'returning' && s.clawX <= s.slipThreshold && s.clawX >= 29) {
          const slippedItem = prizesRef.current.find((p) => p.id === s.grabbedId);
          const landX = Math.max(29, Math.min(89, s.clawX));
          s.slipped = {
            id: s.grabbedId,
            artId: slippedItem?.artId || 'knight',
            x: s.clawX,
            y: REST_Y + 12,
            velY: 14,
            rot: 0,
            targetX: landX
          };
          s.grabbedId = null;
          s.willSlip = false;
          s.gripShaky = false;
          s.clawOpen = 40;
          s.velX = 0;
          s.phase = 'idle';
          if (!reduced) {
            s.cableAngVel += (Math.random() - 0.5) * 4.5;
            s.headAngVel += (Math.random() - 0.5) * 6.8;
          }
          if (slippedItem) {
            setStatusMessage(
              coinsRef.current <= 0
                ? `${slippedItem.name} slipped inches from the chute! Explore pages to earn more coins.`
                : `${slippedItem.name} slipped inches from the chute! Brutal arcade prongs.`
            );
          }
        } else if (Math.abs(diff) <= 0.7) {
          s.clawX = CHUTE_X;
          s.velX = 0;
          s.phase = 'releasing';
          s.phaseTimer = 0;
          s.releaseDropY = REST_Y + 9;
          s.releaseVelY = 0;
        }
      } else if (s.phase === 'releasing') {
        s.phaseTimer += dt * speedMult;
        s.clawOpen += (42 - s.clawOpen) * Math.min(1, 14 * dt);
        s.releaseVelY += 235 * speedMult * dt;
        s.releaseDropY += s.releaseVelY * dt;

        if (s.releaseDropY >= 86) {
          const deliveredId = s.grabbedId;
          const deliveredPrize = prizesRef.current.find((p) => p.id === deliveredId);
          s.grabbedId = null;
          s.gripShaky = false;
          s.willSlip = false;
          s.phase = 'idle';
          s.releaseDropY = REST_Y;

          if (deliveredPrize) {
            const nextCaught = caughtIdsRef.current.includes(deliveredId)
              ? caughtIdsRef.current
              : [...caughtIdsRef.current, deliveredId];
            caughtIdsRef.current = nextCaught;
            setCaughtIds(nextCaught);
            setLastCaught(deliveredPrize);
            const remaining = DOLL_COUNT - nextCaught.length;
            if (remaining === 0) {
              setStatusMessage(`Legendary! You cleared all ${DOLL_COUNT} random dolls!`);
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

      // Real-life unstable compound pendulum physics (fixed sub-stepping for crisp, lively swing)
      const accelX = (s.velX - prevVelX) / dt;
      if (reduced) {
        s.cableAngle = 0;
        s.cableAngVel = 0;
        s.headAngle = 0;
        s.headAngVel = 0;
      } else {
        const subSteps = Math.max(1, Math.ceil(dt / 0.008));
        const h = dt / subSteps;
        const g = 11.4;
        const cableLength = 0.24 + (s.clawY / 100) * 0.96;
        // Low realistic damping so the claw keeps swinging naturally across 6-8 beats after stopping
        const cableDamp = s.grabbedId ? 1.15 : 0.88;
        const accelDrive = Math.max(-7.2, Math.min(7.2, accelX * 0.0155));

        for (let i = 0; i < subSteps; i += 1) {
          const rattle =
            s.gripShaky && s.grabbedId
              ? Math.sin(now * 0.041) * 14 + Math.sin(now * 0.097) * 8
              : 0;

          // Primary hanging cable pendulum driven by gravity + trolley horizontal acceleration
          const cableAlpha =
            -(g / cableLength) * Math.sin(s.cableAngle) -
            (accelDrive / cableLength) * Math.cos(s.cableAngle) -
            cableDamp * s.cableAngVel;

          s.cableAngVel += cableAlpha * h;
          s.cableAngle += s.cableAngVel * h;

          if (s.cableAngle > MAX_CABLE_RAD) {
            s.cableAngle = MAX_CABLE_RAD;
            if (s.cableAngVel > 0) s.cableAngVel *= -0.45;
          } else if (s.cableAngle < -MAX_CABLE_RAD) {
            s.cableAngle = -MAX_CABLE_RAD;
            if (s.cableAngVel < 0) s.cableAngVel *= -0.45;
          }

          // Secondary loose-jointed pincer head lagging behind the cable's angular whip
          const headAlpha =
            -52 * Math.sin(s.headAngle) -
            cableAlpha * 0.44 -
            3.1 * s.headAngVel +
            rattle;

          s.headAngVel += headAlpha * h;
          s.headAngle += s.headAngVel * h;

          if (s.headAngle > MAX_HEAD_RAD) {
            s.headAngle = MAX_HEAD_RAD;
            if (s.headAngVel > 0) s.headAngVel *= -0.4;
          } else if (s.headAngle < -MAX_HEAD_RAD) {
            s.headAngle = -MAX_HEAD_RAD;
            if (s.headAngVel < 0) s.headAngVel *= -0.4;
          }
        }
      }

      syncRender();

      const isSettled =
        s.phase === 'idle' &&
        moveDirRef.current === 0 &&
        nudgeTargetXRef.current === null &&
        Math.abs(s.velX) < 0.05 &&
        s.turnTimer === null &&
        s.slipped === null &&
        Math.abs(s.cableAngle) < 0.0025 &&
        Math.abs(s.cableAngVel) < 0.01 &&
        Math.abs(s.headAngle) < 0.003 &&
        Math.abs(s.headAngVel) < 0.01 &&
        Math.abs(s.clawOpen - 28) < 0.2;

      if (isSettled) {
        s.velX = 0;
        s.cableAngle = 0;
        s.cableAngVel = 0;
        s.headAngle = 0;
        s.headAngVel = 0;
        s.clawOpen = 28;
        syncRender();
        rafRef.current = null;
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [setCaughtIds, setPrizes, syncRender, triggerDropInternal]);

  const startMove = useCallback(
    (dir) => {
      const s = simRef.current;
      if (s.phase !== 'idle') return;
      if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
      setShowEarnPanel(false);
      nudgeTargetXRef.current = null;
      moveDirRef.current = dir;
      moveStartRef.current = { time: performance.now(), x: s.clawX, dir };

      if (s.turnTimer === null && !reducedMotionRef.current) {
        s.turnTimer = TURN_SECONDS;
        setTurnTimeLeft(TURN_SECONDS);
      }
      ensureLoop();
    },
    [ensureLoop]
  );

  const stopMove = useCallback(
    (dir) => {
      const s = simRef.current;
      if (dir !== undefined && moveDirRef.current !== dir) return;

      const heldMs = performance.now() - moveStartRef.current.time;
      const movedDist = Math.abs(s.clawX - moveStartRef.current.x);

      moveDirRef.current = 0;

      // Guarantee a crisp, exact micro-nudge on very quick taps without causing extra sliding
      if (
        s.phase === 'idle' &&
        moveStartRef.current.dir !== 0 &&
        heldMs < 130 &&
        movedDist < NUDGE_STEP * 0.75
      ) {
        nudgeTargetXRef.current = Math.max(
          MIN_X,
          Math.min(MAX_X, moveStartRef.current.x + moveStartRef.current.dir * NUDGE_STEP)
        );
        ensureLoop();
      }
    },
    [ensureLoop]
  );

  const handleSteerKeyClick = useCallback(
    (dir, e) => {
      // Only handle keyboard Enter/Space activation (e.detail === 0); mouse/touch already handled by pointerDown/Up
      if (e.detail !== 0) return;
      const s = simRef.current;
      if (s.phase !== 'idle') return;
      if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
      setShowEarnPanel(false);
      if (s.turnTimer === null && !reducedMotionRef.current) {
        s.turnTimer = TURN_SECONDS;
        setTurnTimeLeft(TURN_SECONDS);
      }
      const base = nudgeTargetXRef.current !== null ? nudgeTargetXRef.current : s.clawX;
      nudgeTargetXRef.current = Math.max(MIN_X, Math.min(MAX_X, base + dir * NUDGE_STEP));
      ensureLoop();
    },
    [ensureLoop]
  );

  const handleDrop = useCallback(() => {
    triggerDropInternal('manual');
    ensureLoop();
  }, [triggerDropInternal, ensureLoop]);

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

  const handleShufflePile = () => {
    if (simRef.current.phase !== 'idle') return;
    onResetPile();
    setLastCaught(null);
    moveDirRef.current = 0;
    pointerActiveDirRef.current = 0;
    pressedKeysRef.current.clear();
    nudgeTargetXRef.current = null;
    simRef.current.turnTimer = null;
    simRef.current.clawX = START_X;
    simRef.current.velX = 0;
    simRef.current.cableAngle = 0;
    simRef.current.cableAngVel = 0;
    simRef.current.headAngle = 0;
    simRef.current.headAngVel = 0;
    setTurnTimeLeft(null);
    syncRender();
    setStatusMessage(`Shuffled a fresh pile of ${DOLL_COUNT} dolls! Coins carry over.`);
  };

  // Global keyboard arrow controls so users can play immediately without clicking to focus first
  useEffect(() => {
    const isTypingTarget = (target) => {
      if (!target || typeof target.tagName !== 'string') return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const getDirectionFromKey = (key) => {
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') return -1;
      if (key === 'ArrowRight' || key === 'd' || key === 'D') return 1;
      return 0;
    };

    const resolveKeyDirection = () => {
      const keys = pressedKeysRef.current;
      let lastDir = 0;
      keys.forEach((k) => {
        const d = getDirectionFromKey(k);
        if (d !== 0) lastDir = d;
      });
      return lastDir;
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

      const dir = getDirectionFromKey(e.key);
      if (dir !== 0) {
        if (simRef.current.phase !== 'idle') return;
        if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
        e.preventDefault();
        if (e.repeat) return;
        pressedKeysRef.current.add(e.key);
        startMove(dir);
        return;
      }

      if (e.key === 'ArrowDown') {
        if (simRef.current.phase !== 'idle') return;
        if (coinsRef.current <= 0 || caughtIdsRef.current.length >= DOLL_COUNT) return;
        e.preventDefault();
        if (!e.repeat) handleDrop();
        return;
      }

      if (e.key === ' ') {
        const tag = e.target?.tagName?.toLowerCase();
        const isNativeControl = tag === 'button' || tag === 'a';
        if (!isNativeControl && simRef.current.phase === 'idle') {
          if (coinsRef.current > 0 && caughtIdsRef.current.length < DOLL_COUNT) {
            e.preventDefault();
            if (!e.repeat) handleDrop();
          }
        }
        return;
      }

      if (e.key === 'Enter') {
        const tag = e.target?.tagName?.toLowerCase();
        if (tag !== 'button' && tag !== 'a' && simRef.current.phase === 'idle') {
          if (coinsRef.current > 0 && caughtIdsRef.current.length < DOLL_COUNT) {
            e.preventDefault();
            handleDrop();
          }
        }
      }
    };

    const onKeyUp = (e) => {
      const dir = getDirectionFromKey(e.key);
      if (dir === 0) return;
      pressedKeysRef.current.delete(e.key);
      const nextDir = resolveKeyDirection();
      if (nextDir !== 0) {
        startMove(nextDir);
      } else if (pointerActiveDirRef.current === 0) {
        stopMove(dir);
      }
    };

    const clearInputs = () => {
      pressedKeysRef.current.clear();
      pointerActiveDirRef.current = 0;
      moveDirRef.current = 0;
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
  }, [handleDrop, startMove, stopMove]);

  const isBusy = renderState.phase !== 'idle';
  const allCaught = caughtIds.length === DOLL_COUNT;
  const outOfCoins = coins <= 0 && !allCaught && !isBusy && !renderState.slippedPrize;
  const controlsDisabled = isBusy || allCaught || coins <= 0;
  const grabbedPrize = prizes.find((p) => p.id === renderState.grabbedId);
  const timerUrgent = turnTimeLeft !== null && turnTimeLeft <= 2;

  const unclaimedQuests = COIN_QUESTS.filter((q) => !completedQuestIds.includes(q.id));
  const allQuestsCompleted = unclaimedQuests.length === 0;
  const layerOrder = { top: 5, mid: 6, floor: 7 };

  return (
    <div
      ref={shellRef}
      className="claw-hero-shell"
      role="region"
      aria-label="Buah Pikiran arcade claw machine with 14 randomly generated dolls. Use Left and Right arrow keys to aim, Down arrow or Space to drop within 6 seconds, and read pages on the site to earn more coins."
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

      {/* Interactive Arcade Claw Machine Cabinet */}
      <div className="claw-cabinet">
        <div className="claw-cabinet-top">
          <span className="claw-cabinet-title">CATCH A MASCOT</span>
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
              title="See how to earn more coins by reading the website"
            >
              {coins} {coins === 1 ? 'Coin' : 'Coins'}{!allQuestsCompleted ? ' +' : ''}
            </button>
            <span className="claw-score-readout" aria-live="polite">
              {caughtIds.length}/{DOLL_COUNT}
            </span>
          </div>
        </div>

        {/* Glass Playfield Window */}
        <div className="claw-stage claw-stage-arcade">
          <div className="claw-rail" aria-hidden="true" />

          {/* Moving Trolley + Braided Cable + Mechanical Pincer */}
          <div
            className="claw-trolley-anchor"
            style={{ left: `${renderState.clawX}%` }}
            aria-hidden="true"
          >
            <div className="claw-trolley">
              <div className="claw-trolley-wheel" />
              <div className="claw-trolley-wheel" />
            </div>

            <div
              className="claw-pendulum"
              style={{
                height: `${renderState.clawY}%`,
                transform: `rotate(${renderState.clawTilt.toFixed(2)}deg)`
              }}
            >
              <div className="claw-cable" />

              <div
                className="claw-head-wrap"
                style={{
                  transform: `translateX(-50%) rotate(${renderState.headTilt.toFixed(2)}deg)`
                }}
              >
                <svg width="74" height="58" viewBox="0 0 74 58" fill="none" style={{ overflow: 'visible' }}>
                  <g
                    style={{
                      transformOrigin: '29px 14px',
                      transform: `rotate(${renderState.clawOpen}deg)`
                    }}
                  >
                    <path
                      d="M29 14 L13 30 L22 49"
                      stroke="#4A2511"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M29 14 L13 30 L22 49"
                      stroke="#E2E8F0"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  <g
                    style={{
                      transformOrigin: '45px 14px',
                      transform: `rotate(${-renderState.clawOpen}deg)`
                    }}
                  >
                    <path
                      d="M45 14 L61 30 L52 49"
                      stroke="#4A2511"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M45 14 L61 30 L52 49"
                      stroke="#E2E8F0"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  <rect x="24" y="4" width="26" height="15" rx="7" fill="#FFC700" stroke="#4A2511" strokeWidth="3" />
                  <circle cx="37" cy="11.5" r="3" fill="#4A2511" />
                </svg>

                {grabbedPrize && renderState.phase !== 'releasing' && (
                  <div
                    className="claw-carried-prize"
                    style={{
                      transform: `translateX(-50%) rotate(${renderState.gripShaky ? '18deg' : '0deg'})`
                    }}
                  >
                    <PrizeMascotArt id={grabbedPrize.artId} size={56} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Falling Doll Dropping into the Chute during Release */}
          {grabbedPrize && renderState.phase === 'releasing' && (
            <div
              className="claw-falling-prize"
              style={{
                left: `${CHUTE_X}%`,
                top: `${renderState.releaseDropY}%`
              }}
              aria-hidden="true"
            >
              <PrizeMascotArt id={grabbedPrize.artId} size={54} />
            </div>
          )}

          {/* Slipped Doll Tumbling Back to the Mound */}
          {renderState.slippedPrize && (
            <div
              className="claw-falling-prize"
              style={{
                left: `${renderState.slippedPrize.x}%`,
                top: `${renderState.slippedPrize.y}%`,
                transform: `translate(-50%, -50%) rotate(${renderState.slippedPrize.rot.toFixed(1)}deg)`
              }}
              aria-hidden="true"
            >
              <PrizeMascotArt id={renderState.slippedPrize.artId} size={56} />
            </div>
          )}

          {/* Left Prize Drop Chute Box */}
          <div className="claw-chute" aria-hidden="true">
            <div className="claw-chute-lip">PRIZE</div>
            <div className="claw-chute-slot" />
          </div>

          {/* Randomly Generated 3-Layer Mound of 14 Dolls */}
          {prizes.map((prize) => {
            const isCaught = caughtIds.includes(prize.id);
            const isGrabbed = renderState.grabbedId === prize.id;
            const isSlipping = renderState.slippedPrize?.id === prize.id;
            if (isCaught || isGrabbed || isSlipping) return null;

            return (
              <div
                key={prize.id}
                className={`claw-floor-prize claw-layer-${prize.layer}`}
                style={{
                  left: `${prize.x}%`,
                  bottom: `${prize.bottomPx}px`,
                  zIndex: layerOrder[prize.layer],
                  transform: `translateX(-50%) rotate(${prize.tilt}deg)`
                }}
                aria-hidden="true"
              >
                <PrizeMascotArt
                  id={prize.artId}
                  size={prize.layer === 'top' ? 54 : prize.layer === 'mid' ? 56 : 60}
                />
                {prize.layer === 'floor' && <div className="claw-prize-shadow" />}
              </div>
            );
          })}

          {/* Victory Empty-Cabinet Overlay */}
          {allCaught && !isBusy && (
            <div className="claw-overlay-box">
              <p className="claw-overlay-heading">All {DOLL_COUNT} dolls caught!</p>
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

          {/* Cabinet Floor Base */}
          <div className="claw-floor" aria-hidden="true" />
        </div>

        {/* Arcade Control Deck */}
        <div className="claw-control-deck">
          <div className="claw-controls-row">
            <button
              type="button"
              className="claw-steer-btn claw-focus-ring"
              disabled={controlsDisabled}
              onPointerDown={() => {
                pointerActiveDirRef.current = -1;
                startMove(-1);
              }}
              onPointerUp={() => {
                pointerActiveDirRef.current = 0;
                stopMove(-1);
              }}
              onPointerLeave={() => {
                if (pointerActiveDirRef.current === -1) {
                  pointerActiveDirRef.current = 0;
                  stopMove(-1);
                }
              }}
              onPointerCancel={() => {
                if (pointerActiveDirRef.current === -1) {
                  pointerActiveDirRef.current = 0;
                  stopMove(-1);
                }
              }}
              onClick={(e) => handleSteerKeyClick(-1, e)}
              aria-label="Move claw left"
            >
              <ArrowIcon direction="left" size={20} strokeWidth={3.4} />
            </button>

            <button
              type="button"
              className="claw-drop-btn claw-focus-ring"
              disabled={controlsDisabled}
              onClick={handleDrop}
            >
              {isBusy ? 'Grabbing...' : 'Drop Claw'}
            </button>

            <button
              type="button"
              className="claw-steer-btn claw-focus-ring"
              disabled={controlsDisabled}
              onPointerDown={() => {
                pointerActiveDirRef.current = 1;
                startMove(1);
              }}
              onPointerUp={() => {
                pointerActiveDirRef.current = 0;
                stopMove(1);
              }}
              onPointerLeave={() => {
                if (pointerActiveDirRef.current === 1) {
                  pointerActiveDirRef.current = 0;
                  stopMove(1);
                }
              }}
              onPointerCancel={() => {
                if (pointerActiveDirRef.current === 1) {
                  pointerActiveDirRef.current = 0;
                  stopMove(1);
                }
              }}
              onClick={(e) => handleSteerKeyClick(1, e)}
              aria-label="Move claw right"
            >
              <ArrowIcon direction="right" size={20} strokeWidth={3.4} />
            </button>

            <button
              type="button"
              className="claw-reset-btn claw-focus-ring"
              disabled={isBusy}
              onClick={handleShufflePile}
            >
              Shuffle Pile
            </button>
          </div>

          <p className="claw-status-text" role="status" aria-live="polite">
            {statusMessage}
          </p>
        </div>
      </div>

      {/* Caught Prize Reveal Strip */}
      {lastCaught && (
        <div className="claw-prize-card">
          <div className="claw-prize-card-left">
            <div className="claw-prize-badge-icon">
              <PrizeMascotArt id={lastCaught.artId} size={46} />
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
