import React, { useEffect } from 'react';
import type { BiyooFaceParams, BiyooExpressionName } from './types';
import { BiyooFace } from './biyoo-face';

const BIYOO_PART_PATHS = [
  '/biyoo/parts/body.png',
  '/biyoo/parts/horn-l.png',
  '/biyoo/parts/horn-r.png',
  '/biyoo/parts/arm-l.png',
  '/biyoo/parts/arm-r.png',
  '/biyoo/parts/foot-l.png',
  '/biyoo/parts/foot-r.png',
] as const;

export interface BiyooBubbleAction {
  id: string;
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  testId?: string;
}

export interface BiyooBubbleLink {
  id: string;
  label: string;
  href: string;
  external?: boolean;
  isProof?: boolean;
  onClick?: () => void;
  testId?: string;
}

export interface BiyooPuppetProps {
  params: BiyooFaceParams;
  expression?: BiyooExpressionName;
  className?: string;
  style?: React.CSSProperties;
  showFaceZone?: boolean;
  isBreathing?: boolean;
  isArmSwinging?: boolean;
  isSleeping?: boolean;
  isHopping?: boolean;
  isPaused?: boolean;
  isCarried?: boolean;
  draggable?: boolean;
  pointingArm?: 'left' | 'right' | null;
  speechBubble?: string | null;
  bubbleKey?: number;
  onDismissBubble?: () => void;
  bubbleActions?: BiyooBubbleAction[];
  bubbleLinks?: BiyooBubbleLink[];
  reducedMotion?: boolean;
  bubbleAlign?: 'center' | 'right' | 'left';
  bubbleVertical?: 'top' | 'bottom';
  bubbleDockStyle?: React.CSSProperties;
  hitboxAriaLabel?: string;
  onPuppetClick?: (e?: React.MouseEvent<HTMLElement>) => void;
  onPuppetActivate?: () => void;
  onHitboxPointerDown?: (e: React.PointerEvent<HTMLElement>) => void;
  onHitboxPointerMove?: (e: React.PointerEvent<HTMLElement>) => void;
  onHitboxPointerUp?: (e: React.PointerEvent<HTMLElement>) => void;
  onHitboxPointerCancel?: (e: React.PointerEvent<HTMLElement>) => void;
  onHitboxKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
}

export const BiyooPuppet: React.FC<BiyooPuppetProps> = ({
  params,
  expression,
  className,
  style,
  showFaceZone = false,
  isBreathing = false,
  isArmSwinging = false,
  isSleeping = false,
  isHopping = false,
  isPaused = false,
  isCarried = false,
  draggable = false,
  pointingArm = null,
  speechBubble = null,
  bubbleKey = 0,
  onDismissBubble,
  bubbleActions,
  bubbleLinks,
  reducedMotion = false,
  bubbleAlign = 'center',
  bubbleVertical = 'top',
  bubbleDockStyle,
  hitboxAriaLabel = "Ask Biyoo about Sumit's work (drag to move, Shift+Arrow to nudge)",
  onPuppetClick,
  onPuppetActivate,
  onHitboxPointerDown,
  onHitboxPointerMove,
  onHitboxPointerUp,
  onHitboxPointerCancel,
  onHitboxKeyDown,
}) => {
  const allowMotion = !reducedMotion;

  // Warm & decode Biyoo part PNGs off the main thread so vector layer composite stays tear-free
  useEffect(() => {
    if (typeof window === 'undefined') return;
    BIYOO_PART_PATHS.forEach((src) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }, []);

  return (
    <div
      data-biyoo-expression={expression || 'neutral'}
      className={`relative select-none pointer-events-none ${isPaused ? 'biyoo-paused' : ''} ${className || ''}`}
      style={{
        width: '100%',
        maxWidth: 1024,
        aspectRatio: '1 / 1',
        touchAction: 'manipulation',
        ...style,
      }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes biyoo-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.015) translateY(-3px); }
        }
        @keyframes biyoo-arm-swing-l {
          0%, 100% { transform: rotate(-2.5deg); }
          50% { transform: rotate(2.5deg); }
        }
        @keyframes biyoo-arm-swing-r {
          0%, 100% { transform: rotate(2.5deg); }
          50% { transform: rotate(-2.5deg); }
        }
        @keyframes biyoo-hop {
          0% { transform: translateY(0); }
          40% { transform: translateY(-26px) scale(0.97, 1.05); }
          75% { transform: translateY(3px) scale(1.02, 0.98); }
          100% { transform: translateY(0) scale(1); }
        }
        @keyframes biyoo-zzz-1 {
          0% { opacity: 0; transform: translate(0, 0) scale(0.8); }
          25% { opacity: 0.9; }
          80% { opacity: 0.5; transform: translate(18px, -45px) scale(1.1); }
          100% { opacity: 0; transform: translate(26px, -65px) scale(1.2); }
        }
        @keyframes biyoo-zzz-2 {
          0% { opacity: 0; transform: translate(0, 0) scale(0.8); }
          25% { opacity: 0.9; }
          80% { opacity: 0.5; transform: translate(25px, -55px) scale(1.2); }
          100% { opacity: 0; transform: translate(36px, -80px) scale(1.35); }
        }
        @keyframes biyoo-zzz-3 {
          0% { opacity: 0; transform: translate(0, 0) scale(0.8); }
          25% { opacity: 0.9; }
          80% { opacity: 0.5; transform: translate(32px, -68px) scale(1.3); }
          100% { opacity: 0; transform: translate(46px, -100px) scale(1.5); }
        }
        .biyoo-paused [data-testid="biyoo-hop-group"],
        .biyoo-paused [data-testid="biyoo-breathing-group"],
        .biyoo-paused [data-testid="biyoo-arm-l-group"],
        .biyoo-paused [data-testid="biyoo-arm-r-group"],
        .biyoo-paused [data-testid="biyoo-zzz-group"] text {
          animation-play-state: paused !important;
        }
      `,
        }}
      />

      {/* Speech Bubble Overlay (1 bubble at a time, key forces clean unmount/replace, anchored above/below head) */}
      {speechBubble && (() => {
        const hasInteractive = Boolean(
          (bubbleActions && bubbleActions.length > 0) ||
            (bubbleLinks && bubbleLinks.length > 0)
        );
        return (
          <div
            key={bubbleKey}
            data-testid="biyoo-speech-bubble"
            data-bubble-side={bubbleAlign}
            data-bubble-vertical={bubbleVertical}
            data-bubble-interactive={hasInteractive ? 'true' : 'false'}
            data-bubble-smart={bubbleDockStyle ? 'true' : undefined}
            role="status"
            aria-live="polite"
            onClick={!hasInteractive ? onDismissBubble : undefined}
            className={`biyoo-bubble-dock absolute z-30 ${
              hasInteractive ? 'cursor-default px-2.5 py-1.5 sm:px-3 sm:py-2 flex-col items-stretch gap-1' : 'cursor-pointer px-3 py-1.5 items-center justify-center gap-1.5'
            } pointer-events-auto select-none rounded-2xl bg-[#070e1d]/95 border border-cyan-400/80 shadow-2xl backdrop-blur-md flex group transition-opacity ${
              bubbleDockStyle
                ? ''
                : bubbleVertical === 'bottom'
                ? bubbleAlign === 'right'
                  ? 'top-[102%] right-0'
                  : bubbleAlign === 'left'
                  ? 'top-[102%] left-0'
                  : 'top-[102%] left-1/2 -translate-x-1/2'
                : bubbleAlign === 'right'
                ? 'bottom-[102%] right-0'
                : bubbleAlign === 'left'
                ? 'bottom-[102%] left-0'
                : 'top-2 left-1/2 -translate-x-1/2'
            }`}
            style={{
              maxWidth: hasInteractive ? 'min(286px, calc(100vw - 24px))' : '220px',
              width: 'max-content',
              minWidth: hasInteractive ? '200px' : undefined,
              boxSizing: 'border-box',
              ...bubbleDockStyle,
            }}
            title={hasInteractive ? undefined : 'Click to dismiss'}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className={`text-[11px] sm:text-xs font-semibold tracking-wide text-cyan-200 leading-snug break-words ${
                  hasInteractive ? 'text-left' : 'text-center'
                }`}
                style={
                  hasInteractive
                    ? { maxWidth: '250px' }
                    : {
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        maxWidth: '210px',
                      }
                }
              >
                {speechBubble}
              </span>
              <button
                type="button"
                aria-label="Dismiss speech bubble"
                onClick={(e) => {
                  e.stopPropagation();
                  onDismissBubble?.();
                }}
                className="min-w-[44px] min-h-[44px] -m-3 inline-flex items-center justify-center text-[10px] leading-none text-cyan-400/75 hover:text-cyan-200 transition-colors shrink-0 rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
              >
                ✕
              </button>
            </div>

            {bubbleLinks && bubbleLinks.length > 0 && (
              <div
                data-testid="biyoo-bubble-links"
                className="flex flex-wrap gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {bubbleLinks.map((lnk) => (
                  <a
                    key={lnk.id}
                    data-testid={lnk.testId}
                    data-biyoo-proof-link={lnk.isProof ? 'true' : undefined}
                    href={lnk.href}
                    target={lnk.external ? '_blank' : undefined}
                    rel={lnk.external ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      lnk.onClick?.();
                    }}
                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
                  >
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-400/25 text-[11px] font-mono text-cyan-100 hover:text-white transition-colors">
                      {lnk.label}
                    </span>
                  </a>
                ))}
              </div>
            )}

            {bubbleActions && bubbleActions.length > 0 && (
              <div
                data-testid="biyoo-bubble-actions"
                className="flex flex-wrap gap-x-1.5 gap-y-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {bubbleActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    data-testid={act.testId}
                    onClick={(e) => {
                      e.stopPropagation();
                      act.onClick();
                    }}
                    className="min-h-[44px] min-w-[44px] -my-3 inline-flex items-center justify-center rounded-md text-[10px] sm:text-[11px] font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <span
                      className={`px-2 py-0.5 rounded-md inline-flex items-center justify-center transition-colors ${
                        act.variant === 'primary'
                          ? 'border border-cyan-300/70 bg-cyan-400/25 hover:bg-cyan-400/35 text-cyan-50 font-semibold'
                          : act.variant === 'ghost'
                          ? 'border border-white/20 bg-transparent hover:bg-white/10 text-slate-300'
                          : 'border border-white/25 bg-white/10 hover:border-cyan-400/60 hover:bg-cyan-500/15 text-slate-100'
                      }`}
                    >
                      {act.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div
              className={`absolute w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent ${
                bubbleVertical === 'bottom'
                  ? '-top-1.5 border-b-[7px] border-b-cyan-400/80'
                  : '-bottom-1.5 border-t-[7px] border-t-cyan-400/80'
              } ${
                bubbleAlign === 'right'
                  ? 'right-8 sm:right-12'
                  : bubbleAlign === 'left'
                  ? 'left-8 sm:left-12'
                  : 'left-1/2 -translate-x-1/2'
              }`}
            />
          </div>
        );
      })()}

      {/* Dokkaebi silhouette hitbox: HTML circular box matching body silhouette (leaves box corners pointer-events-none and honors touch-action: none in Blink) */}
      <div
        data-testid="biyoo-silhouette-hitbox"
        className="biyoo-hitbox-focusable absolute z-20 rounded-full"
        style={{
          left: '14.16%',
          top: '14.65%',
          width: '72.27%',
          height: '74.22%',
          pointerEvents: 'auto',
          cursor: isCarried ? 'grabbing' : draggable ? 'grab' : 'pointer',
          touchAction: draggable ? 'none' : 'manipulation',
        }}
        onPointerDown={onHitboxPointerDown}
        onPointerMove={onHitboxPointerMove}
        onPointerUp={onHitboxPointerUp}
        onPointerCancel={onHitboxPointerCancel}
        onClick={(e) => onPuppetClick?.(e)}
        role="button"
        tabIndex={0}
        aria-label={hitboxAriaLabel}
        aria-haspopup="dialog"
        onKeyDown={(e) => {
          onHitboxKeyDown?.(e);
          if (e.defaultPrevented) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (onPuppetActivate) {
              onPuppetActivate();
            } else {
              onPuppetClick?.();
            }
          }
        }}
      />

      {/* Master Puppet SVG */}
      <svg
        viewBox="0 0 1024 1024"
        className="w-full h-full overflow-visible block pointer-events-none"
        style={{ pointerEvents: 'none' }}
      >
        {/* Hop transform container */}
        <g
          data-testid="biyoo-hop-group"
          style={{
            transformOrigin: '515px 850px',
            transformBox: 'view-box',
            animation: isHopping && allowMotion ? 'biyoo-hop 0.5s cubic-bezier(0.2, 0.8, 0.3, 1.2)' : 'none',
          }}
        >
          {/* Carry tilt container (driven by --biyoo-drag-tilt CSS var while carried) */}
          <g
            data-testid="biyoo-carry-tilt-group"
            style={{
              transformOrigin: '515px 380px',
              transformBox: 'view-box',
              transform: isCarried && allowMotion ? 'rotate(var(--biyoo-drag-tilt, 0deg))' : undefined,
            }}
          >
          {/* Breathing transform container */}
          <g
            data-testid="biyoo-breathing-group"
            style={{
              transformOrigin: '515px 720px',
              transformBox: 'view-box',
              animation: isBreathing && allowMotion && !isCarried ? 'biyoo-breathe 3.6s ease-in-out infinite' : 'none',
            }}
          >
            {/* Layer 1: Horns (behind body) */}
            <image
              href="/biyoo/parts/horn-l.png"
              x={235}
              y={65}
              width={188}
              height={221}
            />
            <image
              href="/biyoo/parts/horn-r.png"
              x={620}
              y={65}
              width={186}
              height={222}
            />

            {/* Layer 2: Arms (gentle hanging swing, pointing, or velocity dangle when carried) */}
            <g
              data-testid="biyoo-arm-l-group"
              style={{
                transformOrigin: '235px 485px',
                transformBox: 'view-box',
                transform:
                  pointingArm === 'left'
                    ? 'rotate(68deg)'
                    : isCarried && allowMotion
                    ? 'rotate(var(--biyoo-arm-l-dangle, 14deg))'
                    : undefined,
                transition:
                  isCarried && allowMotion
                    ? 'none'
                    : pointingArm === 'left' && allowMotion
                    ? 'transform 0.22s cubic-bezier(0.4, 0, 1, 1)'
                    : allowMotion
                    ? 'transform 0.28s cubic-bezier(0, 0, 0.2, 1)'
                    : 'none',
                animation:
                  pointingArm === 'left' || isCarried
                    ? 'none'
                    : isArmSwinging && allowMotion
                    ? 'biyoo-arm-swing-l 4.0s ease-in-out infinite'
                    : 'none',
              }}
            >
              <image
                data-testid="biyoo-arm-l-image"
                href="/biyoo/parts/arm-l.png"
                x={65}
                y={470}
                width={192}
                height={282}
              />
              <circle
                data-testid="biyoo-arm-l-hand"
                cx={140}
                cy={725}
                r={4}
                fill="transparent"
                pointerEvents="none"
              />
            </g>
            <g
              data-testid="biyoo-arm-r-group"
              style={{
                transformOrigin: '785px 485px',
                transformBox: 'view-box',
                transform:
                  pointingArm === 'right'
                    ? 'rotate(-68deg)'
                    : isCarried && allowMotion
                    ? 'rotate(var(--biyoo-arm-r-dangle, -14deg))'
                    : undefined,
                transition:
                  isCarried && allowMotion
                    ? 'none'
                    : pointingArm === 'right' && allowMotion
                    ? 'transform 0.22s cubic-bezier(0.4, 0, 1, 1)'
                    : allowMotion
                    ? 'transform 0.28s cubic-bezier(0, 0, 0.2, 1)'
                    : 'none',
                animation:
                  pointingArm === 'right' || isCarried
                    ? 'none'
                    : isArmSwinging && allowMotion
                    ? 'biyoo-arm-swing-r 4.0s ease-in-out infinite'
                    : 'none',
              }}
            >
              <image
                data-testid="biyoo-arm-r-image"
                href="/biyoo/parts/arm-r.png"
                x={765}
                y={470}
                width={193}
                height={282}
              />
              <circle
                data-testid="biyoo-arm-r-hand"
                cx={884}
                cy={725}
                r={4}
                fill="transparent"
                pointerEvents="none"
              />
            </g>

            {/* Layer 3: Feet (behind body; dangle from velocity while carried) */}
            <g
              data-testid="biyoo-foot-l-group"
              style={{
                transformOrigin: '335px 830px',
                transformBox: 'view-box',
                transform: isCarried && allowMotion ? 'rotate(var(--biyoo-foot-l-dangle, 0deg))' : undefined,
              }}
            >
              <image
                href="/biyoo/parts/foot-l.png"
                x={240}
                y={820}
                width={191}
                height={153}
              />
            </g>
            <g
              data-testid="biyoo-foot-r-group"
              style={{
                transformOrigin: '690px 830px',
                transformBox: 'view-box',
                transform: isCarried && allowMotion ? 'rotate(var(--biyoo-foot-r-dangle, 0deg))' : undefined,
              }}
            >
              <image
                href="/biyoo/parts/foot-r.png"
                x={595}
                y={820}
                width={191}
                height={153}
              />
            </g>

            {/* Layer 4: Body (on top of limbs) */}
            <image
              href="/biyoo/parts/body.png"
              x={73}
              y={74}
              width={885}
              height={878}
            />

            {/* Optional Face Zone Bounding Box for debug / calibration */}
            {showFaceZone && (
              <rect
                x={275}
                y={365}
                width={480}
                height={260}
                fill="none"
                stroke="#ec4899"
                strokeWidth={2}
                strokeDasharray="6 4"
                opacity={0.7}
              />
            )}

            {/* Layer 5: Dynamic Vector Face */}
            <BiyooFace params={params} reducedMotion={reducedMotion} />

            {/* Floating "z z z" when sleeping */}
            {isSleeping && allowMotion && (
              <g data-testid="biyoo-zzz-group">
                <text
                  x={690}
                  y={240}
                  fill="#7dd3fc"
                  fontSize={42}
                  fontFamily="monospace"
                  fontWeight="bold"
                  style={{ animation: 'biyoo-zzz-1 3.2s ease-in-out infinite' }}
                >
                  z
                </text>
                <text
                  x={725}
                  y={210}
                  fill="#38bdf8"
                  fontSize={52}
                  fontFamily="monospace"
                  fontWeight="bold"
                  style={{ animation: 'biyoo-zzz-2 3.2s ease-in-out 1.0s infinite' }}
                >
                  z
                </text>
                <text
                  x={765}
                  y={180}
                  fill="#0284c7"
                  fontSize={64}
                  fontFamily="monospace"
                  fontWeight="bold"
                  style={{ animation: 'biyoo-zzz-3 3.2s ease-in-out 2.0s infinite' }}
                >
                  Z
                </text>
              </g>
            )}
          </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
