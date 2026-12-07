const params = new URLSearchParams(window.location.search);
const videoId = params.get('v') || 'M7lc1UVf-VE';
const listId = params.get('list');
const frame = document.getElementById('yt-frame');

const originParam = encodeURIComponent('https://www.google.com');

if (listId) {
  frame.src = `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1&mute=1&playsinline=1&enablejsapi=1&origin=${originParam}&widget_referrer=${originParam}`;
} else {
  frame.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&mute=1&playsinline=1&enablejsapi=1&origin=${originParam}&widget_referrer=${originParam}`;
}

// StageSplit 상단 음소거/단독듣기/분할재생 제어 연동
window.addEventListener('message', (event) => {
  if (!frame.contentWindow) return;
  try {
    const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
    if (['mute', 'unMute', 'playVideo', 'pauseVideo'].includes(data.func)) {
      frame.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: data.func, args: [] }),
        '*'
      );
    }
  } catch (e) {}
});