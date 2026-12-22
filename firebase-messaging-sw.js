/* FCM background receiver; independent of existing PWA sw.js */
// Register before Firebase Messaging so the notification click opens the GitHub Pages project path.
const OHC_APP_URL = 'https://yun-changsik.github.io/OHC-BIBLE-READING/';
self.addEventListener('notificationclick', (event) => {
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const client of windows) {
      if (client.url.startsWith(OHC_APP_URL)) {
        await client.focus();
        return;
      }
    }
    await clients.openWindow(OHC_APP_URL);
  })());
});
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey:'AIzaSyAM3a4pZyL3b9tzb2ciQ5srmfyfNcaVJBo',
  authDomain:'ohc-bible-reading.firebaseapp.com',
  projectId:'ohc-bible-reading',
  storageBucket:'ohc-bible-reading.firebasestorage.app',
  messagingSenderId:'215577869322',
  appId:'1:215577869322:web:4a2c4881aec04ada5733f3'
});
const messaging = firebase.messaging();
// Background notification payloads are handled by Firebase Messaging.
