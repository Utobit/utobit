// 이레 업무판 — 설치(홈 화면 앱)용 서비스 워커. 저장하지 않고 늘 네트워크로 받음(업무 내용이 폰에 남지 않게).
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { e.respondWith(fetch(e.request)); });
