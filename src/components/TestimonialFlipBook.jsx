import React, { useState, useRef, useEffect, useCallback } from 'react';
import ArrowIcon from './ArrowIcon';

// 10 articulated strips (10% width each) create a continuous thin-paper textbook S-wave & corner flutter
const STRIP_COUNT = 10;
const TURN_DURATION_MS = 920;

// C2-smooth thin-paper turn timing: crisp corner lift, airy mid-flight glide, cushioned whisper landing
function easePaperTurn(t) {
  const x = Math.max(0, Math.min(1, t));
  const sine = -(Math.cos(Math.PI * x) - 1) / 2;
  const quart =
    x < 0.5
      ? 8 * x * x * x * x
      : 1 - Math.pow(-2 * x + 2, 4) / 2;
  return 0.45 * sine + 0.55 * quart;
}

function formatPageNum(num) {
  return String(num).padStart(2, '0');
}

function LeftQuotePage({ item, pageNum, totalPages }) {
  return (
    <div className="flipbook-page-inner">
      {/* Textbook Running Header */}
      <div className="flipbook-running-head">
        <span>CLIENT STORIES</span>
        <span>BUAH PIKIRAN</span>
      </div>

      {/* Main Client Quote */}
      <div className="flipbook-quote-body">
        <p className="flipbook-quote-lead">{item.lead}</p>
        <p className="flipbook-quote-copy">{item.body}</p>
        <p className="flipbook-quote-signoff">{item.signoff}</p>
      </div>

      {/* Author Block + Textbook Folio Page Number */}
      <div className="flipbook-page-foot">
        <div className="flipbook-author-row">
          <div className="flipbook-avatar-box">
            <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <circle cx="20" cy="14" r="7" fill="#475569" />
              <path d="M8 36 C8 27, 32 27, 32 36" fill="#1E293B" />
            </svg>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="flipbook-author-name">{item.author}</div>
            <div className="flipbook-author-role">{item.role}</div>
          </div>
        </div>
        <div className="flipbook-folio-row">
          <span className="flipbook-folio-num">{formatPageNum(pageNum)}</span>
          <span className="flipbook-folio-total">/ {formatPageNum(totalPages)}</span>
        </div>
      </div>
    </div>
  );
}

function RightBriefPage({ item, pageNum, totalPages }) {
  const scopes = item.scopes || ['Digital Strategy', 'Social Media', 'Campaigns'];
  const highlights = item.highlights || [
    'Collaborative digital strategy and execution',
    'Tailored storytelling for Indonesian audiences',
    'Consistent brand presence across digital channels'
  ];

  return (
    <div className="flipbook-page-inner">
      {/* Textbook Running Header */}
      <div className="flipbook-running-head flipbook-running-head-right">
        <span>PARTNERSHIP BRIEF</span>
        <span>{item.sector || 'CLIENT CASE'}</span>
      </div>

      {/* Partner Title & Editorial Summary */}
      <div className="flipbook-brief-main">
        <div className="flipbook-brief-kicker">Featured Collaboration</div>
        <h3 className="flipbook-brief-title">{item.partner || item.author}</h3>
        <p className="flipbook-brief-summary">
          {item.briefSummary || item.body}
        </p>

        {/* Scope Pills */}
        <div className="flipbook-scope-row">
          {scopes.map((scope) => (
            <span key={scope} className="flipbook-scope-pill">
              {scope}
            </span>
          ))}
        </div>

        {/* Textbook Key Takeaways List */}
        <div className="flipbook-notes-block">
          <div className="flipbook-notes-heading">Key Focus Areas</div>
          <ul className="flipbook-notes-list">
            {highlights.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Right Textbook Folio */}
      <div className="flipbook-page-foot flipbook-page-foot-right">
        <span className="flipbook-chapter-hint">Drag corner or use arrows to turn</span>
        <div className="flipbook-folio-row">
          <span className="flipbook-folio-num">{formatPageNum(pageNum)}</span>
          <span className="flipbook-folio-total">/ {formatPageNum(totalPages)}</span>
        </div>
      </div>
    </div>
  );
}

// Recursive nested 10-strip thin textbook paper sheet (allows real continuous S-wave folds & corner flutter!)
function PaperStripChain({
  index,
  dir,
  frontContent,
  backContent,
  stripRefs,
  frontShadeRefs,
  backShadeRefs,
  frontClass,
  backClass
}) {
  const isNext = dir === 'next';
  const isRoot = index === 0;
  const isOuterEdge = index === STRIP_COUNT - 1;

  // Exact pixel-locked 1000% width slice offsets for both front and back faces
  const frontLeftPct = isNext ? -index * 100 : -(STRIP_COUNT - 1 - index) * 100;
  const backLeftPct = isNext ? -(STRIP_COUNT - 1 - index) * 100 : -index * 100;

  // 0.65px overlap strictly on internal joints eliminates sub-pixel cracks across all 10 curved strips
  const frontSeamStyle = isNext
    ? { left: isRoot ? 0 : '-0.65px', right: isOuterEdge ? 0 : '-0.65px' }
    : { left: isOuterEdge ? 0 : '-0.65px', right: isRoot ? 0 : '-0.65px' };
  const backSeamStyle = isNext
    ? { left: isOuterEdge ? 0 : '-0.65px', right: isRoot ? 0 : '-0.65px' }
    : { left: isRoot ? 0 : '-0.65px', right: isOuterEdge ? 0 : '-0.65px' };

  const stripPositionStyle = isRoot
    ? {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: `${100 / STRIP_COUNT}%`,
        ...(isNext ? { left: 0 } : { right: 0 }),
        transformOrigin: isNext ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        willChange: 'transform'
      }
    : {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: '100%',
        ...(isNext ? { left: '100%' } : { right: '100%' }),
        transformOrigin: isNext ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        willChange: 'transform'
      };

  const outerRadiusFront = isOuterEdge
    ? isNext
      ? '0 10px 10px 0'
      : '10px 0 0 10px'
    : '0';
  const outerRadiusBack = isOuterEdge
    ? isNext
      ? '10px 0 0 10px'
      : '0 10px 10px 0'
    : '0';

  return (
    <div
      ref={(el) => {
        stripRefs.current[index] = el;
      }}
      style={stripPositionStyle}
    >
      {/* FRONT FACE SLICE */}
      <div
        className="flipbook-strip-face"
        style={{
          ...frontSeamStyle,
          borderRadius: outerRadiusFront
        }}
      >
        <div
          className={frontClass}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${frontLeftPct}%`,
            width: `${STRIP_COUNT * 100}%`,
            height: '100%'
          }}
        >
          {frontContent}
          <div className={isNext ? 'flipbook-gutter-right' : 'flipbook-gutter-left'} />
        </div>
        <div
          ref={(el) => {
            frontShadeRefs.current[index] = el;
          }}
          className="flipbook-strip-shade"
        />
        {isOuterEdge && (
          <div
            className="flipbook-page-edge-glint"
            style={isNext ? { right: 0 } : { left: 0 }}
          />
        )}
      </div>

      {/* BACK FACE SLICE */}
      <div
        className="flipbook-strip-face flipbook-leaf-back"
        style={{
          ...backSeamStyle,
          borderRadius: outerRadiusBack
        }}
      >
        <div
          className={backClass}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${backLeftPct}%`,
            width: `${STRIP_COUNT * 100}%`,
            height: '100%'
          }}
        >
          {backContent}
          <div className={isNext ? 'flipbook-gutter-left' : 'flipbook-gutter-right'} />
        </div>
        <div
          ref={(el) => {
            backShadeRefs.current[index] = el;
          }}
          className="flipbook-strip-shade"
        />
        {isOuterEdge && (
          <div
            className="flipbook-page-edge-glint"
            style={isNext ? { left: 0 } : { right: 0 }}
          />
        )}
      </div>

      {/* RECURSIVE NEXT THIN-PAPER STRIP */}
      {index < STRIP_COUNT - 1 && (
        <PaperStripChain
          index={index + 1}
          dir={dir}
          frontContent={frontContent}
          backContent={backContent}
          stripRefs={stripRefs}
          frontShadeRefs={frontShadeRefs}
          backShadeRefs={backShadeRefs}
          frontClass={frontClass}
          backClass={backClass}
        />
      )}
    </div>
  );
}

export default function TestimonialFlipBook({ testimonials }) {
  const [activeIdx, setActiveIdx] = useState(0);
  // Active turn metadata only (zero React re-renders per animation frame!)
  const [turnMeta, setTurnMeta] = useState(null);

  const spreadRef = useRef(null);
  const leafRef = useRef(null);
  const stripRefs = useRef([]);
  const frontShadeRefs = useRef([]);
  const backShadeRefs = useRef([]);
  const leftShadowRef = useRef(null);
  const rightShadowRef = useRef(null);

  const rafRef = useRef(null);
  const activeIdxRef = useRef(0);
  const turnMetaRef = useRef(null);
  const progressRef = useRef(0);
  const queuedDirRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    dir: null,
    startX: 0,
    startP: 0,
    lastX: 0,
    lastTime: 0,
    velP: 0,
    moved: false
  });

  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);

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

  const stopAnim = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnim();
  }, [stopAnim]);

  // Real thin-paper textbook physics:
  // 1) Concave corner peel at start (outer strips curl up sharply while spine stays low)
  // 2) Travelling sinusoidal S-wave fold & diagonal corner flutter through mid-air
  // 3) Trailing air-pillow whip & soft damped flutter settle from spine outward to edge
  const applyPaperPose = useCallback((pRaw, dir) => {
    const p = Math.max(0, Math.min(1, pRaw));
    progressRef.current = p;

    const isNext = dir === 'next';
    const sign = isNext ? -1 : 1;
    const baseAngle = p * 180;
    const arch = Math.sin(p * Math.PI); // 0 -> 1 -> 0
    const phaseCos = Math.cos(p * Math.PI); // +1 -> 0 -> -1

    // Compute per-joint bend angles across joints 1..9 (u from 0 near spine to 1 at outer page edge)
    const jointDeltas = new Array(STRIP_COUNT).fill(0);
    let totalBend = 0;

    for (let i = 1; i < STRIP_COUNT; i += 1) {
      const u = i / (STRIP_COUNT - 1); // 0.111 -> 1.0
      // Outer paper edge bends much more flexibly than the bound spine!
      const flexibility = 0.28 + Math.pow(u, 1.35) * 1.15;

      // Component A: Deep flexible thumb-peel at lift-off -> smooth reversal into air-pillow drape at landing
      const peelAndDrape = arch * (0.16 + 0.84 * phaseCos) * 9.8 * flexibility;

      // Component B: Travelling sinusoidal S-wave fold gliding from spine (u=0) out to fore-edge (u=1)!
      const waveEnvelope = Math.pow(arch, 1.15);
      const travelingWave = Math.sin((u - p * 1.12) * Math.PI * 1.65) * 6.4 * waveEnvelope * (0.35 + u * 0.85);

      // Component C: Delicate thin-paper flutter harmonic near the outer tip during fast mid-turn airflow
      const tipFlutter = Math.sin(p * Math.PI * 2.5 - u * 2.2) * 2.1 * Math.pow(arch, 1.4) * Math.pow(u, 2.0);

      const delta = peelAndDrape + travelingWave + tipFlutter;
      jointDeltas[i] = delta;
      totalBend += delta;
    }

    // Compensate root spine angle so the thin sheet never clips below 0deg or past 180deg
    const rawRoot = baseAngle - totalBend * 0.48;
    const rootAngle = p <= 0.0005 ? 0 : p >= 0.9995 ? 180 : Math.max(0.4, Math.min(179.6, rawRoot));
    jointDeltas[0] = rootAngle;

    // Gentle diagonal lift & corner wave at root leaf (mimics grabbing the lower outer corner of a textbook!)
    if (leafRef.current) {
      const liftZ = arch * 12;
      const cornerTiltY = arch * (isNext ? -1.45 : 1.45) * (0.4 + 0.6 * Math.sin(p * Math.PI * 1.5));
      leafRef.current.style.transform = `translate3d(0, 0, ${liftZ.toFixed(2)}px) skewY(${cornerTiltY.toFixed(2)}deg)`;
    }

    // Apply chained 3D transforms + subtle progressive corner skew + photoreal curved paper shading!
    let cumAngle = 0;
    for (let i = 0; i < STRIP_COUNT; i += 1) {
      const u = i / (STRIP_COUNT - 1);
      const deltaAngle = jointDeltas[i];
      cumAngle += deltaAngle;

      const stripEl = stripRefs.current[i];
      if (stripEl) {
        // Subtle diagonal flutter wave propagating outward along the top/bottom paper edge!
        const stripSkew =
          i === 0
            ? 0
            : Math.sin((u * 1.4 - p * 1.2) * Math.PI) * 0.55 * arch * (isNext ? -1 : 1) * u;
        stripEl.style.transform =
          Math.abs(stripSkew) > 0.02
            ? `rotateY(${(sign * deltaAngle).toFixed(3)}deg) skewY(${stripSkew.toFixed(3)}deg)`
            : `rotateY(${(sign * deltaAngle).toFixed(3)}deg)`;
      }

      // Photoreal thin-paper normal lighting (travelling bright fold highlight + deep crease shadow)
      const clampedCum = Math.max(0, Math.min(180, cumAngle));
      const spineShade = i <= 1 ? (2 - i) * 0.045 * (1 - arch * 0.5) : 0;

      const frontShadeEl = frontShadeRefs.current[i];
      if (frontShadeEl) {
        if (clampedCum < 96) {
          const rad = (clampedCum * Math.PI) / 180;
          const sheen = Math.exp(-Math.pow((clampedCum - 38) / 21, 2)) * 0.30 * arch;
          const shade = Math.pow(Math.sin(rad), 1.45) * 0.34 + spineShade;
          if (sheen > shade) {
            frontShadeEl.style.backgroundColor = `rgba(255, 255, 255, ${(sheen - shade * 0.35).toFixed(3)})`;
          } else {
            frontShadeEl.style.backgroundColor = `rgba(74, 37, 17, ${(shade - sheen * 0.38).toFixed(3)})`;
          }
        } else {
          frontShadeEl.style.backgroundColor = 'transparent';
        }
      }

      const backShadeEl = backShadeRefs.current[i];
      if (backShadeEl) {
        if (clampedCum > 84) {
          const backAng = 180 - clampedCum;
          const rad = (backAng * Math.PI) / 180;
          const sheen = Math.exp(-Math.pow((backAng - 38) / 21, 2)) * 0.28 * arch;
          const shade = Math.pow(Math.sin(rad), 1.45) * 0.34 + spineShade;
          if (sheen > shade) {
            backShadeEl.style.backgroundColor = `rgba(255, 255, 255, ${(sheen - shade * 0.35).toFixed(3)})`;
          } else {
            backShadeEl.style.backgroundColor = `rgba(74, 37, 17, ${(shade - sheen * 0.38).toFixed(3)})`;
          }
        } else {
          backShadeEl.style.backgroundColor = 'transparent';
        }
      }
    }

    // Sweeping soft shadows cast by the waving thin paper onto BOTH base textbook pages
    const uncoverOpacity = Math.max(0, 1 - p * 1.55) * 0.24;
    const receivePhase = Math.max(0, Math.min(1, (p - 0.28) / 0.72));
    const receiveOpacity = Math.sin(receivePhase * Math.PI) * 0.28;

    if (leftShadowRef.current) {
      if (isNext) {
        leftShadowRef.current.style.opacity = receiveOpacity.toFixed(3);
        leftShadowRef.current.style.transform = `scaleX(${(0.20 + receivePhase * 0.86).toFixed(3)})`;
      } else {
        leftShadowRef.current.style.opacity = uncoverOpacity.toFixed(3);
        leftShadowRef.current.style.transform = `scaleX(${Math.max(0.10, 1 - p * 1.15).toFixed(3)})`;
      }
    }

    if (rightShadowRef.current) {
      if (isNext) {
        rightShadowRef.current.style.opacity = uncoverOpacity.toFixed(3);
        rightShadowRef.current.style.transform = `scaleX(${Math.max(0.10, 1 - p * 1.15).toFixed(3)})`;
      } else {
        rightShadowRef.current.style.opacity = receiveOpacity.toFixed(3);
        rightShadowRef.current.style.transform = `scaleX(${(0.20 + receivePhase * 0.86).toFixed(3)})`;
      }
    }
  }, []);

  useEffect(() => {
    if (turnMeta) {
      applyPaperPose(progressRef.current, turnMeta.dir);
    } else {
      if (leftShadowRef.current) leftShadowRef.current.style.opacity = '0';
      if (rightShadowRef.current) rightShadowRef.current.style.opacity = '0';
    }
  }, [turnMeta, applyPaperPose]);

  const getTargetIdx = useCallback(
    (fromIdx, dir) =>
      dir === 'next'
        ? (fromIdx + 1) % testimonials.length
        : fromIdx === 0
        ? testimonials.length - 1
        : fromIdx - 1,
    [testimonials.length]
  );

  const animateToProgress = useCallback(
    (meta, startP, targetP, durationMs) => {
      stopAnim();
      const startTime = performance.now();
      const delta = targetP - startP;

      const tick = (now) => {
        const rawT = Math.min(1, (now - startTime) / Math.max(130, durationMs));
        const eased = easePaperTurn(rawT);
        const currentP = startP + delta * eased;
        applyPaperPose(currentP, meta.dir);

        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          if (targetP >= 0.999) {
            activeIdxRef.current = meta.toIdx;
            turnMetaRef.current = null;
            progressRef.current = 0;
            setActiveIdx(meta.toIdx);
            setTurnMeta(null);

            if (queuedDirRef.current) {
              const nextQueued = queuedDirRef.current;
              queuedDirRef.current = null;
              rafRef.current = requestAnimationFrame(() => startFlipRef.current?.(nextQueued));
            }
          } else {
            turnMetaRef.current = null;
            progressRef.current = 0;
            setTurnMeta(null);
          }
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [applyPaperPose, stopAnim]
  );

  const startFlipRef = useRef(null);

  const startFlip = useCallback(
    (dir) => {
      const currentMeta = turnMetaRef.current;

      if (reducedMotionRef.current) {
        const nextIdx = getTargetIdx(activeIdxRef.current, dir);
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
        return;
      }

      if (currentMeta && currentMeta.mode === 'auto') {
        queuedDirRef.current = dir;
        return;
      }

      if (currentMeta && currentMeta.mode === 'peek' && currentMeta.dir === dir) {
        const upgraded = { ...currentMeta, mode: 'auto' };
        turnMetaRef.current = upgraded;
        setTurnMeta(upgraded);
        const startP = progressRef.current;
        animateToProgress(upgraded, startP, 1, TURN_DURATION_MS * (1 - startP * 0.6));
        return;
      }

      stopAnim();
      const fromIdx = activeIdxRef.current;
      const toIdx = getTargetIdx(fromIdx, dir);
      const nextMeta = { dir, fromIdx, toIdx, mode: 'auto' };
      turnMetaRef.current = nextMeta;
      progressRef.current = 0;
      setTurnMeta(nextMeta);

      rafRef.current = requestAnimationFrame(() => {
        animateToProgress(nextMeta, 0, 1, TURN_DURATION_MS);
      });
    },
    [animateToProgress, getTargetIdx, stopAnim]
  );

  useEffect(() => {
    startFlipRef.current = startFlip;
  }, [startFlip]);

  // Delicate textbook outer-corner curl when hovering the page edge or arrow button
  const triggerCornerPeek = useCallback(
    (dir) => {
      if (reducedMotionRef.current) return;
      if (dragRef.current.active) return;
      const current = turnMetaRef.current;
      if (current && current.mode !== 'peek') return;
      if (current && current.dir === dir) return;

      stopAnim();
      const fromIdx = activeIdxRef.current;
      const toIdx = getTargetIdx(fromIdx, dir);
      const peekMeta = { dir, fromIdx, toIdx, mode: 'peek' };
      turnMetaRef.current = peekMeta;
      progressRef.current = 0;
      setTurnMeta(peekMeta);

      rafRef.current = requestAnimationFrame(() => {
        const startTime = performance.now();
        const dur = 280;
        const tick = (now) => {
          if (turnMetaRef.current !== peekMeta) return;
          const t = Math.min(1, (now - startTime) / dur);
          applyPaperPose(easePaperTurn(t) * 0.085, dir);
          if (t < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
          }
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    },
    [applyPaperPose, getTargetIdx, stopAnim]
  );

  const clearCornerPeek = useCallback(() => {
    if (dragRef.current.active) return;
    const current = turnMetaRef.current;
    if (!current || current.mode !== 'peek') return;
    animateToProgress(current, progressRef.current, 0, 240);
  }, [animateToProgress]);

  const handleSpreadPointerDown = useCallback(
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (reducedMotionRef.current) return;
      const current = turnMetaRef.current;
      if (current && current.mode === 'auto') return;

      const spread = spreadRef.current;
      if (!spread) return;
      const rect = spread.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const dir = relX >= 0.5 ? 'next' : 'prev';

      stopAnim();
      const fromIdx = activeIdxRef.current;
      const toIdx = getTargetIdx(fromIdx, dir);
      const startP = current && current.dir === dir ? progressRef.current : 0;
      const dragMeta = { dir, fromIdx, toIdx, mode: 'drag' };
      turnMetaRef.current = dragMeta;
      progressRef.current = startP;
      setTurnMeta(dragMeta);

      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        dir,
        startX: e.clientX,
        startP,
        lastX: e.clientX,
        lastTime: performance.now(),
        velP: 0,
        moved: false
      };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [getTargetIdx, stopAnim]
  );

  const handleSpreadPointerMove = useCallback(
    (e) => {
      const d = dragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      const spread = spreadRef.current;
      if (!spread) return;

      const now = performance.now();
      const dtSec = Math.max(0.008, (now - d.lastTime) / 1000);
      const width = Math.max(200, spread.getBoundingClientRect().width);
      const totalDx = e.clientX - d.startX;
      const stepDx = e.clientX - d.lastX;

      if (Math.abs(totalDx) > 6) {
        d.moved = true;
      }

      const dragSpan = width * 0.72;
      const rawP = d.startP + (d.dir === 'next' ? -totalDx / dragSpan : totalDx / dragSpan);
      const nextP = Math.max(0, Math.min(0.995, rawP));
      const stepP = d.dir === 'next' ? -stepDx / dragSpan : stepDx / dragSpan;

      d.velP = stepP / dtSec;
      d.lastX = e.clientX;
      d.lastTime = now;

      applyPaperPose(nextP, d.dir);
    },
    [applyPaperPose]
  );

  const handleSpreadPointerEnd = useCallback(
    (e) => {
      const d = dragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      dragRef.current = {
        active: false,
        pointerId: null,
        dir: null,
        startX: 0,
        startP: 0,
        lastX: 0,
        lastTime: 0,
        velP: 0,
        moved: false
      };
      e.currentTarget.releasePointerCapture?.(e.pointerId);

      const meta = turnMetaRef.current;
      if (!meta) return;

      if (!d.moved) {
        const autoMeta = { ...meta, mode: 'auto' };
        turnMetaRef.current = autoMeta;
        setTurnMeta(autoMeta);
        animateToProgress(autoMeta, progressRef.current, 1, TURN_DURATION_MS);
        return;
      }

      const pNow = progressRef.current;
      const shouldComplete = pNow > 0.25 || d.velP > 0.62;
      if (shouldComplete) {
        const autoMeta = { ...meta, mode: 'auto' };
        turnMetaRef.current = autoMeta;
        setTurnMeta(autoMeta);
        const speedBonus = Math.min(0.45, Math.max(0, d.velP * 0.14));
        const remDur = Math.max(240, TURN_DURATION_MS * (1 - pNow) * (1 - speedBonus));
        animateToProgress(autoMeta, pNow, 1, remDur);
      } else {
        const settleDur = Math.max(180, 420 * pNow);
        animateToProgress(meta, pNow, 0, settleDur);
      }
    },
    [animateToProgress]
  );

  // Exact dual-page spread assignments so BOTH left and right base pages reveal authentic content during turns!
  const baseLeftIdx =
    turnMeta?.dir === 'prev'
      ? turnMeta.toIdx
      : turnMeta?.dir === 'next'
      ? turnMeta.fromIdx
      : activeIdx;

  const baseRightIdx =
    turnMeta?.dir === 'next'
      ? turnMeta.toIdx
      : turnMeta?.dir === 'prev'
      ? turnMeta.fromIdx
      : activeIdx;

  const totalPages = testimonials.length * 2;
  const isNextTurn = turnMeta?.dir === 'next';
  const isPrevTurn = turnMeta?.dir === 'prev';

  return (
    <div>
      {/* 3D Hardcover Textbook Stage (Both sides carry full editorial content!) */}
      <div className="flipbook-stage">
        {/* Hardcover Binding Board + Fine Multi-Sheet Paper Fore-Edges */}
        <div className="flipbook-hardcover-board" />
        <div className="flipbook-paper-stack-left" />
        <div className="flipbook-paper-stack-right" />

        <div
          ref={spreadRef}
          className="flipbook-spread"
          onPointerDown={handleSpreadPointerDown}
          onPointerMove={handleSpreadPointerMove}
          onPointerUp={handleSpreadPointerEnd}
          onPointerCancel={handleSpreadPointerEnd}
        >
          {/* BASE LEFT TEXTBOOK PAGE (Client Quote) */}
          <div
            className="flipbook-page-left"
            onMouseEnter={() => triggerCornerPeek('prev')}
            onMouseLeave={clearCornerPeek}
            title="Click or drag right to turn to previous spread"
          >
            <LeftQuotePage
              item={testimonials[baseLeftIdx]}
              pageNum={baseLeftIdx * 2 + 1}
              totalPages={totalPages}
            />
            <div className="flipbook-gutter-left" />
            <div ref={leftShadowRef} className="flipbook-cast-shadow flipbook-cast-shadow-left" />
          </div>

          {/* BASE RIGHT TEXTBOOK PAGE (Partnership Brief & Key Focus Areas) */}
          <div
            className="flipbook-page-right"
            onMouseEnter={() => triggerCornerPeek('next')}
            onMouseLeave={clearCornerPeek}
            title="Click or drag left to turn to next spread"
          >
            <RightBriefPage
              item={testimonials[baseRightIdx]}
              pageNum={baseRightIdx * 2 + 2}
              totalPages={totalPages}
            />
            <div className="flipbook-gutter-right" />
            <div ref={rightShadowRef} className="flipbook-cast-shadow flipbook-cast-shadow-right" />
          </div>

          {/* Deep Bound Textbook Spine Crease */}
          <div className="flipbook-spine" />

          {/* ACTIVE 10-STRIP FLEXIBLE THIN-PAPER TURNING LEAF */}
          {turnMeta && (
            <div
              ref={leafRef}
              className="flipbook-leaf"
              style={{
                left: isNextTurn ? '50%' : '0',
                transformOrigin: isNextTurn ? 'left center' : 'right center'
              }}
            >
              <PaperStripChain
                index={0}
                dir={turnMeta.dir}
                frontContent={
                  isNextTurn ? (
                    <RightBriefPage
                      item={testimonials[turnMeta.fromIdx]}
                      pageNum={turnMeta.fromIdx * 2 + 2}
                      totalPages={totalPages}
                    />
                  ) : (
                    <LeftQuotePage
                      item={testimonials[turnMeta.fromIdx]}
                      pageNum={turnMeta.fromIdx * 2 + 1}
                      totalPages={totalPages}
                    />
                  )
                }
                backContent={
                  isNextTurn ? (
                    <LeftQuotePage
                      item={testimonials[turnMeta.toIdx]}
                      pageNum={turnMeta.toIdx * 2 + 1}
                      totalPages={totalPages}
                    />
                  ) : (
                    <RightBriefPage
                      item={testimonials[turnMeta.toIdx]}
                      pageNum={turnMeta.toIdx * 2 + 2}
                      totalPages={totalPages}
                    />
                  )
                }
                frontClass={isNextTurn ? 'flipbook-page-right' : 'flipbook-page-left'}
                backClass={isNextTurn ? 'flipbook-page-left' : 'flipbook-page-right'}
                stripRefs={stripRefs}
                frontShadeRefs={frontShadeRefs}
                backShadeRefs={backShadeRefs}
              />
            </div>
          )}
        </div>
      </div>

      {/* Textbook Flip Navigation Controls */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '1.85rem' }}>
        <button
          type="button"
          onClick={() => startFlip('prev')}
          onMouseEnter={() => triggerCornerPeek('prev')}
          onMouseLeave={clearCornerPeek}
          className="arrow-circle-btn arrow-circle-btn-left claw-focus-ring"
          aria-label="Previous textbook spread"
        >
          <ArrowIcon direction="left" size={20} strokeWidth={3.4} />
        </button>
        <span className="flipbook-spread-indicator" aria-live="polite">
          Pages {formatPageNum(activeIdx * 2 + 1)}–{formatPageNum(activeIdx * 2 + 2)} of {formatPageNum(totalPages)}
        </span>
        <button
          type="button"
          onClick={() => startFlip('next')}
          onMouseEnter={() => triggerCornerPeek('next')}
          onMouseLeave={clearCornerPeek}
          className="arrow-circle-btn arrow-circle-btn-right claw-focus-ring"
          aria-label="Next textbook spread"
        >
          <ArrowIcon direction="right" size={20} strokeWidth={3.4} />
        </button>
      </div>
    </div>
  );
}
