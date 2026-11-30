
const API_BASE = "https://punkapi.dev/api/v3";

const catalogue = document.querySelector("#catalogue");
const statut = document.querySelector("#statut");
const formulaire = document.querySelector("#recherche-form");
const champNom = document.querySelector("#nom");
const boutonCharger = document.querySelector("#charger");
const boutonAleatoire = document.querySelector("#aleatoire");

const boutons = document.querySelectorAll("button");

// Tableau global des bières chargées
let beers = [];
let db;


// AFFICHER LES BIÈRES

function afficherBieres(bieres) {
    catalogue.innerHTML = "";

    if (!Array.isArray(bieres) || bieres.length === 0) {
        statut.textContent = "Aucune bière trouvée.";
        return;
    }

    bieres.forEach(biere => {
        const carte = document.createElement("article");
        carte.className = "carte";

        // Nom
        const titre = document.createElement("h2");
        titre.textContent = biere.name || "Nom inconnu";

        // Slogan
        const slogan = document.createElement("p");
        slogan.textContent = biere.tagline || "";

        // Description
        const description = document.createElement("p");
        description.textContent =
            biere.description || "Description indisponible.";

        // Taux d'alcool
        const alcool = document.createElement("p");
        alcool.textContent =
            `Alcool : ${biere.abv ?? "NC"} %`;

        // Amertume
        const ibu = document.createElement("p");
        ibu.textContent =
            `Amertume : ${biere.ibu ?? "NC"} IBU`;

        carte.append(titre, slogan, description, alcool, ibu);

        // Image
        if (biere.image) {
            const image = document.createElement("img");

            image.src = `${API_BASE}/images/${biere.image}`;
            image.alt = biere.name || "Bière";
            image.loading = "lazy";

            image.onerror = () => {
                image.style.display = "none";
            };

            carte.prepend(image);
        }

        catalogue.appendChild(carte);
    });

    statut.textContent =
        `${bieres.length} bière(s) affichée(s).`;
}


// GESTION DU CHARGEMENT

function definirChargement(chargement) {
    boutons.forEach(bouton => {
        bouton.disabled = chargement;
    });
}


// CHARGER LE CATALOGUE DEPUIS L'API


async function chargerCatalogue() {
    definirChargement(true);
    statut.textContent = "Chargement du catalogue...";
    catalogue.innerHTML = "";

    try {
        const url = `${API_BASE}/beers?page=1&per_page=30`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        const bieres = await response.json();

        afficherBieres(bieres);

    } catch (erreur) {
        console.error(erreur);
        statut.textContent =
            "Impossible de charger le catalogue. Vérifiez votre connexion.";

    } finally {
        definirChargement(false);
    }
}



// RECHERCHER UNE BIÈRE AVEC L'API

async function rechercherBieres(nom) {
    if (!nom.trim()) {
        statut.textContent = "Veuillez saisir un nom.";
        return;
    }

    definirChargement(true);
    statut.textContent = "Recherche en cours...";
    catalogue.innerHTML = "";

    try {
        const url = new URL(`${API_BASE}/beers`);

        url.searchParams.set("beer_name", nom.trim());
        url.searchParams.set("page", "1");
        url.searchParams.set("per_page", "30");

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        const bieres = await response.json();

        afficherBieres(bieres);

    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Erreur pendant la recherche.";

    } finally {
        definirChargement(false);
    }
}



// FILTRER LES BIÈRES LOCALEMENT


function filterBeers(nom) {
    const resultat = beers.filter(beer =>
        beer.name.toLowerCase().includes(nom.toLowerCase())
    );

    afficherBieres(resultat);
}



// CHARGER UNE BIÈRE ALÉATOIRE


async function chargerAleatoire() {
    definirChargement(true);
    statut.textContent = "Recherche d'une bière aléatoire...";
    catalogue.innerHTML = "";

    try {
        const url = `${API_BASE}/beers/random`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        const biere = await response.json();

        afficherBieres(
            Array.isArray(biere) ? biere : [biere]
        );

    } catch (erreur) {
        console.error(erreur);
        statut.textContent =
            "Impossible de récupérer une bière.";

    } finally {
        definirChargement(false);
    }
}


// ÉVÉNEMENTS DES BOUTONS

// Bouton : charger le catalogue
boutonCharger.addEventListener("click", chargerCatalogue);

// Formulaire : rechercher une bière
formulaire.addEventListener("submit", event => {
    event.preventDefault();

    // Recherche dans les données locales
    filterBeers(champNom.value);
});

// Bouton : bière aléatoire
boutonAleatoire.addEventListener("click", chargerAleatoire);


// INDEXEDDB - INITIALISATION

function initDB() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open("BeerDB", 1);

        // Création du magasin et de l'index
        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            const objectStore = db.createObjectStore("beers", {
                keyPath: "id"
            });

            objectStore.createIndex("name", "name", {
                unique: false
            });
        };

        // Connexion réussie
        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        // Gestion des erreurs
        request.onerror = (event) => {
            reject(event.target.error);
        };
    });
}


// INDEXEDDB - AJOUTER UNE BIÈRE

function addToDB(db, beer) {
    return new Promise((resolve, reject) => {

        const transaction = db.transaction("beers", "readwrite");
        const store = transaction.objectStore("beers");

        // Ajouter la bière
        store.add(beer);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}


// INDEXEDDB - RÉCUPÉRER LES BIÈRES

function getBeersFromDB(db) {
    return new Promise((resolve, reject) => {

        const transaction = db.transaction("beers", "readonly");
        const request = transaction.objectStore("beers").getAll();

        // Récupération réussie
        request.onsuccess = () => {
            resolve(request.result);
        };

        // Gestion des erreurs
        request.onerror = () => {
            reject(request.error);
        };
    });
}



// INDEXEDDB - ENREGISTRER PLUSIEURS BIÈRES


async function saveBeersToDB(db, beers) {
    for (const beer of beers) {
        await addToDB(db, beer);
    }
}


// CHARGEMENT INITIAL - FETCH + INDEXEDDB


document.addEventListener("DOMContentLoaded", async () => {

    try {
        // Ouvrir la base de données
        db = await initDB();

        console.log("Connexion à BeerDB réussie !");

        // Lire les données locales
        beers = await getBeersFromDB(db);

        // Si la base est vide
        if (beers.length === 0) {

            console.log("Base vide : appel de l'API...");

            // Appeler l'API
            const url = `${API_BASE}/beers?page=1&per_page=30`;

            const response = await fetch(url);

            // Vérifier la réponse HTTP
            if (!response.ok) {
                throw new Error(`Erreur HTTP ${response.status}`);
            }

            // Convertir en JSON
            beers = await response.json();

            // Enregistrer les bières dans IndexedDB
            await saveBeersToDB(db, beers);

            console.log("Bières enregistrées dans IndexedDB !");

        } else {

            console.log("Bières récupérées depuis IndexedDB !");
        }

        // Afficher le catalogue
        afficherBieres(beers);

        console.log("Catalogue chargé :", beers);

    } catch (error) {
        console.error("Erreur lors du chargement :", error);

        statut.textContent =
            "Erreur lors du chargement des bières.";
    }

});

// SERVICE WORKER - ENREGISTREMENT

if ('serviceWorker' in navigator) {
    console.log("bonjour");
    window.addEventListener('load', () => {

        navigator.serviceWorker.register('./sw.js')

            .then(registration => {
                console.log(
                    'Service Worker enregistré !',
                    registration.scope
                );
            })

            .catch(error => {
                console.error(
                    'Erreur lors de l’enregistrement :',
                    error
                );
            });

    });

}