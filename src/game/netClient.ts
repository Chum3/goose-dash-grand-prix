import { AnimalSpecies, CosmeticHatId } from './raceArt';
import { TrackMutatorId, TrackThemeId } from './raceTrack';

export interface OnlinePlayerInfo {
  id: string;
  name: string;
  species: AnimalSpecies;
  hat: CosmeticHatId;
  gridIndex: number;
}

export interface OnlineRoomSnapshot {
  status: 'idle' | 'connecting' | 'connected' | 'error';
  errorMsg: string | null;
  roomCode: string | null;
  myPeerId: string | null;
  hostId: string | null;
  isHost: boolean;
  themeId: TrackThemeId;
  totalLaps: number;
  phase: 'lobby' | 'racing';
  players: OnlinePlayerInfo[];
}

export interface RemotePosePacket {
  id: string;
  x: number;
  y: number;
  z: number;
  yOff: number;
  yaw: number;
  spd: number;
  st: number;
  sq: number;
  d: number; // dive
  c: number; // carve
  sp: number; // spin
  fl: number; // flip
  fev: number; // fever
  tiny: number;
  sk: number; // skillActive
  sl: number; // slapCombo
  lap: number;
  prog: number;
  fin: boolean;
  finT: number | null;
  th?: string;
}

export interface RemoteEventPacket {
  from: string;
  kind: 'item' | 'skill' | 'honk' | 'smash' | 'whoopee' | 'emote';
  itemKind?: string;
  emoteId?: string;
  gateId?: number;
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  s?: number;
  lat?: number;
}

export interface OnlineStartPacket {
  seed: number;
  mutatorId: TrackMutatorId;
  themeId: TrackThemeId;
  totalLaps: number;
  players: OnlinePlayerInfo[];
}

export interface HostBotPose {
  /** Index inside this.racers (or species id) */
  spId: AnimalSpecies;
  x: number;
  y: number;
  z: number;
  yOff: number;
  yaw: number;
  spd: number;
  lap: number;
  prog: number;
  fin: boolean;
  finT: number | null;
  sp: number; // spin
  fev: number; // fever
  tiny: number;
  sk: number; // skillActive
}

export interface OnlineClientCallbacks {
  onRoomUpdate: (snap: OnlineRoomSnapshot) => void;
  onRaceStart: (pkt: OnlineStartPacket) => void;
  onRemotePose: (pkt: RemotePosePacket) => void;
  onHostBots: (bots: HostBotPose[]) => void;
  onRemoteEvent: (pkt: RemoteEventPacket) => void;
  onBackToLobby: () => void;
}

const DEFAULT_CLOUD_WS_ORIGIN = 'wss://goose-dash.qq1290633446.workers.dev';

function resolveWsBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_CLOUD_WS_ORIGIN;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.')) {
    // Allow local dev & phone LAN testing to join the exact same live Cloudflare multiplayer room!
    return DEFAULT_CLOUD_WS_ORIGIN;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getInviteShareUrl(roomCode: string): string {
  const base =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://goose-dash.qq1290633446.workers.dev/';
  return `${base}?room=${encodeURIComponent(roomCode)}`;
}

export class OnlineClient {
  private ws: WebSocket | null = null;
  private cb: OnlineClientCallbacks;
  private snap: OnlineRoomSnapshot = {
    status: 'idle',
    errorMsg: null,
    roomCode: null,
    myPeerId: null,
    hostId: null,
    isHost: false,
    themeId: 'village',
    totalLaps: 2,
    phase: 'lobby',
    players: [],
  };
  private lastProfile = { name: '鹅骑士', species: 'goose' as AnimalSpecies, hat: 'none' as CosmeticHatId };
  private lastPoseSendMs = 0;
  private lastBotSendMs = 0;
  private manualDisconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private activeRoomCode: string | null = null;

  constructor(callbacks: OnlineClientCallbacks) {
    this.cb = callbacks;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && !this.manualDisconnect && this.activeRoomCode && !this.isConnected()) {
          this.reconnectAttempts = 0;
          this.connectSocket(this.activeRoomCode);
        }
      });
    }
  }

  public getSnapshot(): OnlineRoomSnapshot {
    return { ...this.snap, players: [...this.snap.players] };
  }

  public isConnected(): boolean {
    return this.snap.status === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  public joinRoom(
    rawCode: string,
    profile: { name: string; species: AnimalSpecies; hat: CosmeticHatId },
  ): void {
    this.disconnect();
    const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || generateRoomCode();
    this.manualDisconnect = false;
    this.reconnectAttempts = 0;
    this.activeRoomCode = code;
    this.lastProfile = { ...profile };
    this.snap = {
      status: 'connecting',
      errorMsg: null,
      roomCode: code,
      myPeerId: null,
      hostId: null,
      isHost: false,
      themeId: 'village',
      totalLaps: 2,
      phase: 'lobby',
      players: [],
    };
    this.cb.onRoomUpdate(this.getSnapshot());
    this.connectSocket(code);
  }

  private connectSocket(code: string): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const old = this.ws;
    if (old) {
      this.ws = null;
      try { old.close(); } catch {}
    }

    const wsUrl = `${resolveWsBaseUrl()}/ws/room/${encodeURIComponent(code)}`;
    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.addEventListener('open', () => {
        if (this.ws !== ws) return;
        this.reconnectAttempts = 0;
        this.sendRaw({
          t: 'join',
          name: this.lastProfile.name,
          species: this.lastProfile.species,
          hat: this.lastProfile.hat,
        });
      });

      ws.addEventListener('message', (ev) => {
        if (this.ws !== ws || typeof ev.data !== 'string') return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        const t = msg.t;
        if (t === 'welcome') {
          this.snap.status = 'connected';
          this.snap.myPeerId = String(msg.peerId ?? '');
          this.snap.roomCode = String(msg.roomCode ?? code);
          this.snap.hostId = String(msg.hostId ?? '');
          this.snap.isHost = this.snap.myPeerId === this.snap.hostId;
          this.snap.themeId = (msg.themeId as TrackThemeId) ?? 'village';
          this.snap.totalLaps = Number(msg.totalLaps) || 2;
          this.snap.phase = msg.phase === 'racing' ? 'racing' : 'lobby';
          this.cb.onRoomUpdate(this.getSnapshot());
        } else if (t === 'room') {
          this.snap.status = 'connected';
          this.snap.roomCode = String(msg.roomCode ?? code);
          this.snap.hostId = String(msg.hostId ?? '');
          this.snap.isHost = this.snap.myPeerId === this.snap.hostId;
          this.snap.themeId = (msg.themeId as TrackThemeId) ?? this.snap.themeId;
          this.snap.totalLaps = Number(msg.totalLaps) || this.snap.totalLaps;
          this.snap.phase = msg.phase === 'racing' ? 'racing' : 'lobby';
          this.snap.players = Array.isArray(msg.players) ? (msg.players as OnlinePlayerInfo[]) : [];
          this.cb.onRoomUpdate(this.getSnapshot());
        } else if (t === 'start') {
          this.snap.phase = 'racing';
          this.cb.onRoomUpdate(this.getSnapshot());
          this.cb.onRaceStart({
            seed: Number(msg.seed) || 12345,
            mutatorId: (msg.mutatorId as TrackMutatorId) || 'normal',
            themeId: (msg.themeId as TrackThemeId) || 'village',
            totalLaps: Number(msg.totalLaps) || 2,
            players: Array.isArray(msg.players) ? (msg.players as OnlinePlayerInfo[]) : this.snap.players,
          });
        } else if (t === 'pst') {
          this.cb.onRemotePose(msg as unknown as RemotePosePacket);
        } else if (t === 'pai') {
          if (Array.isArray(msg.bots)) {
            this.cb.onHostBots(msg.bots as HostBotPose[]);
          }
        } else if (t === 'pev') {
          this.cb.onRemoteEvent(msg as unknown as RemoteEventPacket);
        } else if (t === 'back_lobby') {
          this.snap.phase = 'lobby';
          this.cb.onRoomUpdate(this.getSnapshot());
          this.cb.onBackToLobby();
        }
      });

      ws.addEventListener('error', () => {
        if (this.ws !== ws) return;
        this.snap.status = 'error';
        this.snap.errorMsg = '无法连接联机房间（请检查网络或重试）';
        this.cb.onRoomUpdate(this.getSnapshot());
      });

      ws.addEventListener('close', () => {
        if (this.ws !== ws) return;
        if (!this.manualDisconnect && this.activeRoomCode && this.reconnectAttempts < 4) {
          this.reconnectAttempts++;
          const delayMs = Math.min(4000, 1000 * Math.pow(1.6, this.reconnectAttempts - 1));
          this.snap.status = 'connecting';
          this.snap.errorMsg = `连接波动，正在自动重连 (${this.reconnectAttempts}/4)…`;
          this.cb.onRoomUpdate(this.getSnapshot());
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.manualDisconnect && this.activeRoomCode) {
              this.connectSocket(this.activeRoomCode);
            }
          }, delayMs);
        } else if (this.snap.status !== 'idle') {
          this.snap.status = 'error';
          this.snap.errorMsg = '已断开房间连接';
          this.cb.onRoomUpdate(this.getSnapshot());
        }
      });
    } catch {
      this.snap.status = 'error';
      this.snap.errorMsg = '浏览器不支持 WebSocket 连接';
      this.cb.onRoomUpdate(this.getSnapshot());
    }
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.activeRoomCode = null;
    this.reconnectAttempts = 0;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const old = this.ws;
    this.ws = null;
    if (old) {
      try {
        old.close();
      } catch {
        // ignore
      }
    }
    this.snap = {
      status: 'idle',
      errorMsg: null,
      roomCode: null,
      myPeerId: null,
      hostId: null,
      isHost: false,
      themeId: 'village',
      totalLaps: 2,
      phase: 'lobby',
      players: [],
    };
    this.cb.onRoomUpdate(this.getSnapshot());
  }

  public sendProfile(profile: { name: string; species: AnimalSpecies; hat: CosmeticHatId }): void {
    this.lastProfile = { ...profile };
    if (!this.isConnected()) return;
    this.sendRaw({ t: 'profile', ...profile });
  }

  public sendRoomConfig(themeId: TrackThemeId, totalLaps: number): void {
    if (!this.isConnected() || !this.snap.isHost) return;
    this.sendRaw({ t: 'cfg', themeId, totalLaps });
  }

  public sendStartRace(seed: number, mutatorId: TrackMutatorId, themeId: TrackThemeId, totalLaps: number): void {
    if (!this.isConnected() || !this.snap.isHost) return;
    this.sendRaw({ t: 'start', seed, mutatorId, themeId, totalLaps });
  }

  public sendBackLobby(): void {
    if (!this.isConnected() || !this.snap.isHost) return;
    this.sendRaw({ t: 'back_lobby' });
  }

  public sendPose(pkt: Omit<RemotePosePacket, 'id'>, force = false): void {
    if (!this.isConnected()) return;
    const now = performance.now();
    if (!force && now - this.lastPoseSendMs < 52) return; // Smooth ~19Hz sync (force bypasses throttle on finish!)
    this.lastPoseSendMs = now;
    const r2 = (n: number) => Math.round(n * 100) / 100;
    this.sendRaw({
      t: 'st',
      ...pkt,
      x: r2(pkt.x),
      y: r2(pkt.y),
      z: r2(pkt.z),
      yOff: r2(pkt.yOff),
      yaw: r2(pkt.yaw),
      spd: r2(pkt.spd),
      st: r2(pkt.st),
      sq: r2(pkt.sq),
      prog: r2(pkt.prog),
      finT: pkt.finT !== null ? r2(pkt.finT) : null,
    });
  }

  public sendHostBots(bots: HostBotPose[], force = false): void {
    if (!this.isConnected() || !this.snap.isHost || bots.length === 0) return;
    const now = performance.now();
    if (!force && now - this.lastBotSendMs < 68) return; // Clean ~15Hz authoritative AI sync!
    this.lastBotSendMs = now;
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const packed = bots.map((b) => ({
      ...b,
      x: r2(b.x),
      y: r2(b.y),
      z: r2(b.z),
      yOff: r2(b.yOff),
      yaw: r2(b.yaw),
      spd: r2(b.spd),
      prog: r2(b.prog),
      finT: b.finT !== null ? r2(b.finT) : null,
    }));
    this.sendRaw({ t: 'ai', bots: packed });
  }

  public sendEvent(pkt: Omit<RemoteEventPacket, 'from'>): void {
    if (!this.isConnected()) return;
    this.sendRaw({ t: 'ev', ...pkt });
  }

  private sendRaw(obj: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }
}
