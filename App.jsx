import React, { useState, useEffect } from 'react';
import './App.css';
import PaneCard from './components/PaneCard';

const PRESETS = [
  { label: '1×1', cols: 1, rows: 1 },
  { label: '2×1', cols: 2, rows: 1 },
  { label: '3×1', cols: 3, rows: 1 },
  { label: '2×2', cols: 2, rows: 2 },
  { label: '2×3', cols: 2, rows: 3 },
  { label: '3×2', cols: 3, rows: 2 },
  { label: '3×3', cols: 3, rows: 3 },
];

const createDefaultPanes = (count) =>
  Array.from({ length: count }, (_, i) => ({
    id: `pane-${i + 1}`,
    url: '',
    title: `새 탭 ${i + 1}`,
    isMuted: false,
  }));

export default function App() {
  const [cols, setCols] = useState(2);
  const [rows, setRows] = useState(1);
  const [panes, setPanes] = useState(() => createDefaultPanes(2));
  const [focusedPaneId, setFocusedPaneId] = useState(null);
  const [soloPaneId, setSoloPaneId] = useState(null);

  const [colWeights, setColWeights] = useState([1, 1]);
  const [rowWeights, setRowWeights] = useState([1]);
  const [dragging, setDragging] = useState(null);

  // 그리드 변경 및 비율 초기화
  const updateGrid = (newCols, newRows) => {
    setCols(newCols);
    setRows(newRows);
    setFocusedPaneId(null);
    setColWeights(Array(newCols).fill(1));
    setRowWeights(Array(newRows).fill(1));

    const needed = newCols * newRows;
    setPanes((prev) => {
      if (prev.length >= needed) return prev.slice(0, needed);
      const extra = Array.from({ length: needed - prev.length }, (_, i) => ({
        id: `pane-${Date.now()}-${i}`,
        url: '',
        title: `새 탭 ${prev.length + i + 1}`,
        isMuted: false,
      }));
      return [...prev, ...extra];
    });
  };

  const handleResetRatio = () => {
    setColWeights(Array(cols).fill(1));
    setRowWeights(Array(rows).fill(1));
  };

  // 경계선 드래그 비율 조절
  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e) => {
      if (dragging.type === 'col') {
        const delta = e.clientX - dragging.startPos;
        const containerW = window.innerWidth - 20;
        const totalW = dragging.weights.reduce((a, b) => a + b, 0);
        const deltaW = (delta / containerW) * totalW;

        const next = [...dragging.weights];
        const minW = 0.2;
        if (next[dragging.index] + deltaW >= minW && next[dragging.index + 1] - deltaW >= minW) {
          next[dragging.index] += deltaW;
          next[dragging.index + 1] -= deltaW;
          setColWeights(next);
        }
      } else if (dragging.type === 'row') {
        const delta = e.clientY - dragging.startPos;
        const containerH = window.innerHeight - 60;
        const totalH = dragging.weights.reduce((a, b) => a + b, 0);
        const deltaH = (delta / containerH) * totalH;

        const next = [...dragging.weights];
        const minH = 0.2;
        if (next[dragging.index] + deltaH >= minH && next[dragging.index + 1] - deltaH >= minH) {
          next[dragging.index] += deltaH;
          next[dragging.index + 1] -= deltaH;
          setRowWeights(next);
        }
      }
    };

    const handleMouseUp = () => setDragging(null);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging]);

  // 분할 상태(동시 재생) vs 집중 확대 상태(선택 창만 재생, 나머지 일시정지) 자동 제어
  useEffect(() => {
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach((iframe) => {
      if (!iframe.contentWindow) return;
      const paneId = iframe.dataset.paneId;

      if (focusedPaneId) {
        const isFocused = paneId === focusedPaneId;
        iframe.contentWindow.postMessage(
          JSON.stringify({ func: isFocused ? 'playVideo' : 'pauseVideo' }),
          '*'
        );
      } else {
        iframe.contentWindow.postMessage(
          JSON.stringify({ func: 'playVideo' }),
          '*'
        );
      }
    });
  }, [focusedPaneId, panes]);

  // 일반 웹사이트 오디오 제어 연동
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      const muteMap = {};
      panes.forEach((p) => {
        if (p.url && p.url !== 'memo://widget') {
          muteMap[p.url] = soloPaneId ? soloPaneId !== p.id : p.isMuted;
        }
      });
      chrome.runtime.sendMessage({ type: 'SYNC_PANE_AUDIO', muteMap }).catch(() => {});
    }
  }, [panes, soloPaneId]);

  const handleUpdateUrl = (id, url, title) => {
    setPanes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, url, title: title || url } : p))
    );
  };

  const handleToggleMute = (id) => {
    setSoloPaneId(null);
    setPanes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isMuted: !p.isMuted } : p))
    );
  };

  const handleToggleSolo = (id) => {
    setSoloPaneId((prev) => (prev === id ? null : id));
  };

  const handleToggleFocus = (id) => {
    setFocusedPaneId((prev) => (prev === id ? null : id));
  };

  const handleMuteAll = () => {
    setSoloPaneId(null);
    setPanes((prev) => prev.map((p) => ({ ...p, isMuted: true })));
  };

  const handleUnmuteAll = () => {
    setSoloPaneId(null);
    setPanes((prev) => prev.map((p) => ({ ...p, isMuted: false })));
  };

  const handleClosePane = (id) => {
    if (panes.length <= 1) return;
    const nextPanes = panes.filter((p) => p.id !== id);
    setPanes(nextPanes);
    if (focusedPaneId === id) setFocusedPaneId(null);
    if (soloPaneId === id) setSoloPaneId(null);
    if (nextPanes.length === 1) {
      setCols(1);
      setRows(1);
      setColWeights([1]);
      setRowWeights([1]);
    }
  };

  const validColWeights =
    colWeights.length === cols ? colWeights : Array(cols).fill(1);
  const validRowWeights =
    rowWeights.length === rows ? rowWeights : Array(rows).fill(1);

  return (
    <div className={`app-container ${dragging ? 'is-resizing' : ''}`}>
      {/* 상단 디스코드 채널 바 */}
      <header className="top-bar">
        <div className="brand">
          <span className="logo-dot"></span>
          <h1>StageSplit</h1>
          <span className="mode-badge">
            가로 {cols} × 세로 {rows} ({panes.length}창)
          </span>
        </div>

        <div className="top-controls">
          <div className="control-group">
            <span className="control-label">프리셋</span>
            {PRESETS.map((preset) => {
              const active =
                cols === preset.cols && rows === preset.rows && !focusedPaneId;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateGrid(preset.cols, preset.rows)}
                  className={`btn-preset ${active ? 'active' : ''}`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="control-group">
            <span className="control-label">가로</span>
            {[1, 2, 3, 4].map((c) => (
              <button
                key={`c-${c}`}
                type="button"
                onClick={() => updateGrid(c, rows)}
                className={`btn-preset ${cols === c ? 'active' : ''}`}
              >
                {c}
              </button>
            ))}
            <span className="grid-times">×</span>
            <span className="control-label">세로</span>
            {[1, 2, 3, 4].map((r) => (
              <button
                key={`r-${r}`}
                type="button"
                onClick={() => updateGrid(cols, r)}
                className={`btn-preset ${rows === r ? 'active' : ''}`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleResetRatio}
          >
            비율 리셋
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleMuteAll}
          >
            🔇 전체 음소거
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleUnmuteAll}
          >
            🔊 전체 해제
          </button>
        </div>
      </header>

      {/* 집중 확대 모드 vs 일반 격자 분할 워크스페이스 */}
      {focusedPaneId ? (
        <div className="focus-live-layout">
          <div className="focus-sidebar-backdrop">
            <div className="focus-sidebar-header">
              <span>대기 중인 창 ({panes.length - 1})</span>
              <span className="scroll-hint">클릭하여 전환</span>
            </div>
          </div>

          {panes.map((pane, idx) => {
            const isMain = pane.id === focusedPaneId;
            return (
              <PaneCard
                key={pane.id}
                pane={pane}
                index={idx}
                isFocused={isMain}
                isThumbnail={!isMain}
                soloPaneId={soloPaneId}
                onUpdateUrl={handleUpdateUrl}
                onToggleMute={handleToggleMute}
                onToggleSolo={handleToggleSolo}
                onToggleFocus={handleToggleFocus}
                onClosePane={handleClosePane}
                canClose={panes.length > 1}
              />
            );
          })}
        </div>
      ) : (
        <div className="resizable-workspace">
          {Array.from({ length: rows }).map((_, rIdx) => (
            <React.Fragment key={`row-${rIdx}`}>
              <div
                className="split-row"
                style={{ flex: validRowWeights[rIdx] }}
              >
                {Array.from({ length: cols }).map((__, cIdx) => {
                  const paneIdx = rIdx * cols + cIdx;
                  const pane = panes[paneIdx];
                  if (!pane) return null;

                  return (
                    <React.Fragment key={pane.id}>
                      <div
                        className="split-cell"
                        style={{ flex: validColWeights[cIdx] }}
                      >
                        <PaneCard
                          pane={pane}
                          index={paneIdx}
                          isFocused={false}
                          isThumbnail={false}
                          soloPaneId={soloPaneId}
                          onUpdateUrl={handleUpdateUrl}
                          onToggleMute={handleToggleMute}
                          onToggleSolo={handleToggleSolo}
                          onToggleFocus={handleToggleFocus}
                          onClosePane={handleClosePane}
                          canClose={panes.length > 1}
                        />
                      </div>

                      {cIdx < cols - 1 && (
                        <div
                          className={`resizer-col ${
                            dragging?.type === 'col' && dragging?.index === cIdx
                              ? 'active'
                              : ''
                          }`}
                          onMouseDown={(e) =>
                            setDragging({
                              type: 'col',
                              index: cIdx,
                              startPos: e.clientX,
                              weights: [...validColWeights],
                            })
                          }
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {rIdx < rows - 1 && (
                <div
                  className={`resizer-row ${
                    dragging?.type === 'row' && dragging?.index === rIdx
                      ? 'active'
                      : ''
                  }`}
                  onMouseDown={(e) =>
                    setDragging({
                      type: 'row',
                      index: rIdx,
                      startPos: e.clientY,
                      weights: [...validRowWeights],
                    })
                  }
                />
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}