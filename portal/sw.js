/* Service worker del portal del equipo de GR GROUP: hace que el portal se pueda instalar como app
   y recibe los avisos (Firebase Cloud Messaging). No guarda datos del portal. */
importScripts("fb/firebase-app-compat.js", "fb/firebase-messaging-compat.js");
firebase.initializeApp({
  apiKey: "AIzaSyBJHzexkJXFlNd7JUm_VWtyYTFOyMGkT7U",
  authDomain: "portal-gr-group.firebaseapp.com",
  projectId: "portal-gr-group",
  storageBucket: "portal-gr-group.firebasestorage.app",
  messagingSenderId: "317553419444",
  appId: "1:317553419444:web:58554e68856eebb60e23e1"
});
// Al tocar un aviso: si el portal ya está abierto, se le dice a esa ventana qué abrir (sin abrir otra) y se trae al frente;
// si no, se abre el portal directo en esa cosa (#seccion/tipo-ref). Va antes de firebase.messaging() para tomar el toque primero.
self.addEventListener("notificationclick", function (e) {
  var d = (e.notification && e.notification.data) || {}, m = d.FCM_MSG || null;
  if (!m || e.action) { return; }
  var link = (m.fcmOptions && m.fcmOptions.link) || (m.notification && m.notification.click_action) || "";
  var url;
  try { url = new URL(link || "./", self.registration.scope); } catch (x) { return; }
  if (url.origin !== self.location.origin) { return; }
  e.stopImmediatePropagation();
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (l) {
    var base = url.href.split("#")[0];
    var w = l.filter(function (c) { return c.url.split("#")[0] === base; })[0] || l.filter(function (c) { return c.url.indexOf(self.registration.scope) === 0; })[0];
    if (w) {
      try { w.postMessage({ irA: url.hash }); } catch (x) {}
      return w.focus ? w.focus().catch(function () {}) : null;
    }
    return self.clients.openWindow(url.href);
  }));
});
// Los avisos traen título y texto: Firebase los muestra solo.
firebase.messaging();
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
