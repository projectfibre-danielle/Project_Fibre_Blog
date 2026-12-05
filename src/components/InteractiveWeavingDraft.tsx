import React, { useMemo, useState } from 'react';
import { Eye, Grid3X3, RotateCcw } from 'lucide-react';
import featuredDraftWif from '../data/featured-draft.wif?raw';
import { parseWif } from '../utils/wifParser';
import { FolderCard } from './FolderCard';

type ViewMode = 'color-and-weave' | 'drawdown';

interface ActiveSelection {
  warpIdx?: number; // 0-based warp end (index 0 = End #1, rendered on rightmost column)
  pickIdx?: number; // 0-based weft pick
  shaft?: number; // 1-based shaft
  treadle?: number; // 1-based treadle
}

export const InteractiveWeavingDraft: React.FC = () => {
  const draft = useMemo(() => parseWif(featuredDraftWif), []);

  const [viewMode, setViewMode] = useState<ViewMode>('color-and-weave');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [hovered, setHovered] = useState<ActiveSelection | null>(null);
  const [pinned, setPinned] = useState<ActiveSelection | null>(null);

  const active = pinned ?? hovered;

  const shaftsTopToBottom = useMemo(
    () => Array.from({ length: draft.shafts }, (_, idx) => draft.shafts - idx),
    [draft.shafts]
  );

  const treadlesLeftToRight = useMemo(
    () => Array.from({ length: draft.treadles }, (_, idx) => idx + 1),
    [draft.treadles]
  );

  // Render warp ends right-to-left so index 0 (End #1) sits at the far right next to the tie-up
  const warpIndicesRightToLeft = useMemo(
    () => Array.from({ length: draft.warpThreads }, (_, idx) => draft.warpThreads - 1 - idx),
    [draft.warpThreads]
  );

  // Compute linked active highlights across Threading, Tie-up, Treadling, and Drawdown
  const activeWarpIdx = active?.warpIdx;
  const activePickIdx = active?.pickIdx;

  const resolvedShaft: number | undefined = useMemo(() => {
    if (active?.shaft) return active.shaft;
    if (activeWarpIdx !== undefined) return draft.threading[activeWarpIdx] || undefined;
    return undefined;
  }, [active, activeWarpIdx, draft.threading]);

  const resolvedTreadles: number[] = useMemo(() => {
    if (active?.treadle) return [active.treadle];
    if (activePickIdx !== undefined) return draft.treadling[activePickIdx] || [];
    return [];
  }, [active, activePickIdx, draft.treadling]);

  const tieupHighlightedShafts: Set<number> = useMemo(() => {
    const set = new Set<number>();
    if (resolvedShaft) set.add(resolvedShaft);
    for (const t of resolvedTreadles) {
      for (const s of draft.tieup[t] || []) {
        set.add(s);
      }
    }
    return set;
  }, [resolvedShaft, resolvedTreadles, draft.tieup]);

  const togglePin = (sel: ActiveSelection) => {
    setPinned((prev) => {
      if (
        prev &&
        prev.warpIdx === sel.warpIdx &&
        prev.pickIdx === sel.pickIdx &&
        prev.shaft === sel.shaft &&
        prev.treadle === sel.treadle
      ) {
        return null;
      }
      return sel;
    });
  };

  const activeWarpColor =
    activeWarpIdx !== undefined ? draft.warpColors[activeWarpIdx] : undefined;
  const activeWeftColor =
    activePickIdx !== undefined ? draft.weftColors[activePickIdx] : undefined;
  const activeIsWarpUp =
    activeWarpIdx !== undefined && activePickIdx !== undefined
      ? draft.drawdown[activePickIdx]?.[activeWarpIdx]
      : undefined;

  const cellBorder = showGrid
    ? 'border-r border-b border-border/55'
    : 'border-r border-b border-transparent';

  return (
    <FolderCard
      as="section"
      tabLabel={`WIF Draft · ${draft.shafts}×${draft.treadles}`}
      className="not-prose my-8"
      bodyClassName="p-4 sm:p-6 overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/45">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {draft.sourceProgram} · Interactive Draft
          </div>
          <h3 className="font-heading text-xl sm:text-2xl text-foreground mt-0.5">
            {draft.title}
          </h3>
          <p className="font-mono text-xs text-muted-foreground mt-1 tabular-nums">
            {draft.warpThreads} warp × {draft.weftThreads} weft · {draft.shafts} shafts · {draft.treadles} treadles · {draft.risingShed ? 'Rising shed' : 'Sinking shed'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View Toggle */}
          <div
            className="inline-flex items-center p-1 rounded-full bg-muted/80 border border-border/55"
            role="group"
            aria-label="Draft view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('color-and-weave')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'color-and-weave'
                  ? 'glossy-primary shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Eye size={13} />
              <span>Color &amp; Weave</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('drawdown')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'drawdown'
                  ? 'glossy-primary shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Drawdown</span>
            </button>
          </div>

          {/* Grid Lines Toggle */}
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            aria-pressed={showGrid}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              showGrid ? 'glossy-secondary' : 'bg-muted/60 text-muted-foreground border border-border/50 hover:text-foreground'
            }`}
          >
            <Grid3X3 size={13} />
            <span>Grid</span>
          </button>

          {pinned && (
            <button
              type="button"
              onClick={() => setPinned(null)}
              title="Clear pinned highlight"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold glossy-secondary cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Monospace Readout Strip */}
      <div className="mt-4 mb-5 px-3.5 py-2.5 rounded-2xl bg-muted/65 border border-border/45 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-foreground">
        {active ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 tabular-nums">
            {activeWarpIdx !== undefined && (
              <span className="inline-flex items-center gap-1.5">
                <span className="text-muted-foreground">End</span>
                <strong>#{activeWarpIdx + 1}</strong>
                {activeWarpColor && (
                  <span
                    className="inline-block w-3 h-3 rounded-sm border border-border/70"
                    style={{ backgroundColor: activeWarpColor }}
                    title={`Warp color ${activeWarpColor}`}
                  />
                )}
              </span>
            )}
            {resolvedShaft !== undefined && (
              <span>
                <span className="text-muted-foreground">Shaft </span>
                <strong>{resolvedShaft}</strong>
              </span>
            )}
            {activePickIdx !== undefined && (
              <span className="inline-flex items-center gap-1.5">
                <span className="text-muted-foreground">Pick</span>
                <strong>#{activePickIdx + 1}</strong>
                {activeWeftColor && (
                  <span
                    className="inline-block w-3 h-3 rounded-sm border border-border/70"
                    style={{ backgroundColor: activeWeftColor }}
                    title={`Weft color ${activeWeftColor}`}
                  />
                )}
              </span>
            )}
            {resolvedTreadles.length > 0 && (
              <span>
                <span className="text-muted-foreground">Treadle </span>
                <strong>{resolvedTreadles.join(', ')}</strong>
                <span className="text-muted-foreground">
                  {' '}
                  (Shafts{' '}
                  {resolvedTreadles
                    .flatMap((t) => draft.tieup[t] || [])
                    .join(',')}
                  )
                </span>
              </span>
            )}
            {activeIsWarpUp !== undefined && (
              <span className="px-2 py-0.5 rounded-md bg-primary/15 text-foreground font-semibold">
                {activeIsWarpUp ? 'Warp Up' : 'Weft Up'}
              </span>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground">
            Hover or click any cell in the drawdown, threading, tie-up, or treadling to inspect its structure.
          </span>
        )}
        <span className="text-[11px] text-muted-foreground">
          {pinned ? 'Pinned (click again to release)' : 'Click a cell to pin'}
        </span>
      </div>

      {/* Responsive Draft Grid Scroll Container */}
      <div
        className="overflow-x-auto pb-2"
        onMouseLeave={() => setHovered(null)}
      >
        <div className="inline-block min-w-max mx-auto select-none">
          <div className="grid grid-cols-[auto_auto] gap-3 items-start">
            {/* TOP-LEFT: Warp Color Strip + Threading (Right-to-Left: End #1 on far right) */}
            <div className="flex flex-col items-end">
              {/* Warp Color Bar */}
              <div className="flex items-center mb-1.5">
                <span className="font-mono text-[10px] text-muted-foreground pr-2 w-7 text-right">
                  W
                </span>
                <div className="flex border border-border/70 rounded-xs overflow-hidden">
                  {warpIndicesRightToLeft.map((wIdx) => {
                    const color = draft.warpColors[wIdx];
                    const isActiveCol = activeWarpIdx === wIdx;
                    return (
                      <button
                        key={`warp-color-${wIdx}`}
                        type="button"
                        onMouseEnter={() => setHovered({ warpIdx: wIdx })}
                        onClick={() => togglePin({ warpIdx: wIdx })}
                        aria-label={`Warp end ${wIdx + 1} color ${color}`}
                        className={`w-4 h-3 sm:w-[18px] sm:h-3.5 transition-transform cursor-pointer ${
                          isActiveCol ? 'ring-2 ring-primary z-10 scale-y-125' : ''
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Threading Grid (Shafts 4..1 top-to-bottom, Warp Ends right-to-left) */}
              <div className="border-t border-l border-border/75 bg-card/60">
                {shaftsTopToBottom.map((shaft) => {
                  const isShaftActive =
                    resolvedShaft === shaft || tieupHighlightedShafts.has(shaft);
                  return (
                    <div key={`thread-row-${shaft}`} className="flex items-center">
                      <span
                        className={`font-mono text-[10px] w-7 pr-1.5 text-right tabular-nums transition-colors ${
                          isShaftActive
                            ? 'text-foreground font-bold'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {shaft}
                      </span>
                      <div className="flex">
                        {warpIndicesRightToLeft.map((wIdx) => {
                          const threadShaft = draft.threading[wIdx];
                          const isFilled = threadShaft === shaft;
                          const isColActive = activeWarpIdx === wIdx;
                          const isHighlighted = isColActive || resolvedShaft === shaft;
                          return (
                            <button
                              key={`th-${shaft}-${wIdx}`}
                              type="button"
                              onMouseEnter={() =>
                                setHovered({ warpIdx: wIdx, shaft: threadShaft })
                              }
                              onClick={() =>
                                togglePin({ warpIdx: wIdx, shaft: threadShaft })
                              }
                              aria-label={`Warp ${wIdx + 1}, shaft ${shaft}${
                                isFilled ? ', threaded' : ''
                              }`}
                              className={`w-4 h-4 sm:w-[18px] sm:h-[18px] flex items-center justify-center transition-colors cursor-pointer ${cellBorder} ${
                                isFilled
                                  ? 'draft-cell-thread'
                                  : isHighlighted
                                  ? 'bg-primary/15'
                                  : 'bg-transparent hover:bg-primary/10'
                              } ${
                                isFilled && isColActive
                                  ? 'ring-2 ring-primary ring-inset brightness-110'
                                  : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TOP-RIGHT: Tie-up */}
            <div className="flex flex-col">
              {/* Align vertically under Warp Color Bar */}
              <div className="h-3 sm:h-3.5 mb-1.5 flex items-center">
                <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
                  Tie-up
                </span>
              </div>

              <div className="border-t border-l border-border/75 bg-card/60">
                {shaftsTopToBottom.map((shaft) => (
                  <div key={`tieup-row-${shaft}`} className="flex">
                    {treadlesLeftToRight.map((treadle) => {
                      const isTied = (draft.tieup[treadle] || []).includes(shaft);
                      const isRowActive = tieupHighlightedShafts.has(shaft);
                      const isColActive = resolvedTreadles.includes(treadle);
                      const isHighlighted = isRowActive && isColActive;
                      return (
                        <button
                          key={`tie-${shaft}-${treadle}`}
                          type="button"
                          onMouseEnter={() => setHovered({ shaft, treadle })}
                          onClick={() => togglePin({ shaft, treadle })}
                          aria-label={`Tie-up shaft ${shaft}, treadle ${treadle}${
                            isTied ? ', tied' : ''
                          }`}
                          className={`w-4 h-4 sm:w-[18px] sm:h-[18px] flex items-center justify-center font-mono text-[10px] font-bold transition-colors cursor-pointer ${cellBorder} ${
                            isTied
                              ? 'draft-cell-tieup'
                              : isRowActive || isColActive
                              ? 'bg-primary/15'
                              : 'bg-transparent hover:bg-primary/10'
                          } ${
                            isHighlighted
                              ? 'ring-2 ring-foreground/80 ring-inset'
                              : ''
                          }`}
                        >
                          {isTied ? '×' : ''}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* BOTTOM-LEFT: Drawdown (24 Picks × 24 Ends, Right-to-Left aligned with Threading) */}
            <div className="flex items-start">
              {/* Pick number gutter aligned with Threading gutter */}
              <div className="flex flex-col w-7 pr-1.5 text-right font-mono text-[9px] text-muted-foreground tabular-nums">
                {draft.drawdown.map((_, pIdx) => (
                  <div
                    key={`pick-num-${pIdx}`}
                    className={`h-4 sm:h-[18px] flex items-center justify-end ${
                      activePickIdx === pIdx ? 'text-foreground font-bold' : ''
                    }`}
                  >
                    {(pIdx + 1) % 4 === 0 || pIdx === 0 || activePickIdx === pIdx
                      ? pIdx + 1
                      : ''}
                  </div>
                ))}
              </div>

              <div className="border-t border-l border-border/80 bg-card shadow-xs">
                {draft.drawdown.map((row, pIdx) => {
                  const isRowActive = activePickIdx === pIdx;
                  return (
                    <div key={`dd-row-${pIdx}`} className="flex">
                      {warpIndicesRightToLeft.map((wIdx) => {
                        const isWarpUp = row[wIdx];
                        const isColActive = activeWarpIdx === wIdx;
                        const isCrosshair = isRowActive || isColActive;
                        const isExactCell = isRowActive && isColActive;

                        const cellColor =
                          viewMode === 'color-and-weave'
                            ? isWarpUp
                              ? draft.warpColors[wIdx]
                              : draft.weftColors[pIdx]
                            : undefined;

                        return (
                          <button
                            key={`dd-${pIdx}-${wIdx}`}
                            type="button"
                            onMouseEnter={() =>
                              setHovered({ warpIdx: wIdx, pickIdx: pIdx })
                            }
                            onClick={() =>
                              togglePin({ warpIdx: wIdx, pickIdx: pIdx })
                            }
                            aria-label={`Pick ${pIdx + 1}, Warp ${wIdx + 1}, ${
                              isWarpUp ? 'Warp up' : 'Weft up'
                            }`}
                            className={`w-4 h-4 sm:w-[18px] sm:h-[18px] relative transition-opacity cursor-pointer ${cellBorder} ${
                              viewMode === 'drawdown'
                                ? isWarpUp
                                  ? 'draft-cell-thread'
                                  : 'bg-card'
                                : ''
                            } ${
                              active && !isCrosshair && viewMode === 'color-and-weave'
                                ? 'opacity-75'
                                : 'opacity-100'
                            } ${
                              isExactCell
                                ? 'ring-2 ring-white z-10 shadow-sm'
                                : isCrosshair && viewMode === 'drawdown' && !isWarpUp
                                ? 'bg-primary/15'
                                : ''
                            }`}
                            style={
                              viewMode === 'color-and-weave'
                                ? {
                                    backgroundColor: cellColor,
                                    boxShadow: isWarpUp
                                      ? 'inset 0 1px 0 rgba(255,255,255,0.22)'
                                      : 'inset 1px 0 0 rgba(255,255,255,0.22)',
                                  }
                                : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* BOTTOM-RIGHT: Treadling + Weft Color Strip */}
            <div className="flex items-start gap-1.5">
              <div className="border-t border-l border-border/75 bg-card/60">
                {draft.treadling.map((activeTreadles, pIdx) => {
                  const isRowActive = activePickIdx === pIdx;
                  return (
                    <div key={`tr-row-${pIdx}`} className="flex">
                      {treadlesLeftToRight.map((treadle) => {
                        const isPressed = activeTreadles.includes(treadle);
                        const isColActive = resolvedTreadles.includes(treadle);
                        const isHighlighted = isRowActive || isColActive;
                        return (
                          <button
                            key={`tr-${pIdx}-${treadle}`}
                            type="button"
                            onMouseEnter={() =>
                              setHovered({ pickIdx: pIdx, treadle })
                            }
                            onClick={() => togglePin({ pickIdx: pIdx, treadle })}
                            aria-label={`Pick ${pIdx + 1}, treadle ${treadle}${
                              isPressed ? ', pressed' : ''
                            }`}
                            className={`w-4 h-4 sm:w-[18px] sm:h-[18px] transition-colors cursor-pointer ${cellBorder} ${
                              isPressed
                                ? 'draft-cell-treadling'
                                : isHighlighted
                                ? 'bg-primary/15'
                                : 'bg-transparent hover:bg-primary/10'
                            } ${
                              isPressed && isRowActive
                                ? 'ring-2 ring-white ring-inset brightness-110'
                                : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Weft Color Strip */}
              <div className="flex flex-col border border-border/70 rounded-xs overflow-hidden">
                {draft.weftColors.map((color, pIdx) => {
                  const isRowActive = activePickIdx === pIdx;
                  return (
                    <button
                      key={`weft-color-${pIdx}`}
                      type="button"
                      onMouseEnter={() => setHovered({ pickIdx: pIdx })}
                      onClick={() => togglePin({ pickIdx: pIdx })}
                      aria-label={`Weft pick ${pIdx + 1} color ${color}`}
                      className={`w-3 h-4 sm:w-3.5 sm:h-[18px] transition-transform cursor-pointer ${
                        isRowActive ? 'ring-2 ring-primary z-10 scale-x-125' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Axis Footer Labels */}
          <div className="mt-2.5 flex items-center justify-between gap-4 pl-7 text-[10px] font-mono text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>Warp {draft.warpThreads} ← 1 (Right to Left)</span>
              <span>·</span>
              <span>Weft: Spun Blossom Rose (#e8b4c8)</span>
            </div>
            <span>Treadles 1–{draft.treadles}</span>
          </div>
        </div>
      </div>
    </FolderCard>
  );
};
