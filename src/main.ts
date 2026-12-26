import './ui/race.css';
import { RaceEngine } from './game/raceEngine';
import { RaceHud } from './ui/raceHud';

/**
 * 《鹅冲冲！乡间动物喜剧大竞速》
 * 6 matte-pastel storybook circuits, 5 asymmetric bio-racing animals,
 * tactile squash-and-stretch handling, piggyback riding, village loot heists,
 * dynamic weather/tractor events, and local 2P split-screen!
 */
function bootstrap(): void {
  const canvasRoot = document.getElementById('canvas-root')!;
  const uiRoot = document.getElementById('ui-root')!;

  let engine!: RaceEngine;

  const hud = new RaceHud(uiRoot, {
    onSelectTheme: (theme) => engine.selectTheme(theme),
    onSetPlayerCount: (count) => engine.setPlayerCount(count),
    onSelectAnimal: (species, slot) => engine.selectAnimal(species, slot),
    onSelectHat: (hat) => engine.selectHat(hat),
    onSelectTrail: (trail) => engine.selectTrail(trail),
    onTriggerEmote: (emoteId) => engine.triggerEmote(emoteId),
    onSetLaps: (laps) => engine.setTotalLaps(laps),
    onStartRace: () => engine.startRace(),
    onStartGrandPrixCup: () => engine.startGrandPrixCup(),
    onAdvanceCupRace: () => engine.advanceCupRace(),
    onReturnToSelect: () => engine.returnToSelect(),
    onToggleCamera: () => engine.toggleCameraMode(),
    onCycleQuality: () => engine.cycleGraphicsQuality(),
    onUseItem: () => engine.usePlayerItem(1),
    onUseSkill: () => engine.usePlayerSkill(1),
    onUseDive: () => engine.usePlayerDive(1),
    onToggleAutoRun: () => engine.toggleAutoRun(),
    onTouchSteer: (val) => engine.setTouchSteer(val),
    onTouchThrottle: (val) => engine.setTouchThrottle(val),
    onTouchSprint: (held) => engine.setTouchSprint(held),
    onTouchCarve: (held) => engine.setTouchCarve(held),
    onTouchJump: (held) => engine.setTouchJump(held),
    onSetPlayerName: (name) => engine.setPlayerName(name),
    onCreateOnlineRoom: () => engine.createOnlineRoom(),
    onJoinOnlineRoom: (code) => engine.joinOnlineRoom(code),
    onLeaveOnlineRoom: () => engine.leaveOnlineRoom(),
  });

  engine = new RaceEngine(canvasRoot, {
    onHudUpdate: (snap) => hud.update(snap),
    onWhisper: (text) => hud.showWhisper(text),
    onFinish: (summary) => hud.showFinish(summary),
  });
}

bootstrap();
