import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Gamepad2,
  Hammer,
  Hand,
  Monitor,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FlatControlMode, FlatHudSnapshot, VoxelVREngine } from './engine';
import { ALL_MOB_LIST, MobCategory, MobType } from './mobs';
import {
  CREATIVE_PALETTE,
  DEFAULT_WORLD_SETTINGS,
  Difficulty,
  GameMode,
  ITEMS,
  InventorySlot,
  ItemId,
  LobbyPlayerInfo,
  RECIPES,
  SMELT_RECIPES,
  resolveMinecraftSeed,
} from './types';

interface FlatGameOverlayProps {
  engine: VoxelVREngine;
  snap: FlatHudSnapshot;
  isHostMultiplayer: boolean;
  peerCount: number;
  inMultiplayer: boolean;
  activePlayers?: LobbyPlayerInfo[];
  onJoinRoom?: (roomId: string) => void;
}

function PixelBar({
  kind,
  value,
  max = 20,
}: {
  kind: 'heart' | 'hunger' | 'armor';
  value: number;
  max?: number;
}) {
  const count = Math.ceil(max / 2);
  return (
    <div className="flex items-center gap-0.5" aria-label={`${kind} ${value}/${max}`}>
      {Array.from({ length: count }, (_, i) => {
        const fill = Math.max(0, Math.min(2, value - i * 2));
        if (kind === 'heart') {
          return (
            <svg key={i} viewBox="0 0 9 9" className="w-4 h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              <path
                d="M1,1h2v1h1v1h1V2h1V1h2v1h1v3H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V2h1V1z"
                fill="#0b0d12"
              />
              {fill > 0 && (
                <path
                  d={
                    fill === 2
                      ? 'M1,2h2v1h1v1h1V3h1V2h2v2H7v1H6v1H5v1H4V6H3V5H2V4H1V2z'
                      : 'M1,2h2v1h1v4H3V5H2V4H1V2z'
                  }
                  fill="#ef2323"
                />
              )}
              {fill > 0 && <rect x="1" y="2" width="1" height="1" fill="#ffb3b3" />}
            </svg>
          );
        }
        if (kind === 'armor') {
          return (
            <svg key={i} viewBox="0 0 9 9" className="w-4 h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              <path d="M1,1h2v1h3V1h2v3H7v4H2V4H1V1z" fill="#181c24" />
              {fill > 0 && (
                <path
                  d={fill === 2 ? 'M2,2h1v1h3V2h1v5H2V2z' : 'M2,2h1v1h1v4H2V2z'}
                  fill="#cbd5e1"
                />
              )}
            </svg>
          );
        }
        return (
          <svg key={i} viewBox="0 0 9 9" className="w-4 h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
            <path d="M1,1h4v1h1v2H5v1H3v1H2V5H1V1zM5,5h2v1h1v2H6V7H5V5z" fill="#181c24" />
            {fill > 0 && (
              <path
                d={fill === 2 ? 'M2,2h3v2H3v1H2V2z' : 'M2,2h2v2H2V2z'}
                fill="#d97724"
              />
            )}
            {fill > 0 && <rect x="6" y="6" width="1" height="1" fill="#f1f5f9" />}
          </svg>
        );
      })}
    </div>
  );
}

function ItemSlotBox({
  engine,
  slot,
  selected,
  accent,
  label,
  sizeClass = 'w-12 h-12',
  onClick,
}: {
  engine: VoxelVREngine;
  slot?: InventorySlot | null;
  selected?: boolean;
  accent?: string;
  label?: string;
  sizeClass?: string;
  onClick?: () => void;
}) {
  const hasItem = Boolean(slot && slot.id && slot.count > 0);
  const icon = hasItem ? engine.getItemIconUrl(slot!.id) : '';
  const name = hasItem ? ITEMS[slot!.id]?.name || '' : label || '';

  return (
    <button
      type="button"
      onClick={onClick}
      title={name}
      className={`relative ${sizeClass} rounded-lg flex items-center justify-center transition-colors cursor-pointer select-none ${
        selected
          ? 'bg-amber-500/25 border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
          : accent === 'hotbar'
          ? 'bg-[#131822]/90 border border-amber-500/45 hover:bg-[#1e2636]'
          : accent === 'purple'
          ? 'bg-[#1a1328]/90 border border-purple-400/50 hover:bg-[#291c40]'
          : accent === 'green'
          ? 'bg-[#10261a]/90 border border-emerald-400/60 hover:bg-[#163624]'
          : 'bg-[#131822]/90 border border-white/15 hover:bg-[#1e2636]'
      }`}
    >
      {hasItem && icon ? (
        <img
          src={icon}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-8 h-8 object-contain pointer-events-none"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : label ? (
        <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-tight px-1 text-center leading-tight">
          {label}
        </span>
      ) : null}

      {hasItem && slot!.enchant && (
        <span className="absolute top-0.5 right-1 text-[10px] font-bold text-purple-300 leading-none">★</span>
      )}
      {hasItem && slot!.count > 1 && (
        <span className="absolute bottom-0.5 right-1 text-[11px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tabular-nums">
          {slot!.count}
        </span>
      )}
    </button>
  );
}

export const FlatGameOverlay: React.FC<FlatGameOverlayProps> = ({
  engine,
  snap,
  isHostMultiplayer,
  peerCount,
  inMultiplayer,
  activePlayers = [],
  onJoinRoom,
}) => {
  const [newName, setNewName] = useState('New Survival World');
  const [newSeed, setNewSeed] = useState('');
  const [newMode, setNewMode] = useState<GameMode>('survival');
  const [newDiff, setNewDiff] = useState<Difficulty>('normal');
  const [newRules, setNewRules] = useState({ ...DEFAULT_WORLD_SETTINGS });
  const [creativeSearch, setCreativeSearch] = useState('');
  const [creativePage, setCreativePage] = useState(0);
  const [creativeTab, setCreativeTab] = useState<'items' | 'mobs'>('items');
  const [mobCatFilter, setMobCatFilter] = useState<'all' | MobCategory>('all');
  const [pauseMobSearch, setPauseMobSearch] = useState('');
  const [pauseMobCat, setPauseMobCat] = useState<'all' | MobCategory>('all');
  const [pauseMobDrawerOpen, setPauseMobDrawerOpen] = useState(false);
  const [lastSummonedMob, setLastSummonedMob] = useState<string | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  const keysRef = useRef<Set<string>>(new Set());
  const draggingLookRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyTouchIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyVecRef = useRef<{ fwd: number; right: number; sprint: boolean }>({ fwd: 0, right: 0, sprint: false });
  const lookTouchIdRef = useRef<number | null>(null);
  const lookTouchPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchBtnsRef = useRef({ jump: false, descend: false, attack: false, use: false });

  const snapRef = useRef(snap);
  snapRef.current = snap;

  const isMobileUI = snap.activeControlHint === 'mobile';

  const syncCombinedMovement = () => {
    const s = snapRef.current;
    const keys = keysRef.current;
    let fwd = 0;
    let right = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;

    if (joyVecRef.current.fwd !== 0 || joyVecRef.current.right !== 0) {
      fwd = joyVecRef.current.fwd;
      right = joyVecRef.current.right;
    }

    const kbSprint = keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyR') || (!s.isFlying && keys.has('ShiftLeft'));
    const kbJump = keys.has('Space');
    const kbDescend = keys.has('KeyC') || keys.has('ShiftRight') || (s.isFlying && keys.has('ShiftLeft'));

    engine.flatSetMoveInput(
      fwd,
      right,
      kbSprint || joyVecRef.current.sprint,
      kbJump || touchBtnsRef.current.jump,
      kbDescend || touchBtnsRef.current.descend
    );
  };

  // Global Keyboard, Wheel & Pointer-Lock / Drag-Look Listeners during Flat Mode
  useEffect(() => {
    if (!snap.active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const cur = snapRef.current;
      engine.flatReportDeviceHint('desktop');

      if (e.code === 'Escape') {
        e.preventDefault();
        engine.flatTogglePause();
        return;
      }
      if (cur.screen !== 'playing') return;

      if (e.code === 'KeyE' || e.code === 'KeyI') {
        e.preventDefault();
        engine.flatToggleBoard();
        return;
      }
      if (e.code === 'KeyF') {
        e.preventDefault();
        engine.flatTriggerToggleFly();
        return;
      }
      if (e.code.startsWith('Digit')) {
        const n = Number(e.code.slice(5));
        if (n >= 1 && n <= 9) {
          engine.flatSelectSlot(n - 1);
          return;
        }
      }

      keysRef.current.add(e.code);
      syncCombinedMovement();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncCombinedMovement();
    };

    const onMouseMove = (e: MouseEvent) => {
      const cur = snapRef.current;
      if (cur.screen !== 'playing' || cur.boardOpen) return;
      if (cur.pointerLocked) {
        engine.flatAddLookDelta(e.movementX, e.movementY);
      } else if (draggingLookRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        engine.flatAddLookDelta(dx, dy, 0.004);
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      draggingLookRef.current = false;
      if (e.button === 0 || e.button === 2) {
        engine.flatSetCombatInput(false, false);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const cur = snapRef.current;
      if (cur.screen !== 'playing' || cur.boardOpen) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      engine.flatSelectSlot((cur.selectedSlot + dir + 9) % 9);
    };

    const onBlur = () => {
      keysRef.current.clear();
      draggingLookRef.current = false;
      engine.flatSetMoveInput(0, 0, false, false, false);
      engine.flatSetCombatInput(false, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('blur', onBlur);
    };
  }, [snap.active, engine]);

  const filteredCreative = useMemo(() => {
    const q = creativeSearch.trim().toLowerCase();
    if (!q) return CREATIVE_PALETTE;
    return CREATIVE_PALETTE.filter((id) => (ITEMS[id]?.name || '').toLowerCase().includes(q));
  }, [creativeSearch]);

  const filteredMobs = useMemo(() => {
    const q = creativeSearch.trim().toLowerCase();
    return ALL_MOB_LIST.filter((m) => {
      if (mobCatFilter !== 'all' && m.category !== mobCatFilter) return false;
      if (q && !m.label.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [creativeSearch, mobCatFilter]);

  const filteredPauseMobs = useMemo(() => {
    const q = pauseMobSearch.trim().toLowerCase();
    return ALL_MOB_LIST.filter((m) => {
      if (pauseMobCat !== 'all' && m.category !== pauseMobCat) return false;
      if (q && !m.label.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pauseMobSearch, pauseMobCat]);

  const creativePerPage = 28;
  const maxCreativePage = Math.max(0, Math.ceil(filteredCreative.length / creativePerPage) - 1);
  const clampedCreativePage = Math.min(creativePage, maxCreativePage);
  const visibleCreative = filteredCreative.slice(
    clampedCreativePage * creativePerPage,
    (clampedCreativePage + 1) * creativePerPage
  );

  const handleSummonMob = (mobId: MobType, label: string) => {
    engine.flatSummonMob(mobId);
    setLastSummonedMob(label);
  };

  // Viewport Mouse & Touch Handlers on the Playfield Layer
  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (snap.screen !== 'playing' || snap.boardOpen) return;
    engine.flatReportDeviceHint('desktop');

    if (!snap.pointerLocked) {
      const canvas = engine.getCanvasElement();
      try {
        canvas?.requestPointerLock?.();
      } catch {
        // sandboxed iframe fallback uses drag look automatically
      }
      draggingLookRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    }

    if (e.button === 0) {
      engine.flatSetCombatInput(true, false);
    } else if (e.button === 2) {
      engine.flatSetCombatInput(false, true);
    }
  };

  const handleViewportTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (snap.screen !== 'playing' || snap.boardOpen) return;
    engine.flatReportDeviceHint('mobile');
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (lookTouchIdRef.current === null) {
        lookTouchIdRef.current = t.identifier;
        lookTouchPosRef.current = { x: t.clientX, y: t.clientY };
      }
    }
  };

  const handleViewportTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (snap.screen !== 'playing' || snap.boardOpen) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        const dx = t.clientX - lookTouchPosRef.current.x;
        const dy = t.clientY - lookTouchPosRef.current.y;
        lookTouchPosRef.current = { x: t.clientX, y: t.clientY };
        engine.flatAddLookDelta(dx, dy, 0.0052);
      }
    }
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchIdRef.current) {
        lookTouchIdRef.current = null;
      }
    }
  };

  // Virtual Joystick Touch Handlers
  const handleJoystickStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    engine.flatReportDeviceHint('mobile');
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = e.currentTarget.getBoundingClientRect();
    joyTouchIdRef.current = t.identifier;
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(t.clientX, t.clientY);
  };

  const updateJoystick = (cx: number, cy: number) => {
    const maxR = 44;
    let dx = cx - joyOriginRef.current.x;
    let dy = cy - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = -dy / maxR;
    joyVecRef.current = {
      fwd: Math.abs(ny) < 0.14 ? 0 : ny,
      right: Math.abs(nx) < 0.14 ? 0 : nx,
      sprint: dist > maxR * 0.85 && ny > 0.4,
    };
    setJoyKnob({ x: dx, y: dy, active: true });
    syncCombinedMovement();
  };

  const handleJoystickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        updateJoystick(t.clientX, t.clientY);
      }
    }
  };

  const handleJoystickEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchIdRef.current) {
        joyTouchIdRef.current = null;
        joyVecRef.current = { fwd: 0, right: 0, sprint: false };
        setJoyKnob({ x: 0, y: 0, active: false });
        syncCombinedMovement();
      }
    }
  };

  const handleControlModeChange = (mode: FlatControlMode) => {
    engine.flatSetControlMode(mode);
  };

  // ---------------- SCREEN: WORLDS SELECT ----------------
  if (snap.screen === 'worlds' || snap.screen === 'title') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
        <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#10141c]/95 border border-white/14 rounded-2xl p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-50">Select World</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-400">
                <span>Desktop · Mobile Touch · Gamepad</span>
                <span aria-hidden="true">·</span>
                <span>{snap.savedWorlds.length} saved {snap.savedWorlds.length === 1 ? 'world' : 'worlds'}</span>
                {snap.gamepadName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400">Controller Ready</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engine.flatOpenScreen('options')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1b2230] hover:bg-[#252e40] border border-white/12 text-xs font-medium text-stone-200 whitespace-nowrap cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Controls &amp; Options</span>
              </button>
              <button
                type="button"
                onClick={() => engine.exitFlatPlay()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1b2230] hover:bg-[#252e40] border border-white/12 text-xs font-medium text-stone-300 whitespace-nowrap cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
            {activePlayers.some((p) => p.roomId && p.access !== 'invite' && p.access !== 'private') && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <Users className="w-4 h-4" />
                  <span>Players Playing Now</span>
                </div>
                {activePlayers
                  .filter((p) => p.roomId && p.access !== 'invite' && p.access !== 'private')
                  .map((p) => (
                    <div
                      key={p.uid}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#121822] border border-white/10"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-100 truncate">
                          {p.displayName} · {p.worldName || 'Multiplayer World'}
                        </div>
                        <div className="text-[11px] text-stone-400 capitalize">
                          {p.mode || 'survival'} · {p.playerCount || 1}/{p.maxPlayers || 8} players
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom?.(p.roomId!)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-bold cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  ))}
              </div>
            )}

            {snap.savedWorlds.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-white/12 rounded-xl bg-[#141a24]/60">
                <p className="text-sm font-medium text-stone-200">No worlds created yet</p>
                <p className="mt-1 text-xs text-stone-400">Create a Survival or Creative world to start building.</p>
              </div>
            ) : (
              snap.savedWorlds.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#161c27] border border-white/10 hover:border-amber-400/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-stone-100 truncate">{w.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-400 capitalize">
                      <span>{w.mode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{w.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{w.dimension || 'overworld'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Seed {w.seedRaw || w.seed}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => engine.flatLaunchWorld(w.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => engine.flatDeleteWorld(w.id)}
                      aria-label={`Delete ${w.name}`}
                      className="p-2 rounded-xl bg-[#1d2534] hover:bg-rose-950/80 border border-white/10 text-stone-400 hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-[#161c27] rounded-xl border border-white/10">
              {(['auto', 'desktop', 'mobile', 'controller'] as FlatControlMode[]).map((cm) => (
                <button
                  key={cm}
                  type="button"
                  onClick={() => handleControlModeChange(cm)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                    snap.controlModePref === cm
                      ? 'bg-amber-500 text-stone-950 font-bold'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {cm === 'mobile' ? 'Mobile Touch' : cm}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => engine.flatOpenScreen('create')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New World</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SCREEN: CREATE WORLD ----------------
  if (snap.screen === 'create') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
        <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#10141c]/95 border border-white/14 rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-2xl font-bold text-stone-50">Create New World</h2>
            <button
              type="button"
              onClick={() => engine.flatOpenScreen('worlds')}
              className="p-2 rounded-lg bg-[#1b2230] hover:bg-[#252e40] text-stone-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">World Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={28}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#161c27] border border-white/12 text-sm text-stone-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Seed (optional · try cherry, mushroom, desert, glacier, or numbers)
              </label>
              <input
                type="text"
                value={newSeed}
                onChange={(e) => setNewSeed(e.target.value)}
                placeholder="Leave blank for random seed"
                maxLength={32}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#161c27] border border-white/12 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Game Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['survival', 'creative'] as GameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNewMode(m)}
                      className={`py-2.5 rounded-xl text-xs font-bold capitalize border transition-colors cursor-pointer ${
                        newMode === m
                          ? 'bg-amber-500 border-amber-400 text-stone-950'
                          : 'bg-[#161c27] border-white/10 text-stone-300 hover:bg-[#1e2636]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Difficulty</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['peaceful', 'easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setNewDiff(d)}
                      className={`py-2 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                        newDiff === d
                          ? 'bg-sky-500 border-sky-400 text-stone-950 font-bold'
                          : 'bg-[#161c27] border-white/10 text-stone-300 hover:bg-[#1e2636]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  ['keepInventory', 'Keep Inventory'],
                  ['mobSpawning', 'Mob Spawning'],
                  ['daylightCycle', 'Daylight Cycle'],
                  ['pvp', 'Multiplayer PvP'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setNewRules((prev) => ({ ...prev, [k]: !prev[k] }))}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer ${
                    newRules[k]
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-[#161c27] border-white/10 text-stone-400'
                  }`}
                >
                  <span>{label}</span>
                  <span className="font-bold">{newRules[k] ? 'ON' : 'OFF'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => engine.flatOpenScreen('worlds')}
              className="px-4 py-2.5 rounded-xl bg-[#1b2230] hover:bg-[#252e40] text-xs font-semibold text-stone-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const rawInput =
                  newSeed.trim() || String(Math.floor(100000000 + Math.random() * 899999999));
                const resolved = resolveMinecraftSeed(rawInput);
                engine.flatCreateWorld({
                  name: newName.trim() || 'My World',
                  seedRaw: resolved.seedRaw,
                  seed: resolved.numericSeed,
                  mode: newMode,
                  difficulty: newDiff,
                  worldSettings: newRules,
                });
              }}
              className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-bold cursor-pointer"
            >
              Create &amp; Play
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SCREEN: GENERATING TERRAIN ----------------
  if (snap.screen === 'generating') {
    const pct = Math.min(100, Math.round(snap.generatingProgress * 100));
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-[#10141c]/95 border border-white/14 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <h2 className="font-display text-xl font-bold text-stone-50">Building Terrain</h2>
          <p className="text-xs text-stone-400">Generating chunks, trees, ores, and villages around spawn...</p>
          <div className="w-full h-3 rounded-full bg-black/50 overflow-hidden border border-white/10">
            <div className="h-full bg-amber-500 transition-all duration-100" style={{ width: `${pct}%` }} />
          </div>
          <div className="font-mono text-sm font-bold text-amber-400 tabular-nums">{pct}%</div>
        </div>
      </div>
    );
  }

  // ---------------- SCREEN: PAUSED / OPTIONS ----------------
  if (snap.screen === 'paused' || snap.screen === 'options' || snap.screen === 'worldSettings') {
    const inWorld = Boolean(snap.worldName) && snap.screen !== 'options';
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#10141c]/95 border border-white/14 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-stone-50">
                {snap.screen === 'options' ? 'Controls & Options' : 'Game Paused'}
              </h2>
              <div className="text-xs text-stone-400">
                {snap.worldName} · {snap.mode} · {snap.biome}
                {inMultiplayer ? ` · ${peerCount} online` : ''}
              </div>
            </div>
            {inWorld && (
              <button
                type="button"
                onClick={() => engine.flatResumeGame()}
                className="p-2 rounded-lg bg-[#1b2230] hover:bg-[#252e40] text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-stone-300 mb-2">Input Layout</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto', icon: Compass },
                    { id: 'desktop', label: 'Desktop', icon: Monitor },
                    { id: 'mobile', label: 'Touch', icon: Smartphone },
                    { id: 'controller', label: 'Gamepad', icon: Gamepad2 },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = snap.controlModePref === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleControlModeChange(opt.id)}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        active
                          ? 'bg-amber-500 border-amber-400 text-stone-950 font-bold'
                          : 'bg-[#161c27] border-white/10 text-stone-300 hover:bg-[#1e2636]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {snap.gamepadName && (
                <div className="mt-1.5 text-[11px] text-emerald-400 truncate">
                  Active Gamepad: {snap.gamepadName}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-semibold text-stone-300 mb-1.5">Render Distance</div>
                <div className="flex gap-1.5">
                  {[3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => engine.flatUpdateSettings({ renderDistance: r })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        snap.settings.renderDistance === r
                          ? 'bg-sky-500 border-sky-400 text-stone-950'
                          : 'bg-[#161c27] border-white/10 text-stone-300'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-stone-300 mb-1.5">Audio Volume</div>
                <div className="flex gap-1.5">
                  {[0, 0.4, 0.7, 1.0].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => engine.flatUpdateSettings({ sfxVolume: v })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        Math.abs(snap.settings.sfxVolume - v) < 0.05
                          ? 'bg-emerald-500 border-emerald-400 text-stone-950'
                          : 'bg-[#161c27] border-white/10 text-stone-300'
                      }`}
                    >
                      {Math.round(v * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {inWorld && isHostMultiplayer && (
              <div className="pt-2 border-t border-white/10">
                <div className="text-xs font-semibold text-stone-300 mb-2">World Rules</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      ['keepInventory', 'Keep Inventory'],
                      ['mobSpawning', 'Mob Spawning'],
                      ['daylightCycle', 'Daylight Cycle'],
                      ['pvp', 'PvP Combat'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        engine.updateWorldSettings({ ...snap.worldSettings, [k]: !snap.worldSettings[k] })
                      }
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer ${
                        snap.worldSettings[k]
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                          : 'bg-[#161c27] border-white/10 text-stone-400'
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-bold">{snap.worldSettings[k] ? 'ON' : 'OFF'}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {inWorld && (
              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-stone-200">Mob Spawner (All {ALL_MOB_LIST.length} Java Mobs)</div>
                    <div className="text-[11px] text-stone-400">Summon passive, neutral, hostile, boss, or secret command mobs ahead of you</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPauseMobDrawerOpen((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    {pauseMobDrawerOpen ? 'Hide List' : 'Open Spawner'}
                  </button>
                </div>

                {pauseMobDrawerOpen && (
                  <div className="p-3 rounded-xl bg-[#161c27] border border-white/10 space-y-2.5">
                    {lastSummonedMob && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                        Summoned {lastSummonedMob} ahead of you
                      </div>
                    )}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pauseMobSearch}
                        onChange={(e) => setPauseMobSearch(e.target.value)}
                        placeholder="Search any of the 91 mobs..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#10141c] border border-white/12 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['all', 'passive', 'neutral', 'hostile', 'utility', 'boss', 'secret'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPauseMobCat(cat)}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                            pauseMobCat === cat
                              ? 'bg-emerald-500 text-stone-950 font-bold'
                              : 'bg-[#10141c] text-stone-300 border border-white/10 hover:bg-[#1e2636]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {filteredPauseMobs.map((mob) => (
                        <button
                          key={mob.id}
                          type="button"
                          onClick={() => handleSummonMob(mob.id, mob.label)}
                          className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-[#10141c] hover:bg-[#1d2738] border border-white/10 hover:border-emerald-400/45 text-left cursor-pointer"
                        >
                          <span className="text-[11px] font-medium text-stone-100 truncate">{mob.label}</span>
                          <span
                            className={`text-[9px] font-bold uppercase shrink-0 ${
                              mob.category === 'boss'
                                ? 'text-rose-400'
                                : mob.category === 'secret'
                                ? 'text-purple-400'
                                : mob.category === 'hostile'
                                ? 'text-amber-400'
                                : mob.category === 'neutral'
                                ? 'text-sky-400'
                                : mob.category === 'utility'
                                ? 'text-cyan-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            {mob.category}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#161c27] border border-white/8 text-[11px] text-stone-300 space-y-1">
              <div className="font-semibold text-stone-100">Controls Quick Reference</div>
              <div>Desktop: Click viewport to lock mouse · WASD Move · Left-Click Mine/Hit · Right-Click Place/Use · E Inventory · F Fly (Creative)</div>
              <div>Mobile Touch: Left Thumbstick Move · Drag Right Side Look · Mine / Use / Jump / Bag Buttons</div>
              <div>Controller: L-Stick Move · R-Stick Look · R2 Mine · L2/Y Place/Use · A Jump · B Descend · X Inventory · LB/RB Hotbar</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-white/10">
            {inWorld ? (
              <>
                <button
                  type="button"
                  onClick={() => engine.flatResumeGame()}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
                >
                  Resume Game
                </button>
                <button
                  type="button"
                  onClick={() => engine.flatSaveAndQuit()}
                  className="py-3 px-4 rounded-xl bg-[#1b2230] hover:bg-rose-950/75 border border-white/12 text-stone-200 font-semibold text-sm cursor-pointer"
                >
                  Save &amp; Quit
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => engine.flatOpenScreen('worlds')}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- PLAYING: LIVE HUD + INTERACTIVE PLAYFIELD + INVENTORY MODAL ----------------
  const level = Math.floor(snap.xp / 20);
  const xpFrac = ((snap.xp % 20) / 20) * 100;
  const heldName = ITEMS[snap.hotbar[snap.selectedSlot]?.id]?.name || 'Bare Fist';
  const activeGridIndices = snap.craftGridSize === 2 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4, 5, 6, 7, 8];

  return (
    <div
      className="fixed inset-0 z-10 overflow-hidden select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Interactive 3D Viewport Hitbox Layer (Desktop Mouse + Mobile Drag Look) */}
      {!snap.boardOpen && (
        <div
          className="absolute inset-0"
          onMouseDown={handleViewportMouseDown}
          onTouchStart={handleViewportTouchStart}
          onTouchMove={handleViewportTouchMove}
          onTouchEnd={handleViewportTouchEnd}
          onTouchCancel={handleViewportTouchEnd}
        />
      )}

      {/* Spyglass Zoom Scope Vignette */}
      {!snap.boardOpen && snap.spyglassZooming && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_center,transparent_28%,rgba(3,5,10,0.92)_56%,rgba(0,0,0,0.98)_100%)]">
          <div className="w-[min(62vw,62vh)] h-[min(62vw,62vh)] rounded-full border-4 border-amber-500/50 shadow-[inset_0_0_40px_rgba(0,0,0,0.85)]" />
        </div>
      )}

      {/* Center Crosshair & Interaction Prompt */}
      {!snap.boardOpen && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10">
          <div className="relative w-5 h-5 flex items-center justify-center">
            <span className="absolute w-4 h-0.5 bg-white/90 shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
            <span className="absolute h-4 w-0.5 bg-white/90 shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
          </div>
          {snap.aimPrompt && (
            <div className="mt-5 px-2.5 py-1 rounded-md bg-black/55 backdrop-blur-xs text-xs font-medium text-amber-200 border border-white/10">
              {snap.aimPrompt}
            </div>
          )}
        </div>
      )}

      {/* Top Info & Action Bar (Compact, Single-Row) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="pointer-events-auto px-3 py-1.5 rounded-xl bg-black/45 backdrop-blur-sm border border-white/10 text-xs text-stone-100">
            <div className="font-semibold flex items-center gap-2">
              <span>{snap.biome}</span>
              <span aria-hidden="true">·</span>
              <span>{snap.timeOfDay}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-stone-300 tabular-nums">
                {snap.pos.x}, {snap.pos.y}, {snap.pos.z}
              </span>
            </div>
            <div className="text-[11px] text-stone-400 flex items-center gap-2">
              <span>{heldName}</span>
              {snap.isFlying && <span className="text-sky-300 font-semibold">· Flying</span>}
              {snap.gamepadName && <span className="text-emerald-300">· Controller</span>}
              {!isMobileUI && !snap.pointerLocked && !snap.boardOpen && (
                <span className="text-amber-300/90">· Click or drag view to look</span>
              )}
            </div>
          </div>

          {snap.activeEffects.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {snap.activeEffects.map((ef) => (
                <div
                  key={ef.name}
                  className="px-2 py-0.5 rounded-md bg-emerald-950/75 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 tabular-nums"
                >
                  {ef.name} · {ef.secs}s
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {snap.mode === 'creative' && isMobileUI && (
            <button
              type="button"
              onClick={() => engine.flatTriggerToggleFly()}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${
                snap.isFlying
                  ? 'bg-sky-500 border-sky-300 text-stone-950'
                  : 'bg-black/55 border-white/15 text-stone-100'
              }`}
            >
              {snap.isFlying ? 'Flying ON' : 'Fly'}
            </button>
          )}
          <button
            type="button"
            onClick={() => engine.flatToggleBoard()}
            className="min-h-[42px] min-w-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-sm border border-amber-400/40 text-xs font-semibold text-amber-200 whitespace-nowrap cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
            <span className="hidden sm:inline">{snap.mode === 'creative' ? 'Blocks (E)' : 'Bag / Craft (E)'}</span>
          </button>
          <button
            type="button"
            onClick={() => engine.flatTogglePause()}
            aria-label="Pause Menu"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-sm border border-white/15 text-stone-100 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Top Boss Health Bar & Toast */}
      {(snap.toastText || snap.bossBar) && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 w-full max-w-sm px-4">
          {snap.bossBar && (
            <div
              className={`w-full px-3 py-1.5 rounded-lg bg-black/65 border ${
                snap.bossBar.color === 'pink'
                  ? 'border-fuchsia-400/45'
                  : snap.bossBar.color === 'teal'
                  ? 'border-teal-400/45'
                  : 'border-purple-400/45'
              }`}
            >
              <div
                className={`flex justify-between text-[11px] font-bold mb-1 ${
                  snap.bossBar.color === 'pink'
                    ? 'text-fuchsia-200'
                    : snap.bossBar.color === 'teal'
                    ? 'text-teal-200'
                    : 'text-purple-200'
                }`}
              >
                <span>{snap.bossBar.name}</span>
                <span className="tabular-nums">
                  {snap.bossBar.hp}/{snap.bossBar.maxHp}
                </span>
              </div>
              <div
                className={`w-full h-2 rounded-full overflow-hidden ${
                  snap.bossBar.color === 'pink'
                    ? 'bg-fuchsia-950'
                    : snap.bossBar.color === 'teal'
                    ? 'bg-teal-950'
                    : 'bg-purple-950'
                }`}
              >
                <div
                  className={`h-full transition-all ${
                    snap.bossBar.color === 'pink'
                      ? 'bg-fuchsia-400'
                      : snap.bossBar.color === 'teal'
                      ? 'bg-teal-400'
                      : 'bg-purple-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (snap.bossBar.hp / snap.bossBar.maxHp) * 100))}%` }}
                />
              </div>
            </div>
          )}
          {snap.toastText && (
            <div className="px-3.5 py-1.5 rounded-lg bg-black/65 backdrop-blur-sm border border-amber-400/30 text-xs font-semibold text-amber-100 text-center shadow-lg">
              {snap.toastText}
            </div>
          )}
        </div>
      )}

      {/* Mobile Touch Controls (Virtual Thumbstick + Right-Side Action Buttons) */}
      {isMobileUI && !snap.boardOpen && (
        <>
          {/* Left Virtual Thumbstick */}
          <div
            onTouchStart={handleJoystickStart}
            onTouchMove={handleJoystickMove}
            onTouchEnd={handleJoystickEnd}
            onTouchCancel={handleJoystickEnd}
            className="absolute bottom-24 left-5 w-32 h-32 rounded-full bg-black/35 border-2 border-white/20 backdrop-blur-xs flex items-center justify-center touch-none"
          >
            <div
              className={`w-12 h-12 rounded-full border transition-transform duration-75 ${
                joyKnob.active ? 'bg-amber-400/75 border-amber-200' : 'bg-white/25 border-white/40'
              }`}
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Right Thumb-Zone Action Buttons */}
          <div className="absolute bottom-24 right-5 flex items-end gap-2.5 touch-none">
            <div className="flex flex-col gap-2">
              {snap.isFlying && (
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    touchBtnsRef.current.descend = true;
                    syncCombinedMovement();
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                    touchBtnsRef.current.descend = false;
                    syncCombinedMovement();
                  }}
                  onTouchCancel={() => {
                    touchBtnsRef.current.descend = false;
                    syncCombinedMovement();
                  }}
                  className="w-14 h-12 rounded-xl bg-black/50 border border-sky-400/45 text-xs font-bold text-sky-200 active:scale-95"
                >
                  Down
                </button>
              )}
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  touchBtnsRef.current.jump = true;
                  syncCombinedMovement();
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  touchBtnsRef.current.jump = false;
                  syncCombinedMovement();
                }}
                onTouchCancel={() => {
                  touchBtnsRef.current.jump = false;
                  syncCombinedMovement();
                }}
                className="w-14 h-14 rounded-2xl bg-black/50 border border-white/25 text-xs font-bold text-stone-100 active:scale-95"
              >
                Jump
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  engine.flatSetCombatInput(false, true);
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  engine.flatSetCombatInput(false, false);
                }}
                onTouchCancel={() => engine.flatSetCombatInput(false, false)}
                className="w-16 h-14 rounded-2xl bg-emerald-600/75 border border-emerald-300/60 text-xs font-bold text-white flex flex-col items-center justify-center gap-0.5 active:scale-95"
              >
                <Hand className="w-4 h-4" />
                <span>Use</span>
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  engine.flatSetCombatInput(true, false);
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  engine.flatSetCombatInput(false, false);
                }}
                onTouchCancel={() => engine.flatSetCombatInput(false, false)}
                className="w-16 h-16 rounded-2xl bg-amber-600/80 border border-amber-300/70 text-xs font-bold text-white flex flex-col items-center justify-center gap-0.5 active:scale-95"
              >
                <Hammer className="w-5 h-5" />
                <span>Mine</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Bottom Survival Status Bars + Riding Status + Hotbar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 max-w-[96vw]">
        {snap.ridingLabel && (
          <div className="px-3 py-1 rounded-lg bg-black/65 border border-sky-400/40 text-xs font-semibold text-sky-200">
            {snap.ridingLabel} · Press C / Right Shift to Dismount
          </div>
        )}
        {snap.mode === 'survival' && (
          <div className="w-full max-w-[448px] px-1 space-y-1">
            {snap.armor > 0 && <PixelBar kind="armor" value={snap.armor} />}
            <div className="flex items-center justify-between gap-3">
              <PixelBar kind="heart" value={snap.hp} />
              <PixelBar kind="hunger" value={snap.hunger} />
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-black/65 border border-white/10 overflow-hidden">
              <div className="h-full bg-lime-400" style={{ width: `${xpFrac}%` }} />
              {level > 0 && (
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono font-bold text-lime-200 leading-none">
                  {level}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/14 shadow-2xl overflow-x-auto max-w-full">
          {snap.armorSlots[4]?.id ? (
            <div className="pr-1.5 mr-1 border-r border-white/15">
              <ItemSlotBox
                engine={engine}
                slot={snap.armorSlots[4]}
                accent="purple"
                sizeClass="w-11 h-11"
                onClick={() => engine.flatToggleBoard('gear')}
              />
            </div>
          ) : null}

          {snap.hotbar.map((sl, idx) => (
            <div key={idx} className="relative">
              <ItemSlotBox
                engine={engine}
                slot={sl}
                selected={idx === snap.selectedSlot}
                sizeClass="w-11 h-11"
                onClick={() => engine.flatSelectSlot(idx)}
              />
              {!isMobileUI && (
                <span className="pointer-events-none absolute top-0.5 left-1 text-[9px] font-mono text-stone-400">
                  {idx + 1}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* FULL INVENTORY / CRAFTING / SMELTING / CHEST / ENCHANTING / GEAR / CREATIVE MODAL */}
      {snap.boardOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-6"
          onClick={() => engine.flatCloseBoard()}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#10141c]/98 border border-amber-500/40 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {snap.mode === 'creative' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-sky-300">
                      {creativeTab === 'items' ? 'Creative Block & Item Palette' : `Mob Summoner (All ${ALL_MOB_LIST.length} Java Mobs)`}
                    </h2>
                    <p className="text-xs text-stone-400">
                      {creativeTab === 'items'
                        ? 'Click any block or weapon to equip to selected hotbar slot · Press F to toggle flight'
                        : 'Click any mob to summon it 4 blocks ahead of you · Includes 1.21+ & secret command mobs'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex rounded-xl bg-[#161c27] p-1 border border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setCreativeTab('items');
                          setCreativePage(0);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          creativeTab === 'items' ? 'bg-sky-500 text-stone-950' : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        Blocks &amp; Items
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreativeTab('mobs')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          creativeTab === 'mobs' ? 'bg-emerald-500 text-stone-950' : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        Mobs ({ALL_MOB_LIST.length})
                      </button>
                    </div>
                    <ItemSlotBox
                      engine={engine}
                      slot={snap.armorSlots[4]}
                      accent="hotbar"
                      label="2ND HAND"
                      sizeClass="w-11 h-11"
                      onClick={() => engine.flatToggleCreativeOffhandArrow()}
                    />
                    <button
                      type="button"
                      onClick={() => engine.flatCloseBoard()}
                      className="p-2.5 rounded-xl bg-[#1b2230] hover:bg-[#252e40] text-stone-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={creativeSearch}
                      onChange={(e) => {
                        setCreativeSearch(e.target.value);
                        setCreativePage(0);
                      }}
                      placeholder={
                        creativeTab === 'items' ? 'Search blocks, tools, weapons...' : 'Search all 91 mobs (e.g. giant, illusioner, nautilus)...'
                      }
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#161c27] border border-white/12 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  {creativeTab === 'items' ? (
                    <div className="flex items-center gap-1.5 text-xs text-stone-300">
                      <button
                        type="button"
                        disabled={clampedCreativePage <= 0}
                        onClick={() => setCreativePage((p) => Math.max(0, p - 1))}
                        className="p-2 rounded-lg bg-[#1b2230] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-2 font-mono tabular-nums">
                        {clampedCreativePage + 1} / {maxCreativePage + 1}
                      </span>
                      <button
                        type="button"
                        disabled={clampedCreativePage >= maxCreativePage}
                        onClick={() => setCreativePage((p) => Math.min(maxCreativePage, p + 1))}
                        className="p-2 rounded-lg bg-[#1b2230] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {(['all', 'passive', 'neutral', 'hostile', 'utility', 'boss', 'secret'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setMobCatFilter(cat)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                            mobCatFilter === cat
                              ? 'bg-emerald-500 text-stone-950 font-bold'
                              : 'bg-[#161c27] text-stone-300 border border-white/10 hover:bg-[#1e2636]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {creativeTab === 'items' ? (
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {visibleCreative.map((itemId) => {
                      const icon = engine.getItemIconUrl(itemId);
                      const name = ITEMS[itemId]?.name || '';
                      return (
                        <button
                          key={itemId}
                          type="button"
                          onClick={() => engine.flatEquipCreativeItem(itemId)}
                          className="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-[#161c27] hover:bg-[#1f293b] border border-white/10 hover:border-sky-400/50 transition-colors cursor-pointer"
                        >
                          {icon && (
                            <img
                              src={icon}
                              alt={name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 object-contain"
                              style={{ imageRendering: 'pixelated' }}
                            />
                          )}
                          <span className="text-[11px] text-stone-200 truncate w-full text-center">{name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {lastSummonedMob && (
                      <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                        Summoned {lastSummonedMob} ahead of you!
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-80 overflow-y-auto pr-1">
                      {filteredMobs.map((mob) => (
                        <button
                          key={mob.id}
                          type="button"
                          onClick={() => handleSummonMob(mob.id, mob.label)}
                          className="flex flex-col items-start gap-1 p-2.5 rounded-xl bg-[#161c27] hover:bg-[#1f293b] border border-white/10 hover:border-emerald-400/55 transition-colors text-left cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-stone-100 truncate w-full">{mob.label}</span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wide ${
                              mob.category === 'boss'
                                ? 'text-rose-400'
                                : mob.category === 'secret'
                                ? 'text-purple-400'
                                : mob.category === 'hostile'
                                ? 'text-amber-400'
                                : mob.category === 'neutral'
                                ? 'text-sky-400'
                                : mob.category === 'utility'
                                ? 'text-cyan-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            {mob.category}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-center gap-1.5">
                  {snap.hotbar.map((sl, idx) => (
                    <ItemSlotBox
                      key={idx}
                      engine={engine}
                      slot={sl}
                      selected={idx === snap.selectedSlot}
                      accent="hotbar"
                      onClick={() => engine.flatSelectSlot(idx)}
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* Survival Board Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'craft', label: snap.craftGridSize === 3 ? 'Craft 3×3' : 'Craft 2×2', icon: Hammer },
                        { id: 'smelt', label: 'Smelt', icon: Flame },
                        { id: 'chest', label: 'Chest', icon: Backpack },
                        { id: 'enchant', label: 'Enchant', icon: Sparkles },
                        { id: 'trade', label: 'Trade', icon: Store },
                        { id: 'gear', label: 'Gear & Armor', icon: Shield },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = snap.boardTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => engine.flatSwitchBoardTab(t.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-amber-500 text-stone-950 font-bold'
                              : 'bg-[#161c27] text-stone-300 hover:bg-[#1e2636] border border-white/10'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => engine.flatCloseBoard()}
                    className="p-2 rounded-xl bg-rose-950/70 hover:bg-rose-800/80 border border-rose-400/30 text-rose-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Tab Body */}
                {snap.boardTab === 'craft' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="flex items-center justify-center gap-4 p-4 rounded-xl bg-[#151b26] border border-white/10">
                      <div
                        className={`grid gap-1.5 ${snap.craftGridSize === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
                      >
                        {activeGridIndices.map((gIdx) => (
                          <ItemSlotBox
                            key={gIdx}
                            engine={engine}
                            slot={snap.craftGrid[gIdx]}
                            accent="hotbar"
                            onClick={() => engine.flatClickCraftSlot(gIdx)}
                          />
                        ))}
                      </div>
                      <span className="text-xl font-bold text-amber-400">→</span>
                      <div className="flex flex-col items-center gap-2">
                        <ItemSlotBox
                          engine={engine}
                          slot={snap.craftResult ? { id: snap.craftResult.id, count: snap.craftResult.count } : null}
                          accent={snap.craftResult ? 'green' : undefined}
                          sizeClass="w-14 h-14"
                          onClick={() => engine.flatCraftFromBoxes()}
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!snap.craftResult}
                            onClick={() => engine.flatCraftFromBoxes()}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 disabled:bg-[#1f2634] disabled:text-stone-500 text-stone-950 text-xs font-bold cursor-pointer"
                          >
                            Craft
                          </button>
                          <button
                            type="button"
                            onClick={() => engine.flatClearCraftGrid()}
                            className="px-2.5 py-1.5 rounded-lg bg-[#1e2636] text-stone-300 text-xs font-medium cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#151b26] border border-white/10 max-h-48 overflow-y-auto space-y-1.5">
                      <div className="text-xs font-semibold text-amber-300 mb-1">Recipe Guide (click to fill grid)</div>
                      {RECIPES.map((rec, rIdx) => {
                        const blockedTable = Boolean(rec.requiresTable && snap.craftGridSize < 3);
                        const icon = engine.getItemIconUrl(rec.out);
                        const reqText = rec.ingredients
                          .map((ing) => `${ITEMS[ing.id]?.name.split(' ').pop()}×${ing.count}`)
                          .join(' + ');
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => engine.flatAutoFillRecipe(rIdx)}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left border transition-colors cursor-pointer ${
                              blockedTable
                                ? 'bg-[#10141c] border-white/5 opacity-55'
                                : 'bg-[#192130] hover:bg-[#232e42] border-white/10'
                            }`}
                          >
                            {icon && (
                              <img
                                src={icon}
                                alt={ITEMS[rec.out]?.name || ''}
                                referrerPolicy="no-referrer"
                                className="w-6 h-6 object-contain shrink-0"
                                style={{ imageRendering: 'pixelated' }}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-stone-100 truncate">
                                {ITEMS[rec.out]?.name} ×{rec.count}
                              </div>
                              <div className="text-[11px] text-stone-400 truncate">
                                {blockedTable ? `[3×3 Table] ${reqText}` : reqText}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {snap.boardTab === 'smelt' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="flex items-center justify-center gap-4 p-4 rounded-xl bg-[#151b26] border border-white/10">
                      <div className="flex flex-col gap-2">
                        <ItemSlotBox
                          engine={engine}
                          slot={snap.smeltInput}
                          accent="hotbar"
                          label="ORE/RAW"
                          onClick={() => engine.flatClickSmeltSlot('input')}
                        />
                        <ItemSlotBox
                          engine={engine}
                          slot={snap.smeltFuel}
                          accent="hotbar"
                          label="FUEL"
                          onClick={() => engine.flatClickSmeltSlot('fuel')}
                        />
                      </div>
                      <span className="text-xl font-bold text-amber-400">→</span>
                      <div className="flex flex-col items-center gap-2">
                        <ItemSlotBox
                          engine={engine}
                          slot={snap.smeltResult ? { id: snap.smeltResult.id, count: snap.smeltResult.count } : null}
                          accent={snap.smeltResult && snap.smeltFuel.id ? 'green' : undefined}
                          sizeClass="w-14 h-14"
                          onClick={() => engine.flatSmeltFromBoxes()}
                        />
                        <button
                          type="button"
                          disabled={!snap.smeltResult || !snap.smeltFuel.id}
                          onClick={() => engine.flatSmeltFromBoxes()}
                          className="px-4 py-1.5 rounded-lg bg-emerald-500 disabled:bg-[#1f2634] disabled:text-stone-500 text-stone-950 text-xs font-bold cursor-pointer"
                        >
                          Smelt
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#151b26] border border-white/10 max-h-44 overflow-y-auto space-y-1.5">
                      <div className="text-xs font-semibold text-amber-300">Quick Smelt</div>
                      {SMELT_RECIPES.map((rec) => (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => engine.flatQuickSmelt(rec.input)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-[#192130] hover:bg-[#232e42] border border-white/10 text-left cursor-pointer"
                        >
                          <img
                            src={engine.getItemIconUrl(rec.out)}
                            alt={ITEMS[rec.out]?.name || ''}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          <span className="text-xs text-stone-200">
                            {ITEMS[rec.input]?.name} → {ITEMS[rec.out]?.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {snap.boardTab === 'chest' && (
                  <div className="p-3 rounded-xl bg-[#151b26] border border-white/10">
                    <div className="text-xs font-semibold text-amber-300 mb-2">
                      Chest Storage (click chest items to take, or inventory items below to store)
                    </div>
                    <div className="grid grid-cols-9 gap-1.5 justify-items-center">
                      {snap.chestItems.map((sl, idx) => (
                        <ItemSlotBox
                          key={idx}
                          engine={engine}
                          slot={sl}
                          onClick={() => engine.flatClickChestSlot(idx)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {snap.boardTab === 'enchant' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#151b26] border border-white/10 items-center">
                    <div className="flex flex-col items-center gap-2">
                      <ItemSlotBox
                        engine={engine}
                        slot={snap.enchantGearSlot}
                        accent="purple"
                        label="GEAR"
                        sizeClass="w-16 h-16"
                        onClick={() => engine.flatClickEnchantGearSlot()}
                      />
                      <span className="text-xs text-purple-300 tabular-nums">XP: {snap.xp}</span>
                    </div>
                    <div className="md:col-span-2 space-y-2">
                      {(
                        [
                          { tier: 1, title: 'Level I (+Damage / Speed)', cost: '5 XP + 1 Lapis' },
                          { tier: 2, title: 'Level II (+Stronger Bonus)', cost: '15 XP + 2 Lapis' },
                          { tier: 3, title: 'Level III (+Master Enchant)', cost: '30 XP + 3 Lapis' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.tier}
                          type="button"
                          disabled={!snap.enchantGearSlot.id}
                          onClick={() => engine.flatEnchantTier(opt.tier)}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/70 disabled:bg-[#10141c] disabled:opacity-50 border border-purple-400/40 text-xs text-purple-100 cursor-pointer"
                        >
                          <span className="font-semibold">{opt.title}</span>
                          <span className="text-purple-300">{opt.cost}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {snap.boardTab === 'trade' && (
                  <div className="p-4 rounded-xl bg-[#151b26] border border-emerald-400/25 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-300">Villager Trading Offers</span>
                      <span className="text-stone-300">Click any offer to exchange items</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {snap.villagerTrades.map((tr, tIdx) => {
                        const costIcon = engine.getItemIconUrl(tr.costId);
                        const outIcon = engine.getItemIconUrl(tr.outId);
                        const costName = ITEMS[tr.costId]?.name || 'Item';
                        const outName = ITEMS[tr.outId]?.name || 'Item';
                        return (
                          <button
                            key={`${tr.costId}_${tr.outId}_${tIdx}`}
                            type="button"
                            onClick={() => engine.flatExecuteVillagerTrade(tIdx)}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-emerald-950/45 hover:bg-emerald-900/60 border border-emerald-400/35 text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {costIcon && (
                                <img
                                  src={costIcon}
                                  alt={costName}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-6 object-contain shrink-0"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              )}
                              <span className="text-xs font-semibold text-stone-200 truncate">
                                {tr.costCount}× {costName}
                              </span>
                            </div>
                            <span className="text-emerald-400 font-bold text-xs shrink-0">→</span>
                            <div className="flex items-center gap-1.5 min-w-0 justify-end">
                              {outIcon && (
                                <img
                                  src={outIcon}
                                  alt={outName}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-6 object-contain shrink-0"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              )}
                              <span className="text-xs font-bold text-emerald-200 truncate">
                                {tr.outCount}× {outName}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {snap.boardTab === 'gear' && (
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#151b26] border border-white/10">
                    <div className="flex items-center gap-2">
                      {(['HELM', 'CHEST', 'LEGS', 'BOOTS', '2ND HAND'] as const).map((label, idx) => (
                        <ItemSlotBox
                          key={label}
                          engine={engine}
                          slot={snap.armorSlots[idx]}
                          accent={idx === 4 ? 'hotbar' : undefined}
                          label={label}
                          sizeClass="w-13 h-13"
                          onClick={() => engine.flatClickArmorSlot(idx)}
                        />
                      ))}
                    </div>
                    <div className="text-xs text-stone-300 space-y-1">
                      <div className="font-semibold text-amber-300 tabular-nums">
                        Defense: {snap.armor}/20 · Health: {snap.hp}/{snap.maxHp} · Hunger: {snap.hunger}/{snap.maxHunger}
                      </div>
                      <div className="text-stone-400">
                        Click Armor, Shield, or Arrows below to equip. Click equipped slot to unequip.
                      </div>
                    </div>
                  </div>
                )}

                {/* Shared 27-Slot Backpack + 9-Slot Hotbar */}
                <div className="p-3 rounded-xl bg-[#141923] border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs text-stone-400">
                    <span>
                      {snap.selectedInvIdx !== null
                        ? 'Click another inventory slot or crafting/station box above'
                        : 'Inventory (click item to select, move, craft, or equip)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-9 gap-1.5 justify-items-center">
                    {snap.backpack.map((sl, bIdx) => (
                      <ItemSlotBox
                        key={bIdx}
                        engine={engine}
                        slot={sl}
                        selected={snap.selectedInvIdx === 9 + bIdx}
                        onClick={() => engine.flatClickInvSlot(9 + bIdx)}
                      />
                    ))}
                  </div>

                  <div className="pt-2 border-t border-white/10 grid grid-cols-9 gap-1.5 justify-items-center">
                    {snap.hotbar.map((sl, hIdx) => (
                      <ItemSlotBox
                        key={hIdx}
                        engine={engine}
                        slot={sl}
                        selected={snap.selectedInvIdx === hIdx}
                        accent="hotbar"
                        onClick={() => engine.flatClickInvSlot(hIdx)}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
