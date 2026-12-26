import { DurableObject } from "cloudflare:workers";

/**
 * Goose Dash Online Multiplayer Room — Cloudflare Workers + SQLite Durable Objects
 * Uses the WebSocket Hibernation API (ctx.acceptWebSocket + serializeAttachment)
 * for zero-idle-cost real-time 2-5 player racing rooms over the internet!
 */
export class RaceRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_meta (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        )
      `);
    });
  }

  getMeta(key, fallback) {
    const rows = this.ctx.storage.sql
      .exec("SELECT v FROM room_meta WHERE k = ?", key)
      .toArray();
    return rows.length > 0 ? rows[0].v : fallback;
  }

  setMeta(key, value) {
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO room_meta (k, v) VALUES (?, ?)",
      key,
      String(value),
    );
  }

  getPlayers() {
    const sockets = this.ctx.getWebSockets();
    const list = [];
    for (const ws of sockets) {
      const att = ws.deserializeAttachment();
      if (att && att.id) list.push(att);
    }
    list.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    return list;
  }

  ensureHost(players) {
    let hostId = this.getMeta("hostId", "");
    if (!players.some((p) => p.id === hostId)) {
      hostId = players.length > 0 ? players[0].id : "";
      this.setMeta("hostId", hostId);
    }
    return hostId;
  }

  broadcast(payload, excludeWs = null) {
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === excludeWs) continue;
      try {
        ws.send(text);
      } catch {
        // socket closing
      }
    }
  }

  broadcastRoomState() {
    const players = this.getPlayers();
    const hostId = this.ensureHost(players);
    const roomCode = this.getMeta("roomCode", "ROOM");
    const themeId = this.getMeta("themeId", "village");
    const totalLaps = Number(this.getMeta("totalLaps", "2")) || 2;
    const phase = this.getMeta("phase", "lobby");
    this.broadcast({
      t: "room",
      roomCode,
      hostId,
      themeId,
      totalLaps,
      phase,
      players: players.map((p, idx) => ({
        id: p.id,
        name: p.name,
        species: p.species,
        hat: p.hat,
        gridIndex: idx,
      })),
    });
  }

  async fetch(request) {
    const upgradeHeader = request.headers.get("Upgrade");
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
      return Response.json(
        {
          ok: true,
          players: this.getPlayers().length,
          phase: this.getMeta("phase", "lobby"),
        },
        { headers: { "Access-Control-Allow-Origin": "*" } },
      );
    }

    const existing = this.getPlayers();
    if (existing.length >= 8) {
      return new Response("Room is full (max 8 players)", { status: 409 });
    }

    const url = new URL(request.url);
    const roomCode = (url.searchParams.get("code") || "GO88")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8) || "GO88";
    this.setMeta("roomCode", roomCode);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const peerId = "p_" + crypto.randomUUID().slice(0, 8);
    const att = {
      id: peerId,
      name: "神秘选手",
      species: "goose",
      hat: "none",
      joinedAt: Date.now(),
    };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(att);

    const players = this.getPlayers();
    const hostId = this.ensureHost(players);

    server.send(
      JSON.stringify({
        t: "welcome",
        peerId,
        roomCode,
        hostId,
        themeId: this.getMeta("themeId", "village"),
        totalLaps: Number(this.getMeta("totalLaps", "2")) || 2,
        phase: this.getMeta("phase", "lobby"),
      }),
    );

    this.broadcastRoomState();

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string") return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const att = ws.deserializeAttachment();
    if (!att || !att.id) return;

    if (msg.t === "st") {
      // High-frequency 20Hz pose relay — zero SQLite write, ultra-low latency!
      msg.t = "pst";
      msg.id = att.id;
      this.broadcast(msg, ws);
      return;
    }

    if (msg.t === "ai") {
      // Host-authoritative AI bot state relay so ALL players see identical bot positions & live rankings!
      const hostId = this.getMeta("hostId", "");
      if (att.id !== hostId) return;
      this.broadcast({ t: "pai", bots: msg.bots }, ws);
      return;
    }

    if (msg.t === "ev") {
      // Instant comedy combat / item / skill / crate-smash relay!
      msg.t = "pev";
      msg.from = att.id;
      this.broadcast(msg, ws);
      return;
    }

    if (msg.t === "join" || msg.t === "profile") {
      const cleanName = String(msg.name || att.name || "选手")
        .trim()
        .slice(0, 10) || "选手";
      const nextAtt = {
        ...att,
        name: cleanName,
        species: String(msg.species || att.species || "goose").slice(0, 16),
        hat: String(msg.hat || att.hat || "none").slice(0, 16),
      };
      ws.serializeAttachment(nextAtt);
      this.broadcastRoomState();
      return;
    }

    if (msg.t === "cfg") {
      const hostId = this.getMeta("hostId", "");
      if (att.id !== hostId) return;
      if (msg.themeId) this.setMeta("themeId", String(msg.themeId).slice(0, 24));
      if (msg.totalLaps) {
        const laps = Math.max(1, Math.min(5, Number(msg.totalLaps) || 2));
        this.setMeta("totalLaps", String(laps));
      }
      this.broadcastRoomState();
      return;
    }

    if (msg.t === "start") {
      const hostId = this.getMeta("hostId", "");
      if (att.id !== hostId) return;
      const players = this.getPlayers();
      const themeId = String(msg.themeId || this.getMeta("themeId", "village"));
      const totalLaps = Math.max(1, Math.min(5, Number(msg.totalLaps || this.getMeta("totalLaps", "2")) || 2));
      const mutatorId = String(msg.mutatorId || "normal");
      const seed = Number(msg.seed) || Math.floor(Math.random() * 0x7fffffff);
      this.setMeta("themeId", themeId);
      this.setMeta("totalLaps", String(totalLaps));
      this.setMeta("phase", "racing");
      this.broadcast({
        t: "start",
        seed,
        mutatorId,
        themeId,
        totalLaps,
        players: players.map((p, idx) => ({
          id: p.id,
          name: p.name,
          species: p.species,
          hat: p.hat,
          gridIndex: idx,
        })),
      });
      return;
    }

    if (msg.t === "back_lobby") {
      const hostId = this.getMeta("hostId", "");
      if (att.id !== hostId) return;
      this.setMeta("phase", "lobby");
      this.broadcast({ t: "back_lobby" });
      this.broadcastRoomState();
      return;
    }
  }

  async webSocketClose(ws) {
    try {
      ws.close();
    } catch {
      // already closed
    }
    const remaining = this.getPlayers().filter((p) => {
      const att = ws.deserializeAttachment();
      return !att || p.id !== att.id;
    });
    if (remaining.length === 0) {
      this.setMeta("phase", "lobby");
    }
    this.broadcastRoomState();
  }

  async webSocketError(ws) {
    try {
      ws.close();
    } catch {
      // ignore
    }
    this.broadcastRoomState();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json(
        { ok: true, service: "goose-dash-multiplayer", version: "6.0-aaa-symphony" },
        { headers: { "Access-Control-Allow-Origin": "*" } },
      );
    }

    if (url.pathname.startsWith("/ws/room/")) {
      const rawCode = decodeURIComponent(url.pathname.slice("/ws/room/".length));
      const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "GO88";
      const stub = env.RACE_ROOM.getByName(`room:${code}`);
      const fwdUrl = new URL(request.url);
      fwdUrl.searchParams.set("code", code);
      return stub.fetch(new Request(fwdUrl.toString(), request));
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  },
};
