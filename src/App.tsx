import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  Bell,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Edit3,
  FileArchive,
  Gamepad2,
  Loader2,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  Music,
  Save,
  Send,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { sound } from './voxel/audio';
import {
  AudioManifestInfo,
  AudioUploadProgress,
  buildLocalAudioLoaders,
  clearAudioPacks,
  clearBackupPacks,
  fetchAudioManifest,
  loadBackupPacks,
  saveBackupPacks,
  uploadAudioPacks,
} from './voxel/audioUpload';
import { FlatHudSnapshot, MultiplayerStatusState, VRStatusState, VoxelVREngine } from './voxel/engine';
import { FlatGameOverlay } from './voxel/flatUI';
import {
  clearActiveSession,
  ensurePlayerProfile,
  loadCloudSettings,
  loadCloudWorlds,
  loadOnlinePlayerProfiles,
  loadOpenActiveSessions,
  loadPlayerProfile,
  resetCloudSaveCache,
  respondToInvite,
  sanitizeDisplayName,
  saveCloudSettings,
  saveCloudWorld,
  subscribeIncomingInvites,
} from './voxel/firebaseSaves';
import {
  ActiveSessionRecord,
  DEFAULT_WORLD_SETTINGS,
  LobbyPlayerInfo,
  PlayerProfileRecord,
  WorldInviteRecord,
} from './voxel/types';

const SHARED_APP_URL = 'https://ais-pre-dhb7jvtnjoydvjqak3eliy-871337976037.us-east1.run.app';

function getPublicShareBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && !host.startsWith('ais-dev-')) {
      return window.location.origin;
    }
  }
  return SHARED_APP_URL;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatFirebaseAuthError(err: unknown): string | null {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }

  if (code === 'auth/unauthorized-domain' || /unauthorized-domain/i.test(rawMessage)) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized for Google Sign-In. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains (project: gen-lang-client-0697286427).`;
  }

  if (code === 'auth/popup-blocked' || /popup-blocked/i.test(rawMessage)) {
    return 'Google Sign-In pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
  }

  if (code === 'auth/web-storage-unsupported' || /web-storage-unsupported/i.test(rawMessage)) {
    return 'Browser storage/cookies for Google Sign-In are blocked in this embedded frame. Open the app directly in its own tab or enable third-party cookies.';
  }

  if (code === 'auth/network-request-failed' || /network-request-failed/i.test(rawMessage)) {
    return 'Network error while connecting to Google Sign-In. Check your connection and try again.';
  }

  return rawMessage || 'Google sign-in failed.';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelVREngine | null>(null);
  const sfxInputRef = useRef<HTMLInputElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUrlParamsRef = useRef<{ joinRoom?: string }>((() => {
    if (typeof window === 'undefined') return {};
    const params = new URLSearchParams(window.location.search);
    return {
      joinRoom: params.get('join')?.trim() || undefined,
    };
  })());

  const [status, setStatus] = useState<VRStatusState>({
    vrSupported: false,
    inVR: false,
    screen: 'title',
    vrError: null,
  });
  const [mpStatus, setMpStatus] = useState<MultiplayerStatusState>({
    connected: false,
    usernameReady: false,
    roomId: '',
    isHost: true,
    peerCount: 1,
    voiceActive: false,
    voiceMuted: false,
    worldSettings: { ...DEFAULT_WORLD_SETTINGS },
    wsInvites: [],
    lobbyPlayers: [],
    notice: null,
  });
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [flatSnap, setFlatSnap] = useState<FlatHudSnapshot | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [worldsCount, setWorldsCount] = useState(0);

  const [profile, setProfile] = useState<PlayerProfileRecord | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [openSessions, setOpenSessions] = useState<ActiveSessionRecord[]>([]);
  const [onlineProfiles, setOnlineProfiles] = useState<PlayerProfileRecord[]>([]);
  const [firestoreInvites, setFirestoreInvites] = useState<WorldInviteRecord[]>([]);
  const [mpFeedback, setMpFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const [sfxFiles, setSfxFiles] = useState<File[]>([]);
  const [musicFiles, setMusicFiles] = useState<File[]>([]);
  const [manifest, setManifest] = useState<AudioManifestInfo>({
    updatedAt: null,
    sfxCount: 0,
    musicCount: 0,
    sfx: [],
    music: [],
  });
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<AudioUploadProgress | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getRedirectResult(auth).catch((err) => {
      if (!active) return;
      const msg = formatFirebaseAuthError(err);
      if (msg) setCloudError(msg);
    });
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      if (nextUser) setCloudError(null);
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    const engine = new VoxelVREngine(el, {
      onStatusChange: (next) => setStatus(next),
      onContextLost: (lost) => setContextLost(lost),
      onWorldsCount: (count) => setWorldsCount(count),
      onMultiplayerStatus: (nextMp) => setMpStatus(nextMp),
      onFlatSnapshot: (nextFlat) => setFlatSnap(nextFlat),
    });
    engineRef.current = engine;

    (async () => {
      const info = await fetchAudioManifest();
      if (cancelled) return;
      setManifest(info);

      if (info.sfxCount === 0 && info.musicCount === 0) {
        const backup = await loadBackupPacks();
        if (cancelled) return;
        if (backup.sfxFiles.length > 0 || backup.musicFiles.length > 0) {
          try {
            const local = await buildLocalAudioLoaders(backup);
            if (cancelled) return;
            sound.setLocalPack(local.manifest.sfx, local.manifest.music, local.loaders);
            setManifest(local.manifest);
            setManifestLoaded(true);
            setUploadNotice(
              `Loaded ${local.manifest.sfxCount} sound effects and ${local.manifest.musicCount} music tracks from browser backup. Syncing to server...`
            );

            setSaving(true);
            try {
              const restored = await uploadAudioPacks(backup, (p) => {
                if (!cancelled) setProgress(p);
              });
              if (cancelled) return;
              setManifest(restored);
              await sound.reloadPack();
              setUploadNotice(
                `Restored ${restored.sfxCount} sound effects and ${restored.musicCount} music tracks from browser backup!`
              );
            } catch {
              if (!cancelled) {
                setUploadNotice(
                  `Using browser backup: ${local.manifest.sfxCount} sound effects and ${local.manifest.musicCount} music tracks ready.`
                );
              }
            } finally {
              if (!cancelled) {
                setSaving(false);
                setProgress(null);
              }
            }
            return;
          } catch {
            // ignore corrupted backup
          }
        }
      }
      if (!cancelled) setManifestLoaded(true);
    })();

    return () => {
      cancelled = true;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setProfile(null);
      setUsernameInput('');
      setEditingUsername(false);
      setOpenSessions([]);
      setOnlineProfiles([]);
      setFirestoreInvites([]);
      engineRef.current?.setAuthIdentity('', 'Steve', '', false);
      engineRef.current?.setFriendsAndInvites([], [], []);
      return;
    }

    let cancelled = false;
    setCloudError(null);

    (async () => {
      try {
        const [cloudWorlds, cloudSettings, existingProf] = await Promise.all([
          loadCloudWorlds(),
          loadCloudSettings(),
          loadPlayerProfile(),
        ]);
        if (cancelled || !engineRef.current) return;

        if (existingProf && existingProf.usernameSet) {
          setProfile(existingProf);
          setUsernameInput(existingProf.displayName);
          setEditingUsername(false);
          engineRef.current.setAuthIdentity(
            existingProf.uid,
            existingProf.displayName,
            existingProf.friendCode,
            true
          );
        } else {
          setProfile(existingProf);
          setUsernameInput('');
          setEditingUsername(true);
          engineRef.current.setAuthIdentity(user.uid, 'Player', existingProf?.friendCode || '', false);
        }

        const { worldsToUpload, mergedCount } = engineRef.current.syncCloudSaves(cloudWorlds, cloudSettings);
        setWorldsCount(mergedCount);

        for (const w of worldsToUpload) {
          if (cancelled) return;
          await saveCloudWorld(w);
        }
        if (!cloudSettings && engineRef.current) {
          await saveCloudSettings(engineRef.current.getSettings());
        }

        if (existingProf?.usernameSet && pendingUrlParamsRef.current.joinRoom && !cancelled) {
          const roomId = pendingUrlParamsRef.current.joinRoom;
          pendingUrlParamsRef.current.joinRoom = undefined;
          window.history.replaceState({}, '', window.location.pathname);
          void engineRef.current?.joinFriendRoom(roomId);
        }
      } catch (err) {
        if (!cancelled) {
          let msg = err instanceof Error ? err.message : 'Unable to load cloud saves.';
          try {
            const parsed = JSON.parse(msg) as { error?: string };
            if (parsed?.error) msg = parsed.error;
          } catch {
            // keep plain string
          }
          setCloudError(msg);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const usernameReady = Boolean(user && user.emailVerified && profile?.usernameSet);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !usernameReady) {
      setOpenSessions([]);
      setOnlineProfiles([]);
      setFirestoreInvites([]);
      return;
    }
    let cancelled = false;
    const unsubInvites = subscribeIncomingInvites((list) => {
      if (!cancelled) setFirestoreInvites(list);
    });
    const poll = async () => {
      try {
        const [sessions, online] = await Promise.all([
          loadOpenActiveSessions().catch(() => []),
          loadOnlinePlayerProfiles().catch(() => []),
        ]);
        if (!cancelled) {
          setOpenSessions(sessions);
          setOnlineProfiles(online);
        }
      } catch {
        // ignore transient poll error
      }
    };
    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 6000);
    return () => {
      cancelled = true;
      unsubInvites();
      window.clearInterval(timer);
    };
  }, [authReady, user, usernameReady]);

  const activePlayersList = useMemo<LobbyPlayerInfo[]>(() => {
    if (!user || !usernameReady) return [];
    const byUid = new Map<string, LobbyPlayerInfo>();

    // Live WebSocket players are authoritative for real-time status & room occupancy
    for (const lp of mpStatus.lobbyPlayers) {
      if (lp.uid === user.uid) continue;
      byUid.set(lp.uid, lp);
    }

    // Supplement with Firestore open sessions if not yet represented in WS
    for (const sess of openSessions) {
      if (sess.ownerId === user.uid) continue;
      if (!byUid.has(sess.ownerId)) {
        byUid.set(sess.ownerId, {
          uid: sess.ownerId,
          displayName: sess.hostName,
          status: 'in_world',
          roomId: sess.roomId,
          worldName: sess.worldName,
          hostName: sess.hostName,
          mode: sess.mode,
          difficulty: sess.difficulty,
          access: sess.access,
          playerCount: sess.playerCount,
          maxPlayers: sess.maxPlayers,
          isHost: true,
        });
      }
    }

    // Supplement with recently online Firestore profiles
    for (const op of onlineProfiles) {
      if (op.uid === user.uid) continue;
      if (!byUid.has(op.uid)) {
        byUid.set(op.uid, {
          uid: op.uid,
          displayName: op.displayName,
          status: 'online',
        });
      }
    }

    return Array.from(byUid.values()).sort((a, b) => {
      const sa = a.roomId ? 0 : 1;
      const sb = b.roomId ? 0 : 1;
      return sa - sb || a.displayName.localeCompare(b.displayName);
    });
  }, [user, usernameReady, mpStatus.lobbyPlayers, openSessions, onlineProfiles]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setFriendsAndInvites([], [], firestoreInvites);
  }, [firestoreInvites]);

  const mergedInvites = useMemo(() => {
    const map = new Map<string, WorldInviteRecord>();
    for (const inv of mpStatus.wsInvites) map.set(inv.id, inv);
    for (const inv of firestoreInvites) map.set(inv.id, inv);
    return Array.from(map.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [mpStatus.wsInvites, firestoreInvites]);

  const handleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      sound.playClick();
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
          ? (err as { code: string }).code
          : '';
      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (
        !inIframe &&
        (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const msg = formatFirebaseAuthError(redirectErr);
          if (msg) setCloudError(msg);
          return;
        }
      }
      const msg = formatFirebaseAuthError(err);
      if (msg) setCloudError(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setCloudError(null);
    try {
      await clearActiveSession().catch(() => {});
      await signOut(auth);
      resetCloudSaveCache();
      sound.playClick();
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const [vrCountdown, setVrCountdown] = useState<number | null>(null);
  const [vrClickTimestamps, setVrClickTimestamps] = useState<number[]>([]);
  const vrCountdownTimerRef = useRef<any>(null);

  const handleEnterVR = () => {
    sound.playClick();
    const now = Date.now();
    const recent = [...vrClickTimestamps.filter((t) => now - t < 2000), now];
    setVrClickTimestamps(recent);
    if (recent.length >= 3) {
      if (vrCountdownTimerRef.current) {
        clearInterval(vrCountdownTimerRef.current);
        vrCountdownTimerRef.current = null;
      }
      setVrCountdown(null);
      engineRef.current?.enableTestingMode();
      return;
    }

    if (vrCountdown !== null) return;
    let secs = 5;
    setVrCountdown(secs);
    vrCountdownTimerRef.current = setInterval(() => {
      secs--;
      if (secs <= 0) {
        clearInterval(vrCountdownTimerRef.current);
        vrCountdownTimerRef.current = null;
        setVrCountdown(null);
        engineRef.current?.enterVR();
      } else {
        setVrCountdown(secs);
      }
    }, 1000);
  };

  const handleEnterFlat = () => {
    sound.playClick();
    engineRef.current?.enterFlatPlay();
  };

  const handleToggleMute = () => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  };

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified || usernameBusy) return;
    const cleaned = sanitizeDisplayName(usernameInput, '');
    if (!cleaned) {
      setMpFeedback({ kind: 'err', text: 'Please enter a username (at least 1 character).' });
      return;
    }
    setUsernameBusy(true);
    setMpFeedback(null);
    try {
      const updated = await ensurePlayerProfile(cleaned, true);
      if (updated) {
        setProfile(updated);
        setUsernameInput(updated.displayName);
        setEditingUsername(false);
        engineRef.current?.setAuthIdentity(updated.uid, updated.displayName, updated.friendCode, true);
        setMpFeedback({ kind: 'ok', text: `Username set to "${updated.displayName}". You can now join or host!` });
        sound.playClick();

        if (pendingUrlParamsRef.current.joinRoom) {
          const roomId = pendingUrlParamsRef.current.joinRoom;
          pendingUrlParamsRef.current.joinRoom = undefined;
          window.history.replaceState({}, '', window.location.pathname);
          void engineRef.current?.joinFriendRoom(roomId);
        }
      }
    } catch (err) {
      setMpFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not save username.',
      });
    } finally {
      setUsernameBusy(false);
    }
  };

  const handleCopyShareLink = async () => {
    const base = getPublicShareBaseUrl();
    const url = mpStatus.roomId ? `${base}?join=${encodeURIComponent(mpStatus.roomId)}` : base;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      sound.playClick();
      window.setTimeout(() => setLinkCopied(false), 2400);
    } catch {
      setMpFeedback({ kind: 'ok', text: `Share this link: ${url}` });
    }
  };

  const handleJoinRoom = (roomId: string, inviteId?: string) => {
    if (!usernameReady) {
      setMpFeedback({ kind: 'err', text: 'Enter and save your username first before joining a world.' });
      return;
    }
    sound.playClick();
    void engineRef.current?.joinFriendRoom(roomId, inviteId);
    setMpFeedback({
      kind: 'ok',
      text: 'Connecting to world! Tap JOIN WORLD or ENTER IN VR above to jump right in.',
    });
  };

  const handleDeclineInvite = (inviteId: string) => {
    sound.playClick();
    setFirestoreInvites((prev) => prev.filter((i) => i.id !== inviteId));
    void respondToInvite(inviteId, 'declined').catch(() => {});
  };

  const handleSavePacks = async () => {
    if (saving || (sfxFiles.length === 0 && musicFiles.length === 0)) return;
    setSaving(true);
    setUploadError(null);
    setUploadNotice(null);
    setProgress(null);
    try {
      sound.unlock();
      await saveBackupPacks({ sfxFiles, musicFiles });

      try {
        const updated = await uploadAudioPacks({ sfxFiles, musicFiles }, (p) => {
          setProgress(p);
        });
        setManifest(updated);
        await sound.reloadPack();
        setUploadNotice(
          `Saved to server & browser backup! ${updated.sfxCount} sound effects and ${updated.musicCount} music tracks loaded.`
        );
      } catch (serverErr) {
        const backup = await loadBackupPacks();
        if (backup.sfxFiles.length > 0 || backup.musicFiles.length > 0) {
          const local = await buildLocalAudioLoaders(backup);
          sound.setLocalPack(local.manifest.sfx, local.manifest.music, local.loaders);
          setManifest(local.manifest);
          setUploadNotice(
            `Saved to browser backup! ${local.manifest.sfxCount} sound effects and ${local.manifest.musicCount} music tracks loaded.`
          );
        } else {
          throw serverErr;
        }
      }

      setSfxFiles([]);
      setMusicFiles([]);
      if (sfxInputRef.current) sfxInputRef.current.value = '';
      if (musicInputRef.current) musicInputRef.current.value = '';
      sound.playClick();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload audio packs.');
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const handleClearPacks = async () => {
    if (saving) return;
    setSaving(true);
    setUploadError(null);
    setUploadNotice(null);
    try {
      await clearBackupPacks('all');
      await clearAudioPacks('all').catch(() => {});
      const updated = await fetchAudioManifest();
      setManifest(updated);
      await sound.reloadPack(true);
      setUploadNotice('Cleared saved sound and music packs from server and browser.');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to clear packs.');
    } finally {
      setSaving(false);
    }
  };

  const progressPct =
    progress && progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;
  const allAudioReady = manifest.sfxCount > 0 && manifest.musicCount > 0;
  const isJoinedGuestReady = Boolean(mpStatus.roomId && !mpStatus.isHost);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e1116] select-none">
      {/* Live 3D Voxel Panorama & WebXR Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Pure VR / Desktop / Mobile / Controller Entry Overlay */}
      {!status.inVR && !flatSnap?.active && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#11151d]/95 border border-white/14 rounded-2xl p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-50">
                  VoxelCraft VR
                </h1>
                <p className="mt-1.5 text-sm text-stone-300">
                  3D VR multiplayer worlds, spatial voice chat, and physical hand-to-block survival.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2.5 rounded-xl bg-[#1b2230] hover:bg-[#252e40] border border-white/12 text-stone-200 transition-colors shrink-0 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Incoming Multiplayer World Invite Notifications */}
            {mergedInvites.length > 0 && (
              <div className="mt-4 space-y-2">
                {mergedInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/35"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-lg bg-amber-500/25 text-amber-300 shrink-0">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-amber-100 truncate">
                          {inv.fromName} invited you to {inv.worldName}
                        </div>
                        <div className="text-[11px] text-amber-200/80 capitalize">
                          {inv.mode} · {inv.difficulty}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(inv.roomId, inv.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Join</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeclineInvite(inv.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1b2230] hover:bg-rose-950/70 border border-white/12 text-xs text-stone-200 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Primary Play Launch Buttons: Desktop / Mobile / Controller & WebXR VR */}
            <div className="mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleEnterFlat}
                  className={`flex items-center justify-center gap-2.5 px-5 py-4 rounded-xl font-display font-bold text-base sm:text-lg tracking-wide transition-colors cursor-pointer ${
                    isJoinedGuestReady
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                  }`}
                >
                  <Gamepad2 className="w-5 h-5" />
                  <span>{isJoinedGuestReady ? 'JOIN WORLD' : 'PLAY NOW'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleEnterVR}
                  className={`flex items-center justify-center gap-2.5 px-5 py-4 rounded-xl font-display font-bold text-base sm:text-lg tracking-wide transition-colors cursor-pointer ${
                    isJoinedGuestReady
                      ? 'bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-200'
                      : 'bg-[#1b2230] hover:bg-[#252e40] border border-amber-400/40 text-amber-300'
                  }`}
                >
                  <Gamepad2 className="w-5 h-5" />
                  <span>{vrCountdown !== null ? `Entering VR in ${vrCountdown}s...` : (isJoinedGuestReady ? 'ENTER IN VR' : 'ENTER VR')}</span>
                </button>
              </div>

              <p className="mt-2 text-xs text-center text-stone-400">
                {status.vrError
                  ? status.vrError
                  : mpStatus.notice
                  ? mpStatus.notice
                  : status.vrSupported
                  ? 'Play directly on Desktop, Mobile, or Controller — or launch in WebXR VR.'
                  : 'Play on Desktop (Mouse + Keyboard), Mobile Touch, or Gamepad — or open in a WebXR headset for VR.'}
              </p>
            </div>

            {/* Cloud Saves, Multiplayer & Spatial Voice (Firebase Auth + Firestore) */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400 shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-100">
                      {!user
                        ? 'Sign in to Use Multiplayer'
                        : usernameReady
                        ? 'Cloud Saves & Multiplayer Ready'
                        : 'Set a Username to Use Multiplayer'}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">
                      {user
                        ? `${usernameReady ? profile?.displayName : user.email || 'Signed in'} · ${worldsCount} saved ${
                            worldsCount === 1 ? 'world' : 'worlds'
                          }`
                        : 'Sign in with Google and pick a username to see who is playing and join'}
                    </div>
                  </div>
                </div>

                {authReady &&
                  (user ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.toggleVoiceMute()}
                        title={mpStatus.voiceMuted ? 'Unmute Voice Chat Mic' : 'Mute Voice Chat Mic'}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          mpStatus.voiceMuted
                            ? 'bg-rose-950/60 border-rose-500/35 text-rose-200 hover:bg-rose-950'
                            : 'bg-[#1b2230] border-white/12 text-emerald-300 hover:bg-[#252e40]'
                        }`}
                      >
                        {mpStatus.voiceMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        <span>{mpStatus.voiceMuted ? 'Mic Muted' : 'Voice Live'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={authBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b2230] hover:bg-[#252e40] border border-white/12 text-xs font-medium text-stone-200 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSignIn}
                      disabled={authBusy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {authBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
                      <span>Sign in with Google</span>
                    </button>
                  ))}
              </div>
              {cloudError && <div className="mt-2 text-xs text-rose-400 break-words">{cloudError}</div>}

              {/* Username Setup & Players Playing Now Panel */}
              {user && user.emailVerified && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#161c27] border border-white/10 space-y-3">
                  {(!usernameReady || editingUsername) ? (
                    <form onSubmit={handleSaveUsername} className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-amber-300">
                          {usernameReady ? 'Change Your Multiplayer Username' : 'Enter a Username to Use Multiplayer'}
                        </div>
                        {usernameReady && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUsername(false);
                              setUsernameInput(profile?.displayName || '');
                            }}
                            className="text-[11px] text-stone-400 hover:text-stone-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value)}
                          placeholder="Enter your username..."
                          maxLength={24}
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0f131b] border border-white/14 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={usernameBusy || !usernameInput.trim()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#222a38] disabled:text-stone-500 text-stone-950 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          {usernameBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                          <span>Save Username</span>
                        </button>
                      </div>
                      {mpFeedback && (
                        <div
                          className={`text-xs ${
                            mpFeedback.kind === 'err' ? 'text-rose-400' : 'text-emerald-400'
                          } break-words`}
                        >
                          {mpFeedback.text}
                        </div>
                      )}
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="text-xs font-semibold text-stone-100">Players Playing Now</span>
                          <span className="text-[11px] text-stone-400 truncate">
                            · Playing as <strong className="text-amber-300">{profile?.displayName}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setUsernameInput(profile?.displayName || '');
                              setEditingUsername(true);
                            }}
                            title="Change username"
                            className="p-1 rounded-md text-stone-400 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          {mpStatus.roomId && (
                            <span className="text-[11px] text-emerald-300 font-medium">
                              · {mpStatus.isHost ? 'Hosting' : 'Joined'} ({mpStatus.peerCount} online)
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-medium text-sky-300 transition-colors cursor-pointer"
                        >
                          {linkCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{linkCopied ? 'Link Copied!' : 'Copy Play Link'}</span>
                        </button>
                      </div>

                      {mpFeedback && (
                        <div
                          className={`text-xs ${
                            mpFeedback.kind === 'err' ? 'text-rose-400' : 'text-emerald-400'
                          } break-words`}
                        >
                          {mpFeedback.text}
                        </div>
                      )}

                      {activePlayersList.length === 0 ? (
                        <div className="text-[11px] text-stone-400">
                          No other players are online right now. Tap <strong className="text-stone-200">PLAY NOW</strong> or{' '}
                          <strong className="text-stone-200">ENTER VR</strong> to start a world and show up here!
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {activePlayersList.map((p) => {
                            const canJoin = Boolean(p.roomId && p.access !== 'invite' && p.access !== 'private');
                            return (
                              <div
                                key={p.uid}
                                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#111620] border border-white/8"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        p.roomId ? 'bg-emerald-400' : 'bg-sky-400'
                                      }`}
                                    />
                                    <span className="text-xs font-semibold text-stone-100 truncate">
                                      {p.displayName}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-stone-400 pl-4 truncate">
                                    {p.roomId && p.worldName
                                      ? `Playing ${p.worldName} (${p.playerCount || 1}/${p.maxPlayers || 8}) · ${
                                          p.access === 'invite' ? 'Invite Only' : 'Open World'
                                        }`
                                      : 'Online · In menu'}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {canJoin && (
                                    <button
                                      type="button"
                                      onClick={() => handleJoinRoom(p.roomId!)}
                                      className="px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-[11px] font-bold cursor-pointer"
                                    >
                                      Join
                                    </button>
                                  )}

                                  {mpStatus.roomId && mpStatus.isHost && p.roomId !== mpStatus.roomId && (
                                    <button
                                      type="button"
                                      onClick={() => void engineRef.current?.inviteFriendToCurrentWorld(p.uid)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 text-[11px] font-bold cursor-pointer"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>Invite</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Custom Sound & Music Pack Uploader (hidden permanently once both packs are loaded) */}
            {manifestLoaded && !allAudioReady && (
              <div className="mt-6 pt-5 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-stone-100">Upload Sound &amp; Music Packs (.zip)</h2>
                    <p className="text-xs text-stone-400">
                      Add your Sound Pack and Music Pack zip files here, then press Save to store them for the game and VR headset.
                    </p>
                  </div>
                  {(manifest.sfxCount > 0 || manifest.musicCount > 0) && (
                    <button
                      type="button"
                      onClick={handleClearPacks}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1b2230] hover:bg-rose-950/70 border border-white/10 text-xs text-stone-300 hover:text-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Saved</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Sound Pack Picker */}
                  <label className="flex flex-col justify-between gap-2 p-3.5 rounded-xl bg-[#181e29] hover:bg-[#1e2634] border border-white/12 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                        <FileArchive className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-stone-100">Sound Pack (.zip)</div>
                        <div className="text-[11px] text-stone-400 truncate">
                          {sfxFiles.length > 0
                            ? `${sfxFiles[0].name} (${formatBytes(sfxFiles.reduce((a, f) => a + f.size, 0))})`
                            : manifest.sfxCount > 0
                            ? `Saved on server: ${manifest.sfxCount} SFX files`
                            : 'Choose sound pack zip'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{sfxFiles.length > 0 ? 'Change Sound Pack' : 'Upload Sound Pack'}</span>
                    </div>
                    <input
                      ref={sfxInputRef}
                      type="file"
                      accept=".zip,audio/*"
                      multiple
                      disabled={saving}
                      onChange={(e) => {
                        const list = e.target.files ? Array.from(e.target.files) : [];
                        setSfxFiles(list);
                        setUploadError(null);
                      }}
                      className="hidden"
                    />
                  </label>

                  {/* Music Pack Picker */}
                  <label className="flex flex-col justify-between gap-2 p-3.5 rounded-xl bg-[#181e29] hover:bg-[#1e2634] border border-white/12 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                        <Music className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-stone-100">Music Pack (.zip)</div>
                        <div className="text-[11px] text-stone-400 truncate">
                          {musicFiles.length > 0
                            ? `${musicFiles[0].name} (${formatBytes(musicFiles.reduce((a, f) => a + f.size, 0))})`
                            : manifest.musicCount > 0
                            ? `Saved on server: ${manifest.musicCount} tracks`
                            : 'Choose music pack zip'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{musicFiles.length > 0 ? 'Change Music Pack' : 'Upload Music Pack'}</span>
                    </div>
                    <input
                      ref={musicInputRef}
                      type="file"
                      accept=".zip,audio/*"
                      multiple
                      disabled={saving}
                      onChange={(e) => {
                        const list = e.target.files ? Array.from(e.target.files) : [];
                        setMusicFiles(list);
                        setUploadError(null);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Progress Bar */}
                {saving && progress && (
                  <div className="mt-3 p-3 rounded-xl bg-[#161c26] border border-white/10">
                    <div className="flex items-center justify-between text-xs text-stone-200 mb-1.5">
                      <span className="truncate pr-2">
                        {progress.phase === 'extracting'
                          ? `Extracting ${progress.category.toUpperCase()} zip...`
                          : progress.phase === 'finalizing'
                          ? 'Finalizing audio index...'
                          : `Saving ${progress.category.toUpperCase()}: ${progress.current} / ${progress.total}`}
                      </span>
                      <span className="font-mono text-amber-400">{progressPct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-150"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Save Button & Status Messages */}
                <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSavePacks}
                    disabled={saving || (sfxFiles.length === 0 && musicFiles.length === 0)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#1f2634] disabled:text-stone-500 text-stone-950 font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{saving ? 'Saving Packs...' : 'Save Audio Packs'}</span>
                  </button>

                  {uploadNotice && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{uploadNotice}</span>
                    </div>
                  )}

                  {uploadError && <div className="text-xs text-rose-400">{uploadError}</div>}
                </div>
              </div>
            )}

            {/* Controls Guide */}
            <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-400">
              <div className="space-y-1.5">
                <div className="font-semibold text-stone-200">Desktop, Mobile &amp; Controller</div>
                <div>Desktop · WASD Move · Click Look · L-Click Mine · R-Click Place · E Bag</div>
                <div>Mobile · Touch Thumbstick · Swipe Look · On-screen Mine &amp; Use buttons</div>
                <div>Controller · Sticks Move/Look · R2 Mine · L2 Place · A Jump · X Bag</div>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-stone-200">WebXR VR Controls</div>
                <div>Punch / Swing · Break blocks &amp; fight · Right Grip · Place or eat</div>
                <div>Left Stick · Walk &amp; Click Sprint · A · Jump / 2x A Fly (Creative)</div>
                <div>X · Hotbar · Y · Craft/Blocks · Left Menu / R-Stick Click · Pause</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop, Mobile & Controller Active Play HUD & Menus */}
      {!status.inVR && flatSnap?.active && engineRef.current && (
        <FlatGameOverlay
          engine={engineRef.current}
          snap={flatSnap}
          isHostMultiplayer={mpStatus.isHost}
          peerCount={mpStatus.peerCount}
          inMultiplayer={mpStatus.connected && Boolean(mpStatus.roomId)}
          activePlayers={activePlayersList}
          onJoinRoom={(roomId) => handleJoinRoom(roomId)}
        />
      )}

      {/* WebGL Context Lost Recovery */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1116]/95 p-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-xl font-bold text-amber-400">Graphics Context Paused</h2>
            <p className="text-sm text-stone-300">
              WebGL context was interrupted. Waiting for automatic restoration.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
