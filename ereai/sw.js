// 이레 업무판 — 설치(홈 화면 앱)용 서비스 워커. 저장하지 않고 늘 네트워크로 받음(업무 내용이 폰에 남지 않게).
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// 화면(페이지)은 브라우저 캐시도 거치지 않고 늘 새로 받음 → 업무판을 업데이트하면 폰도 바로 새 화면
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.mode === 'navigate' && r.method === 'GET') e.respondWith(fetch(r.url, { cache: 'no-store', credentials: 'include' }).catch(() => fetch(r)));
  else e.respondWith(fetch(r));
});
