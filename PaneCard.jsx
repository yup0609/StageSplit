import React, { useState, useEffect, useRef } from 'react';
import { formatEmbedUrl } from '../utils/urlHelper';
import NewTabLauncher from './NewTabLauncher';

export default function PaneCard({
  pane,
  index,
  isFocused,
  isThumbnail,
  soloPaneId,
  onUpdateUrl,
  onToggleMute,
  onToggleSolo,
  onToggleFocus,
  onClosePane,
  canClose,
}) {
  const [inputUrl, setInputUrl] = useState(pane.url || '');
  const [memoText, setMemoText] = useState(() => {
    try {
      return localStorage.getItem(`stagesplit-memo-${pane.id}`) || '';
    } catch {
      return '';
    }
  });
  const iframeRef = useRef(null);

  useEffect(() => {
    setInputUrl(pane.url === 'memo://widget' ? '' : pane.url || '');
  }, [pane.url]);

  // 음소거 및 단독 듣기 상태 동기화
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentWindow) return;

    const shouldMute = soloPaneId ? soloPaneId !== pane.id : pane.isMuted;
    iframe.contentWindow.postMessage(
      JSON.stringify({ func: shouldMute ? 'mute' : 'unMute' }),
      '*'
    );
  }, [pane.isMuted, soloPaneId, pane.id]);

  const handleNavigate = (e) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    const formatted = formatEmbedUrl(inputUrl);
    onUpdateUrl(pane.id, formatted, inputUrl.trim());
  };

  const handleGoHome = () => {
    setInputUrl('');
    onUpdateUrl(pane.id, '', `새 탭 ${index + 1}`);
  };

  const handleMemoChange = (e) => {
    const val = e.target.value;
    setMemoText(val);
    try {
      localStorage.setItem(`stagesplit-memo-${pane.id}`, val);
    } catch {}
  };

  const isEffectiveMuted = soloPaneId ? soloPaneId !== pane.id : pane.isMuted;
  const isSolo = soloPaneId === pane.id;
  const isMemo = pane.url === 'memo://widget';

  const cardClasses = [
    'pane-card',
    isFocused ? 'is-main' : '',
    isThumbnail ? 'is-thumbnail' : '',
    isSolo ? 'is-audio-solo' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cardClasses}>
      {/* 상단 카드 헤더 */}
      <div className="pane-header">
        <button
          type="button"
          className="btn-home"
          onClick={handleGoHome}
          title="홈(런처)으로 이동"
        >
          🏠
        </button>

        <span className="pane-title">{pane.title || `창 ${index + 1}`}</span>

        {pane.url && !isMemo && (
          <span className="live-pill">
            <span className="live-dot"></span>
            LIVE
          </span>
        )}

        <form onSubmit={handleNavigate} className="url-form">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="URL 입력 또는 🏠 눌러서 선택..."
          />
          <button type="submit">이동</button>
        </form>

        <div className="pane-actions">
          {pane.url && !isMemo && (
            <>
              <button
                type="button"
                className={`btn-audio ${isEffectiveMuted ? 'is-muted' : ''}`}
                onClick={() => onToggleMute(pane.id)}
                title={isEffectiveMuted ? '음소거 해제' : '음소거'}
              >
                {isEffectiveMuted ? '🔇' : '🔊'}
              </button>

              <button
                type="button"
                className={`btn-solo ${isSolo ? 'active' : ''}`}
                onClick={() => onToggleSolo(pane.id)}
                title="이 창만 소리 듣기"
              >
                🎧 단독
              </button>
            </>
          )}

          <button
            type="button"
            className={`btn-focus ${isFocused ? 'active' : ''}`}
            onClick={() => onToggleFocus(pane.id)}
          >
            {isFocused ? '분할 복귀' : '집중 확대'}
          </button>

          {canClose && (
            <button
              type="button"
              className="btn-close"
              onClick={() => onClosePane(pane.id)}
              title="창 닫기"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 카드 본문 */}
      <div className="pane-body">
        {isMemo ? (
          <textarea
            className="memo-widget"
            value={memoText}
            onChange={handleMemoChange}
            placeholder="여기에 메모를 입력하세요 (자동 저장됨)..."
          />
        ) : pane.url ? (
          <div className="full-scale-wrapper">
            <iframe
              ref={iframeRef}
              data-pane-id={pane.id}
              src={pane.url}
              title={pane.title || `pane-${pane.id}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
            />
          </div>
        ) : (
          <NewTabLauncher
            onSelectSite={(url, title) => onUpdateUrl(pane.id, url, title)}
          />
        )}

        {/* 집중 확대 모드에서 우측 썸네일 클릭 시 해당 창으로 메인 전환 */}
        {isThumbnail && (
          <div
            className="click-overlay"
            onClick={() => onToggleFocus(pane.id)}
          >
            <span className="overlay-badge">클릭하여 확대</span>
          </div>
        )}
      </div>
    </div>
  );
}