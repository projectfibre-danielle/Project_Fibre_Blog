export interface WifDraft {
  title: string;
  sourceProgram: string;
  date: string;
  notes: string;
  risingShed: boolean;
  shafts: number;
  treadles: number;
  warpThreads: number;
  weftThreads: number;
  palette: Record<number, string>;
  threading: number[]; // 0-based index -> 1-based shaft (0 = unthreaded)
  tieup: Record<number, number[]>; // 1-based treadle -> array of 1-based shafts
  treadling: number[][]; // 0-based pick index -> array of 1-based treadles
  warpColors: string[]; // 0-based warp end -> hex/rgb color
  weftColors: string[]; // 0-based weft pick -> hex/rgb color
  drawdown: boolean[][]; // [pickIndex][warpIndex] -> true if warp is up
}

function rgbTupleToHex(raw: string): string {
  const parts = raw
    .split(',')
    .map((p) => Number.parseInt(p.trim(), 10))
    .filter((n) => Number.isFinite(n));
  if (parts.length < 3) return '#2d1f3d';
  const [r, g, b] = parts.map((n) => Math.max(0, Math.min(255, n)));
  return (
    '#' +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function parseWif(wifContent: string): WifDraft {
  const sections: Record<string, Record<string, string>> = {};
  let currentSection = '';

  const lines = wifContent.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';')) continue;
    const sectionMatch = line.match(/^\[([^\]]+)\]$/);
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim().toUpperCase();
      if (!sections[currentSection]) {
        sections[currentSection] = {};
      }
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex > 0 && currentSection) {
      const key = line.slice(0, eqIndex).trim();
      const val = line.slice(eqIndex + 1).trim();
      sections[currentSection][key] = val;
    }
  }

  const wifMeta = sections['WIF'] || {};
  const textMeta = sections['TEXT'] || {};
  const weaving = sections['WEAVING'] || {};
  const warp = sections['WARP'] || {};
  const weft = sections['WEFT'] || {};
  const colorPaletteSec = sections['COLOR PALETTE'] || {};
  const colorTableSec = sections['COLOR TABLE'] || colorPaletteSec;
  const threadingSec = sections['THREADING'] || {};
  const tieupSec = sections['TIEUP'] || {};
  const treadlingSec = sections['TREADLING'] || {};
  const liftplanSec = sections['LIFTPLAN'] || {};
  const warpColorsSec = sections['WARP COLORS'] || {};
  const weftColorsSec = sections['WEFT COLORS'] || {};

  const shafts = Math.max(1, Number.parseInt(weaving['Shafts'] || '4', 10) || 4);
  const treadles = Math.max(1, Number.parseInt(weaving['Treadles'] || '6', 10) || 6);
  const risingShed = (weaving['Rising Shed'] ?? '1') !== '0';

  const warpThreads = Math.max(
    1,
    Number.parseInt(warp['Threads'] || '24', 10) || 24
  );
  const weftThreads = Math.max(
    1,
    Number.parseInt(weft['Threads'] || '24', 10) || 24
  );

  const palette: Record<number, string> = {};
  for (const [k, v] of Object.entries(colorTableSec)) {
    const idx = Number.parseInt(k, 10);
    if (Number.isFinite(idx) && idx > 0 && v.includes(',')) {
      palette[idx] = rgbTupleToHex(v);
    }
  }

  const threading: number[] = Array.from({ length: warpThreads }, (_, i) => {
    const val = Number.parseInt(threadingSec[String(i + 1)] || '0', 10);
    return Number.isFinite(val) ? val : 0;
  });

  const tieup: Record<number, number[]> = {};
  for (let t = 1; t <= treadles; t++) {
    const raw = tieupSec[String(t)] || '';
    tieup[t] = raw
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= shafts);
  }

  const treadling: number[][] = Array.from({ length: weftThreads }, (_, i) => {
    const pickKey = String(i + 1);
    const raw = treadlingSec[pickKey] || liftplanSec[pickKey] || '';
    return raw
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1);
  });

  const defaultWarpColor = palette[1] || '#2d1f3d';
  const defaultWeftColor = palette[25] || '#e8b4c8';

  const warpColors: string[] = Array.from({ length: warpThreads }, (_, i) => {
    const colorIdx = Number.parseInt(warpColorsSec[String(i + 1)] || '1', 10);
    return palette[colorIdx] || defaultWarpColor;
  });

  const weftColors: string[] = Array.from({ length: weftThreads }, (_, i) => {
    const colorIdx = Number.parseInt(weftColorsSec[String(i + 1)] || '25', 10);
    return palette[colorIdx] || defaultWeftColor;
  });

  const usesLiftplan = Object.keys(treadlingSec).length === 0 && Object.keys(liftplanSec).length > 0;

  const drawdown: boolean[][] = Array.from({ length: weftThreads }, (_, p) => {
    const activePickTreadles = treadling[p] || [];
    const liftedShafts = new Set<number>();

    if (usesLiftplan) {
      for (const s of activePickTreadles) {
        liftedShafts.add(s);
      }
    } else {
      for (const t of activePickTreadles) {
        for (const s of tieup[t] || []) {
          liftedShafts.add(s);
        }
      }
    }

    return Array.from({ length: warpThreads }, (_, w) => {
      const shaft = threading[w];
      if (!shaft) return false;
      const shaftSelected = liftedShafts.has(shaft);
      return risingShed ? shaftSelected : !shaftSelected;
    });
  });

  return {
    title: textMeta['Title'] || wifMeta['Title'] || 'Interactive draft',
    sourceProgram: wifMeta['Source Program'] || 'Project Fibre: Weave',
    date: wifMeta['Date'] || '',
    notes: textMeta['Notes'] || '',
    risingShed,
    shafts,
    treadles,
    warpThreads,
    weftThreads,
    palette,
    threading,
    tieup,
    treadling,
    warpColors,
    weftColors,
    drawdown,
  };
}
