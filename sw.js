
const CACHE_NAME = 'brewmaster-static-v1'; 

const APP_SHELL = [ 

  './', 

  './index.html', 

  './manifest.webmanifest', 

  './style.css', 

  './app.js'      

]; 

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(APP_SHELL);
      })
  );
});

self.addEventListener('fetch', event => {

  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(request);
      })
  );

});

async function initialiserCatalogue() {

    try {
        // 1. Charger les bières locales
        const bieresLocales = await lireBieresLocales();

        afficherBieres(bieresLocales);

        try {

            // 2. Récupérer les données distantes
            const response = await fetch(
                `${API_BASE}/beers?page=1&per_page=30`
            );

            if (!response.ok) {
                throw new Error("Erreur API");
            }

            const bieresDistantes = await response.json();

            // 3. Fusionner les données locales et distantes
            const catalogueComplet = [...bieresLocales];

            bieresDistantes.forEach(biere => {

                const existe = catalogueComplet.some(
                    locale => locale.id === biere.id
                );

                if (!existe) {
                    catalogueComplet.push(biere);
                }

            });

            // 4. Actualiser l'affichage
            afficherBieres(catalogueComplet);

        } catch (erreur) {

          console.error(erreur);

          // 5. Mode hors connexion
          afficherBieres(bieresLocales);
          statut.textContent ="Mode hors connexion : données locales";

        }

    } catch (erreur) {

      console.error("Erreur de chargement :", erreur);
      statut.textContent =
      "Impossible de charger le catalogue local.";

    }
}