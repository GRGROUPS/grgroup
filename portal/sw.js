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
// Los avisos traen título y texto: Firebase los muestra solo y al tocarlos abre el portal en la pestaña indicada.
firebase.messaging();
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
