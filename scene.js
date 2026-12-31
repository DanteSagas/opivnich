'use strict';

window.LoveScene = (() => {
  const TAU = Math.PI * 2;
  const TIMELINE_END = 44;
  const GIFT_X = 100;
  const GIFT_Y = 145;
  const phrases = window.STORY_CONTENT.phrases.map(phrase => phrase.trim()).filter(Boolean);
  const fragments = phrases.flatMap(phrase => phrase.split(/\s+/u));
  const threads = fragments.map(word => Array.from(word.normalize('NFC')).filter(char => /\p{L}/u.test(char)));
  const marks = ['.', '·', '+', ':', '*', '×', 'i', 'o', 'v', 'e', 'æ', 'я', 'ж'];
  const ink = {
    crimson: ['#681f37', '#9d294b', '#c53d63', '#e75477', '#fa7896', '#ffc0ba'],
    blush: ['#6c2b43', '#a3405b', '#d75777', '#f37c96', '#ffabb2', '#ffd3ba'],
    leaf: ['#214b3b', '#32674d', '#48845e', '#6daa78', '#94c891', '#c4d2a3'],
    pine: ['#1e4537', '#2d6650', '#3b8666', '#62ad87', '#87c8a4', '#bbe3bc'],
    emerald: ['#1c503b', '#286a4d', '#39845d', '#53a674', '#7ec28d', '#afe0a7'],
    gold: ['#715041', '#a36e4d', '#ce925b', '#e6ae72', '#f8ca90', '#ffe4b2'],
    fur: ['#784135', '#aa624b', '#c78360', '#e4a77a', '#f6c397', '#ffe0b6'],
    dark: ['#1c0c14', '#281119', '#3a1821', '#552935', '#75424a', '#9b6063'],
    paper: ['#53323d', '#7f4e53', '#ad6e6c', '#d49787', '#f0bba4', '#ffe0bd']
  };

  let seed = 198732;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const pick = array => array[Math.floor(random() * array.length)];
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const ease = value => value * value * (3 - 2 * value);
  const beat = (t, from, to) => ease(clamp((t - from) / (to - from)));
  const between = (from, to) => mix(from, to, random());
  const ellipse = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry);
  const worldLetter = { x: 55, y: -102 };

  function label(mode = 'mixed') {
    const roll = random();
    if (mode === 'thread') {
      if (roll > .93) return pick(marks);
      const letters = pick(threads);
      const offset = Math.floor(random() * letters.length);
      return letters.slice(offset, offset + (roll < .56 ? 1 : 2)).join('') || pick(marks);
    }
    if (mode === 'phrase' || roll > .92) return pick(phrases);
    if (mode === 'marks' || roll < .33) return pick(marks);
    return pick(fragments);
  }

  function shade(palette, value) {
    return palette[Math.min(palette.length - 1, Math.floor(clamp(value) * palette.length))];
  }

  function point(x, y, color, size, angle = 0, mode) {
    return {
      x, y, color, size, angle, text: label(mode),
      phase: between(0, TAU), opacity: between(.69, 1)
    };
  }

  function makeRose() {
    const points = [];
    // The points in each petal follow its curled lip and the darker interior.
    const rings = [
      { radius: 187, petals: 8, count: 296, twist: .04 },
      { radius: 151, petals: 7, count: 247, twist: .48 },
      { radius: 112, petals: 6, count: 197, twist: -.08 },
      { radius: 81, petals: 5, count: 153, twist: .44 },
      { radius: 54, petals: 4, count: 105, twist: -.13 },
      { radius: 32, petals: 3, count: 71, twist: .53 }
    ];

    for (const [layer, ring] of rings.entries()) {
      const petalSpan = TAU / ring.petals;
      const palette = layer === 1 || layer === 3 || layer > 3 ? ink.blush : ink.crimson;
      for (let petal = 0; petal < ring.petals; petal++) {
        const axis = petal * petalSpan + ring.twist + between(-.09, .09);
        const length = ring.radius * between(.91, 1.09);
        const curve = between(.16, .43);
        const width = between(.96, 1.22);
        const count = Math.round(ring.count / ring.petals);

        for (let index = 0; index < count; index++) {
          const u = index < count * .31 ? between(.87, 1) : Math.sqrt(random());
          const v = between(-1, 1);
          const spread = .66 * width * Math.sin(Math.PI * (.20 + .61 * u));
          const angle = axis + petalSpan * (v * spread + (u - .55) * curve);
          const frill = .047 * Math.sin(v * 5 + axis * 2) + .043 * v;
          const edge = length * (1 - .24 * Math.pow(Math.abs(v), 1.7) + frill);
          const radius = mix(length * (.36 + .10 * Math.abs(v)), edge, u);
          const leftLight = .11 * Math.cos(angle + 1.9);
          const lip = Math.pow(u, 5) * .55 + .17 * Math.exp(-Math.pow((u - .83) * 11, 2));
          const interior = .12 + .22 * u - .14 * Math.max(0, v);
          const light = interior + lip + leftLight + layer * .026 + between(-.12, .13);
          const color = light > .92 && layer > 2 && random() < .15 ? pick(ink.gold.slice(3)) : shade(palette, light);
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius * .87 - 53;
          const tangent = Math.atan2(Math.cos(angle) * .7, -Math.sin(angle));
          const readable = Math.atan(Math.tan(tangent));
          const glyph = point(x, y, color, between(4.5, 7.7) + u * .55,
            readable * between(.28, .63) + between(-.12, .12));
          glyph.bloom = mix(5.4, 2.2, layer / 5) + between(-.56, .57) + u * .9;
          glyph.depth = layer;
          points.push(glyph);
        }
      }
    }

    for (let index = 0; index < 38; index++) {
      const angle = index * .42;
      const radius = 4 + index * .52;
      const glyph = point(Math.cos(angle) * radius, -53 + Math.sin(angle) * radius * .8,
        pick(index % 4 === 0 ? ink.gold.slice(3) : ink.blush.slice(2)), between(4.2, 6.7), Math.sin(angle) * .35);
      glyph.depth = 6;
      glyph.bloom = between(1.7, 3.8);
      points.push(glyph);
    }

    for (let index = 0; index < 64; index++) {
      const t = index / 63;
      const x = -17 + 27 * t + 15 * Math.sin(t * TAU * .54) + between(-4.2, 4.2);
      const glyph = point(x, mix(39, 208, t), shade(ink.leaf, between(.19, .74)), between(4.8, 7.1), 1.30);
      glyph.depth = -2;
      glyph.bloom = mix(5.4, 7.2, t);
      points.push(glyph);
    }

    for (const leaf of [
      { x: 2, y: 145, width: -88, height: -30 },
      { x: 18, y: 176, width: 83, height: -56 },
      { x: 19, y: 193, width: -50, height: -4 }
    ]) {
      for (let index = 0; index < 55; index++) {
        const t = random();
        const v = between(-1, 1);
        const y = leaf.y + leaf.height * t + v * Math.sin(Math.PI * t) * 16;
        const x = leaf.x + leaf.width * t;
        const color = shade(ink.leaf, between(.08, .53) + .27 * (1 - Math.abs(v)));
        const glyph = point(x, y, color, between(4.2, 6.4), Math.atan(leaf.height / leaf.width) + v * .47);
        glyph.depth = -1;
        glyph.bloom = between(5.8, 8.0);
        points.push(glyph);
      }
    }

    return points;
  }

  function makeTree(total) {
    const points = [];
    const tiers = [
      { top: -225, bottom: -101, width: 53, count: .085 },
      { top: -176, bottom: -36, width: 83, count: .135 },
      { top: -112, bottom: 30, width: 119, count: .192 },
      { top: -54, bottom: 96, width: 153, count: .225 },
      { top: 4, bottom: 163, width: 186, count: .28 }
    ];

    for (const [index, tier] of tiers.entries()) {
      const count = Math.floor(total * tier.count);
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const u = Math.pow(random(), .73);
        const thickness = Math.sin(Math.PI * u) * 35 + (1 - u) * 21;
        const branch = Math.floor(between(0, index > 1 ? 7 : 5));
        const v = random();
        const fray = Math.sin(u * 23 + branch * .81 + index) * (4 + 8 * u);
        const width = tier.width * (.70 + branch * .065);
        const x = -21 + side * (u * width + between(-5, 5));
        const y = mix(tier.top + branch * 9, tier.bottom + fray, Math.pow(u, .74))
          + (v - .32) * thickness;
        const light = .12 + .46 * v + .20 * u + .10 * (side < 0) + between(-.17, .15);
        const accent = random();
        const palette = accent > .976 ? ink.gold : accent < .017 ? ink.crimson : ink.pine;
        const color = shade(palette, palette === ink.pine ? light : between(.58, .98));
        points.push(point(x, y, color, between(4.5, 7.3), side * between(.15, .55)));
      }
    }

    for (let index = 0; index < 45; index++) {
      const angle = Math.floor(index / 9) * TAU / 5 - Math.PI / 2;
      const radius = (index % 9) * 2.75;
      const color = pick(ink.gold.slice(2));
      points.push(point(-21 + Math.cos(angle) * radius + between(-1.6, 1.6),
        -247 + Math.sin(angle) * radius + between(-1.6, 1.6), color, between(4.7, 7), angle, 'marks'));
    }

    for (let index = points.length; index < total; index++) {
      const t = random();
      points.push(point(-20 + between(-16, 16) * (.8 + .2 * t), mix(110, 178, t),
        shade(ink.gold, between(.06, .48)), between(4.1, 6.6), between(-.28, .28)));
    }

    return points;
  }

  function byAngle(points, x, y) {
    return points.slice().sort((a, b) => Math.atan2(a.y - y, a.x - x) - Math.atan2(b.y - y, b.x - x));
  }

  const rose = makeRose();
  const tree = byAngle(makeTree(rose.length), -21, -48);
  const orderedRose = byAngle(rose, 0, -53);
  const ramps = new Map();
  const formation = orderedRose.map((bloom, index) => {
    const fir = tree[index];
    const radius = Math.hypot(bloom.x, bloom.y + 53);
    const bearing = Math.atan2(bloom.y + 53, bloom.x);
    const drift = { x: between(-302, 302), y: between(-280, 256) };
    const intermediate = shade(ink.gold, between(.34, .81));
    const boxDistance = ellipse(fir.x, fir.y, GIFT_X + 10, GIFT_Y + 4, 95, 72);
    const bearDistance = ellipse(fir.x, fir.y, GIFT_X - 13, GIFT_Y - 104, 49, 64);
    return {
      bloom, fir, radius, bearing, drift, delay: between(0, 2.7),
      float: between(8, 28), twist: between(.42, 1.65),
      boxOverlap: (1 - beat(boxDistance, .77, 1.25)) * .96,
      bearOverlap: (1 - beat(bearDistance, .79, 1.24)) * .98,
      toGold: colorRamp(bloom.color, intermediate), toPine: colorRamp(intermediate, fir.color)
    };
  }).sort((a, b) => a.bloom.depth - b.bloom.depth);

  function colorRamp(from, to) {
    const key = from + to;
    if (ramps.has(key)) return ramps.get(key);
    const a = Number.parseInt(from.slice(1), 16);
    const b = Number.parseInt(to.slice(1), 16);
    const colors = Array.from({ length: 11 }, (_, index) => {
      const step = index / 10;
      const channels = [16, 8, 0].map(shift => Math.round(mix((a >> shift) & 255, (b >> shift) & 255, step)));
      return `rgb(${channels.join(',')})`;
    });
    ramps.set(key, colors);
    return colors;
  }

  const ambient = Array.from({ length: 83 }, (_, index) => ({
    x: random(), y: random(), phase: between(0, TAU), size: between(4.5, 8.6),
    text: label(index % 15 === 0 ? 'phrase' : index % 4 === 0 ? 'mixed' : 'marks'),
    color: pick([ink.blush[2], ink.blush[3], ink.gold[2], ink.paper[3]]), opacity: between(.16, .51)
  }));

  const falling = Array.from({ length: 4 }, (_, index) => ({
    start: 6.85 + index * 1.11, x: [-110, 137, -81, 93][index], y: [-66, -41, 5, 26][index],
    wind: [-64, 56, -44, 71][index],
    pieces: Array.from({ length: 28 }, () => {
      const x = between(-1, 1);
      const y = between(-1, 1) * Math.sqrt(1 - x * x);
      return point(x * 18, y * 10 + 3 * x * x, shade(ink.blush, between(.38, .90)), between(4.2, 6.4));
    })
  }));

  // Plane coordinates are used only to distribute glyphs.
  function plane(count, vertices, palette, light, size, ribbon) {
    const [a, b, c, d] = vertices;
    const columns = Math.max(2, Math.round(Math.sqrt(count * 1.65)));
    const rows = Math.ceil(count / columns);
    return Array.from({ length: count }, (_, index) => {
      const u = (index % columns + between(.15, .85)) / columns;
      const v = (Math.floor(index / columns) + between(.15, .85)) / rows;
      const x = mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v);
      const y = mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v);
      const band = ribbon && ribbon(u, v);
      const colors = band ? ink.gold : palette;
      const brightness = band ? between(.43, .93) : light + .19 * (1 - v) + between(-.19, .15);
      return point(x, y, shade(colors, brightness), between(size * .77, size * 1.11),
        Math.atan2(b[1] - a[1], b[0] - a[0]) * .84, 'thread');
    });
  }

  function seam(count, from, to, light) {
    const [x0, y0] = from;
    const [x1, y1] = to;
    return Array.from({ length: count }, (_, index) => {
      const t = (index + between(.12, .88)) / count;
      return point(mix(x0, x1, t) + between(-1.3, 1.3), mix(y0, y1, t) + between(-1.3, 1.3),
        shade(ink.emerald, light + between(-.17, .15)), between(4.0, 6.15),
        Math.atan2(y1 - y0, x1 - x0), 'thread');
    });
  }

  const box = {
    interior: plane(108, [[-69, -25], [48, -7], [95, -44], [-24, -61]], ink.emerald, .17, 5),
    front: plane(270, [[-69, -25], [48, -7], [48, 62], [-69, 44]], ink.emerald, .56, 6.55,
      u => Math.abs(u - .48) < .083),
    side: plane(144, [[48, -7], [95, -44], [95, 25], [48, 62]], ink.emerald, .26, 6.1,
      u => Math.abs(u - .55) < .10),
    seams: [
      ...seam(24, [-69, -25], [48, -7], .88),
      ...seam(18, [48, -7], [95, -44], .76),
      ...seam(24, [-69, 44], [48, 62], .60),
      ...seam(15, [48, -7], [48, 62], .64),
      ...seam(15, [48, 62], [95, 25], .58)
    ],
    lid: [
      ...plane(176, [[-74, -33], [50, -13], [101, -54], [-25, -73]], ink.pine, .68, 6,
        (u, v) => Math.abs(u - .48) < .075 || Math.abs(v - .55) < .11),
      ...plane(49, [[-74, -33], [50, -13], [50, -1], [-74, -20]], ink.emerald, .72, 5.85,
        u => Math.abs(u - .48) < .084),
      ...plane(34, [[50, -13], [101, -54], [101, -42], [50, -1]], ink.emerald, .46, 5.75,
        u => Math.abs(u - .54) < .11)
    ],
    bow: []
  };

  for (const side of [-1, 1]) {
    for (let index = 0; index < 90; index++) {
      const u = random();
      const spread = between(-1, 1);
      const angle = TAU * u;
      const radius = 1 - .28 * Math.abs(spread);
      const x = side * (1 - Math.cos(angle)) * 27 * radius;
      const y = (Math.sin(angle) * 13 + Math.min(24, Math.abs(x) * .56)) * -1;
      const glyph = point(x, y + spread * 4.6 - 52, shade(side > 0 ? ink.blush : ink.crimson,
        .52 + .31 * Math.sin(angle) + between(.01, .18)), between(4.5, 6.8), between(-.42, .42), 'thread');
      box.bow.push({ glyph, side, u, spread });
    }

    for (let index = 0; index < 39; index++) {
      const u = index / 38;
      const x = side * (8 + u * 43) + between(-4, 4);
      const y = -50 + u * (side > 0 ? 21 : 18) + Math.sin(u * 4) * 6 + between(-4, 4);
      box.bow.push({
        glyph: point(x, y, shade(ink.crimson, between(.40, .88)), between(4.5, 6.4), side * .25, 'thread'),
        side, u: u * .76 + .24, spread: between(-1, 1)
      });
    }
  }

  for (let index = 0; index < 30; index++) {
    const a = between(0, TAU);
    const r = Math.sqrt(random());
    box.bow.push({
      glyph: point(Math.cos(a) * r * 9, -53 + Math.sin(a) * r * 7, pick(ink.blush.slice(3)), between(4.3, 5.9)),
      side: a < Math.PI ? 1 : -1, u: .18 * r, spread: between(-1, 1)
    });
  }

  function heart(x, y) {
    const a = x / 25;
    const b = (-y - 29) / 26;
    return (a * a + b * b - 1) ** 3 - a * a * b ** 3 <= 0;
  }

  function makeBear() {
    const points = [];
    for (let row = 0; row <= 42; row++) {
      for (let column = 0; column <= 34; column++) {
        const x = (column - 17) * 3.22 + between(-.9, .9);
        const y = row * 3.17 - 112 + between(-.9, .9);
        const ear = Math.min(ellipse(x, y, -28, -92, 14, 15), ellipse(x, y, 28, -92, 14, 15));
        const head = ellipse(x, y, 0, -71, 36, 31);
        const body = ellipse(x, y, 0, -19, 34, 41);
        const arm = Math.min(ellipse(x, y, -34, -26, 13, 23), ellipse(x, y, 34, -26, 13, 23));
        const paw = Math.min(ellipse(x, y, -27, 8, 18, 14), ellipse(x, y, 27, 8, 18, 14));
        const pad = Math.min(ellipse(x, y, -29, 10, 10, 7), ellipse(x, y, 29, 10, 10, 7));
        const hold = Math.min(ellipse(x, y, -24, -23, 8, 9), ellipse(x, y, 24, -23, 8, 9));
        const muzzle = ellipse(x, y, 0, -59, 16, 11);
        const eyes = Math.min(ellipse(x, y, -12, -75, 4.35, 4.4), ellipse(x, y, 12, -75, 4.35, 4.4));
        const nose = ellipse(x, y, 0, -63, 5.8, 3.8);
        const smile = Math.abs(y - (-55 + .035 * x * x)) < 1.65 && Math.abs(x) < 8;
        const edge = Math.min(ear, head, body, arm, paw);
        if (edge > 1) continue;

        let color = shade(ink.fur, .66 - .29 * edge - .0021 * x + between(-.14, .25));
        let size = between(3.55, 5.6);
        let mode = 'thread';
        if (head < 1) {
          color = shade(ink.fur, .90 - head * .38 - .003 * x + between(-.13, .14));
          if (muzzle < 1) color = shade(ink.fur, between(.78, 1));
          if (eyes < 1 || nose < 1 || smile) {
            color = shade(ink.dark, between(.03, .38));
            mode = 'marks';
            size *= 1.27;
          }
        } else if (hold < 1) {
          color = shade(ink.fur, between(.59, .93));
        } else if (heart(x, y) && Math.abs(x) < 30) {
          color = shade(ink.crimson, .41 - .007 * y - .005 * x + between(-.18, .18));
          size *= 1.18;
        } else if ((ear < .62 && head > 1) || pad < 1) {
          color = shade(ink.fur, between(.19, .46));
        } else if (arm < .57) {
          color = shade(ink.fur, between(.52, .87));
        }
        points.push(point(x, y, color, size, x * .009 + between(-.23, .23), mode));
      }
    }

    for (const earX of [-28, 28]) {
      for (let index = 0; index < 23; index++) {
        const a = index * TAU / 23;
        const x = earX + Math.cos(a) * between(12, 14);
        const y = -92 + Math.sin(a) * between(13, 15);
        if (ellipse(x, y, 0, -71, 37, 32) < 1) continue;
        points.push(point(x, y, shade(ink.fur, between(.53, .88)), between(3.2, 4.7), Math.sin(a) * .5, 'thread'));
      }
    }

    // Pinpoints of type keep the eyes legible at the scale of the box.
    for (const x of [-12, 12]) {
      for (let index = 0; index < 14; index++) {
        const a = index * 2.4;
        const r = Math.sqrt(index / 14) * 3.8;
        points.push(point(x + Math.cos(a) * r, -75 + Math.sin(a) * r, ink.dark[0], 4.5, 0, 'marks'));
      }
      const gleam = point(x - 1.35, -76.7, '#fff0d9', 4.3, 0, 'marks');
      gleam.text = '·';
      gleam.phase = 0;
      points.push(gleam);
    }
    for (const [index, y] of [-32, -25].entries()) {
      const text = phrases[index] ?? phrases[0];
      const inscription = point(0, y, '#ffe0cd', Math.min(4.6, 53 / Array.from(text).length));
      inscription.text = text;
      inscription.phase = 0;
      points.push(inscription);
    }
    return points;
  }

  const bear = makeBear();

  function makePaper() {
    const points = [];
    function border(count, horizontal, side, inset, brightness) {
      for (let index = 0; index < count; index++) {
        const u = mix(-.5 + inset, .5 - inset, (index + between(.10, .9)) / count);
        const v = side * (.5 - inset) + between(-.014, .014);
        points.push(point(horizontal ? u : v, horizontal ? v : u, shade(ink.paper, between(brightness - .20, brightness + .19)),
          between(5.4, 8.2), horizontal ? between(-.13, .13) : side * Math.PI / 2));
      }
    }
    for (const side of [-1, 1]) {
      border(32, true, side, .044, .78);
      border(25, false, side, .052, .75);
      border(36, true, side, .077, .55);
      border(20, false, side, .079, .51);
    }
    for (let index = 0; index < 72; index++) {
      const x = random() < .5 ? between(-.41, -.27) : between(.27, .41);
      const y = random() < .5 ? between(-.39, -.31) : between(.31, .39);
      points.push(point(x, y, pick(ink.paper.slice(1, 5)), between(4.4, 7.4), between(-.37, .37)));
    }
    return points;
  }

  const paper = makePaper();
  const envelopeFold = Array.from({ length: 42 }, (_, index) => {
    const x = (index / 41 - .5) * .83;
    return point(x, .18 - .75 * Math.abs(x), pick(ink.paper.slice(2)), between(4.2, 6.4), x < 0 ? .64 : -.64);
  });

  function letterDimensions(width, height) {
    return {
      width: Math.min(width - 23, 588, Math.max(height * 1.94, 280)),
      height: Math.min(height - 17, 390, Math.max(width * 1.02, 280))
    };
  }

  const fonts = new Map();

  function fontFor(size) {
    const rounded = Math.round(size * 2) / 2;
    if (!fonts.has(rounded)) {
      fonts.set(rounded, `${rounded}px ui-monospace, Menlo, Consolas, monospace`);
    }
    return fonts.get(rounded);
  }

  function create(canvas) {
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return null;
    const view = { width: 0, height: 0, pixelRatio: 1, phaseLimit: TAU, compact: false };
    const camera = { x: 0, y: 0, cx: 0, cy: 0, scale: 1 };
    let activeFormation = formation;
    let activeFont;
    let activeColor;
    let activeOpacity;
    let transformed;

    function resize(width, height, compact) {
      view.width = width;
      view.height = height;
      view.compact = compact;
      const maxRatio = Math.min(width, height) < 510 ? 1.65 : 2;
      view.pixelRatio = Math.min(window.devicePixelRatio || 1, maxRatio, Math.sqrt(2600000 / (width * height)));
      const phaseLimit = TAU * (width < 365 ? .77 : width < 620 ? .85 : 1);
      if (phaseLimit !== view.phaseLimit) {
        view.phaseLimit = phaseLimit;
        activeFormation = phaseLimit === TAU ? formation : formation.filter(({ bloom }) => bloom.phase <= phaseLimit);
      }
      canvas.width = Math.max(1, Math.round(width * view.pixelRatio));
      canvas.height = Math.max(1, Math.round(height * view.pixelRatio));
      return letterDimensions(width, height);
    }

    function draw(text, x, y, size, color, opacity, angle = 0) {
      if (opacity < .035 || x < -55 || x > view.width + 55 || y < -16 || y > view.height + 16) return;
      const font = fontFor(Math.max(3, size));
      const alpha = Math.round(clamp(opacity) * 32) / 32;
      if (font !== activeFont) context.font = activeFont = font;
      if (color !== activeColor) context.fillStyle = activeColor = color;
      if (alpha !== activeOpacity) context.globalAlpha = activeOpacity = alpha;
      const ratio = view.pixelRatio;
      if (Math.abs(angle) > .09) {
        const c = Math.cos(angle) * ratio;
        const s = Math.sin(angle) * ratio;
        context.setTransform(c, s, -s, c, x * ratio, y * ratio);
        context.fillText(text, 0, 0);
        transformed = true;
      } else {
        if (transformed) context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.fillText(text, x, y);
        transformed = false;
      }
    }

    const projectX = x => camera.cx + (x - camera.x) * camera.scale;
    const projectY = y => camera.cy + (y - camera.y) * camera.scale;

    function world(glyph, x, y, opacity = 1, extraAngle = 0, size = glyph.size, color = glyph.color) {
      if (glyph.phase > view.phaseLimit) return;
      draw(glyph.text, projectX(x), projectY(y), size * camera.scale,
        color, opacity * glyph.opacity, glyph.angle + extraAngle);
    }

    function drawAmbient(t, intro, letter) {
      const curtain = intro ? .85 : .37 + .63 * beat(t, 0, 3);
      for (const glyph of ambient) {
        const drift = t * .24 + glyph.phase;
        const x = glyph.x * view.width + Math.sin(drift) * 9;
        const y = glyph.y * view.height + Math.cos(drift * .72) * 8;
        const pulse = .68 + .23 * Math.sin(drift + glyph.phase);
        draw(glyph.text, x, y, glyph.size, glyph.color, glyph.opacity * pulse * curtain * (1 - .61 * letter));
      }
    }

    function drawFormation(t, intro, letter) {
      const morph = beat(t, 12.35, 19.65);
      const cart = beat(t, 23, 27.5);
      const giftNear = beat(t, 19.4, 23.2);
      const bearNear = beat(t, 31.6, 35.25);
      const treeFade = (1 - cart * .59 - bearNear * .13) * (1 - letter);
      if (treeFade < .035) return;

      const turning = Math.sin(t * .44) * .034 + (intro ? -.044 : 0);
      const cos = Math.cos(turning);
      const sin = Math.sin(turning);
      const stageLift = Math.sin(t * .65) * 2;
      const furl = beat(t, 12.35, 16.35);
      const resolve = beat(t, 14.15, 19.65);
      const spiralArc = .45 * Math.sin(Math.PI * resolve);
      const morphArc = Math.sin(Math.PI * morph);
      const treeLeft = camera.x - (camera.cx + 57) / camera.scale;
      const treeRight = camera.x + (view.width - camera.cx + 57) / camera.scale;
      for (const bit of activeFormation) {
        const { bloom, fir } = bit;
        if (morph >= 1) {
          // Keep the original text throughout the change of form.
          if (fir.x < treeLeft || fir.x > treeRight) continue;
          const depth = (1 - giftNear * bit.boxOverlap) * (1 - bearNear * bit.bearOverlap);
          world(bloom, fir.x + Math.sin(t * .64 + fir.y * .022) * 1.45, fir.y,
            depth * treeFade * (.92 + .08 * Math.sin(t * 1.1 + bloom.phase)), fir.angle - bloom.angle, fir.size, fir.color);
          continue;
        }

        const time = t - bit.delay;
        const appear = intro ? 1 : beat(time, -.05, 2.1);
        if (appear < .035) continue;
        const growth = intro ? 1 : beat(t, bloom.bloom - 1.5, bloom.bloom + 1.55);
        const open = intro ? 1 : beat(t, bloom.bloom - .6, bloom.bloom + 1.57);
        const concentrate = intro ? 1 : beat(t, 1.24 + bit.delay * .50, 5 + bit.delay * .66);
        const bx = bloom.x * cos - (bloom.y + 53) * sin;
        const by = bloom.x * sin + (bloom.y + 53) * cos;
        const wobble = Math.sin(t * .72 + bloom.phase);
        let x = mix(bit.drift.x + wobble * bit.float, bx * mix(.11, 1, open), concentrate);
        let y = mix(bit.drift.y + Math.cos(t * .51 + bloom.phase) * bit.float,
          by * mix(.13, 1, open) - 53 + stageLift, concentrate);
        let opacity = appear * mix(.62, mix(.40, 1, growth), concentrate);
        let color = bloom.color;
        let size = bloom.size;
        let tilt = turning;

        if (morph > 0) {
          const spiralAngle = bit.bearing + bit.twist * furl + spiralArc;
          const coil = bit.radius * mix(1, .49, furl);
          const vortexX = Math.cos(spiralAngle) * coil + Math.sin(bloom.phase) * 19 * furl;
          const vortexY = Math.sin(spiralAngle) * coil * .86 - 53 - 79 * furl;
          x = mix(mix(x, vortexX, furl), fir.x, resolve);
          y = mix(mix(y, vortexY, furl), fir.y, resolve);
          size = mix(bloom.size, fir.size, resolve);
          tilt = mix(turning + .29 * morphArc, fir.angle - bloom.angle, resolve);
          opacity *= 1 - .24 * morphArc;
          const hue = clamp(morph * 1.27 - bloom.phase / TAU * .23);
          color = hue < .50 ? bit.toGold[Math.round(hue * 20)] : bit.toPine[Math.round((hue - .50) * 20)];
        }
        world(bloom, x, y, opacity, tilt, size, color);
      }
    }

    function drawPetals(t, intro) {
      for (const [index, petal] of falling.entries()) {
        const progress = intro ? .22 + index * .17 : (t - petal.start) / 4.9;
        if (progress <= 0 || progress >= 1) continue;
        const x = petal.x + petal.wind * progress + Math.sin(progress * 7 + index) * 16;
        const y = petal.y + progress * (134 + index * 24);
        const angle = progress * 3.1 + index;
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);
        const opacity = beat(progress, 0, .13) * (1 - beat(progress, .64, 1)) * (intro ? .75 : 1);
        for (const bit of petal.pieces) {
          world(bit, x + bit.x * cosine - bit.y * sine, y + bit.x * sine + bit.y * cosine,
            opacity, angle * .33);
        }
      }
    }

    function giftPoint(bit, x, y, built, alpha, angle = 0) {
      const appear = beat(built, bit.phase / TAU * .45, .90 + bit.phase / TAU * .10);
      world(bit, GIFT_X + x + (1 - appear) * Math.sin(bit.phase) * 28,
        GIFT_Y + y + (1 - appear) * Math.cos(bit.phase) * 27, appear * alpha, angle);
    }

    function drawLid(built, lidOpen, opacity) {
      for (const bit of box.lid) {
        const x = bit.x * (1 - .20 * lidOpen) - 13 * lidOpen;
        const y = bit.y - (64 + bit.x * .27) * lidOpen;
        giftPoint(bit, x, y, built, opacity * (1 - lidOpen * .50), -.32 * lidOpen);
      }
    }

    function drawGift(t, opacity) {
      const built = beat(t, 19.15, 23.2);
      if (!built || opacity < .035) return;
      const lidOpen = beat(t, 29.8, 33.65);
      const untied = beat(t, 27.2, 30.7);
      const reveal = beat(t, 31.6, 35.25);
      for (const bit of box.interior) giftPoint(bit, bit.x, bit.y, built, opacity * (.50 + lidOpen * .50));
      if (lidOpen >= .48) drawLid(built, lidOpen, opacity);

      if (reveal > 0) {
        const rise = 62 * reveal;
        const entrance = .72 + reveal * .28;
        for (const bit of bear) {
          const x = bit.x * entrance - 13;
          const y = bit.y * entrance + 5 - rise;
          // The near wall of the gift stands in front of the rising bear.
          const wallTop = -25 + (x + 69) * 18 / 117;
          if (y < wallTop + 1) giftPoint(bit, x, y, built, reveal * opacity);
        }
      }

      for (const bit of box.front) giftPoint(bit, bit.x, bit.y, built, opacity);
      for (const bit of box.side) giftPoint(bit, bit.x, bit.y, built, opacity);
      for (const bit of box.seams) giftPoint(bit, bit.x, bit.y, built, opacity);

      if (lidOpen < .48) drawLid(built, lidOpen, opacity);

      if (untied < 1) {
        for (const { glyph, side, u, spread } of box.bow) {
          const x = mix(glyph.x, side * (24 + u * 117 + spread * 5), untied);
          const y = mix(glyph.y, -59 + Math.sin(u * 8.2 - untied * 1.5) * 19 + u * 15 + spread * 5, untied);
          giftPoint(glyph, x, y, built, opacity * (1 - beat(untied, .60, 1)), side * untied * .36);
        }
      }

    }

    function drawPaper(t, lift, opacity = 1) {
      const reveal = beat(t, 33.2, 35.3);
      if (reveal < .01) return;
      const size = letterDimensions(view.width, view.height);
      const x = mix(projectX(GIFT_X + worldLetter.x + 15 * Math.sin(lift * Math.PI)), view.width * .50, lift);
      const y = mix(projectY(GIFT_Y + worldLetter.y + (1 - reveal) * 50 - Math.sin(lift * Math.PI) * 37), view.height * .50, lift);
      const width = mix(57 * camera.scale, size.width, lift);
      const height = mix(70 * camera.scale, size.height, lift);
      const angle = .19 * (1 - lift) + Math.sin(lift * Math.PI) * .22;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      for (const bit of paper) {
        const px = bit.x * width;
        const py = bit.y * height;
        const alpha = reveal * bit.opacity * (.81 + lift * .19);
        draw(bit.text, x + px * cosine - py * sine, y + px * sine + py * cosine,
          bit.size * mix(.64 * camera.scale, 1, lift), bit.color, alpha, bit.angle + angle);
      }
      if (lift < .86) {
        for (const bit of envelopeFold) {
          const px = bit.x * width;
          const py = bit.y * height;
          draw(bit.text, x + px * cosine - py * sine, y + px * sine + py * cosine,
            bit.size * .62 * camera.scale, bit.color, reveal * opacity * (1 - beat(lift, .16, .86)), bit.angle + angle);
        }
      }
    }

    function paint(t, intro = false) {
      if (!view.width || !view.height) return;
      const { width, height, pixelRatio, compact } = view;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      activeFont = activeColor = activeOpacity = null;
      transformed = false;

      const zoom = beat(t, 23, 27.5);
      const lookUp = beat(t, 30, 34.8);
      const lift = beat(t, 37.2, 43.25);
      const dissolve = beat(t, 38.05, 42.6);
      const focus = Math.min(width / 463, height / 542);
      const tallIntro = beat(height, 415, 620);
      camera.cx = intro && !compact ? width * .704 : width * .50;
      camera.cy = intro ? height * (compact ? mix(.253, .335, tallIntro) : .523) : height * .50;
      camera.x = intro ? 0 : mix(mix(-3, GIFT_X + 5, zoom), GIFT_X + worldLetter.x, lift);
      camera.y = intro ? 0 : mix(mix(-24, GIFT_Y - 15, zoom) - lookUp * 48,
        GIFT_Y + worldLetter.y, lift);
      camera.scale = intro
        ? (compact ? Math.min(width / 435, height * mix(.43, .57, tallIntro) / 402) : Math.min(width * .56 / 418, height / 493))
        : focus * (1 + zoom * 1.10 - lookUp * .23);

      drawAmbient(t, intro, dissolve);
      drawFormation(t, intro, dissolve);
      if (t < 16 || intro) drawPetals(t, intro);
      if (t > 19 && !intro) {
        drawGift(t, 1 - dissolve);
        drawPaper(t, lift, 1 - dissolve);
      }
    }

    return { resize, paint };
  }

  return { create, timelineEnd: TIMELINE_END, letterDimensions };
})();
