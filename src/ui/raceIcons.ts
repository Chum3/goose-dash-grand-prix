import { AnimalSpecies } from '../game/raceArt';

/**
 * Bespoke Handcrafted Matte-Pastel Storybook SVG Animal Portraits & UI Chrome Icons
 * Replaces mismatched OS emojis with cohesive Nintendo / Picture-Book vector craft!
 */

export function renderAnimalAvatarSvg(species: AnimalSpecies): string {
  switch (species) {
    case 'goose':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#edf4ea" />
        <!-- Red scarf -->
        <path d="M13 38 C16 33, 32 33, 35 38 L37 44 L11 44 Z" fill="#cf543e" />
        <rect x="28" y="38" width="4" height="6" rx="1.5" fill="#f3d47a" />
        <!-- White neck & head -->
        <path d="M18 37 C18 28, 17 20, 24 18 C31 20, 30 28, 30 37 Z" fill="#fdfaf3" />
        <ellipse cx="24" cy="22" rx="9.5" ry="9" fill="#fdfaf3" />
        <!-- Fedora detective hat -->
        <ellipse cx="24" cy="14" rx="12" ry="2.8" fill="#8a6443" transform="rotate(-6 24 14)" />
        <path d="M16 14 L18 7.5 C21 6.2, 27 6.2, 30 7.5 L31.5 13.5 Z" fill="#8a6443" transform="rotate(-6 24 14)" />
        <path d="M16.8 12.2 L31 11.4 L31.3 13.4 L16.6 14 Z" fill="#cf543e" />
        <!-- Duckbill beak -->
        <ellipse cx="29.5" cy="24.5" rx="6.5" ry="3.4" fill="#f17b32" />
        <!-- Sparkle eyes & rosy blush -->
        <circle cx="21" cy="21" r="2.2" fill="#1f1b1a" />
        <circle cx="20.3" cy="20.2" r="0.8" fill="#ffffff" />
        <ellipse cx="18.2" cy="24.2" rx="2.5" ry="1.5" fill="#f59aa2" opacity="0.78" />
        <!-- Determined brow -->
        <path d="M18.5 18 L23 18.8" stroke="#5c4636" stroke-width="1.4" stroke-linecap="round" />
      </svg>`;

    case 'corgi':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fdf0df" />
        <!-- Big rounded bat ears -->
        <ellipse cx="13" cy="14" rx="5.2" ry="9.5" fill="#e0964c" transform="rotate(-18 13 14)" />
        <ellipse cx="13.2" cy="14.5" rx="2.8" ry="6" fill="#f4b1b7" transform="rotate(-18 13 14)" />
        <ellipse cx="35" cy="14" rx="5.2" ry="9.5" fill="#e0964c" transform="rotate(18 35 14)" />
        <ellipse cx="34.8" cy="14.5" rx="2.8" ry="6" fill="#f4b1b7" transform="rotate(18 35 14)" />
        <!-- Red bandana -->
        <path d="M14 36 L24 44 L34 36 Z" fill="#d14c3c" />
        <circle cx="24" cy="40.5" r="2.2" fill="#f2ca56" />
        <!-- Corgi head + cream blaze + cheeks -->
        <ellipse cx="24" cy="26" rx="12.5" ry="11" fill="#e0964c" />
        <path d="M21.5 15.5 C22.5 15, 25.5 15, 26.5 15.5 L25.8 25 L22.2 25 Z" fill="#fefaf0" />
        <ellipse cx="24" cy="30.5" rx="9.5" ry="6.2" fill="#fefaf0" />
        <!-- Happy pink tongue & glossy nose -->
        <path d="M22 33.2 Q24 37.5 26 33.2 Z" fill="#f47a8b" />
        <ellipse cx="24" cy="29.4" rx="3" ry="2.2" fill="#1e1a19" />
        <circle cx="23.1" cy="28.7" r="0.7" fill="#ffffff" />
        <!-- Sparkle eyes, Shiba brows & blush -->
        <circle cx="18.2" cy="25" r="2.3" fill="#1f1b1a" />
        <circle cx="17.5" cy="24.2" r="0.85" fill="#ffffff" />
        <circle cx="29.8" cy="25" r="2.3" fill="#1f1b1a" />
        <circle cx="29.1" cy="24.2" r="0.85" fill="#ffffff" />
        <ellipse cx="18.5" cy="21" rx="2" ry="1.1" fill="#fefaf0" />
        <ellipse cx="29.5" cy="21" rx="2" ry="1.1" fill="#fefaf0" />
        <ellipse cx="14.6" cy="28.5" rx="2.4" ry="1.5" fill="#f59aa2" opacity="0.75" />
        <ellipse cx="33.4" cy="28.5" rx="2.4" ry="1.5" fill="#f59aa2" opacity="0.75" />
      </svg>`;

    case 'bunny':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#f8eef0" />
        <!-- Drooping curved lop ears -->
        <ellipse cx="11" cy="25" rx="4.6" ry="11" fill="#f5eadc" transform="rotate(18 11 25)" />
        <ellipse cx="11.5" cy="26" rx="2.2" ry="6.8" fill="#f1b4ba" transform="rotate(18 11 25)" />
        <ellipse cx="37" cy="25" rx="4.6" ry="11" fill="#f5eadc" transform="rotate(-18 37 25)" />
        <ellipse cx="36.5" cy="26" rx="2.2" ry="6.8" fill="#f1b4ba" transform="rotate(-18 37 25)" />
        <!-- Sage vest collar -->
        <path d="M13 38 C16 34, 32 34, 35 38 L37 44 L11 44 Z" fill="#6d9968" />
        <!-- Chubby cream face -->
        <ellipse cx="24" cy="25" rx="12" ry="11.2" fill="#fbf3e8" />
        <!-- Pink Y-nose -->
        <ellipse cx="24" cy="27.2" rx="2.4" ry="1.7" fill="#eb8d99" />
        <path d="M21.5 30 Q24 31.8 26.5 30" fill="none" stroke="#9b7b72" stroke-width="1.3" stroke-linecap="round" />
        <!-- Sparkle eyes & rosy blush -->
        <circle cx="18.6" cy="23.6" r="2.3" fill="#1f1b1a" />
        <circle cx="17.9" cy="22.8" r="0.85" fill="#ffffff" />
        <circle cx="29.4" cy="23.6" r="2.3" fill="#1f1b1a" />
        <circle cx="28.7" cy="22.8" r="0.85" fill="#ffffff" />
        <ellipse cx="15.2" cy="27.5" rx="2.5" ry="1.5" fill="#f59aa2" opacity="0.78" />
        <ellipse cx="32.8" cy="27.5" rx="2.5" ry="1.5" fill="#f59aa2" opacity="0.78" />
      </svg>`;

    case 'pig':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fcecf0" />
        <!-- Denim overalls shoulder -->
        <path d="M11 39 C15 34, 33 34, 37 39 L39 44 L9 44 Z" fill="#4c759c" />
        <circle cx="18" cy="39.5" r="1.8" fill="#f2ca56" />
        <circle cx="30" cy="39.5" r="1.8" fill="#f2ca56" />
        <!-- Floppy pig ears -->
        <ellipse cx="13" cy="19" rx="4.5" ry="3.2" fill="#e78e9c" transform="rotate(-28 13 19)" />
        <ellipse cx="35" cy="19" rx="4.5" ry="3.2" fill="#e78e9c" transform="rotate(28 35 19)" />
        <!-- Chubby pink head -->
        <ellipse cx="24" cy="26.5" rx="12.6" ry="11.2" fill="#f4b6bd" />
        <!-- Straw farmer sunhat -->
        <ellipse cx="24" cy="15.2" rx="13.5" ry="2.8" fill="#e2bc75" />
        <path d="M16 15 C16.5 9, 31.5 9, 32 15 Z" fill="#e2bc75" />
        <rect x="16.2" y="12.8" width="15.6" height="2.2" rx="1" fill="#cf5240" />
        <!-- Oval snout with nostrils -->
        <ellipse cx="24" cy="28.6" rx="5.4" ry="3.8" fill="#e78e9c" />
        <ellipse cx="22.1" cy="28.6" rx="1.1" ry="1.6" fill="#5b3e3d" />
        <ellipse cx="25.9" cy="28.6" rx="1.1" ry="1.6" fill="#5b3e3d" />
        <!-- Sparkle eyes & blush -->
        <circle cx="17.8" cy="23.8" r="2.2" fill="#1f1b1a" />
        <circle cx="17.1" cy="23" r="0.8" fill="#ffffff" />
        <circle cx="30.2" cy="23.8" r="2.2" fill="#1f1b1a" />
        <circle cx="29.5" cy="23" r="0.8" fill="#ffffff" />
        <ellipse cx="14.4" cy="27.8" rx="2.4" ry="1.5" fill="#ee8492" opacity="0.7" />
        <ellipse cx="33.6" cy="27.8" rx="2.4" ry="1.5" fill="#ee8492" opacity="0.7" />
      </svg>`;

    case 'sheep':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#eaf3f8" />
        <!-- Fluffy cloud wool collar & brass cowbell -->
        <circle cx="15" cy="36" r="6.5" fill="#fcf9f2" />
        <circle cx="33" cy="36" r="6.5" fill="#fcf9f2" />
        <circle cx="24" cy="37" r="7" fill="#fcf9f2" />
        <path d="M17 36.5 Q24 41 31 36.5" fill="none" stroke="#5b95b4" stroke-width="2.6" stroke-linecap="round" />
        <path d="M21.8 39 L26.2 39 L27 43.2 L21 43.2 Z" fill="#f2ca56" />
        <!-- Drooping charcoal ears -->
        <ellipse cx="10.5" cy="25" rx="4.5" ry="2.4" fill="#3a3e46" transform="rotate(-18 10.5 25)" />
        <ellipse cx="37.5" cy="25" rx="4.5" ry="2.4" fill="#3a3e46" transform="rotate(18 37.5 25)" />
        <!-- Velvety charcoal face -->
        <ellipse cx="24" cy="26" rx="10.8" ry="10" fill="#3a3e46" />
        <!-- Curly wool bangs -->
        <circle cx="17.5" cy="16.5" r="5" fill="#fcf9f2" />
        <circle cx="24" cy="14.5" r="5.6" fill="#fcf9f2" />
        <circle cx="30.5" cy="16.5" r="5" fill="#fcf9f2" />
        <!-- Big soulful sclera eyes & rosy blush -->
        <circle cx="19" cy="25" r="3" fill="#fdfaf4" />
        <circle cx="19.3" cy="25" r="1.9" fill="#1f1b1a" />
        <circle cx="18.7" cy="24.2" r="0.7" fill="#ffffff" />
        <circle cx="29" cy="25" r="3" fill="#fdfaf4" />
        <circle cx="28.7" cy="25" r="1.9" fill="#1f1b1a" />
        <circle cx="28.1" cy="24.2" r="0.7" fill="#ffffff" />
        <ellipse cx="24" cy="29.4" rx="2.1" ry="1.4" fill="#ea9aa4" />
        <ellipse cx="15.8" cy="28.8" rx="2.1" ry="1.2" fill="#f59aa2" opacity="0.65" />
        <ellipse cx="32.2" cy="28.8" rx="2.1" ry="1.2" fill="#f59aa2" opacity="0.65" />
      </svg>`;

    case 'cat':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fff0df" />
        <!-- Pointy cat ears -->
        <polygon points="11,22 13,8 22,16" fill="#ee8f3d" />
        <polygon points="13.5,19 14.4,11.5 19.6,16" fill="#f4aeb7" />
        <polygon points="37,22 35,8 26,16" fill="#ee8f3d" />
        <polygon points="34.5,19 33.6,11.5 28.4,16" fill="#f4aeb7" />
        <!-- Red collar + golden bell -->
        <path d="M13 36 Q24 41 35 36 L36 41 Q24 45 12 41 Z" fill="#d9463e" />
        <circle cx="24" cy="40.5" r="3.4" fill="#f5cf4c" />
        <line x1="21.5" y1="41" x2="26.5" y2="41" stroke="#9e6d1c" stroke-width="1" />
        <!-- Tabby head + forehead M stripes -->
        <ellipse cx="24" cy="26" rx="12.6" ry="11" fill="#ee8f3d" />
        <path d="M21 15.8 L21.4 20.5 M24 15.2 L24 21.2 M27 15.8 L26.6 20.5" stroke="#b95c1c" stroke-width="2" stroke-linecap="round" />
        <ellipse cx="24" cy="30.5" rx="7.6" ry="4.8" fill="#fff7ec" />
        <!-- Bright emerald ninja cat eyes -->
        <circle cx="18.2" cy="25" r="2.8" fill="#53c258" />
        <ellipse cx="18.2" cy="25" rx="1.1" ry="2.2" fill="#181615" />
        <circle cx="17.3" cy="24" r="0.8" fill="#ffffff" />
        <circle cx="29.8" cy="25" r="2.8" fill="#53c258" />
        <ellipse cx="29.8" cy="25" rx="1.1" ry="2.2" fill="#181615" />
        <circle cx="28.9" cy="24" r="0.8" fill="#ffffff" />
        <!-- Nose & whiskers -->
        <polygon points="22.3,28.2 25.7,28.2 24,30" fill="#ec8492" />
        <path d="M21.5 31.6 Q24 33.4 26.5 31.6" fill="none" stroke="#6c4b37" stroke-width="1.3" stroke-linecap="round" />
        <path d="M9 27.5 L15 28.2 M9.5 30.8 L15 30.2 M39 27.5 L33 28.2 M38.5 30.8 L33 30.2" stroke="#7d5336" stroke-width="1.2" stroke-linecap="round" />
      </svg>`;

    case 'duck':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#e6f7fc" />
        <!-- Red/white striped swim ring at bottom -->
        <ellipse cx="24" cy="39" rx="15" ry="6.5" fill="#f05a4f" />
        <path d="M16 34.5 L19 44 M29 34.5 L32 44" stroke="#fffdf7" stroke-width="3.6" />
        <!-- Sunny yellow duck head + tuft -->
        <ellipse cx="24" cy="24.5" rx="12" ry="11.2" fill="#ffda47" />
        <ellipse cx="24" cy="12.5" rx="3.2" ry="4.4" fill="#ffda47" transform="rotate(-12 24 12.5)" />
        <!-- Teal swim goggles perched on forehead -->
        <rect x="13" y="14.5" width="9.5" height="6" rx="3" fill="#29b8d4" stroke="#1f7b94" stroke-width="1.6" />
        <rect x="25.5" y="14.5" width="9.5" height="6" rx="3" fill="#29b8d4" stroke="#1f7b94" stroke-width="1.6" />
        <line x1="22.5" y1="17.5" x2="25.5" y2="17.5" stroke="#1f7b94" stroke-width="2" />
        <!-- Sparkle eyes & rosy blush -->
        <circle cx="18.2" cy="24.5" r="2.3" fill="#1f1b1a" />
        <circle cx="17.5" cy="23.7" r="0.85" fill="#ffffff" />
        <circle cx="29.8" cy="24.5" r="2.3" fill="#1f1b1a" />
        <circle cx="29.1" cy="23.7" r="0.85" fill="#ffffff" />
        <ellipse cx="14.6" cy="28" rx="2.5" ry="1.5" fill="#f59aa2" opacity="0.8" />
        <ellipse cx="33.4" cy="28" rx="2.5" ry="1.5" fill="#f59aa2" opacity="0.8" />
        <!-- Wide glossy orange duckbill -->
        <ellipse cx="24" cy="30.2" rx="7.6" ry="3.8" fill="#f47c24" />
        <path d="M18.5 30.2 Q24 32.5 29.5 30.2" fill="none" stroke="#c45614" stroke-width="1.2" />
      </svg>`;

    case 'fox':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fcece4" />
        <!-- Tall dark-tipped fox ears -->
        <polygon points="10,23 12,6 22,16" fill="#dd5b28" />
        <polygon points="11.2,13 12,6 16.5,11" fill="#2b2626" />
        <polygon points="13.5,19 14,12 19,16" fill="#fff4e6" />
        <polygon points="38,23 36,6 26,16" fill="#dd5b28" />
        <polygon points="36.8,13 36,6 31.5,11" fill="#2b2626" />
        <polygon points="34.5,19 34,12 29,16" fill="#fff4e6" />
        <!-- Emerald scarf -->
        <path d="M13 37 Q24 42 35 37 L37 44 L11 44 Z" fill="#2e8b57" />
        <!-- Sleek fox head + white cheek ruffs -->
        <path d="M11 26 C11 17, 37 17, 37 26 C37 33, 29 37, 24 37 C19 37, 11 33, 11 26 Z" fill="#dd5b28" />
        <path d="M11 26 C13 32, 19 36, 24 37 C20 32, 17 28, 11 26 Z" fill="#fff9f0" />
        <path d="M37 26 C35 32, 29 36, 24 37 C28 32, 31 28, 37 26 Z" fill="#fff9f0" />
        <ellipse cx="24" cy="31.5" rx="6.2" ry="4.5" fill="#fff9f0" />
        <!-- Sly amber eyes + smirk -->
        <circle cx="18.2" cy="24.5" r="2.5" fill="#f0b636" />
        <circle cx="18.2" cy="24.5" r="1.4" fill="#1b1716" />
        <circle cx="17.5" cy="23.8" r="0.7" fill="#ffffff" />
        <circle cx="29.8" cy="24.5" r="2.5" fill="#f0b636" />
        <circle cx="29.8" cy="24.5" r="1.4" fill="#1b1716" />
        <circle cx="29.1" cy="23.8" r="0.7" fill="#ffffff" />
        <ellipse cx="24" cy="30.6" rx="2.8" ry="2" fill="#1e1a19" />
        <path d="M21 33.8 Q24 35.5 27.5 33" fill="none" stroke="#6c4536" stroke-width="1.3" stroke-linecap="round" />
      </svg>`;

    case 'panda':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#eaf5ec" />
        <!-- Round charcoal ears -->
        <circle cx="12.5" cy="14" r="5.5" fill="#23262b" />
        <circle cx="35.5" cy="14" r="5.5" fill="#23262b" />
        <!-- Black shoulders -->
        <path d="M10 38 C14 33, 34 33, 38 38 L40 44 L8 44 Z" fill="#23262b" />
        <!-- Big plush white panda face -->
        <ellipse cx="24" cy="25.5" rx="13.2" ry="11.6" fill="#fcfaf5" />
        <!-- Red kung-fu headband -->
        <rect x="11.5" y="16" width="25" height="3.6" rx="1.6" fill="#d93829" />
        <circle cx="24" cy="17.8" r="2.2" fill="#f5cf4c" />
        <!-- Iconic black eye patches + sparkle eyes -->
        <ellipse cx="17.6" cy="25.4" rx="4.2" ry="3.4" fill="#23262b" transform="rotate(-18 17.6 25.4)" />
        <ellipse cx="30.4" cy="25.4" rx="4.2" ry="3.4" fill="#23262b" transform="rotate(18 30.4 25.4)" />
        <circle cx="18" cy="25" r="1.8" fill="#121010" />
        <circle cx="17.3" cy="24.2" r="0.9" fill="#ffffff" />
        <circle cx="30" cy="25" r="1.8" fill="#121010" />
        <circle cx="29.3" cy="24.2" r="0.9" fill="#ffffff" />
        <!-- Nose & rosy blush + bamboo sprig -->
        <ellipse cx="24" cy="29.2" rx="2.8" ry="1.9" fill="#23262b" />
        <path d="M21.5 32 Q24 33.8 26.5 32" fill="none" stroke="#3c3f44" stroke-width="1.3" stroke-linecap="round" />
        <ellipse cx="13.8" cy="29.8" rx="2.3" ry="1.4" fill="#f499a0" opacity="0.7" />
        <ellipse cx="34.2" cy="29.8" rx="2.3" ry="1.4" fill="#f499a0" opacity="0.7" />
        <path d="M27.5 32 L38 35.5" stroke="#5da844" stroke-width="2.2" stroke-linecap="round" />
        <ellipse cx="36.8" cy="33" rx="3" ry="1.4" fill="#6cc24e" transform="rotate(-22 36.8 33)" />
      </svg>`;

    case 'penguin':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#e5f2fc" />
        <!-- Navy tuxedo body & white tummy -->
        <ellipse cx="24" cy="39" rx="13" ry="9" fill="#263850" />
        <ellipse cx="24" cy="40" rx="8.5" ry="7" fill="#fdfaf5" />
        <!-- Navy head + heart-shaped white face mask -->
        <ellipse cx="24" cy="25" rx="12" ry="11.2" fill="#263850" />
        <ellipse cx="19.5" cy="26.2" rx="6" ry="6.8" fill="#fdfaf5" />
        <ellipse cx="28.5" cy="26.2" rx="6" ry="6.8" fill="#fdfaf5" />
        <!-- Cozy striped blue knit beanie + pom-pom -->
        <path d="M12.5 18 C14 9.5, 34 9.5, 35.5 18 Z" fill="#3a89d6" />
        <rect x="11.5" y="16.2" width="25" height="3.8" rx="1.9" fill="#fdfaf5" />
        <circle cx="24" cy="9.5" r="3.6" fill="#ff7359" />
        <!-- Sparkle eyes, blush, glossy beak -->
        <circle cx="18.4" cy="25" r="2.2" fill="#1b1817" />
        <circle cx="17.7" cy="24.2" r="0.85" fill="#ffffff" />
        <circle cx="29.6" cy="25" r="2.2" fill="#1b1817" />
        <circle cx="28.9" cy="24.2" r="0.85" fill="#ffffff" />
        <ellipse cx="15" cy="28.6" rx="2.3" ry="1.4" fill="#f499a0" opacity="0.8" />
        <ellipse cx="33" cy="28.6" rx="2.3" ry="1.4" fill="#f499a0" opacity="0.8" />
        <polygon points="20,27.8 28,27.8 24,33.2" fill="#f58a24" />
      </svg>`;

    case 'frog':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#e8f7e4" />
        <!-- Cute cream tummy -->
        <ellipse cx="24" cy="40" rx="13" ry="7.5" fill="#58b84c" />
        <ellipse cx="24" cy="41.5" rx="8.8" ry="5.5" fill="#e8f5b8" />
        <!-- Big perched frog eye domes -->
        <circle cx="15.5" cy="17.5" r="6.2" fill="#58b84c" />
        <circle cx="32.5" cy="17.5" r="6.2" fill="#58b84c" />
        <circle cx="15.5" cy="17.5" r="4.1" fill="#fdfcf5" />
        <circle cx="32.5" cy="17.5" r="4.1" fill="#fdfcf5" />
        <circle cx="15.8" cy="17.5" r="2.4" fill="#1c1817" />
        <circle cx="15" cy="16.6" r="0.9" fill="#ffffff" />
        <circle cx="32.2" cy="17.5" r="2.4" fill="#1c1817" />
        <circle cx="31.4" cy="16.6" r="0.9" fill="#ffffff" />
        <!-- Lily pad hat + pink lotus flower -->
        <ellipse cx="24" cy="13.5" rx="8" ry="2.2" fill="#3a8a36" />
        <circle cx="24" cy="10.8" r="3" fill="#f78fb3" />
        <circle cx="24" cy="10.8" r="1.2" fill="#ffe166" />
        <!-- Wide cheerful frog face & big grin -->
        <ellipse cx="24" cy="27.5" rx="13.8" ry="9.8" fill="#58b84c" />
        <ellipse cx="24" cy="31.8" rx="9.8" ry="4.5" fill="#e8f5b8" />
        <path d="M14.5 28.5 Q24 34.5 33.5 28.5" fill="none" stroke="#2f6e28" stroke-width="1.8" stroke-linecap="round" />
        <ellipse cx="14.2" cy="27.2" rx="2.6" ry="1.5" fill="#f499a0" opacity="0.82" />
        <ellipse cx="33.8" cy="27.2" rx="2.6" ry="1.5" fill="#f499a0" opacity="0.82" />
      </svg>`;

    case 'hamster':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fef4e1" />
        <!-- Tiny round pink-lined ears -->
        <circle cx="13" cy="15.5" r="4.5" fill="#e5a65c" />
        <circle cx="13" cy="15.8" r="2.4" fill="#f5aeb8" />
        <circle cx="35" cy="15.5" r="4.5" fill="#e5a65c" />
        <circle cx="35" cy="15.8" r="2.4" fill="#f5aeb8" />
        <!-- Ultra-chubby hamster head + giant stuffed food-pouch cheeks! -->
        <ellipse cx="24" cy="26.5" rx="12.5" ry="11.5" fill="#e5a65c" />
        <circle cx="14.2" cy="29.8" r="6.4" fill="#fff6e6" />
        <circle cx="33.8" cy="29.8" r="6.4" fill="#fff6e6" />
        <ellipse cx="24" cy="31.5" rx="9.5" ry="6.8" fill="#fff6e6" />
        <!-- Sparkle eyes, tiny pink nose & sunflower seed -->
        <circle cx="18.2" cy="24" r="2.4" fill="#1e1918" />
        <circle cx="17.5" cy="23.2" r="0.9" fill="#ffffff" />
        <circle cx="29.8" cy="24" r="2.4" fill="#1e1918" />
        <circle cx="29.1" cy="23.2" r="0.9" fill="#ffffff" />
        <ellipse cx="14" cy="28.5" rx="2.8" ry="1.8" fill="#f499a0" opacity="0.78" />
        <ellipse cx="34" cy="28.5" rx="2.8" ry="1.8" fill="#f499a0" opacity="0.78" />
        <ellipse cx="24" cy="28" rx="2.2" ry="1.5" fill="#eb8a98" />
        <path d="M21.8 30.8 Q24 32.5 26.2 30.8" fill="none" stroke="#855a38" stroke-width="1.3" stroke-linecap="round" />
        <!-- Cute sunflower seed in front paws -->
        <ellipse cx="24" cy="39" rx="3.2" ry="4.6" fill="#474d56" stroke="#fff6e6" stroke-width="1" />
      </svg>`;

    case 'shiba':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fdf0e1" />
        <!-- Crisp triangular upright Shiba ears -->
        <polygon points="10.5,22 13,8.5 21,16" fill="#db833b" />
        <polygon points="12.8,19 14,12 18.8,16" fill="#f7dec4" />
        <polygon points="37.5,22 35,8.5 27,16" fill="#db833b" />
        <polygon points="35.2,19 34,12 29.2,16" fill="#f7dec4" />
        <!-- Checkered racing bandana -->
        <path d="M13 37 L24 44 L35 37 Z" fill="#2c3340" />
        <rect x="20" y="37.5" width="3" height="3" fill="#ffffff" />
        <rect x="25" y="37.5" width="3" height="3" fill="#ffffff" />
        <!-- Fluffy Shiba cheeks & cream urajiro mask -->
        <ellipse cx="24" cy="26.5" rx="13.2" ry="10.8" fill="#db833b" />
        <path d="M11.5 27.5 C12.5 34.5, 19 37.5, 24 37.5 C29 37.5, 35.5 34.5, 36.5 27.5 C32 25.5, 28 28, 24 27 C20 28, 16 25.5, 11.5 27.5 Z" fill="#fffaf0" />
        <!-- Aviator racing goggles on forehead -->
        <rect x="13" y="14.5" width="9.5" height="5.5" rx="2.7" fill="#3a4554" stroke="#f0c756" stroke-width="1.5" />
        <rect x="25.5" y="14.5" width="9.5" height="5.5" rx="2.7" fill="#3a4554" stroke="#f0c756" stroke-width="1.5" />
        <line x1="22.5" y1="17.2" x2="25.5" y2="17.2" stroke="#f0c756" stroke-width="1.8" />
        <!-- Classic Shiba cream dot brows, sparkle eyes, smug smile -->
        <ellipse cx="18.4" cy="21.8" rx="2.1" ry="1.1" fill="#fffaf0" />
        <ellipse cx="29.6" cy="21.8" rx="2.1" ry="1.1" fill="#fffaf0" />
        <circle cx="18.2" cy="25.4" r="2.3" fill="#1e1a19" />
        <circle cx="17.5" cy="24.6" r="0.85" fill="#ffffff" />
        <circle cx="29.8" cy="25.4" r="2.3" fill="#1e1a19" />
        <circle cx="29.1" cy="24.6" r="0.85" fill="#ffffff" />
        <ellipse cx="24" cy="29.8" rx="2.8" ry="2" fill="#1e1a19" />
        <path d="M21 32.8 Q24 35 27 32.8" fill="none" stroke="#6c4932" stroke-width="1.4" stroke-linecap="round" />
      </svg>`;

    case 'owl':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#f3ede6" />
        <!-- Plump brown feathered head + ear tufts -->
        <polygon points="10,20 12,10 19,16" fill="#7c5e44" />
        <polygon points="38,20 36,10 29,16" fill="#7c5e44" />
        <ellipse cx="24" cy="27.5" rx="13.5" ry="12.5" fill="#8b6b4f" />
        <!-- Cream heart facial disc -->
        <circle cx="18" cy="26.5" r="7" fill="#f6ecdc" />
        <circle cx="30" cy="26.5" r="7" fill="#f6ecdc" />
        <!-- Graduation mortarboard cap + gold tassel -->
        <polygon points="24,6.5 38,12 24,17 10,12" fill="#2c3442" />
        <rect x="17" y="14" width="14" height="3.2" fill="#2c3442" />
        <line x1="34.5" y1="13" x2="35.5" y2="21.5" stroke="#f2ca56" stroke-width="2" stroke-linecap="round" />
        <!-- Golden wire-rim spectacles & wise golden eyes -->
        <circle cx="18" cy="26.5" r="4.8" fill="#f5c644" stroke="#d49e26" stroke-width="1.8" />
        <circle cx="18" cy="26.5" r="2.4" fill="#1c1817" />
        <circle cx="17.1" cy="25.5" r="0.9" fill="#ffffff" />
        <circle cx="30" cy="26.5" r="4.8" fill="#f5c644" stroke="#d49e26" stroke-width="1.8" />
        <circle cx="30" cy="26.5" r="2.4" fill="#1c1817" />
        <circle cx="29.1" cy="25.5" r="0.9" fill="#ffffff" />
        <line x1="22.8" y1="26.5" x2="25.2" y2="26.5" stroke="#d49e26" stroke-width="1.8" />
        <!-- Cute hooked amber beak -->
        <polygon points="22,29.5 26,29.5 24,34" fill="#e89428" />
      </svg>`;

    case 'capybara':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#f7efe4" />
        <circle cx="13" cy="17" r="3.6" fill="#704f35" />
        <circle cx="35" cy="17" r="3.6" fill="#704f35" />
        <rect x="11" y="16" width="26" height="21" rx="10" fill="#9e7450" />
        <rect x="14" y="25" width="20" height="11" rx="5.5" fill="#7c573a" />
        <line x1="15.5" y1="22.5" x2="20.5" y2="22.5" stroke="#221915" stroke-width="2" stroke-linecap="round" />
        <line x1="27.5" y1="22.5" x2="32.5" y2="22.5" stroke="#221915" stroke-width="2" stroke-linecap="round" />
        <ellipse cx="14.5" cy="26.5" rx="2.4" ry="1.4" fill="#f49aa2" opacity="0.72" />
        <ellipse cx="33.5" cy="26.5" rx="2.4" ry="1.4" fill="#f49aa2" opacity="0.72" />
        <circle cx="24" cy="12" r="5" fill="#f58426" />
        <ellipse cx="27.5" cy="8.2" rx="3" ry="1.4" fill="#56a64b" transform="rotate(-24 27.5 8.2)" />
      </svg>`;

    case 'kangaroo':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fcf0e0" />
        <ellipse cx="14" cy="13" rx="4.2" ry="9.5" fill="#d69048" transform="rotate(-14 14 13)" />
        <ellipse cx="34" cy="13" rx="4.2" ry="9.5" fill="#d69048" transform="rotate(14 34 13)" />
        <ellipse cx="24" cy="26" rx="11.5" ry="11" fill="#d69048" />
        <ellipse cx="24" cy="31" rx="7.5" ry="5" fill="#fbeed6" />
        <circle cx="18.5" cy="24" r="2.2" fill="#1e1918" />
        <circle cx="17.9" cy="23.3" r="0.8" fill="#ffffff" />
        <circle cx="29.5" cy="24" r="2.2" fill="#1e1918" />
        <circle cx="28.9" cy="23.3" r="0.8" fill="#ffffff" />
        <ellipse cx="24" cy="29" rx="3" ry="2.2" fill="#2b201c" />
        <circle cx="13" cy="38" r="4.6" fill="#dc382c" />
        <circle cx="35" cy="38" r="4.6" fill="#dc382c" />
      </svg>`;

    case 'hedgehog':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#f5ede5" />
        <polygon points="8,24 12,10 20,14 24,6 28,14 36,10 40,24 36,36 12,36" fill="#634535" />
        <ellipse cx="24" cy="28" rx="11.5" ry="9.5" fill="#f8e9d2" />
        <circle cx="18.5" cy="25.5" r="2.2" fill="#1e1918" />
        <circle cx="17.9" cy="24.8" r="0.8" fill="#ffffff" />
        <circle cx="29.5" cy="25.5" r="2.2" fill="#1e1918" />
        <circle cx="28.9" cy="24.8" r="0.8" fill="#ffffff" />
        <ellipse cx="24" cy="30" rx="2.8" ry="2" fill="#231c1a" />
        <ellipse cx="15" cy="29.2" rx="2.3" ry="1.4" fill="#f49aa2" opacity="0.78" />
        <ellipse cx="33" cy="29.2" rx="2.3" ry="1.4" fill="#f49aa2" opacity="0.78" />
      </svg>`;

    case 'alpaca':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fbf3e8" />
        <path d="M10 38 C15 33, 33 33, 38 38 L40 44 L8 44 Z" fill="#d64f42" />
        <rect x="14" y="38.5" width="20" height="3" fill="#f0bd42" />
        <ellipse cx="15" cy="13" rx="3.4" ry="8" fill="#fdf7eb" transform="rotate(-12 15 13)" />
        <ellipse cx="33" cy="13" rx="3.4" ry="8" fill="#fdf7eb" transform="rotate(12 33 13)" />
        <ellipse cx="24" cy="25" rx="11" ry="10.5" fill="#fdf7eb" />
        <circle cx="20" cy="16" r="4.5" fill="#fdf7eb" />
        <circle cx="26" cy="15.5" r="4.8" fill="#fdf7eb" />
        <ellipse cx="24" cy="29.5" rx="6" ry="4.2" fill="#f2dcc8" />
        <circle cx="19" cy="24" r="2.1" fill="#1f1a19" />
        <circle cx="29" cy="24" r="2.1" fill="#1f1a19" />
        <path d="M21.5 30 Q24 32 26.5 30" fill="none" stroke="#805e4c" stroke-width="1.4" stroke-linecap="round" />
      </svg>`;

    case 'koala':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#edf2f6" />
        <circle cx="11" cy="22" r="7.5" fill="#969fa8" />
        <circle cx="11.5" cy="22.5" r="4.5" fill="#f8f9fb" />
        <circle cx="37" cy="22" r="7.5" fill="#969fa8" />
        <circle cx="36.5" cy="22.5" r="4.5" fill="#f8f9fb" />
        <ellipse cx="24" cy="26.5" rx="12" ry="11" fill="#969fa8" />
        <ellipse cx="24" cy="28" rx="3.4" ry="5" fill="#282c34" />
        <circle cx="17.8" cy="24.2" r="2.2" fill="#1c1817" />
        <circle cx="17.1" cy="23.4" r="0.8" fill="#ffffff" />
        <circle cx="30.2" cy="24.2" r="2.2" fill="#1c1817" />
        <circle cx="29.5" cy="23.4" r="0.8" fill="#ffffff" />
        <ellipse cx="14.5" cy="28.5" rx="2.3" ry="1.4" fill="#f49aa2" opacity="0.72" />
        <ellipse cx="33.5" cy="28.5" rx="2.3" ry="1.4" fill="#f49aa2" opacity="0.72" />
      </svg>`;

    case 'raccoon':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#eef1f0" />
        <polygon points="11,22 13,9 21,16" fill="#88847e" />
        <polygon points="37,22 35,9 27,16" fill="#88847e" />
        <path d="M13 38 L24 44 L35 38 Z" fill="#4a9b62" />
        <ellipse cx="24" cy="26.5" rx="13" ry="10.8" fill="#88847e" />
        <rect x="12" y="21.5" width="24" height="7" rx="3.5" fill="#32343a" />
        <ellipse cx="24" cy="31.5" rx="7" ry="5" fill="#f5f2eb" />
        <circle cx="18.2" cy="24.8" r="2.8" fill="#ffffff" />
        <circle cx="18.4" cy="24.8" r="1.7" fill="#1a1a1c" />
        <circle cx="29.8" cy="24.8" r="2.8" fill="#ffffff" />
        <circle cx="29.6" cy="24.8" r="1.7" fill="#1a1a1c" />
        <ellipse cx="24" cy="30.2" rx="2.8" ry="2" fill="#1f1c1b" />
      </svg>`;

    case 'flamingo':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fdeef2" />
        <path d="M19 42 C18 33, 18 24, 24 20 C30 24, 30 33, 29 42 Z" fill="#f58ca0" />
        <ellipse cx="24" cy="21" rx="9.5" ry="9" fill="#f58ca0" />
        <path d="M29 21 C35 21, 38 25, 36 31 C33 29, 32 26, 28 25 Z" fill="#fdc2ce" />
        <path d="M35 25 C37 27, 37 29.5, 36 31 C33.5 29.5, 33 27.5, 33 26 Z" fill="#24262e" />
        <circle cx="21.5" cy="20" r="2.2" fill="#1d1819" />
        <circle cx="20.9" cy="19.3" r="0.8" fill="#ffffff" />
        <ellipse cx="18.2" cy="23.5" rx="2.4" ry="1.4" fill="#ee6c86" opacity="0.72" />
      </svg>`;

    case 'polarbear':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#e6f4fc" />
        <circle cx="13" cy="15" r="5" fill="#f4f8fc" />
        <circle cx="35" cy="15" r="5" fill="#f4f8fc" />
        <path d="M11 37 C16 33, 32 33, 37 37 L39 44 L9 44 Z" fill="#52a8dc" />
        <ellipse cx="24" cy="25.5" rx="13" ry="11.5" fill="#f4f8fc" />
        <ellipse cx="24" cy="29.8" rx="6.5" ry="4.6" fill="#ffffff" />
        <ellipse cx="24" cy="28" rx="3.4" ry="2.4" fill="#232830" />
        <circle cx="18" cy="23.5" r="2.2" fill="#1c2026" />
        <circle cx="17.3" cy="22.8" r="0.8" fill="#ffffff" />
        <circle cx="30" cy="23.5" r="2.2" fill="#1c2026" />
        <circle cx="29.3" cy="22.8" r="0.8" fill="#ffffff" />
        <ellipse cx="14.5" cy="27.4" rx="2.4" ry="1.4" fill="#f49aa2" opacity="0.65" />
        <ellipse cx="33.5" cy="27.4" rx="2.4" ry="1.4" fill="#f49aa2" opacity="0.65" />
      </svg>`;

    case 'squirrel':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fdf1e4" />
        <polygon points="12,20 14,9 21,16" fill="#c46432" />
        <polygon points="36,20 34,9 27,16" fill="#c46432" />
        <ellipse cx="24" cy="26.5" rx="12" ry="11" fill="#c46432" />
        <circle cx="15" cy="30" r="6" fill="#fdf2dc" />
        <circle cx="33" cy="30" r="6" fill="#fdf2dc" />
        <ellipse cx="24" cy="31.5" rx="8.5" ry="6" fill="#fdf2dc" />
        <circle cx="18.2" cy="24.5" r="2.3" fill="#1e1817" />
        <circle cx="17.5" cy="23.8" r="0.85" fill="#ffffff" />
        <circle cx="29.8" cy="24.5" r="2.3" fill="#1e1817" />
        <circle cx="29.1" cy="23.8" r="0.85" fill="#ffffff" />
        <ellipse cx="24" cy="28.4" rx="2.2" ry="1.6" fill="#281d18" />
      </svg>`;

    case 'hippo':
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#f2edf8" />
        <circle cx="14" cy="15" r="4" fill="#9282a6" />
        <circle cx="34" cy="15" r="4" fill="#9282a6" />
        <ellipse cx="24" cy="24" rx="12" ry="10.5" fill="#9282a6" />
        <ellipse cx="24" cy="13.5" rx="8.5" ry="2.6" fill="#52a656" transform="rotate(-8 24 13.5)" />
        <rect x="11" y="25" width="26" height="13.5" rx="6.5" fill="#b69ebc" />
        <rect x="16" y="36.5" width="4" height="4.5" rx="1.2" fill="#fffdf8" />
        <rect x="28" y="36.5" width="4" height="4.5" rx="1.2" fill="#fffdf8" />
        <circle cx="18" cy="21.5" r="2.2" fill="#1e1a22" />
        <circle cx="17.4" cy="20.8" r="0.8" fill="#ffffff" />
        <circle cx="30" cy="21.5" r="2.2" fill="#1e1a22" />
        <circle cx="29.4" cy="20.8" r="0.8" fill="#ffffff" />
        <circle cx="19.5" cy="30" r="1.8" fill="#5e4e72" />
        <circle cx="28.5" cy="30" r="1.8" fill="#5e4e72" />
      </svg>`;

    default:
      // 🐂 BULL — Curved ivory horns, furrowed comic brows, brass nose ring, crimson matador cape!
      return `<svg viewBox="0 0 48 48" class="rc-avatar-svg" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#fbe9e6" />
        <!-- Crimson matador cape shoulders -->
        <path d="M9 38 C14 33, 34 33, 39 38 L41 44 L7 44 Z" fill="#c9322c" />
        <!-- Curved ivory bull horns -->
        <path d="M14 19 C7 18, 6 11, 10 8 C11 12, 13 14, 17 15 Z" fill="#f7eedc" />
        <path d="M34 19 C41 18, 42 11, 38 8 C37 12, 35 14, 31 15 Z" fill="#f7eedc" />
        <!-- Broad rich chestnut bull head -->
        <rect x="12" y="15" width="24" height="21" rx="9" fill="#6b3e2e" />
        <ellipse cx="24" cy="31.2" rx="10" ry="6.2" fill="#c4947a" />
        <!-- Fierce comic furrowed brows & sparkle eyes -->
        <circle cx="18" cy="23.5" r="2.3" fill="#1c1716" />
        <circle cx="17.3" cy="22.8" r="0.85" fill="#ffffff" />
        <circle cx="30" cy="23.5" r="2.3" fill="#1c1716" />
        <circle cx="29.3" cy="22.8" r="0.85" fill="#ffffff" />
        <path d="M14.5 19.5 L20.8 21.6 M33.5 19.5 L27.2 21.6" stroke="#361c14" stroke-width="2.2" stroke-linecap="round" />
        <!-- Nostrils & gleaming brass nose ring -->
        <circle cx="20.4" cy="30.2" r="1.5" fill="#3a2018" />
        <circle cx="27.6" cy="30.2" r="1.5" fill="#3a2018" />
        <circle cx="24" cy="35" r="4" fill="none" stroke="#f2ca56" stroke-width="2.2" />
      </svg>`;
  }
}

export const UI_ICONS = {
  flag: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17V4"/><path d="M4 4h11l-2.4 4L15 12H4"/></svg>`,
  replay: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a6 6 0 1 0 1.8-4.3L4 7.5"/><path d="M4 3.8v3.7h3.7"/></svg>`,
  home: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9.5 10 4l6.5 5.5"/><path d="M5.5 8.5V16h9V8.5"/></svg>`,
  soundOn: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h3.2L11 4.5v11L6.7 12H3.5z"/><path d="M14 7.2a4.2 4.2 0 0 1 0 5.6"/><path d="M16.4 5a7.2 7.2 0 0 1 0 10"/></svg>`,
  soundOff: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h3.2L11 4.5v11L6.7 12H3.5z"/><path d="M14 8l4 4m0-4-4 4"/></svg>`,
  camera: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="14" height="10" rx="2.4"/><path d="M7.5 6 8.8 4h2.4l1.3 2"/><circle cx="10" cy="11" r="2.6"/></svg>`,
  bolt: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2.8 4.8 11h5l-1 6.2L15.2 9h-5z"/></svg>`,
  trophy: `<svg viewBox="0 0 20 20" class="rc-ui-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8v4.5a4 4 0 0 1-8 0V4z"/><path d="M6 5.5H3.5a2 2 0 0 0 2 3.2"/><path d="M14 5.5h2.5a2 2 0 0 1-2 3.2"/><path d="M10 12.5V16m-3 0h6"/></svg>`,
  applePip: `<svg viewBox="0 0 16 16" class="rc-apple-svg" aria-hidden="true"><path d="M8 3.8 C6 2.5, 2.6 4.2, 2.8 8 C3 11.6, 5.4 14.2, 8 13.4 C10.6 14.2, 13 11.6, 13.2 8 C13.4 4.2, 10 2.5, 8 3.8 Z" class="rc-ap-body"/><path d="M8 3.6 Q8.4 1.8 9.6 1.2" fill="none" stroke="#6e4e35" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="10.6" cy="2.6" rx="2.1" ry="1.1" fill="#63a24c" transform="rotate(-25 10.6 2.6)"/><circle cx="5.6" cy="6.6" r="1.2" fill="#ffffff" opacity="0.48"/></svg>`,
};
