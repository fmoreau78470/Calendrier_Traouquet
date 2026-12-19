# 🛒 Calendrier Traouquet — diffusion hebdo des permanences

> **Publication hebdo des permanences** — fini les captures d'écran de
> Framagenda à refaire sur le bon ordinateur : la page génère le tableau
> coloré **et** le message WhatsApp du week-end, à copier-coller en deux clics.

## ✅ Récapitulatif : ce qui est en place

| | |
|---|---|
| **Application en ligne** | https://fmoreau78470.github.io/Calendrier_Traouquet/ (ordi **et** mobile) |
| **Code** | https://github.com/fmoreau78470/Calendrier_Traouquet |
| **Fenêtre affichée** | mardi → lundi, par défaut **la semaine à publier** (qui commence le mardi suivant) |
| **Tableau** | cellules colorées 🟢 Permanent.e · 🟡 Joker s'est proposé.e · 🔴 Joker recherché.e · 🟠 Fermeture exceptionnelle (orthographe inclusive) — ou préfixe du titre (`P-`, `J-`, `?`) prioritaire sur la couleur |
| **Image PNG** | bouton « 🖼️ Copier le tableau en image » — prêt pour WhatsApp (netteté 2×, remplace la capture d'écran) ; sur mobile, si le presse-papiers refuse les images (Firefox Android…), ouvre la **feuille de partage Android** (WhatsApp direct) puis, à défaut, télécharge le PNG |
| **Message WhatsApp** | bouton « 📋 Copier le message » — bonjour, planning de la semaine (arrêté au dernier jour ouvert), un 🔴 par joker recherché, formule inclusive accordée au nombre (`Un.e joker est recherché.e pour le/les créneau/x suivant/s…`), gras WhatsApp inclus ; semaine entièrement pourvue → « ✅ Toutes les permanences sont pourvues » + merci nominatif aux jokers (🎉) |
| **Édition des occurrences** | clic sur une cellule du tableau → statut + prénom, **écrits dans Framagenda** via CalDAV (exception limitée à cette date) ; réservé au propriétaire (mot de passe d'application) |
| **Mise à jour des données** | bouton **🔄 Récupérer l'ICS** : proxy Cloudflare interrogé **en premier** (lecture directe Framagenda), proxys publics en secours en parallèle — la première réponse valide gagne |
| **Droits** | lecture seule via le lien de partage Framagenda — toi seul modifies le calendrier |
| **Coût / serveur** | 0 €, aucun serveur dédié (Pages + Actions gratuits) |

## 💡 Recommandations d'usage

1. **Marque-pages sur les deux appareils** : l'URL Pages sur l'ordi *et* le mobile.
2. **iPhone : « Sur l'écran d'accueil »** (Partager → Ajouter à l'écran d'accueil) → la page s'ouvre comme une mini-app, tu n'auras plus jamais besoin de capture d'écran.
3. **⌘⇧R** (rechargement forcé) si la page semble en retard — c'est presque toujours le cache de Firefox ; VSC lui ne cache rien.
4. **Changement de planning tardif dans Framagenda** avant publication : clic sur **🔄 Récupérer l'ICS** pour rafraîchir tout de suite, sans attendre l'Action.
5. **Test rapide après un changement** : bouton image → ⌘V dans un message WhatsApp vierge pour constater que le PNG arrive bien.
6. **Publie samedi idéalement** : le message part au week-end, les jokers ont tout le temps de réagir avant le mardi ; semaine tout couverte → le message est positif et sans demande (🎉).

## Comment ça marche (architecture sans serveur)

```
Framagenda (lecture seule)
   │  export ICS anonyme (CORS bloqué) :
   │  /remote.php/dav/public-calendars/<token>/?export
   ▼
Proxy Cloudflare (perma-ics-proxy.fmoreau78470.workers.dev)
   │  ajoute l'en-tête CORS manquant — source principale
   └ en parallèle (secours) : Framagenda direct + proxys publics,
     la première réponse valide gagne
   ▼
Page GitHub Pages (index.html) : parse, tableau coloré + message
   ▼
« 🖼️ Copier l'image » et/ou « 📋 Copier le message » → WhatsApp
```

Framagenda n'envoie pas d'en-tête CORS : la page ne peut pas lire l'ICS en
direct. Les sources distantes sont interrogées **en parallèle** et la
première réponse ICS valide gagne ; en cas d'échec, les données déjà
affichées sont conservées et l'échec est signalé. Le cache `ics/perma.ics`
du dépôt est volontairement **écarté** par la page : jamais garanti à jour
au moment du clic.

### Proxy Cloudflare (en place, source principale)

`worker/worker.js` est un mini-proxy CORS déployé sur Cloudflare Workers
(gratuit jusqu'à 100 000 requêtes/jour) : il relaye Framagenda en ajoutant
l'en-tête CORS manquant. La page l'interroge **en premier** ; les proxys
publics restent en secours en parallèle, et sans proxy la page fonctionne
quand même.

**Configuration en place :**

- URL du worker : `https://perma-ics-proxy.fmoreau78470.workers.dev` —
  préremplie dans `DEFAULTS.proxyUrl` de `index.html`, **rien à saisir sur
  les appareils** (le champ ⚙️ Réglages → « Proxy Cloudflare » peut rester
  vide : valeur par défaut utilisée).
- Compte Cloudflare : sous-domaine workers.dev `fmoreau78470`
  (Workers & Pages). Sans sous-domaine enregistré, le déploiement crée un
  worker sans URL (« No URLs enabled ») — c'était le blocage initial.
- Secret GitHub : `CLOUDFLARE_API_TOKEN` (Settings → Secrets and variables
  → Actions) — jeton API Cloudflare, permission *Workers Scripts: Edit*.
- Déploiement : GitHub Actions **« Déploiement du proxy Cloudflare »**
  (`.github/workflows/deploy-worker.yml`) — automatique à chaque `git push`
  touchant `worker/`, ou manuel (Actions → Run workflow → branche `main`).
- Test manuel : ouvrir `https://perma-ics-proxy.fmoreau78470.workers.dev`
  → « Paramètre ?url= manquant » (le worker est vivant) ; avec
  `?url=<URL Framagenda encodée>` → l'ICS brut.

En cas de pépin (compte Cloudflare supprimé, jeton expiré…) : la page
retombe automatiquement sur les proxys publics ; seul le refresh peut être
plus lent ou aléatoire.

## Statut d'un évènement : préfixe ou couleur

Le statut est déterminé par un **préfixe en tête de titre** ; sans préfixe, la
couleur Framagenda s'applique (mapping des ⚙️ Réglages). Le préfixe l'emporte
toujours sur la couleur — utile avec un client qui n'affiche pas les couleurs
(Thunderbird). Le préfixe n'apparaît jamais dans le tableau, ni dans l'image :

| Titre | Statut | Couleur |
|---|---|---|
| `P-`, `p -` + prénom | 🟢 Permanent.e | verte |
| `J-`, `j -` + prénom | 🟡 Joker s'est proposé.e | jaune |
| `?` + prénom | 🔴 Joker recherché.e | rouge |
| `?` seul (sans prénom) | 🔴 Joker recherché.e | rouge — affiché **??** |

Espaces et casse tolérés (` P -  Marie` ≡ `p-Marie`). Le tiret est
obligatoire après `P`/`J` ; après `?`, le séparateur est l'espace (tiret
aussi accepté). Un préfixe `P-`/`J-` sans prénom est signalé sous le
tableau et l'évènement est ignoré ; en revanche `?` seul est valide :
joker recherché sans prénom, affiché « ?? » dans le tableau, l'image
et le message WhatsApp.

**Fermeture exceptionnelle** : supprimer une occurrence dans l'agenda
(24/12, 31/12, jours fériés…) se traduit par un `EXDATE` dans l'ICS ;
le tableau affiche alors le créneau en 🟠 orange avec la mention
« Fermeture exceptionnelle » (au lieu du prénom), et ces créneaux ne
comptent pas comme jokers recherchés dans le message WhatsApp.

## Édition des occurrences (CalDAV)

Clic sur une cellule du tableau (hors créneaux vides et fermetures) →
boîte d'édition : statut (🟢 `P-`, 🟡 `J-`, 🔴 `?`) + prénom — la case
prénom est masquée quand « Joker recherché » est coché (le créneau est
alors affiché « ?? »). À
l'enregistrement, la modification est **écrite réellement dans
Framagenda** :

- évènement récurrent : création d'une **exception** (`RECURRENCE-ID` =
  cette date) — les autres semaines ne changent pas ; si une exception
  existe déjà pour cette date, elle est réécrite ;
- évènement non récurrent : le `SUMMARY` de l'évènement est modifié.

Note technique : Framagenda stocke un groupe récurrent (maître + toutes
ses exceptions) dans **un seul objet ICS**. La page récupère donc l'objet
complet (REPORT filtré sur l'UID, collation `i;ascii-casemap` — la seule
acceptée), réécrit le `SUMMARY` du **bon VEVENT** (celui portant le
`RECURRENCE-ID` du jour, ou le bloc maître pour un évènement non
récurrent) et renvoie l'objet entier en `PUT`. Une nouvelle exception est
ajoutée au `VCALENDAR` du groupe, pas dans un objet séparé.

Le tableau et le message WhatsApp se rafraîchissent automatiquement après
l'écriture ; Thunderbird et eTar voient la modification au prochain
rafraîchissement de leur agenda. **Périmètre volontairement limité** :
pas de création, suppression ni fermeture de créneau — tout cela reste
dans le client CalDAV (Thunderbird, eTar), qui gère très bien les
récurrences.

**Configuration (une fois par appareil, ⚙️ Réglages) :**

1. Créer un **mot de passe d'application** dans Framagenda (Paramètres →
   Sécurité → Périphériques et sessions → « Créer un nouveau mot de passe
   d'application ») : Framagenda demande d'abord le **mot de passe de
   compte** pour confirmer, puis **génère et affiche une chaîne aléatoire,
   une seule fois** — c'est elle qu'il faut copier, pas le mot de passe
   principal (qu'on ne peut pas choisir soi-même).
2. Saisir l'identifiant Framagenda (le nom ou l'**adresse email** du
   compte, les deux sont acceptés) et ce mot de passe, puis cliquer sur
   **🔎 Détecter les agendas** et choisir l'agenda, puis *Enregistrer les
   réglages*. Le mot de passe reste dans le `localStorage` de l'appareil ;
   il n'est jamais stocké côté worker.

Côté serveur, le worker relaye les requêtes CalDAV (`PROPFIND`, `REPORT`,
`GET`, `PUT`) vers `framagenda.org` sur sa route `/caldav/…` en ajoutant
les en-têtes CORS — l'authentification Basic transite de la page vers
Framagenda sans être interceptée ni stockée.

## Droits et sécurité

- Lecture seule via le lien de partage ; les adhérents ne peuvent rien modifier.
- Couleurs Framagenda mappées **configurables** dans ⚙️ Réglages
  (`cadetblue` → Vert, `khaki` → Jaune, `palevioletred` → Rouge).
- Le dépôt est **public** : les prénoms du planning y sont visibles, à
  l'image du lien de partage Framagenda. Reverser en privé désactive
  Pages en gratuit.

## Contenu

- `index.html` — l'application (1 fichier, zéro dépendance, zéro build)
- `ics/perma.ics` — ancien cache de l'ICS (plus lu par la page)
- `worker/worker.js` + `worker/wrangler.toml` — le proxy Cloudflare Workers
- `.github/workflows/deploy-worker.yml` — déploiement du proxy sur Cloudflare
- `.github/workflows/update-ics.yml` — mise à jour ven/sam + déclenchement manuel

## Publier une modification

```bash
git add -A && git commit -m "…" && git push   # Pages redéploie en ~1 min
```
