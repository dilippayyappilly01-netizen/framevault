const zlib = require('zlib');

// Minimal 5x7 crisp bitmap font for zero-dependency 1200x630 PNG OG cards
const FONT_5X7 = {
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '"': [0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00, 0x00],
  '#': [0x0a, 0x1f, 0x0a, 0x0a, 0x1f, 0x0a, 0x00],
  '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "'": [0x04, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '*': [0x00, 0x0a, 0x04, 0x1f, 0x04, 0x0a, 0x00],
  '+': [0x00, 0x04, 0x04, 0x1f, 0x04, 0x04, 0x00],
  ',': [0x00, 0x00, 0x00, 0x00, 0x00, 0x04, 0x08],
  '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ':': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ';': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  '=': [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  '@': [0x0e, 0x11, 0x17, 0x15, 0x17, 0x10, 0x0e],
  'A': [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'B': [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  'C': [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  'D': [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  'E': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  'F': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  'G': [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  'H': [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'I': [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'J': [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  'K': [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  'L': [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  'M': [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  'N': [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  'O': [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'P': [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  'Q': [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  'R': [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  'S': [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  'T': [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'U': [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'V': [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'W': [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  'X': [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  'Y': [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  'Z': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
  '_': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f],
  '|': [0x04, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'a': [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  'b': [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  'c': [0x00, 0x00, 0x0e, 0x10, 0x10, 0x11, 0x0e],
  'd': [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  'e': [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  'f': [0x06, 0x09, 0x08, 0x1c, 0x08, 0x08, 0x08],
  'g': [0x00, 0x00, 0x0f, 0x11, 0x0f, 0x01, 0x0e],
  'h': [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  'i': [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  'j': [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  'k': [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  'l': [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'm': [0x00, 0x00, 0x1a, 0x15, 0x15, 0x11, 0x11],
  'n': [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  'o': [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  'p': [0x00, 0x00, 0x1e, 0x11, 0x1e, 0x10, 0x10],
  'q': [0x00, 0x00, 0x0f, 0x11, 0x0f, 0x01, 0x01],
  'r': [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  's': [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  't': [0x08, 0x08, 0x1c, 0x08, 0x08, 0x09, 0x06],
  'u': [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d],
  'v': [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'w': [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a],
  'x': [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  'y': [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  'z': [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f]
};

// Precomputed CRC32 table for PNG chunk checksums
const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgb(width, height, rgb) {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type: None
    rgb.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: Truecolor RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 2 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function normalizeAsciiText(str) {
  return String(str || '')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u00b7\u2022]/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text, maxChars, maxLines) {
  const clean = normalizeAsciiText(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word.slice(0, maxChars);
    } else if ((current.length + 1 + word.length) <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) break;
      current = word.slice(0, maxChars);
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 3 ? `${last.slice(0, maxChars - 3)}...` : `${last}...`;
  }
  return lines;
}

function blendPixel(buf, width, height, x, y, r, g, b, alpha) {
  if (x < 0 || y < 0 || x >= width || y >= height || alpha <= 0) return;
  const idx = (y * width + x) * 3;
  if (alpha >= 1) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    return;
  }
  const inv = 1 - alpha;
  buf[idx] = Math.round(buf[idx] * inv + r * alpha);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * alpha);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * alpha);
}

function fillRoundedRect(buf, width, height, x0, y0, w, h, radius, r, g, b, alpha = 1) {
  const x1 = Math.min(width - 1, Math.round(x0 + w));
  const y1 = Math.min(height - 1, Math.round(y0 + h));
  const sx = Math.max(0, Math.round(x0));
  const sy = Math.max(0, Math.round(y0));
  const rad = Math.max(0, radius);

  for (let y = sy; y <= y1; y++) {
    for (let x = sx; x <= x1; x++) {
      let inside = true;
      if (rad > 0) {
        const dx = x < sx + rad ? (sx + rad - x) : (x > x1 - rad ? (x - (x1 - rad)) : 0);
        const dy = y < sy + rad ? (sy + rad - y) : (y > y1 - rad ? (y - (y1 - rad)) : 0);
        if (dx > 0 && dy > 0 && (dx * dx + dy * dy) > rad * rad) inside = false;
      }
      if (inside) blendPixel(buf, width, height, x, y, r, g, b, alpha);
    }
  }
}

function drawText(buf, width, height, text, startX, startY, scale, r, g, b, letterSpacing = 1) {
  const clean = normalizeAsciiText(text);
  let cursorX = Math.round(startX);
  const sy = Math.round(startY);
  const s = Math.max(1, Math.round(scale));
  const advance = (5 + letterSpacing) * s;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const glyph = FONT_5X7[ch] || FONT_5X7[ch.toUpperCase()] || FONT_5X7[' '];
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      if (!bits) continue;
      for (let col = 0; col < 5; col++) {
        if ((bits & (1 << (4 - col))) !== 0) {
          const px = cursorX + col * s;
          const py = sy + row * s;
          for (let dy = 0; dy < s; dy++) {
            for (let dx = 0; dx < s; dx++) {
              blendPixel(buf, width, height, px + dx, py + dy, r, g, b, 1);
            }
          }
        }
      }
    }
    cursorX += advance;
    if (cursorX > width - 40) break;
  }
  return cursorX - startX;
}

const ACCENT_THEMES = {
  orbs: [56, 189, 248],
  backgrounds: [99, 102, 241],
  buttons: [244, 114, 182],
  carasols: [168, 85, 247],
  cubes: [34, 211, 238],
  assets: [52, 211, 153],
  mcp: [129, 140, 248],
  guides: [45, 212, 191],
  react: [56, 189, 248],
  tailwind: [56, 189, 248],
  default: [96, 165, 250]
};

function pickAccent(themeKey) {
  const key = String(themeKey || '').toLowerCase();
  return ACCENT_THEMES[key] || ACCENT_THEMES.default;
}

function renderOgImagePng({
  eyebrow = 'FRAMEVAULT CLOUD',
  badge = 'UI & MCP REGISTRY',
  title = 'FrameVault Cloud',
  subtitle = 'Modern UI Components & MCP Registry for React & Tailwind',
  footerLeft = 'framevault.cloud',
  footerRight = 'React TSX | Tailwind | shadcn CLI | MCP',
  theme = 'default'
}) {
  const W = 1200;
  const H = 630;
  const buf = Buffer.alloc(W * H * 3);
  const [ar, ag, ab] = pickAccent(theme);

  // 1. Dark atmospheric gradient + glowing orb aura on right + subtle grid
  const orbCx = 940;
  const orbCy = 270;
  for (let y = 0; y < H; y++) {
    const ty = y / H;
    const isGridY = (y % 48) === 0;
    for (let x = 0; x < W; x++) {
      const tx = x / W;
      let r = 7 + tx * 8 + ty * 6;
      let g = 10 + tx * 10 + ty * 8;
      let b = 22 + tx * 18 + ty * 12;

      // Ambient right-side radial glow
      const dx = x - orbCx;
      const dy = y - orbCy;
      const distSq = dx * dx + dy * dy;
      if (distSq < 340 * 340) {
        const dist = Math.sqrt(distSq);
        const glow = Math.pow(1 - dist / 340, 2.2) * 0.42;
        r += ar * glow;
        g += ag * glow;
        b += ab * glow;
      }

      // Crisp inner orbital ring
      const ringDist = Math.abs(Math.sqrt(distSq) - 155);
      if (ringDist < 2.2) {
        const ringAlpha = (1 - ringDist / 2.2) * 0.45;
        r += ar * ringAlpha;
        g += ag * ringAlpha;
        b += ab * ringAlpha;
      }

      // Subtle architectural grid lines
      if (isGridY || (x % 48) === 0) {
        r += 7;
        g += 10;
        b += 18;
      }

      const idx = (y * W + x) * 3;
      buf[idx] = Math.min(255, Math.round(r));
      buf[idx + 1] = Math.min(255, Math.round(g));
      buf[idx + 2] = Math.min(255, Math.round(b));
    }
  }

  // 2. Outer card border frame
  fillRoundedRect(buf, W, H, 36, 32, W - 72, H - 64, 24, 15, 23, 42, 0.55);
  // Top accent bar
  fillRoundedRect(buf, W, H, 76, 76, 8, 8, 2, ar, ag, ab, 1);
  fillRoundedRect(buf, W, H, 88, 76, 8, 8, 2, ar, ag, ab, 1);
  fillRoundedRect(buf, W, H, 88, 88, 8, 8, 2, ar, ag, ab, 0.55);
  fillRoundedRect(buf, W, H, 100, 88, 8, 8, 2, ar, ag, ab, 1);
  fillRoundedRect(buf, W, H, 76, 100, 8, 8, 2, ar, ag, ab, 1);
  fillRoundedRect(buf, W, H, 100, 100, 8, 8, 2, ar, ag, ab, 1);

  // Brand + eyebrow
  drawText(buf, W, H, eyebrow.toUpperCase(), 124, 83, 3, 241, 245, 249, 1);

  // Badge pill
  const cleanBadge = normalizeAsciiText(badge).toUpperCase().slice(0, 28);
  const badgeW = Math.min(460, cleanBadge.length * 12 + 34);
  fillRoundedRect(buf, W, H, 76, 138, badgeW, 38, 19, ar, ag, ab, 0.22);
  drawText(buf, W, H, cleanBadge, 94, 150, 2, Math.min(255, ar + 70), Math.min(255, ag + 70), Math.min(255, ab + 70), 1);

  // Main Title (up to 3 lines, crisp 6x scale)
  const titleLines = wrapText(title, 26, 3);
  let curY = 208;
  for (const line of titleLines) {
    drawText(buf, W, H, line, 76, curY, 5, 248, 250, 252, 1);
    curY += 54;
  }

  // Subtitle (up to 2 lines, 3x scale)
  const subLines = wrapText(subtitle, 50, 2);
  let subY = Math.max(curY + 24, 376);
  for (const line of subLines) {
    drawText(buf, W, H, line, 76, subY, 3, 148, 163, 184, 1);
    subY += 32;
  }

  // Bottom divider & footer metadata
  fillRoundedRect(buf, W, H, 76, 514, W - 152, 2, 0, 148, 163, 184, 0.22);
  drawText(buf, W, H, footerLeft, 76, 538, 3, ar, ag, ab, 1);
  const rightText = normalizeAsciiText(footerRight).slice(0, 44);
  const rightW = rightText.length * 12;
  drawText(buf, W, H, rightText, Math.max(440, W - 76 - rightW), 542, 2, 203, 213, 225, 1);

  return encodePngRgb(W, H, buf);
}

module.exports = {
  renderOgImagePng
};
