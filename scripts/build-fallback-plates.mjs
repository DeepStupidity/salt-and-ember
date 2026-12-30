#!/usr/bin/env node
/**
 * Builds fallback assets when Nano Banana quota is exhausted (§10):
 * 1. hero-fire-mobile.png (9:16) derived cleanly from hero-fire.png with warm charcoal top negative space
 * 2. plate-01.png .. plate-08.png (1:1, 1440x1440) restrained chiaroscuro editorial stoneware plating studies
 *    (strictly ZERO text inside images, pixel-aligned across all 8 stages, matching --char/--soot/--bone/--ember/--sage).
 */
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets-src', 'raw');

async function buildHeroMobile() {
  const heroSrc = path.join(RAW_DIR, 'hero-fire.png');
  const out = path.join(RAW_DIR, 'hero-fire-mobile.png');
  const w = 1080;
  const h = 1920;

  const meta = await sharp(heroSrc).metadata();
  const cropW = Math.round(meta.width * 0.62);
  const cropLeft = meta.width - cropW;
  const fireSlice = await sharp(heroSrc)
    .extract({ left: cropLeft, top: 0, width: cropW, height: meta.height })
    .resize(w, Math.round(h * 0.64), { fit: 'cover', position: 'centre' })
    .toBuffer();

  const veilSvg = Buffer.from(`
    <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#16120F" stop-opacity="1"/>
          <stop offset="34%" stop-color="#16120F" stop-opacity="0.98"/>
          <stop offset="52%" stop-color="#16120F" stop-opacity="0.45"/>
          <stop offset="70%" stop-color="#16120F" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#16120F" stop-opacity="0.38"/>
        </linearGradient>
        <radialGradient id="amberHalo" cx="0.65" cy="0.58" r="0.5">
          <stop offset="0%" stop-color="#D2602F" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#16120F" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#topFade)"/>
      <rect width="${w}" height="${h}" fill="url(#amberHalo)"/>
    </svg>
  `);

  await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 22, g: 18, b: 15, alpha: 1 } },
  })
    .composite([
      { input: fireSlice, top: h - Math.round(h * 0.64), left: 0 },
      { input: veilSvg, top: 0, left: 0 },
    ])
    .png()
    .toFile(out);

  console.log('Built hero-fire-mobile.png');
}

function plateSvg(stage) {
  const S = 1440;
  const scale = stage === 8 ? 0.87 : 1.0;
  const cx = S / 2;
  const cy = S / 2;

  const layers = [];

  // Stage 2+: Smoked-butter purée — soft matte crescent sweep in warm bone/butter tones
  if (stage >= 2) {
    layers.push(`
      <g>
        <path d="M 412 738 C 460 572, 725 538, 938 618 C 1038 656, 1052 758, 962 820 C 836 906, 560 914, 444 826 C 398 790, 396 764, 412 738 Z"
              fill="url(#pureeWash)" opacity="0.94" filter="url(#softShadow)"/>
        <path d="M 468 742 C 550 638, 760 618, 922 672"
              fill="none" stroke="#F8F1E3" stroke-opacity="0.22" stroke-width="26" stroke-linecap="round" filter="url(#blur14)"/>
        <path d="M 510 792 C 635 838, 804 820, 916 762"
              fill="none" stroke="#9B7E58" stroke-opacity="0.22" stroke-width="16" stroke-linecap="round" filter="url(#blur10)"/>
      </g>
    `);
  }

  // Stage 3+: Charred leeks — restrained tonal linear batons with ember-charred edges
  if (stage >= 3) {
    layers.push(`
      <g filter="url(#softShadow)">
        <g transform="translate(570 676) rotate(-13)">
          <rect x="-126" y="-22" width="252" height="44" rx="18" fill="url(#leekGrad)"/>
          <line x1="-102" y1="-11" x2="102" y2="-8" stroke="#140F0C" stroke-opacity="0.72" stroke-width="7" stroke-linecap="round"/>
          <line x1="-88" y1="7" x2="96" y2="9" stroke="#140F0C" stroke-opacity="0.62" stroke-width="5" stroke-linecap="round"/>
        </g>
        <g transform="translate(725 724) rotate(-10)">
          <rect x="-136" y="-23" width="272" height="46" rx="19" fill="url(#leekGrad)"/>
          <line x1="-108" y1="-12" x2="108" y2="-9" stroke="#140F0C" stroke-opacity="0.76" stroke-width="7.5" stroke-linecap="round"/>
          <line x1="-94" y1="8" x2="102" y2="10" stroke="#140F0C" stroke-opacity="0.6" stroke-width="5" stroke-linecap="round"/>
        </g>
        <g transform="translate(874 762) rotate(-14)">
          <rect x="-112" y="-20" width="224" height="40" rx="16" fill="url(#leekGrad)"/>
          <line x1="-86" y1="-10" x2="88" y2="-7" stroke="#140F0C" stroke-opacity="0.72" stroke-width="6.5" stroke-linecap="round"/>
          <line x1="-76" y1="7" x2="80" y2="8" stroke="#140F0C" stroke-opacity="0.58" stroke-width="4.5" stroke-linecap="round"/>
        </g>
      </g>
    `);
  }

  // Stage 4+: Ember-roasted hake fillet — sculptural moody bronze-gold seared silhouette
  if (stage >= 4) {
    layers.push(`
      <g filter="url(#deepShadow)" transform="translate(722 714) rotate(-8)">
        <path d="M -182 -18 C -170 -78, -60 -98, 76 -84 C 164 -76, 206 -24, 192 26 C 178 82, 86 100, -56 88 C -148 80, -194 34, -182 -18 Z"
              fill="url(#fishUnder)"/>
        <path d="M -170 -16 C -158 -68, -56 -86, 70 -74 C 150 -66, 188 -20, 176 22 C 164 70, 78 86, -52 76 C -138 70, -180 28, -170 -16 Z"
              fill="url(#fishTop)"/>
        <!-- Subtle architectural sear marks -->
        <path d="M -112 -46 Q -94 6 -104 54" fill="none" stroke="#1E120A" stroke-opacity="0.55" stroke-width="6" stroke-linecap="round" filter="url(#blur2)"/>
        <path d="M -38 -64 Q -20 4 -32 68" fill="none" stroke="#1E120A" stroke-opacity="0.58" stroke-width="6.5" stroke-linecap="round" filter="url(#blur2)"/>
        <path d="M 38 -66 Q 52 4 42 66" fill="none" stroke="#1E120A" stroke-opacity="0.52" stroke-width="6" stroke-linecap="round" filter="url(#blur2)"/>
        <path d="M 108 -50 Q 120 4 110 52" fill="none" stroke="#1E120A" stroke-opacity="0.46" stroke-width="5" stroke-linecap="round" filter="url(#blur2)"/>
        <!-- Warm firelight catch on crisp skin -->
        <ellipse cx="-38" cy="-22" rx="94" ry="30" fill="#F5C989" opacity="0.22" filter="url(#blur14)"/>
      </g>
    `);
  }

  // Stage 5+: Pickled shallot rings & dark sage capers
  if (stage >= 5) {
    layers.push(`
      <g>
        <g fill="none" stroke-linecap="round" opacity="0.82">
          <ellipse cx="596" cy="642" rx="34" ry="22" transform="rotate(-22 596 642)" stroke="#B85C4B" stroke-width="5.5"/>
          <ellipse cx="596" cy="642" rx="22" ry="13" transform="rotate(-22 596 642)" stroke="#DF9684" stroke-width="2.2" opacity="0.65"/>
          <ellipse cx="838" cy="662" rx="28" ry="19" transform="rotate(16 838 662)" stroke="#AC5243" stroke-width="5"/>
          <ellipse cx="764" cy="790" rx="30" ry="18" transform="rotate(-11 764 790)" stroke="#B75B4A" stroke-width="5"/>
          <ellipse cx="642" cy="766" rx="24" ry="16" transform="rotate(24 642 766)" stroke="#B35848" stroke-width="4.5"/>
        </g>
        <g fill="#465236">
          <circle cx="534" cy="744" r="8"/>
          <circle cx="556" cy="772" r="6.5"/>
          <circle cx="670" cy="616" r="7.5"/>
          <circle cx="888" cy="712" r="8"/>
          <circle cx="858" cy="744" r="6.5"/>
          <circle cx="712" cy="824" r="7.5"/>
          <circle cx="790" cy="624" r="6.5"/>
          <circle cx="614" cy="802" r="7"/>
        </g>
      </g>
    `);
  }

  // Stage 6+: Herb oil drops & subtle sage garden herb leaves
  if (stage >= 6) {
    layers.push(`
      <g>
        <g fill="url(#oilGrad)" opacity="0.9">
          <circle cx="484" cy="706" r="14"/>
          <circle cx="514" cy="676" r="8"/>
          <circle cx="508" cy="756" r="10"/>
          <circle cx="604" cy="834" r="13"/>
          <circle cx="640" cy="846" r="7.5"/>
          <circle cx="748" cy="850" r="11"/>
          <circle cx="924" cy="764" r="14"/>
          <circle cx="952" cy="734" r="8"/>
          <circle cx="910" cy="660" r="10"/>
          <circle cx="790" cy="596" r="12"/>
          <circle cx="648" cy="594" r="9"/>
        </g>
        <g fill="#C6DC9C" opacity="0.45">
          <circle cx="480" cy="702" r="2.8"/>
          <circle cx="600" cy="830" r="2.8"/>
          <circle cx="920" cy="760" r="2.8"/>
          <circle cx="787" cy="592" r="2.4"/>
        </g>
        <g opacity="0.88" filter="url(#softShadow)">
          <path d="M 656 690 C 674 668, 702 668, 714 684 C 696 696, 672 698, 656 690 Z" fill="#5B7042"/>
          <path d="M 738 698 C 754 674, 784 672, 798 688 C 780 702, 754 704, 738 698 Z" fill="#69804D"/>
          <path d="M 692 742 C 708 724, 736 722, 750 736 C 732 748, 708 750, 692 742 Z" fill="#4C6136"/>
          <path d="M 608 718 C 622 702, 646 702, 656 714 C 642 726, 620 728, 608 718 Z" fill="#627848"/>
          <path d="M 796 732 C 810 714, 834 714, 846 726 C 830 738, 808 740, 796 732 Z" fill="#53693D"/>
        </g>
      </g>
    `);
  }

  // Stage 7 & 8: Flaky Maldon sea salt resting on the fish
  if (stage >= 7) {
    layers.push(`
      <g fill="#F8F3EA">
        <polygon points="642,704 650,700 652,708 644,710" opacity="0.94"/>
        <polygon points="688,686 696,683 699,691 691,693" opacity="0.92"/>
        <polygon points="732,718 741,715 743,723 735,725" opacity="0.95"/>
        <polygon points="776,698 784,695 786,703 778,705" opacity="0.9"/>
        <polygon points="710,736 718,733 720,740 712,742" opacity="0.9"/>
        <polygon points="668,726 675,723 677,729 670,731" opacity="0.88"/>
        <polygon points="810,712 817,709 819,716 812,718" opacity="0.88"/>
        <polygon points="752,676 759,673 761,680 754,682" opacity="0.86"/>
      </g>
    `);
  }

  // Stage 7 ONLY: Luminous cascade of flaky sea salt crystals falling through warm side light (no cartoonish hand)
  if (stage === 7) {
    layers.push(`
      <g>
        <ellipse cx="770" cy="610" rx="180" ry="210" fill="url(#saltGlow)" opacity="0.6"/>
        <g fill="#FAF5EC" filter="url(#saltMotion)">
          <rect x="854" y="428" width="5" height="16" rx="2" transform="rotate(18 854 428)" opacity="0.55"/>
          <rect x="826" y="476" width="6" height="18" rx="2" transform="rotate(16 826 476)" opacity="0.72"/>
          <rect x="868" y="492" width="4" height="14" rx="2" transform="rotate(20 868 492)" opacity="0.62"/>
          <rect x="796" y="524" width="6" height="17" rx="2" transform="rotate(15 796 524)" opacity="0.82"/>
          <rect x="836" y="544" width="5" height="15" rx="2" transform="rotate(18 836 544)" opacity="0.78"/>
          <rect x="768" y="568" width="6" height="16" rx="2" transform="rotate(14 768 568)" opacity="0.88"/>
          <rect x="812" y="590" width="5" height="14" rx="2" transform="rotate(16 812 590)" opacity="0.84"/>
          <rect x="742" y="612" width="6" height="14" rx="2" transform="rotate(12 742 612)" opacity="0.9"/>
          <rect x="782" y="632" width="5" height="13" rx="2" transform="rotate(14 782 632)" opacity="0.88"/>
          <rect x="716" y="646" width="5" height="12" rx="2" transform="rotate(10 716 646)" opacity="0.9"/>
          <rect x="756" y="666" width="5" height="11" rx="2" transform="rotate(12 756 666)" opacity="0.92"/>
          <rect x="692" y="672" width="4" height="10" rx="2" transform="rotate(10 692 672)" opacity="0.86"/>
        </g>
      </g>
    `);
  }

  // Stage 8 ONLY: Subtle crystal wine glass rim (upper-right) & woven dark bone linen (lower-left)
  const stage8Props = stage === 8 ? `
    <g filter="url(#deepShadow)">
      <path d="M -30 1110 L 285 1048 C 304 1045, 322 1058, 326 1078 L 404 1475 L -30 1475 Z" fill="url(#linenGrad)"/>
      <path d="M 10 1118 L 280 1064" stroke="#E5DCCB" stroke-opacity="0.22" stroke-width="2"/>
      <path d="M 48 1192 L 320 1138" stroke="#16120F" stroke-opacity="0.18" stroke-width="5" filter="url(#blur6)"/>
    </g>
    <g filter="url(#softShadow)">
      <circle cx="1295" cy="215" r="164" fill="url(#wineGlassFill)"/>
      <circle cx="1295" cy="215" r="164" fill="none" stroke="#F5E5C8" stroke-opacity="0.46" stroke-width="2.5"/>
      <circle cx="1295" cy="215" r="114" fill="url(#wineLiquid)" opacity="0.58"/>
      <path d="M 1158 134 A 164 164 0 0 1 1285 51" fill="none" stroke="#FFF4DF" stroke-opacity="0.65" stroke-width="3" stroke-linecap="round"/>
    </g>
  ` : '';

  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="tableBase" x1="0" y1="0.2" x2="1" y2="0.85">
        <stop offset="0%" stop-color="#241D17"/>
        <stop offset="50%" stop-color="#181410"/>
        <stop offset="100%" stop-color="#100D0A"/>
      </linearGradient>
      <radialGradient id="sideLight" cx="0.12" cy="0.36" r="0.84">
        <stop offset="0%" stop-color="#D2602F" stop-opacity="0.14"/>
        <stop offset="40%" stop-color="#F0A35E" stop-opacity="0.05"/>
        <stop offset="100%" stop-color="#16120F" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="plateRim" cx="0.34" cy="0.36" r="0.72">
        <stop offset="0%" stop-color="#312C28"/>
        <stop offset="55%" stop-color="#1E1A18"/>
        <stop offset="90%" stop-color="#14110F"/>
        <stop offset="100%" stop-color="#0D0B0A"/>
      </radialGradient>
      <radialGradient id="plateWell" cx="0.36" cy="0.38" r="0.68">
        <stop offset="0%" stop-color="#25211E"/>
        <stop offset="68%" stop-color="#191614"/>
        <stop offset="100%" stop-color="#110F0D"/>
      </radialGradient>
      <linearGradient id="pureeWash" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#EAE0CD"/>
        <stop offset="55%" stop-color="#D5BF9B"/>
        <stop offset="100%" stop-color="#A88A60"/>
      </linearGradient>
      <linearGradient id="leekGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6F7A4D"/>
        <stop offset="48%" stop-color="#A4AD7C"/>
        <stop offset="84%" stop-color="#474F32"/>
        <stop offset="100%" stop-color="#201D16"/>
      </linearGradient>
      <linearGradient id="fishUnder" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#EAE2D5"/>
        <stop offset="70%" stop-color="#C9BEB0"/>
        <stop offset="100%" stop-color="#8B7E70"/>
      </linearGradient>
      <linearGradient id="fishTop" x1="0.1" y1="0.1" x2="0.92" y2="0.94">
        <stop offset="0%" stop-color="#C88E4A"/>
        <stop offset="42%" stop-color="#9A5B28"/>
        <stop offset="78%" stop-color="#5E3214"/>
        <stop offset="100%" stop-color="#2E180A"/>
      </linearGradient>
      <radialGradient id="oilGrad" cx="0.35" cy="0.32" r="0.65">
        <stop offset="0%" stop-color="#7E954F"/>
        <stop offset="65%" stop-color="#465C2A"/>
        <stop offset="100%" stop-color="#273617"/>
      </radialGradient>
      <radialGradient id="saltGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stop-color="#F2EBE0" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#F2EBE0" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="linenGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#B8AEA0"/>
        <stop offset="60%" stop-color="#93887A"/>
        <stop offset="100%" stop-color="#665D51"/>
      </linearGradient>
      <radialGradient id="wineGlassFill" cx="0.3" cy="0.3" r="0.75">
        <stop offset="0%" stop-color="#F5E5C8" stop-opacity="0.14"/>
        <stop offset="70%" stop-color="#1A1511" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#0E0B09" stop-opacity="0.75"/>
      </radialGradient>
      <radialGradient id="wineLiquid" cx="0.35" cy="0.35" r="0.65">
        <stop offset="0%" stop-color="#E5BE74" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#8A5E26" stop-opacity="0.28"/>
      </radialGradient>
      <filter id="plateShadow" x="-15%" y="-15%" width="140%" height="140%">
        <feDropShadow dx="32" dy="26" stdDeviation="34" flood-color="#050403" flood-opacity="0.9"/>
      </filter>
      <filter id="deepShadow" x="-15%" y="-15%" width="140%" height="140%">
        <feDropShadow dx="12" dy="14" stdDeviation="16" flood-color="#070504" flood-opacity="0.72"/>
      </filter>
      <filter id="softShadow" x="-15%" y="-15%" width="140%" height="140%">
        <feDropShadow dx="6" dy="8" stdDeviation="9" flood-color="#070504" flood-opacity="0.54"/>
      </filter>
      <filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
      <filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="blur10"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="blur14"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="saltMotion"><feGaussianBlur stdDeviation="1.1 3.2"/></filter>
      <filter id="filmGrain">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="17"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
    </defs>

    <rect width="${S}" height="${S}" fill="url(#tableBase)"/>
    <g stroke="#0C0907" stroke-opacity="0.5">
      <line x1="0" y1="295" x2="${S}" y2="298" stroke-width="3.5"/>
      <line x1="0" y1="680" x2="${S}" y2="677" stroke-width="3"/>
      <line x1="0" y1="1068" x2="${S}" y2="1072" stroke-width="3.5"/>
    </g>
    <rect width="${S}" height="${S}" fill="url(#sideLight)"/>

    <g transform="translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})">
      <g fill="#EFE8DC" opacity="0.7">
        <polygon points="1084,1138 1093,1134 1095,1143 1086,1145"/>
        <polygon points="1132,1096 1139,1093 1141,1100 1134,1102"/>
        <polygon points="1164,1162 1170,1158 1173,1165 1166,1168"/>
        <polygon points="1042,1186 1048,1183 1050,1189 1044,1191"/>
        <polygon points="1194,1124 1200,1121 1201,1127 1196,1129"/>
        <polygon points="1110,1176 1115,1173 1117,1178 1111,1180"/>
      </g>

      <g filter="url(#plateShadow)">
        <circle cx="${cx}" cy="${cy}" r="490" fill="url(#plateRim)"/>
      </g>
      <path d="M 332 420 A 490 490 0 0 0 385 1075" fill="none" stroke="#E8C9A6" stroke-opacity="0.16" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="418" fill="url(#plateWell)"/>
      <circle cx="${cx}" cy="${cy}" r="418" fill="none" stroke="#0C0A09" stroke-opacity="0.65" stroke-width="4"/>
      <circle cx="${cx}" cy="${cy}" r="414" fill="none" stroke="#F2EBE0" stroke-opacity="0.06" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="336" fill="none" stroke="#F2EBE0" stroke-opacity="0.025" stroke-width="1.5"/>

      ${layers.join('\n')}
    </g>

    ${stage8Props}

    <rect width="${S}" height="${S}" filter="url(#filmGrain)" opacity="0.06"/>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="65%" stop-color="#0A0806" stop-opacity="0"/>
      <stop offset="100%" stop-color="#0A0806" stop-opacity="0.48"/>
    </radialGradient>
    <rect width="${S}" height="${S}" fill="url(#vig)"/>
  </svg>`;
}

async function buildPlates() {
  for (let i = 1; i <= 8; i++) {
    const svg = Buffer.from(plateSvg(i));
    const out = path.join(RAW_DIR, `plate-0${i}.png`);
    await sharp(svg).png().toFile(out);
    console.log(`Built plate-0${i}.png`);
  }
}

await buildHeroMobile();
await buildPlates();
