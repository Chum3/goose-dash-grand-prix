import { AnimalSpecies, RacerRig } from './raceArt';

export interface SpeciesShowcaseInput {
  species: AnimalSpecies;
  rig: RacerRig;
  elapsed: number;
  phaseOffset: number;
  dt: number;
  honkAnim: number;
  yOffset: number;
  isHero: boolean;
  onTriggerHop: (vy: number, squashY: number) => void;
}

export interface SpeciesShowcaseResult {
  yawOffset: number;
  excited: boolean;
  sleepyEyes: boolean;
}

/**
 * 25 Unmistakably Distinct Lobby Showcase Animations!
 * Every single animal performs its own comedic real-life signature routine while standing on the showcase stage.
 */
export function applySpeciesLobbyShowcase(inp: SpeciesShowcaseInput): SpeciesShowcaseResult {
  const { species, rig, elapsed, phaseOffset, dt, honkAnim, yOffset, isHero, onTriggerHop } = inp;
  const t = elapsed + phaseOffset;
  const beat = t % 6.4;
  const honkP = honkAnim > 0 ? Math.sin(Math.min(1, honkAnim / 0.45) * Math.PI) : 0;

  let headX = 0;
  let headY = 0;
  let headZ = 0;
  let bodyX = 0;
  let bodyZ = 0;
  let bodyYOff = Math.sin(t * 2.6) * 0.022;
  let yawOffset = 0;
  let excited = honkP > 0;
  let sleepyEyes = false;
  let customLegs = false;
  let customExtras = false;

  const lerpDt = (a: number, b: number, rate: number) => a + (b - a) * Math.min(1, dt * rate);

  switch (species) {
    case 'goose': {
      // Proud detective strut + curious Sherlock head-cock + sudden triumphant wing-flare honk!
      const isPeek = beat > 1.2 && beat < 3.0;
      const isHonkPose = beat > 3.6 && beat < 5.0;
      headY = isPeek ? Math.sin((beat - 1.2) * 2.2) * 0.45 : Math.sin(t * 2.1) * 0.22;
      headZ = isPeek ? 0.28 * Math.sin((beat - 1.2) * 2.2) : 0.05;
      headX = isHonkPose ? -0.38 : -0.06 + Math.sin(t * 3.2) * 0.05;
      bodyX = isHonkPose ? -0.14 : 0.04;
      bodyZ = Math.sin(t * 4.2) * 0.06;
      if (isHonkPose) excited = true;
      customExtras = true;
      const wFlap = honkP > 0 ? 1.15 : isHonkPose ? 0.78 + Math.sin(t * 20) * 0.38 : 0.16 + Math.sin(t * 3) * 0.06;
      if (rig.extras[0]) rig.extras[0].rotation.z = -wFlap;
      if (rig.extras[1]) rig.extras[1].rotation.z = wFlap;
      break;
    }

    case 'corgi': {
      // Iconic Corgi hyper butt-wiggle + excited tippy-tappy short paws!
      const isWiggle = beat > 1.4 && beat < 4.2;
      bodyZ = isWiggle ? Math.sin(t * 15) * 0.18 : Math.sin(t * 4) * 0.05;
      yawOffset = isWiggle ? Math.sin(t * 15) * 0.16 : 0;
      headY = -yawOffset * 0.8 + Math.sin(t * 2.8) * 0.18;
      headZ = isWiggle ? -bodyZ * 0.7 : 0.16 * Math.sin(t * 1.5);
      bodyYOff = isWiggle ? Math.abs(Math.sin(t * 15)) * 0.055 : Math.sin(t * 3.2) * 0.02;
      excited = isWiggle || honkP > 0;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const tap = isWiggle ? Math.sin(t * 16 + i * Math.PI) * 0.48 : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, tap, 14);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'bunny': {
      // Adorable rapid nose-twitch + double bunny-hop + floppy ear bounce!
      const isHop = beat > 2.2 && beat < 3.5;
      if (isHero && (Math.abs(beat - 2.3) < dt * 1.4 || Math.abs(beat - 2.95) < dt * 1.4) && yOffset <= 0.01) {
        onTriggerHop(5.2, 1.26);
      }
      headX = Math.sin(t * 22) * 0.045 - (yOffset > 0.05 ? 0.18 : 0);
      headY = Math.sin(t * 2.4) * 0.25;
      headZ = Math.sin(t * 1.8) * 0.14;
      bodyX = yOffset > 0.05 ? -0.18 : 0.04;
      excited = isHop || yOffset > 0.05;
      customExtras = true;
      rig.extras.forEach((e, idx) => {
        e.rotation.x = yOffset > 0.05 ? -0.52 : -0.12 - Math.abs(Math.sin(t * 7)) * 0.18;
        e.rotation.z = (idx === 0 ? 1 : -1) * (0.16 + Math.sin(t * 5 + idx) * 0.14);
      });
      break;
    }

    case 'pig': {
      // Sniffing / rooting snout down + happy rotund belly jiggle!
      const isSniff = beat > 1.6 && beat < 3.8;
      headX = isSniff ? 0.36 + Math.sin(t * 14) * 0.1 : -0.04;
      headY = isSniff ? Math.sin(t * 7) * 0.24 : Math.sin(t * 1.8) * 0.15;
      bodyX = isSniff ? 0.14 : 0;
      bodyZ = Math.sin(t * 6.5) * 0.09;
      bodyYOff = Math.abs(Math.sin(t * 6.5)) * 0.035;
      excited = isSniff;
      break;
    }

    case 'sheep': {
      // Elastic marshmallow cloud-puff vertical boings!
      const isBoing = beat > 2.0 && beat < 4.4;
      if (isHero && Math.abs(beat - 2.15) < dt * 1.5 && yOffset <= 0.01) {
        onTriggerHop(4.6, 1.28);
      }
      bodyYOff = isBoing ? Math.abs(Math.sin(t * 7.5)) * 0.09 : Math.sin(t * 2.4) * 0.03;
      bodyZ = Math.sin(t * 3.75) * 0.12;
      headZ = -bodyZ * 0.8 + Math.sin(t * 2.2) * 0.14;
      headY = Math.sin(t * 1.6) * 0.22;
      excited = isBoing;
      break;
    }

    case 'cat': {
      // Sleek crouched ninja stalking pose + razor-sharp head snap left/right + spring pounce!
      const isCrouch = beat > 1.8 && beat < 4.0;
      const snapSide = beat > 2.4 && beat < 3.1 ? 0.52 : beat >= 3.1 && beat < 3.8 ? -0.52 : 0;
      if (isHero && Math.abs(beat - 4.05) < dt * 1.5 && yOffset <= 0.01) {
        onTriggerHop(5.4, 1.24);
      }
      bodyX = isCrouch ? 0.24 : 0;
      bodyYOff = isCrouch ? -0.07 : Math.sin(t * 3) * 0.02;
      headX = isCrouch ? -0.22 : 0;
      headY = snapSide || Math.sin(t * 2.0) * 0.2;
      excited = beat > 3.8 && beat < 4.8;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const crouchAng = isCrouch ? (i < 2 ? -0.42 : 0.42) : yOffset > 0.05 ? (i < 2 ? -0.6 : 0.6) : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, crouchAng, 12);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'duck': {
      // Laid-back surfer groove sway + rhythmic alternating wing-wave!
      const surf = Math.sin(t * 4.5);
      bodyZ = surf * 0.14;
      yawOffset = surf * 0.18;
      headZ = -surf * 0.16;
      headX = Math.sin(t * 9.0) * 0.08;
      bodyYOff = Math.abs(surf) * 0.045;
      excited = beat > 2.5 && beat < 4.5;
      customExtras = true;
      if (rig.extras[0]) rig.extras[0].rotation.z = -(0.45 + Math.sin(t * 9) * 0.36);
      if (rig.extras[1]) rig.extras[1].rotation.z = 0.45 + Math.sin(t * 9 + Math.PI) * 0.36;
      break;
    }

    case 'fox': {
      // Sly play-bow crouch (chest low, tail high) + cheeky side-eye smirk!
      const isBow = beat > 2.0 && beat < 4.2;
      bodyX = isBow ? 0.28 : 0;
      bodyYOff = isBow ? -0.05 : Math.sin(t * 2.8) * 0.022;
      headX = isBow ? -0.34 : 0;
      headY = isBow ? 0.42 * Math.sin((beat - 2.0) * 1.4) : Math.sin(t * 2.3) * 0.3;
      headZ = isBow ? -0.2 : 0.08 * Math.sin(t * 1.9);
      excited = isBow;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = isBow ? (i < 2 ? -0.65 : 0.22) : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 10);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'panda': {
      // Kung-Fu Tai-Chi slow flow -> sudden martial-arts double-paw strike!
      const isStrike = beat > 3.6 && beat < 4.6;
      const taiChi = Math.sin(t * 2.1);
      bodyZ = isStrike ? 0 : taiChi * 0.14;
      yawOffset = isStrike ? 0.22 : taiChi * 0.2;
      bodyX = isStrike ? 0.22 : -0.05;
      headY = -yawOffset * 0.6;
      excited = isStrike;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const kungfu =
          i < 2
            ? isStrike
              ? i === 0
                ? -1.25
                : -0.45
              : -0.55 + Math.sin(t * 2.1 + i * Math.PI) * 0.45
            : Math.sin(t * 2.1 + i * Math.PI) * 0.12;
        leg.rotation.x = lerpDt(leg.rotation.x, kungfu, 12);
        leg.rotation.z = i < 2 ? (i === 0 ? -0.25 : 0.25) : 0;
      });
      break;
    }

    case 'penguin': {
      // Classic stiff-bodied Antarctic side-to-side waddle + excited flipper-slap!
      const waddle = Math.sin(t * 7.2);
      bodyZ = waddle * 0.22;
      bodyYOff = Math.abs(waddle) * 0.048;
      headZ = -waddle * 0.12;
      headY = Math.sin(t * 2.4) * 0.22;
      excited = beat > 2.2 && beat < 4.2;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        leg.rotation.x = lerpDt(leg.rotation.x, Math.sin(t * 7.2 + i * Math.PI) * 0.35, 14);
        leg.rotation.z = 0;
      });
      customExtras = true;
      const flip = excited ? 0.72 + Math.sin(t * 24) * 0.44 : 0.42 + Math.abs(waddle) * 0.18;
      if (rig.extras[0]) rig.extras[0].rotation.z = -flip;
      if (rig.extras[1]) rig.extras[1].rotation.z = flip;
      break;
    }

    case 'frog': {
      // Deep coiled crouch -> explosive giant spring-frog leap!
      const isCoil = beat > 2.0 && beat < 2.8;
      if (isHero && Math.abs(beat - 2.85) < dt * 1.5 && yOffset <= 0.01) {
        onTriggerHop(6.6, 1.32);
      }
      bodyYOff = isCoil ? -0.09 : Math.sin(t * 3.4) * 0.025;
      bodyX = isCoil ? 0.18 : yOffset > 0.1 ? -0.3 : 0;
      headX = isCoil ? -0.2 : -0.08;
      headY = Math.sin(t * 1.9) * 0.18;
      excited = yOffset > 0.1;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = yOffset > 0.1 ? (i < 2 ? -0.5 : 0.95) : isCoil ? (i < 2 ? -0.45 : 0.55) : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 14);
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * (isCoil ? 0.25 : 0.08);
      });
      break;
    }

    case 'hamster': {
      // Hyper-rapid 24Hz adorable seed-nibbling paws & vibrating whiskers!
      const isNibble = beat > 1.0 && beat < 4.2;
      headX = isNibble ? 0.14 + Math.sin(t * 26) * 0.09 : Math.sin(t * 5) * 0.05;
      headY = isNibble ? Math.sin(t * 13) * 0.08 : Math.sin(t * 4.2) * 0.32;
      bodyYOff = isNibble ? Math.abs(Math.sin(t * 13)) * 0.025 : Math.sin(t * 4) * 0.02;
      excited = isNibble;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = i < 2 && isNibble ? -0.85 + Math.sin(t * 26 + i * 2) * 0.25 : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 18);
        leg.rotation.z = i < 2 && isNibble ? (i === 0 ? 0.28 : -0.28) : 0;
      });
      break;
    }

    case 'shiba': {
      // Cool Akina drift-king swagger: rhythmic shoulder-lean + proud chin-up smirk!
      const isSwagger = beat > 1.6 && beat < 4.6;
      bodyZ = isSwagger ? Math.sin(t * 3.8) * 0.16 : 0;
      yawOffset = isSwagger ? Math.sin(t * 3.8) * 0.22 : 0;
      headX = -0.12 + Math.sin(t * 7.6) * 0.06;
      headY = -yawOffset * 0.75 + Math.sin(t * 2.0) * 0.16;
      excited = isSwagger;
      break;
    }

    case 'owl': {
      // Iconic REAL-LIFE OWL robotic 120° crisp head-swivel & curious head-tilt while body stays frozen still!
      const step = Math.floor(t / 1.35) % 4;
      const targetYaw = step === 0 ? 0.0 : step === 1 ? 0.78 : step === 2 ? -0.78 : 0.0;
      const targetRoll = step === 1 ? 0.42 : step === 2 ? -0.42 : step === 3 ? 0.24 : 0;
      headY = targetYaw;
      headZ = targetRoll;
      headX = step === 3 ? -0.18 : 0;
      bodyZ = 0; // Owl torso stays comically gyroscope-still!
      bodyYOff = Math.sin(t * 2.2) * 0.012;
      customExtras = true;
      const owlFlap = honkP > 0 ? 1.0 : step === 3 ? 0.35 + Math.sin(t * 14) * 0.2 : 0.08;
      if (rig.extras[0]) rig.extras[0].rotation.z = -owlFlap;
      if (rig.extras[1]) rig.extras[1].rotation.z = owlFlap;
      break;
    }

    case 'bull': {
      // Fierce Spanish bull lowering horns & pawing the dirt with its front hoof!
      const isPaw = beat > 1.8 && beat < 4.5;
      bodyX = isPaw ? 0.24 : 0.05;
      headX = isPaw ? 0.26 + Math.sin(t * 8) * 0.08 : 0.06;
      headY = isPaw ? Math.sin(t * 4) * 0.16 : Math.sin(t * 1.4) * 0.14;
      bodyYOff = isPaw ? -0.04 : Math.sin(t * 2.2) * 0.02;
      excited = isPaw;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const paw = isPaw && i === 0 ? -0.45 + Math.sin(t * 12) * 0.65 : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, paw, 14);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'capybara': {
      // Supreme Zen Tangerine-Balancing Meditation: ultra-calm breath, half-closed blissful eyes, zero hurry!
      sleepyEyes = true;
      bodyYOff = Math.sin(t * 1.45) * 0.018;
      headX = Math.sin(t * 1.45) * 0.025; // Barely moves so the tangerine balances flawlessly!
      headY = Math.sin(t * 0.65) * 0.1;
      headZ = 0;
      bodyZ = Math.sin(t * 0.72) * 0.02;
      excited = false;
      break;
    }

    case 'kangaroo': {
      // Shadow-boxing 1-2 jab-cross combo while bouncing lightly on springy feet!
      const isBox = beat > 1.2 && beat < 4.6;
      bodyYOff = Math.abs(Math.sin(t * 9.5)) * (isBox ? 0.08 : 0.03);
      yawOffset = isBox ? Math.sin(t * 9.5) * 0.24 : 0;
      bodyX = isBox ? 0.1 : 0;
      headY = -yawOffset * 0.7;
      headX = -0.06;
      excited = isBox;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        if (i < 2) {
          // Alternating boxing jabs!
          const jab = isBox ? -0.95 + Math.sin(t * 15 + i * Math.PI) * 0.65 : -0.55;
          leg.rotation.x = lerpDt(leg.rotation.x, jab, 18);
          leg.rotation.z = (i === 0 ? 1 : -1) * 0.16;
        } else {
          leg.rotation.x = lerpDt(leg.rotation.x, Math.sin(t * 9.5 + i * Math.PI) * 0.22, 14);
          leg.rotation.z = 0;
        }
      });
      break;
    }

    case 'hedgehog': {
      // Classic Sonic impatient rapid foot-tap + turbo spin-rev crouch!
      const isTap = beat < 3.4;
      const isRev = beat >= 3.4 && beat < 5.0;
      bodyX = isRev ? 0.34 : 0;
      bodyYOff = isRev ? -0.06 + Math.abs(Math.sin(t * 28)) * 0.03 : Math.sin(t * 3.5) * 0.02;
      headY = isTap ? 0.28 : 0;
      headZ = isTap ? -0.14 : 0;
      headX = isRev ? -0.25 : 0;
      excited = isRev;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = isRev
          ? Math.sin(t * 32 + i * Math.PI) * 0.9
          : isTap && i === 1
            ? Math.sin(t * 18) * 0.45
            : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 18);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'alpaca': {
      // Sassy high-chin look-down -> dramatic head-back wind-up -> "Ptooey!" forward spit-snap!
      const isWindup = beat > 2.2 && beat < 3.0;
      const isSpit = beat >= 3.0 && beat < 3.45;
      headX = isWindup ? -0.45 : isSpit ? 0.38 : -0.14 + Math.sin(t * 2.2) * 0.06;
      headY = isWindup || isSpit ? 0 : Math.sin(t * 1.7) * 0.34;
      bodyX = isWindup ? -0.12 : isSpit ? 0.16 : 0;
      bodyZ = Math.sin(t * 2.5) * 0.05;
      excited = isSpit;
      break;
    }

    case 'koala': {
      // Adorable drowsy nodding-off slowly -> sudden startled wake-up!
      const isDoze = beat > 1.2 && beat < 4.0;
      const isStartle = beat >= 4.0 && beat < 4.55;
      sleepyEyes = isDoze;
      headX = isDoze ? 0.12 + ((beat - 1.2) / 2.8) * 0.38 : isStartle ? -0.28 : 0.04;
      headZ = isDoze ? Math.sin(t * 1.4) * 0.16 : 0;
      bodyZ = isDoze ? Math.sin(t * 1.2) * 0.06 : 0;
      bodyYOff = isStartle ? 0.07 : Math.sin(t * 1.5) * 0.015;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        // Cozy hugging-in front arms!
        const ang = i < 2 ? (isStartle ? -0.75 : -0.32) : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 10);
        leg.rotation.z = i < 2 ? (i === 0 ? 0.22 : -0.22) : 0;
      });
      break;
    }

    case 'raccoon': {
      // Sneaky cartoon bandit: crouched low, glancing left-right + rubbing front paws together!
      const isScheme = beat > 1.2 && beat < 4.8;
      bodyX = isScheme ? 0.2 : 0.06;
      bodyYOff = isScheme ? -0.05 : 0;
      headY = isScheme ? Math.sin(t * 4.8) * 0.56 : Math.sin(t * 2.2) * 0.22;
      headX = isScheme ? -0.14 : 0;
      excited = isScheme;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        if (i < 2 && isScheme) {
          leg.rotation.x = lerpDt(leg.rotation.x, -0.78 + Math.sin(t * 18 + i * Math.PI) * 0.2, 16);
          leg.rotation.z = (i === 0 ? 0.32 : -0.32);
        } else {
          leg.rotation.x = lerpDt(leg.rotation.x, 0, 12);
          leg.rotation.z = 0;
        }
      });
      break;
    }

    case 'flamingo': {
      // Iconic ONE-LEGGED BALLET BALANCE + graceful ballerina pirouette sway & wing arch!
      const isOneLeg = beat > 1.0 && beat < 5.0;
      bodyZ = Math.sin(t * 2.2) * (isOneLeg ? 0.14 : 0.05);
      yawOffset = isOneLeg ? Math.sin(t * 1.6) * 0.35 : 0;
      headY = -yawOffset * 0.65;
      headX = -0.1 + Math.sin(t * 2.2) * 0.12;
      bodyYOff = isOneLeg ? 0.05 + Math.sin(t * 2.2) * 0.025 : 0;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = isOneLeg && i === 1 ? -1.15 : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 10);
        leg.rotation.z = isOneLeg && i === 1 ? 0.24 : 0;
      });
      customExtras = true;
      const arch = isOneLeg ? 0.58 + Math.sin(t * 3.2) * 0.2 : 0.16;
      if (rig.extras[0]) rig.extras[0].rotation.z = -arch;
      if (rig.extras[1]) rig.extras[1].rotation.z = arch;
      break;
    }

    case 'polarbear': {
      // Majestic heavy arctic bear: rears chest proud, swings heavy head, then slams front paws!
      const isRear = beat > 2.2 && beat < 3.6;
      const isStomp = beat >= 3.6 && beat < 4.2;
      bodyX = isRear ? -0.26 : isStomp ? 0.16 : 0;
      bodyYOff = isRear ? 0.08 : isStomp ? -0.05 : Math.sin(t * 2.0) * 0.02;
      bodyZ = Math.sin(t * 2.4) * 0.08;
      headY = Math.sin(t * 1.8) * 0.26;
      headX = isRear ? -0.18 : 0.04;
      excited = isRear || isStomp;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const ang = i < 2 ? (isRear ? -0.85 : isStomp ? 0.25 : 0) : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, ang, 12);
        leg.rotation.z = 0;
      });
      break;
    }

    case 'squirrel': {
      // Hyper-caffeinated twitchy squirrel: freeze -> instant snap pose -> mini-hop -> freeze!
      const qStep = Math.floor(t / 0.72) % 6;
      if (isHero && qStep === 4 && (t % 0.72) < dt * 1.6 && yOffset <= 0.01) {
        onTriggerHop(4.9, 1.24);
      }
      headY = qStep === 1 ? 0.62 : qStep === 2 ? -0.58 : qStep === 5 ? 0.4 : 0;
      headZ = qStep === 1 ? 0.24 : qStep === 2 ? -0.24 : 0;
      headX = qStep === 3 ? 0.22 : -0.06;
      bodyX = qStep === 3 ? 0.14 : -0.06;
      excited = qStep === 4 || qStep === 5;
      break;
    }

    case 'hippo': {
      // Colossal lazy hippo skyward yawn + heavy ground-shaking double stomp!
      const isYawn = beat > 1.6 && beat < 3.4;
      const isStomp = beat >= 3.8 && beat < 5.0;
      headX = isYawn ? -0.44 : isStomp ? 0.1 : 0;
      bodyX = isYawn ? -0.1 : isStomp ? 0.08 : 0;
      bodyZ = isStomp ? Math.sin(t * 8) * 0.14 : Math.sin(t * 1.6) * 0.04;
      bodyYOff = isStomp ? Math.abs(Math.sin(t * 8)) * 0.06 : Math.sin(t * 1.6) * 0.02;
      sleepyEyes = isYawn;
      excited = isStomp;
      customLegs = true;
      rig.legs.forEach((leg, i) => {
        const st = isStomp ? Math.sin(t * 8 + i * Math.PI) * 0.36 : 0;
        leg.rotation.x = lerpDt(leg.rotation.x, st, 12);
        leg.rotation.z = 0;
      });
      break;
    }
  }

  // Apply honk override smoothly on top of species personality
  if (honkP > 0) {
    headX = Math.min(headX, -0.36 * honkP);
    bodyX -= 0.12 * honkP;
  }

  rig.headGroup.rotation.x = lerpDt(rig.headGroup.rotation.x, headX, species === 'owl' || species === 'squirrel' ? 20 : 10);
  rig.headGroup.rotation.y = lerpDt(rig.headGroup.rotation.y, headY, species === 'owl' || species === 'squirrel' ? 20 : 9);
  rig.headGroup.rotation.z = lerpDt(rig.headGroup.rotation.z, headZ, species === 'owl' || species === 'squirrel' ? 18 : 9);

  rig.bodyGroup.rotation.x = lerpDt(rig.bodyGroup.rotation.x, bodyX, 9);
  rig.bodyGroup.rotation.z = lerpDt(rig.bodyGroup.rotation.z, bodyZ, 9);
  rig.bodyGroup.position.y = lerpDt(rig.bodyGroup.position.y, rig.baseBodyY + bodyYOff, 12);

  if (!customLegs) {
    rig.legs.forEach((leg, i) => {
      const airAng = yOffset > 0.1 ? (i % 2 === 0 ? -0.45 : 0.45) : 0;
      leg.rotation.x = lerpDt(leg.rotation.x, airAng, 12);
      leg.rotation.z *= 0.85;
    });
  }

  if (!customExtras) {
    rig.extras.forEach((e, idx) => {
      const perk = (excited ? 0.34 : 0.14) + Math.sin(t * 6 + idx) * 0.1;
      e.rotation.z = (idx === 0 ? 1 : -1) * perk;
    });
  }

  return { yawOffset, excited, sleepyEyes };
}

export interface SpeciesRunProfile {
  phaseMult: number;
  bounceAmp: number;
  bouncePower: number;
  pitchBias: number;
  pitchSwing: number;
  rollAmp: number;
  headPitchBias: number;
  headBobAmp: number;
  legMode: 'default' | 'blur' | 'high_knee' | 'boxing' | 'frog_leap' | 'koala_hug' | 'kungfu' | 'heavy_stomp';
}

const DEFAULT_RUN: SpeciesRunProfile = {
  phaseMult: 1.0,
  bounceAmp: 0.09,
  bouncePower: 1.0,
  pitchBias: 0.02,
  pitchSwing: 0.09,
  rollAmp: 0.04,
  headPitchBias: 0,
  headBobAmp: 0.07,
  legMode: 'default',
};

/**
 * 25 Distinct In-Race Running & Sprinting Biomechanics!
 * Gives every single animal a uniquely readable silhouette & cadence when 8 animals dash side-by-side.
 */
export function getSpeciesRunProfile(species: AnimalSpecies): SpeciesRunProfile {
  switch (species) {
    case 'goose':
      return { ...DEFAULT_RUN, phaseMult: 1.15, bounceAmp: 0.075, pitchBias: 0.16, pitchSwing: 0.05, rollAmp: 0.14, headPitchBias: -0.18, headBobAmp: 0.1 };
    case 'corgi':
      return { ...DEFAULT_RUN, phaseMult: 1.55, bounceAmp: 0.09, pitchBias: 0.04, pitchSwing: 0.08, rollAmp: 0.18, headPitchBias: -0.06, headBobAmp: 0.06 };
    case 'bunny':
      return { ...DEFAULT_RUN, phaseMult: 0.88, bounceAmp: 0.22, bouncePower: 1.35, pitchBias: 0.04, pitchSwing: 0.26, rollAmp: 0.04, headPitchBias: -0.08, headBobAmp: 0.1 };
    case 'pig':
      return { ...DEFAULT_RUN, phaseMult: 1.28, bounceAmp: 0.075, pitchBias: 0.1, pitchSwing: 0.06, rollAmp: 0.16, headPitchBias: 0.16, headBobAmp: 0.09 };
    case 'sheep':
      return { ...DEFAULT_RUN, phaseMult: 0.95, bounceAmp: 0.2, bouncePower: 1.25, pitchBias: -0.02, pitchSwing: 0.14, rollAmp: 0.1, headPitchBias: -0.04, headBobAmp: 0.08 };
    case 'cat':
      return { ...DEFAULT_RUN, phaseMult: 1.25, bounceAmp: 0.11, pitchBias: 0.14, pitchSwing: 0.18, rollAmp: 0.03, headPitchBias: -0.18, headBobAmp: 0.03 };
    case 'duck':
      return { ...DEFAULT_RUN, phaseMult: 1.22, bounceAmp: 0.08, pitchBias: 0.06, pitchSwing: 0.05, rollAmp: 0.19, headPitchBias: -0.08, headBobAmp: 0.12 };
    case 'fox':
      return { ...DEFAULT_RUN, phaseMult: 1.18, bounceAmp: 0.13, pitchBias: 0.1, pitchSwing: 0.16, rollAmp: 0.05, headPitchBias: -0.12, headBobAmp: 0.04 };
    case 'panda':
      return { ...DEFAULT_RUN, phaseMult: 0.94, bounceAmp: 0.11, pitchBias: 0.05, pitchSwing: 0.08, rollAmp: 0.17, headPitchBias: -0.05, headBobAmp: 0.08, legMode: 'kungfu' };
    case 'penguin':
      return { ...DEFAULT_RUN, phaseMult: 1.38, bounceAmp: 0.07, pitchBias: 0.08, pitchSwing: 0.04, rollAmp: 0.25, headPitchBias: -0.08, headBobAmp: 0.05 };
    case 'frog':
      return { ...DEFAULT_RUN, phaseMult: 0.78, bounceAmp: 0.28, bouncePower: 1.75, pitchBias: 0.02, pitchSwing: 0.3, rollAmp: 0.05, headPitchBias: -0.12, headBobAmp: 0.1, legMode: 'frog_leap' };
    case 'hamster':
      return { ...DEFAULT_RUN, phaseMult: 2.15, bounceAmp: 0.065, pitchBias: 0.12, pitchSwing: 0.06, rollAmp: 0.12, headPitchBias: -0.05, headBobAmp: 0.1, legMode: 'blur' };
    case 'shiba':
      return { ...DEFAULT_RUN, phaseMult: 1.2, bounceAmp: 0.11, pitchBias: 0.08, pitchSwing: 0.14, rollAmp: 0.08, headPitchBias: -0.12, headBobAmp: 0.05 };
    case 'owl':
      return { ...DEFAULT_RUN, phaseMult: 1.05, bounceAmp: 0.16, pitchBias: 0.12, pitchSwing: 0.06, rollAmp: 0.07, headPitchBias: -0.1, headBobAmp: 0.01 };
    case 'bull':
      return { ...DEFAULT_RUN, phaseMult: 0.88, bounceAmp: 0.12, pitchBias: 0.18, pitchSwing: 0.14, rollAmp: 0.1, headPitchBias: 0.18, headBobAmp: 0.08, legMode: 'heavy_stomp' };
    case 'capybara':
      return { ...DEFAULT_RUN, phaseMult: 0.96, bounceAmp: 0.032, pitchBias: 0.0, pitchSwing: 0.025, rollAmp: 0.03, headPitchBias: 0.0, headBobAmp: 0.012 };
    case 'kangaroo':
      return { ...DEFAULT_RUN, phaseMult: 0.82, bounceAmp: 0.27, bouncePower: 1.5, pitchBias: 0.08, pitchSwing: 0.24, rollAmp: 0.05, headPitchBias: -0.1, headBobAmp: 0.08, legMode: 'boxing' };
    case 'hedgehog':
      return { ...DEFAULT_RUN, phaseMult: 2.35, bounceAmp: 0.055, pitchBias: 0.24, pitchSwing: 0.05, rollAmp: 0.06, headPitchBias: -0.22, headBobAmp: 0.04, legMode: 'blur' };
    case 'alpaca':
      return { ...DEFAULT_RUN, phaseMult: 0.92, bounceAmp: 0.15, pitchBias: -0.04, pitchSwing: 0.12, rollAmp: 0.08, headPitchBias: -0.08, headBobAmp: 0.22, legMode: 'high_knee' };
    case 'koala':
      return { ...DEFAULT_RUN, phaseMult: 0.9, bounceAmp: 0.14, pitchBias: 0.08, pitchSwing: 0.18, rollAmp: 0.15, headPitchBias: -0.04, headBobAmp: 0.08, legMode: 'koala_hug' };
    case 'raccoon':
      return { ...DEFAULT_RUN, phaseMult: 1.42, bounceAmp: 0.075, pitchBias: 0.2, pitchSwing: 0.08, rollAmp: 0.11, headPitchBias: -0.18, headBobAmp: 0.06 };
    case 'flamingo':
      return { ...DEFAULT_RUN, phaseMult: 1.05, bounceAmp: 0.14, pitchBias: 0.04, pitchSwing: 0.07, rollAmp: 0.12, headPitchBias: -0.1, headBobAmp: 0.18, legMode: 'high_knee' };
    case 'polarbear':
      return { ...DEFAULT_RUN, phaseMult: 0.84, bounceAmp: 0.12, pitchBias: 0.08, pitchSwing: 0.12, rollAmp: 0.18, headPitchBias: 0.04, headBobAmp: 0.07, legMode: 'heavy_stomp' };
    case 'squirrel':
      return { ...DEFAULT_RUN, phaseMult: 1.72, bounceAmp: 0.17, bouncePower: 1.3, pitchBias: 0.12, pitchSwing: 0.2, rollAmp: 0.08, headPitchBias: -0.1, headBobAmp: 0.1 };
    case 'hippo':
      return { ...DEFAULT_RUN, phaseMult: 0.78, bounceAmp: 0.13, pitchBias: 0.06, pitchSwing: 0.1, rollAmp: 0.21, headPitchBias: 0.04, headBobAmp: 0.09, legMode: 'heavy_stomp' };
  }
}
