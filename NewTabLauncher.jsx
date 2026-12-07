import React, { useState, useEffect } from 'react';
import { formatEmbedUrl } from '../utils/urlHelper';

const DEFAULT_SITES = [
  {
    id: 'default-yt',
    name: 'YouTube 홈',
    url: 'https://www.youtube.com',
    icon: 'https://www.youtube.com/favicon.ico',
    isDefault: true,
  },
  {
    id: 'default-ytm',
    name: 'YouTube Music',
    url: 'https://music.youtube.com',
    icon: 'https://music.youtube.com/favicon.ico',
    isDefault: true,
  },
  {
    id: 'default-naver',
    name: 'NAVER',
    url: 'https://www.naver.com',
    icon: 'https://www.naver.com/favicon.ico',
    isDefault: true,
  },
  {
    id: 'default-google',
    name: 'Google',
    url: 'https://www.google.com/webhp?igu=1',
    icon: 'https://www.google.com/favicon.ico',
    isDefault: true,
  },
  {
    id: 'default-wiki',
    name: '위키백과',
    url: 'https://ko.wikipedia.org',
    icon: 'https://ko.wikipedia.org/favicon.ico',
    isDefault: true,
  },
  {
    id: 'default-memo',
    name: '메모장 위젯',
    url: 'memo://widget',
    icon: '📝',
    isEmoji: true,
    isDefault: true,
  },
];

const STORAGE_KEY = 'stagesplit-custom-bookmarks';

export default function NewTabLauncher({ onSelectSite, onLaunch }) {
  const [customUrl, setCustomUrl] = useState('');
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBookmarkUrl, setNewBookmarkUrl] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  const triggerLaunch = (rawUrl, title) => {
    const finalUrl = rawUrl === 'memo://widget' ? rawUrl : formatEmbedUrl(rawUrl);
    if (typeof onSelectSite === 'function') {
      onSelectSite(finalUrl, title);
    } else if (typeof onLaunch === 'function') {
      onLaunch(finalUrl, title);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    triggerLaunch(customUrl.trim(), customUrl.trim());
  };

  const handleAddBookmark = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBookmarkUrl.trim()) return;

    let normalizedUrl = newBookmarkUrl.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    let faviconUrl = '';
    try {
      const domain = new URL(normalizedUrl).hostname;
      faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    } catch {
      faviconUrl = '';
    }

    const newItem = {
      id: `bm-${Date.now()}`,
      name: newTitle.trim(),
      url: normalizedUrl,
      icon: faviconUrl,
      isDefault: false,
    };

    setBookmarks((prev) => [...prev, newItem]);
    setNewTitle('');
    setNewBookmarkUrl('');
    setIsAdding(false);
  };

  const handleDeleteBookmark = (e, id) => {
    e.stopPropagation();
    setBookmarks((prev) => prev.filter((item) => item.id !== id));
  };

  const allSites = [...DEFAULT_SITES, ...bookmarks];

  return (
    <div className="new-tab-launcher">
      <h3>이 창에 띄울 사이트 선택</h3>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="유튜브 영상 링크 또는 URL 입력..."
        />
        <button type="submit">열기</button>
      </form>

      {/* 즐겨찾기 추가 입력창 */}
      {isAdding && (
        <form
          onSubmit={handleAddBookmark}
          style={{
            flexDirection: 'column',
            borderRadius: '12px',
            padding: '10px',
            gap: '6px',
            backgroundColor: '#2b2d31',
            border: '1px solid #5865f2',
          }}
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="바로가기 이름 (예: 치지직, 내 재생목록)"
            style={{ width: '100%', padding: '4px 6px' }}
            autoFocus
          />
          <input
            type="text"
            value={newBookmarkUrl}
            onChange={(e) => setNewBookmarkUrl(e.target.value)}
            placeholder="사이트 URL (예: https://chzzk.naver.com)"
            style={{ width: '100%', padding: '4px 6px' }}
          />
          <div style={{ display: 'flex', gap: '6px', width: '100%', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              style={{ backgroundColor: '#383a40', color: '#dbdee1' }}
            >
              취소
            </button>
            <button type="submit">저장</button>
          </div>
        </form>
      )}

      <div className="launcher-grid">
        {allSites.map((site) => (
          <button
            key={site.id}
            type="button"
            onClick={() => triggerLaunch(site.url, site.name)}
            style={{ position: 'relative' }}
          >
            {/* 사용자가 추가한 즐겨찾기 삭제 버튼 */}
            {!site.isDefault && (
              <span
                onClick={(e) => handleDeleteBookmark(e, site.id)}
                title="바로가기 삭제"
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(218, 55, 60, 0.85)',
                  color: '#fff',
                  fontSize: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                }}
              >
                ✕
              </span>
            )}

            {site.isEmoji ? (
              <span style={{ fontSize: '22px', lineHeight: 1 }}>{site.icon}</span>
            ) : (
              <img
                src={site.icon}
                alt={site.name}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            )}
            <span
              style={{
                maxWidth: '76px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {site.name}
            </span>
          </button>
        ))}

        {/* 즐겨찾기 추가 버튼 */}
        {!isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            style={{
              border: '1px dashed #5865f2',
              backgroundColor: 'rgba(88, 101, 242, 0.1)',
              color: '#c9cdfb',
            }}
          >
            <span style={{ fontSize: '20px', lineHeight: 1 }}>＋</span>
            <span>바로가기 추가</span>
          </button>
        )}
      </div>
    </div>
  );
}