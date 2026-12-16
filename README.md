# REBOOT – Le dernier robot

Jeu d'action 2D en solo : le dernier robot libre affronte des hordes de machines sur 8 champs de bataille plats, avec renforts largués du ciel, stratagèmes et extraction.

## Construire

```
python3 build.py
```

Produit `build/full/index.html` (jeu complet) et `build/demo/index.html` (démo). Un seul fichier HTML, sans dépendance réseau : les polices sont intégrées.

## Structure

- `src/` : code du jeu, concaténé dans l'ordre des noms de fichiers.
- `fonts/` : polices [Fontsource](https://github.com/fontsource/fontsource) (SIL OFL 1.1, licences dans le dossier) : Orbitron, Rajdhani, Share Tech Mono.
- `test/` : tests automatiques Playwright (`node test/horde.js`, `node test/fly.js`, `node test/flow.js`, `node test/ui.js`).
- `voice/` : voix radio japonaises (ElevenLabs, voix Yamato) : prise d'origine, découpe (`cut.py`) et répliques (`clips/`).
- `historique-git.bundle` : historique git complet (`git clone historique-git.bundle`).
- `tools/` : installation des paquets Fontsource (`npm install` dans ce dossier).

## Commandes

Flèches/ZQSD se déplacer · Espace sauter (3 appuis = voler) · Maj dash / pleine vitesse en vol · J corps à corps · clic gauche tirer · 1–5 armes · V frappe orbitale · B ravitaillement · R réparation · E interagir.
