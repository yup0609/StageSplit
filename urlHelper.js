export function formatEmbedUrl(inputUrl) {
  if (!inputUrl) return '';
  let urlStr = inputUrl.trim();
  if (urlStr === 'memo://widget') return urlStr;

  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = 'https://' + urlStr;
  }

  try {
    const url = new URL(urlStr);
    const hostname = url.hostname.replace(/^www\./, '');

    // 단축 주소(youtu.be)만 일반 watch 주소로 정리하고 나머지는 원본 그대로 사용
    if (hostname === 'youtu.be') {
      const videoId = url.pathname.slice(1);
      return `https://www.youtube.com/watch?v=${videoId}`;
    }

    return url.toString();
  } catch {
    return urlStr;
  }
}