# Leçons
Format : [date] | ce qui a mal tourné | règle pour l'éviter
[2026-12-11] | le CDN image du wiki (static.wikia) refuse les requêtes sans Referer ; contourner a été refusé | ne pas contourner une protection anti-bot : visuels de secours + demander à l'utilisateur
[2026-12-11] | tests curl = 200 alors que la page plantait (erreur en streaming derrière loading.tsx) | vérifier dans le navigateur et les logs du conteneur, pas seulement le code HTTP ; ?1 + paramètres positionnels better-sqlite3 → utiliser des paramètres nommés ; ne pas appeler une fonction d'un fichier 'use client' côté serveur
