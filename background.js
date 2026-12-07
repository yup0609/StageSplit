// 확장 프로그램 아이콘 클릭 시 StageSplit 새 탭 열기
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("index.html") });
});

// 분할창별 오디오(음소거/단독듣기) 제어 리스너
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SYNC_PANE_AUDIO" && sender.tab?.id) {
    const tabId = sender.tab.id;
    const muteMap = message.muteMap;

    chrome.webNavigation.getAllFrames({ tabId }, (frames) => {
      if (!frames) return;
      const childFrames = frames.filter((f) => f.frameId !== 0);

      childFrames.forEach((frame) => {
        let shouldMute = false;
        for (const [targetUrl, isMuted] of Object.entries(muteMap)) {
          if (targetUrl && frame.url && frame.url.includes(targetUrl)) {
            shouldMute = isMuted;
            break;
          }
        }

        chrome.scripting
          .executeScript({
            target: { tabId, frameIds: [frame.frameId] },
            func: (muteState) => {
              const mediaElements = document.querySelectorAll("video, audio");
              mediaElements.forEach((el) => {
                el.muted = muteState;
              });
            },
            args: [shouldMute],
          })
          .catch(() => {});
      });
    });

    sendResponse({ ok: true });
  }
});