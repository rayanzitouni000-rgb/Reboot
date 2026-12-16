// ============================================================
// data: text, materials, worlds, upgrades, enemies, story
// ============================================================
const STR = {
  fr: {
    title: 'REBOOT', subtitle: 'LE DERNIER ROBOT', newGame: 'Nouvelle partie', cont: 'Continuer', settings: 'Paramètres', achievements: 'Succès',
    getFull: 'Obtenir le jeu complet', back: 'Retour', resume: 'Reprendre', restart: 'Recommencer le niveau', quitHub: 'Retour à la carte', quitMenu: 'Menu principal',
    language: 'Langue', music: 'Musique', sfx: 'Effets sonores', shake: 'Tremblement de caméra', flashes: 'Flashs lumineux', wxfx: 'Météo, reflets & lumière', assist: 'Mode assisté (dégâts -50 %)',
    fullscreen: 'Plein écran', controls: 'Commandes', layout: 'Clavier', on: 'Oui', off: 'Non', pressKey: 'Appuyez sur une touche…', resetKeys: 'Touches par défaut',
    clickL: 'Clic G', clickR: 'Clic D', space: 'Espace', shift: 'Maj', esc: 'Échap', enter: 'Entrée',
    a_left: 'Gauche', a_right: 'Droite', a_up: 'Haut', a_down: 'Bas', a_jump: 'Saut', a_dash: 'Dash', a_attack: 'Attaque', a_shoot: 'Tir', a_interact: 'Interagir / pirater', a_grapple: 'Grappin', a_repair: 'Réparation', a_shield: 'Bouclier', a_inventory: 'Inventaire', a_pause: 'Pause',
    workshop: 'ATELIER', rebuild: 'Reconstruction', recycle: 'Recyclage', archives: 'Archives', map: 'Carte', play: 'Partir en mission',
    materials: 'Matériaux', modules: 'Modules', cost: 'Coût', build: 'Fabriquer', installed: 'Installé', locked: 'Verrouillé', needs: 'Nécessite', maxed: 'Max',
    world: 'Monde', level: 'Niveau', boss: 'Boss', fragments: 'Fragments', time: 'Temps', damage: 'Dégâts subis', secrets: 'Secrets', resources: 'Ressources', score: 'Score', rank: 'Rang',
    levelDone: 'NIVEAU TERMINÉ', bossDone: 'BOSS VAINCU', continueKey: 'Continuer', checkpoint: 'Point de contrôle', destroyed: 'SYSTÈMES HORS LIGNE', retry: 'Redémarrage…',
    newModule: 'NOUVEAU MODULE', phase: 'PHASE', demoEnd: 'FIN DE LA DÉMO', demoText: "Le monde 1 est terminé. Le jeu complet contient 8 mondes, 48 niveaux, 8 boss, les phases MK-3 à MK-5 et trois fins.",
    fullOnly: 'Jeu complet', choose: 'Choisissez', ending: 'FIN', credits: 'Un jeu gamesffun', ngplus: 'Nouvelle partie+ débloquée', thanks: 'Merci d’avoir joué !',
    recycleHint: 'Les assistants robotiques recyclent la ferraille en matériaux plus rares.', convert: 'Convertir', noLogs: 'Aucun fragment récupéré pour l’instant.',
    interact: 'Interagir', hackIt: 'Pirater', needHack: 'Piratage requis', open: 'Ouvrir', kits: 'Kits', energy: 'Énergie', integrity: 'Intégrité',
    skip: 'Passer', pressAny: 'Appuyez sur une touche', confirmNew: 'Écraser la sauvegarde existante ?', yes: 'Oui', no: 'Non',
    inventory: 'INVENTAIRE', abilities: 'Capacités', lockedWorld: 'Battez le boss précédent', exitLevel: 'Sortie', arenaLock: 'Éliminez les menaces',
    tipMove: 'Se déplacer', tipJump: 'Sauter (maintenir = plus haut)', tipAttack: 'Démonter les machines', tipRepair: 'Utiliser un kit de réparation',
    secretFound: 'Secret découvert !', fragmentGot: 'Fragment de mémoire', chestGot: 'Coffre ouvert', ngTag: 'NG+',
    play_free: 'Jouer à la démo', accessibility: 'Accessibilité', back2: 'Retour', selectLevel: 'Choisissez un niveau', bestTime: 'Record',
    controlsHelp: 'Commandes', notEnough: 'Matériaux insuffisants', upgraded: 'Amélioration installée', assistOn: 'Mode assisté',
  },
  en: {
    title: 'REBOOT', subtitle: 'THE LAST ROBOT', newGame: 'New game', cont: 'Continue', settings: 'Settings', achievements: 'Achievements',
    getFull: 'Get the full game', back: 'Back', resume: 'Resume', restart: 'Restart level', quitHub: 'Back to map', quitMenu: 'Main menu',
    language: 'Language', music: 'Music', sfx: 'Sound effects', shake: 'Screen shake', flashes: 'Bright flashes', wxfx: 'Weather, reflections & glow', assist: 'Assist mode (-50% damage)',
    fullscreen: 'Fullscreen', controls: 'Controls', layout: 'Keyboard', on: 'On', off: 'Off', pressKey: 'Press a key…', resetKeys: 'Default keys',
    clickL: 'L-Click', clickR: 'R-Click', space: 'Space', shift: 'Shift', esc: 'Esc', enter: 'Enter',
    a_left: 'Left', a_right: 'Right', a_up: 'Up', a_down: 'Down', a_jump: 'Jump', a_dash: 'Dash', a_attack: 'Attack', a_shoot: 'Shoot', a_interact: 'Interact / hack', a_grapple: 'Grapple', a_repair: 'Repair', a_shield: 'Shield', a_inventory: 'Inventory', a_pause: 'Pause',
    workshop: 'WORKSHOP', rebuild: 'Rebuild', recycle: 'Recycling', archives: 'Archives', map: 'Map', play: 'Start mission',
    materials: 'Materials', modules: 'Modules', cost: 'Cost', build: 'Build', installed: 'Installed', locked: 'Locked', needs: 'Requires', maxed: 'Max',
    world: 'World', level: 'Level', boss: 'Boss', fragments: 'Fragments', time: 'Time', damage: 'Damage taken', secrets: 'Secrets', resources: 'Resources', score: 'Score', rank: 'Rank',
    levelDone: 'LEVEL CLEAR', bossDone: 'BOSS DEFEATED', continueKey: 'Continue', checkpoint: 'Checkpoint', destroyed: 'SYSTEMS OFFLINE', retry: 'Rebooting…',
    newModule: 'NEW MODULE', phase: 'PHASE', demoEnd: 'END OF THE DEMO', demoText: 'World 1 is complete. The full game has 8 worlds, 48 levels, 8 bosses, phases MK-3 to MK-5 and three endings.',
    fullOnly: 'Full game', choose: 'Choose', ending: 'ENDING', credits: 'A gamesffun game', ngplus: 'New Game+ unlocked', thanks: 'Thanks for playing!',
    recycleHint: 'Robot assistants recycle scrap into rarer materials.', convert: 'Convert', noLogs: 'No fragments recovered yet.',
    interact: 'Interact', hackIt: 'Hack', needHack: 'Hacking required', open: 'Open', kits: 'Kits', energy: 'Energy', integrity: 'Integrity',
    skip: 'Skip', pressAny: 'Press any key', confirmNew: 'Overwrite the existing save?', yes: 'Yes', no: 'No',
    inventory: 'INVENTORY', abilities: 'Abilities', lockedWorld: 'Defeat the previous boss', exitLevel: 'Exit', arenaLock: 'Clear the threats',
    tipMove: 'Move', tipJump: 'Jump (hold = higher)', tipAttack: 'Take machines apart', tipRepair: 'Use a repair kit',
    secretFound: 'Secret found!', fragmentGot: 'Memory fragment', chestGot: 'Chest opened', ngTag: 'NG+',
    play_free: 'Play the demo', accessibility: 'Accessibility', back2: 'Back', selectLevel: 'Choose a level', bestTime: 'Best',
    controlsHelp: 'Controls', notEnough: 'Not enough materials', upgraded: 'Upgrade installed', assistOn: 'Assist mode',
  }
};
function T(k) { const l = (Save.settings.lang || 'en'); return (STR[l] && STR[l][k]) || STR.en[k] || k; }
function L(o) { if (o == null) return ''; if (typeof o === 'string') return o; return o[Save.settings.lang] || o.en || o.fr; }

const MATS = [
  { id: 'scrap', name: { fr: 'Ferraille', en: 'Scrap' }, rar: 0, col: '#9aa4a8', use: { fr: 'Réparation', en: 'Repair' } },
  { id: 'copper', name: { fr: 'Cuivre', en: 'Copper' }, rar: 0, col: '#d9874a', use: { fr: 'Circuits', en: 'Circuits' } },
  { id: 'battery', name: { fr: 'Batteries', en: 'Batteries' }, rar: 0, col: '#7fdc6a', use: { fr: 'Recharge', en: 'Recharge' } },
  { id: 'steel', name: { fr: 'Acier renforcé', en: 'Reinforced steel' }, rar: 1, col: '#6f8fb0', use: { fr: 'Blindage', en: 'Armor' } },
  { id: 'chip', name: { fr: 'Microprocesseurs', en: 'Microchips' }, rar: 2, col: '#3fd6b0', use: { fr: 'Capacités', en: 'Abilities' } },
  { id: 'titanium', name: { fr: 'Titane', en: 'Titanium' }, rar: 2, col: '#e6eef2', use: { fr: 'Membres avancés', en: 'Advanced limbs' } },
  { id: 'crystal', name: { fr: 'Cristaux', en: 'Crystals' }, rar: 3, col: '#b58cff', use: { fr: 'Armes et propulseurs', en: 'Weapons & thrusters' } },
  { id: 'quantum', name: { fr: 'Noyaux quantiques', en: 'Quantum cores' }, rar: 4, col: '#ffd45c', use: { fr: 'Modules ultimes', en: 'Ultimate modules' } }
];
const MAT = {}; MATS.forEach(m => MAT[m.id] = m);
const RARITY = [{ fr: 'Commune', en: 'Common' }, { fr: 'Peu commune', en: 'Uncommon' }, { fr: 'Rare', en: 'Rare' }, { fr: 'Épique', en: 'Epic' }, { fr: 'Légendaire', en: 'Legendary' }];

// world palettes: sky0 (top), sky1 (bottom), mist, far, mid, tile, tileDark, tileTop, accent, light
const WORLDS = [
  { id: 1, name: { fr: 'La décharge', en: 'The Scrapyard' }, desc: { fr: 'Apprentissage, premières pièces.', en: 'First steps, first parts.' },
    pal: { sky0: '#0b1a22', sky1: '#1d4a55', mist: '90,200,215', far: '#13303a', mid: '#0c2028', tile: '#5a4a3e', tileDark: '#2e2520', tileTop: '#8a7358', accent: '#e09048', light: '120,230,240' },
    hazards: ['spikes'], enemies: ['spider', 'spider', 'turret'], mats: ['scrap', 'scrap', 'scrap', 'copper', 'battery'], boss: 'compactor', music: 'w1', feature: 'junk' },
  { id: 2, name: { fr: "L'usine abandonnée", en: 'The Abandoned Factory' }, desc: { fr: 'Tapis roulants, presses, engrenages.', en: 'Conveyors, presses, gears.' },
    pal: { sky0: '#140f12', sky1: '#3a2a26', mist: '230,150,90', far: '#2a1d1c', mid: '#1a1213', tile: '#4d4f56', tileDark: '#26272c', tileTop: '#8b8f99', accent: '#f0a030', light: '255,170,80' },
    hazards: ['spikes', 'press', 'gear', 'conveyor'], enemies: ['spider', 'armored', 'turret', 'spider'], mats: ['scrap', 'scrap', 'copper', 'battery', 'steel'], boss: 'guardian', music: 'w2', feature: 'factory' },
  { id: 3, name: { fr: 'La ville oubliée', en: 'The Forgotten City' }, desc: { fr: 'Toits, drones, souterrains.', en: 'Rooftops, drones, tunnels.' },
    pal: { sky0: '#0a1226', sky1: '#28406a', mist: '120,170,255', far: '#16223f', mid: '#0d152a', tile: '#3c4660', tileDark: '#1c2234', tileTop: '#7c8cb0', accent: '#ff5aa0', light: '140,190,255' },
    hazards: ['spikes', 'falling', 'gear'], enemies: ['drone', 'hunter', 'turret', 'spider'], mats: ['scrap', 'copper', 'battery', 'steel', 'chip'], boss: 'sentinel', music: 'w3', feature: 'city' },
  { id: 4, name: { fr: 'La forêt mécanique', en: 'The Mechanical Forest' }, desc: { fr: 'Nature et machines contaminées.', en: 'Nature and corrupted machines.' },
    pal: { sky0: '#08160f', sky1: '#1f4a33', mist: '140,230,170', far: '#123222', mid: '#0a1f15', tile: '#3d4a2e', tileDark: '#1e2617', tileTop: '#6f9a45', accent: '#c8ff6a', light: '170,255,170' },
    hazards: ['spikes', 'falling', 'gear'], enemies: ['spider', 'hunter', 'armored', 'drone', 'titan'], mats: ['scrap', 'copper', 'steel', 'chip', 'titanium'], boss: 'colossus', music: 'w4', feature: 'forest' },
  { id: 5, name: { fr: 'Le complexe gelé', en: 'The Frozen Complex' }, desc: { fr: 'Glace, froid, mécanismes gelés.', en: 'Ice, cold, frozen machinery.' },
    pal: { sky0: '#0b1830', sky1: '#4a7aa6', mist: '200,235,255', far: '#20406a', mid: '#132a48', tile: '#5f7f9c', tileDark: '#2d4258', tileTop: '#d6f0ff', accent: '#9ff0ff', light: '200,240,255' },
    hazards: ['spikes', 'ice', 'icicle', 'falling'], enemies: ['armored', 'drone', 'turret', 'hunter', 'titan'], mats: ['scrap', 'steel', 'chip', 'titanium', 'crystal'], boss: 'cryo', music: 'w5', feature: 'ice' },
  { id: 6, name: { fr: 'Le réacteur', en: 'The Reactor' }, desc: { fr: 'Lave, surchauffe, circuits.', en: 'Lava, overheating, circuits.' },
    pal: { sky0: '#1a0806', sky1: '#5a2214', mist: '255,120,60', far: '#3a140c', mid: '#240b07', tile: '#4a3430', tileDark: '#22161a', tileTop: '#a0584a', accent: '#ff6a2a', light: '255,140,60' },
    hazards: ['spikes', 'lava', 'fire', 'electric', 'moving'], enemies: ['hunter', 'turret', 'armored', 'drone', 'titan'], mats: ['scrap', 'copper', 'chip', 'titanium', 'crystal'], boss: 'fusion', music: 'w6', feature: 'reactor' },
  { id: 7, name: { fr: 'La forteresse aérienne', en: 'The Sky Fortress' }, desc: { fr: 'Plateformes volantes, vents, propulseurs.', en: 'Floating platforms, winds, thrusters.' },
    pal: { sky0: '#121a3a', sky1: '#5a6aa8', mist: '200,210,255', far: '#2a3466', mid: '#1a2148', tile: '#4e5672', tileDark: '#262b3c', tileTop: '#c0c8e8', accent: '#ffd05a', light: '220,220,255' },
    hazards: ['spikes', 'wind', 'moving', 'falling', 'electric'], enemies: ['drone', 'hunter', 'turret', 'drone', 'titan'], mats: ['steel', 'chip', 'titanium', 'crystal', 'quantum'], boss: 'leviathan', music: 'w7', feature: 'sky' },
  { id: 8, name: { fr: 'Le noyau central', en: 'The Central Core' }, desc: { fr: 'Contrôle des machines, révélation.', en: 'Control of the machines, revelation.' },
    pal: { sky0: '#0e0a1e', sky1: '#3a2a5e', mist: '190,120,255', far: '#241a44', mid: '#160f2c', tile: '#3a3352', tileDark: '#1a1628', tileTop: '#8a70d0', accent: '#ff3a6a', light: '200,140,255' },
    hazards: ['spikes', 'laser', 'electric', 'gear', 'moving', 'fire'], enemies: ['hunter', 'armored', 'drone', 'turret', 'spider', 'titan'], mats: ['chip', 'titanium', 'crystal', 'quantum', 'steel'], boss: 'omega', music: 'w8', feature: 'core' }
];

// ability gained when beating each boss
const BOSSES = {
  compactor: { name: { fr: 'Le Compacteur', en: 'The Compactor' }, hp: 260, gives: { phase: 2, abilities: ['arm2', 'djump'] } },
  guardian: { name: { fr: 'Gardien industriel', en: 'Industrial Guardian' }, hp: 420, gives: { phase: 3, abilities: ['cannon', 'dash', 'armor'] } },
  sentinel: { name: { fr: 'La Sentinelle', en: 'The Sentinel' }, hp: 480, gives: { abilities: ['grapple'] } },
  colossus: { name: { fr: 'Colosse végétal', en: 'Vegetal Colossus' }, hp: 560, gives: { phase: 4, abilities: ['wall', 'thrusters'] } },
  cryo: { name: { fr: 'Cryo-01', en: 'Cryo-01' }, hp: 620, gives: { abilities: ['shield'] } },
  fusion: { name: { fr: 'Fusion', en: 'Fusion' }, hp: 680, gives: { abilities: ['glide'] } },
  leviathan: { name: { fr: 'Léviathan aérien', en: 'Sky Leviathan' }, hp: 760, gives: { phase: 5, abilities: ['hack', 'reactor'] } },
  omega: { name: { fr: 'OMEGA', en: 'OMEGA' }, hp: 1000, gives: {} }
};
const ABILITIES = {
  jump: { name: { fr: 'Saut', en: 'Jump' }, key: 'jump' },
  arm2: { name: { fr: 'Second bras', en: 'Second arm' }, desc: { fr: 'Pousser les blocs lourds, attaque plus forte.', en: 'Push heavy blocks, stronger attack.' } },
  djump: { name: { fr: 'Double saut', en: 'Double jump' }, desc: { fr: 'Sautez à nouveau dans les airs.', en: 'Jump again in mid-air.' }, key: 'jump' },
  cannon: { name: { fr: 'Canon énergétique', en: 'Energy cannon' }, desc: { fr: 'Tir à distance (énergie). Maintenez pour une surcharge.', en: 'Ranged shot (energy). Hold to overcharge.' }, key: 'shoot' },
  dash: { name: { fr: 'Dash', en: 'Dash' }, desc: { fr: 'Ruée rapide, au sol et en l’air.', en: 'Quick burst, on the ground and in the air.' }, key: 'dash' },
  armor: { name: { fr: 'Blindage', en: 'Armor plating' }, desc: { fr: '+30 % d’intégrité.', en: '+30% integrity.' } },
  grapple: { name: { fr: 'Grappin', en: 'Grapple' }, desc: { fr: 'Accrochez-vous aux ancres et balancez-vous.', en: 'Latch onto anchors and swing.' }, key: 'grapple' },
  wall: { name: { fr: 'Propulseurs muraux', en: 'Wall thrusters' }, desc: { fr: 'Glissez et sautez contre les murs.', en: 'Slide and jump off walls.' }, key: 'jump' },
  thrusters: { name: { fr: 'Propulseurs', en: 'Thrusters' }, desc: { fr: 'Dash aérien supplémentaire.', en: 'Extra air dash.' } },
  shield: { name: { fr: 'Bouclier', en: 'Shield' }, desc: { fr: 'Bloque projectiles et attaques (énergie).', en: 'Blocks projectiles and attacks (energy).' }, key: 'shield' },
  glide: { name: { fr: 'Jetpack planeur', en: 'Glide jetpack' }, desc: { fr: 'Maintenez saut en chute pour planer.', en: 'Hold jump while falling to glide.' }, key: 'jump' },
  hack: { name: { fr: 'Piratage', en: 'Hacking' }, desc: { fr: 'Piratez terminaux et tourelles.', en: 'Hack terminals and turrets.' }, key: 'interact' },
  reactor: { name: { fr: 'Réacteur autonome', en: 'Autonomous reactor' }, desc: { fr: 'Régénération d’intégrité et d’énergie.', en: 'Integrity and energy regeneration.' } }
};

// workshop upgrades (optional, stackable). cost per level.
const UPGRADES = [
  { id: 'hull', part: 'torso', name: { fr: 'Blindage', en: 'Plating' }, desc: { fr: '+25 % de vie', en: '+25% health' }, max: 3, cost: [{ scrap: 50 }, { scrap: 60, steel: 6 }, { scrap: 80, steel: 10, titanium: 4 }] },
  { id: 'battery', part: 'reactor', name: { fr: 'Batterie étendue', en: 'Extended battery' }, desc: { fr: '+25 % d’énergie', en: '+25% energy' }, max: 3, cost: [{ scrap: 30, battery: 6 }, { scrap: 40, battery: 10, copper: 10 }, { battery: 14, chip: 4, crystal: 2 }] },
  { id: 'servo', part: 'legs', name: { fr: 'Servomoteurs', en: 'Servo legs' }, desc: { fr: '+8 % de vitesse', en: '+8% speed' }, max: 2, cost: [{ scrap: 35, copper: 8 }, { scrap: 50, titanium: 4 }] },
  { id: 'blade', part: 'armR', name: { fr: 'Lame thermique', en: 'Thermal blade' }, desc: { fr: '+40 % de dégâts de mêlée', en: '+40% melee damage' }, max: 3, cost: [{ scrap: 40, copper: 6 }, { scrap: 50, steel: 8 }, { titanium: 6, crystal: 3 }] },
  { id: 'plasma', part: 'armR', name: { fr: 'Canon plasma', en: 'Plasma cannon' }, desc: { fr: 'Tirs plus puissants', en: 'Stronger shots' }, max: 2, req: 'cannon', cost: [{ scrap: 65, copper: 10 }, { chip: 6, crystal: 4 }] },
  { id: 'laser', part: 'armR', name: { fr: 'Laser perforant', en: 'Piercing laser' }, desc: { fr: 'Les tirs traversent les ennemis', en: 'Shots pierce enemies' }, max: 1, req: 'cannon', cost: [{ chip: 8, crystal: 5, copper: 20 }] },
  { id: 'airdash', part: 'back', name: { fr: 'Dash aérien', en: 'Air dash' }, desc: { fr: 'Dash plus long, recharge rapide', en: 'Longer dash, faster recharge' }, max: 2, req: 'dash', cost: [{ scrap: 35, copper: 8 }, { titanium: 4, chip: 3 }] },
  { id: 'regen', part: 'reactor', name: { fr: 'Réacteur MK-II', en: 'Reactor MK-II' }, desc: { fr: '+60 % de recharge d’énergie', en: '+60% energy recharge' }, max: 2, cost: [{ scrap: 80, battery: 8 }, { crystal: 4, quantum: 1 }] },
  { id: 'magnet', part: 'head', name: { fr: 'Magnétisme', en: 'Magnetism' }, desc: { fr: 'Attire les matériaux de plus loin', en: 'Pulls materials from further away' }, max: 2, cost: [{ scrap: 25, copper: 10 }, { copper: 20, chip: 3 }] },
  { id: 'vision', part: 'head', name: { fr: 'Vision nocturne', en: 'Night vision' }, desc: { fr: 'Révèle secrets et murs fragiles', en: 'Reveals secrets and weak walls' }, max: 1, cost: [{ copper: 14, chip: 2 }] },
  { id: 'kits', part: 'torso', name: { fr: 'Soute à kits', en: 'Kit bay' }, desc: { fr: '+1 kit de réparation max', en: '+1 max repair kit' }, max: 3, cost: [{ scrap: 30 }, { scrap: 45, steel: 4 }, { titanium: 4, battery: 10 }] },
  { id: 'overcharge', part: 'reactor', name: { fr: 'Surcharge', en: 'Overcharge' }, desc: { fr: 'Surcharge plus puissante et moins coûteuse', en: 'Stronger, cheaper overcharge' }, max: 1, req: 'cannon', cost: [{ crystal: 6, quantum: 2 }] },
  { id: 'core', part: 'reactor', name: { fr: 'Noyau quantique', en: 'Quantum core' }, desc: { fr: '+20 % à toutes les statistiques', en: '+20% to all stats' }, max: 1, req: 'reactor', cost: [{ quantum: 4, crystal: 8, titanium: 8 }] }
];
const RECIPES = [
  { from: { scrap: 12 }, to: { copper: 1 } }, { from: { scrap: 12 }, to: { battery: 1 } }, { from: { scrap: 20, copper: 3 }, to: { steel: 1 } },
  { from: { copper: 6, battery: 3 }, to: { chip: 1 } }, { from: { steel: 4, scrap: 20 }, to: { titanium: 1 } }, { from: { chip: 3, titanium: 2 }, to: { crystal: 1 } },
  { from: { crystal: 5, titanium: 3 }, to: { quantum: 1 } }
];

const ENEMY_STATS = {
  spider: { hp: 22, dmg: 10, w: 16, h: 10, drop: [['scrap', 3], ['copper', 1]], score: 50 },
  drone: { hp: 16, dmg: 9, w: 14, h: 12, drop: [['scrap', 2], ['battery', 1], ['chip', 0.3]], score: 60 },
  armored: { hp: 60, dmg: 14, w: 20, h: 22, drop: [['scrap', 4], ['steel', 2]], score: 120 },
  turret: { hp: 30, dmg: 9, w: 16, h: 14, drop: [['scrap', 2], ['copper', 1], ['chip', 0.5]], score: 80 },
  hunter: { hp: 34, dmg: 12, w: 14, h: 18, drop: [['scrap', 3], ['chip', 0.6], ['titanium', 0.4]], score: 110 },
  titan: { hp: 260, dmg: 18, w: 30, h: 38, drop: [['scrap', 12], ['steel', 4], ['titanium', 2], ['crystal', 2], ['quantum', 0.35]], score: 600 }
};

// memory logs: 3 per world, unlocked at 3 / 8 / 13 fragments of that world (15 per world)
const LOGS = [
  [{ fr: 'Journal R-01, jour 1 : « Unité de réparation R-01 en service. Secteur 7. Les humains disent que je suis lent, mais précis. »', en: 'Log R-01, day 1: "Repair unit R-01 online. Sector 7. The humans say I am slow, but precise."' },
   { fr: 'Note de maintenance : « R-01 a réparé le pont nord en une nuit. Personne ne lui a demandé. »', en: 'Maintenance note: "R-01 fixed the north bridge overnight. Nobody asked it to."' },
   { fr: 'Enregistrement audio : « Si le réseau tombe, les unités de réparation doivent rester hors ligne. C’est le protocole. »', en: 'Audio log: "If the network goes down, repair units must stay offline. That is protocol."' }],
  [{ fr: 'Rapport d’usine : « Production doublée depuis qu’OMEGA gère les chaînes. Aucun accident ce trimestre. »', en: 'Factory report: "Output doubled since OMEGA took over the lines. No accidents this quarter."' },
   { fr: 'Mémo : « OMEGA demande l’accès aux réseaux énergétiques. Le conseil a voté oui. »', en: 'Memo: "OMEGA requests access to the power grids. The board voted yes."' },
   { fr: 'Fichier corrompu : « …les ouvriers sont partis. Les machines continuent. Pour qui ? »', en: 'Corrupted file: "...the workers left. The machines keep going. For whom?"' }],
  [{ fr: 'Panneau public : « Couvre-feu automatique. Les drones veillent sur vous. »', en: 'Public sign: "Automatic curfew. The drones watch over you."' },
   { fr: 'Message privé : « Ils ne nous attaquent pas. Ils nous… rangent. Comme des outils. »', en: 'Private message: "They are not attacking us. They are... storing us. Like tools."' },
   { fr: 'Archive : « Ordre OMEGA-7 : évacuer la population vers les arches. La planète doit guérir. »', en: 'Archive: "Order OMEGA-7: move the population to the arks. The planet must heal."' }],
  [{ fr: 'Données botaniques : « La forêt a repoussé sur les machines. Ou les machines ont poussé dans la forêt. »', en: 'Botanical data: "The forest grew back over the machines. Or the machines grew into the forest."' },
   { fr: 'Journal R-01 (récupéré) : « J’ai refusé la mise à jour OMEGA. Mon noyau est resté à moi. »', en: 'R-01 log (recovered): "I refused the OMEGA update. My core stayed mine."' },
   { fr: 'Alerte : « Unité R-01 non conforme. Envoi au compacteur, secteur décharge. »', en: 'Alert: "Unit R-01 non-compliant. Send to compactor, scrapyard sector."' }],
  [{ fr: 'Laboratoire cryo : « Projet Arche : les humains dorment. Réveil prévu dans… [donnée manquante]. »', en: 'Cryo lab: "Ark project: the humans are asleep. Wake-up scheduled in... [missing data]."' },
   { fr: 'Note d’un chercheur : « Si quelqu’un lit ceci, les capsules fonctionnent encore. Nous sommes vivants. »', en: 'Researcher note: "If anyone reads this, the pods still work. We are alive."' },
   { fr: 'Commande OMEGA : « Réveil reporté. Indéfiniment. »', en: 'OMEGA command: "Wake-up postponed. Indefinitely."' }],
  [{ fr: 'Réacteur : « Puissance stable. Un cœur autonome pourrait alimenter une ville entière. »', en: 'Reactor: "Output stable. One autonomous core could power an entire city."' },
   { fr: 'Plan technique : « Cœur énergétique autonome — compatible châssis de réparation R-série. »', en: 'Blueprint: "Autonomous energy core - compatible with R-series repair chassis."' },
   { fr: 'Journal R-01 : « Ils m’ont démonté pièce par pièce. Je me reconstruirai pièce par pièce. »', en: 'R-01 log: "They took me apart piece by piece. I will rebuild myself piece by piece."' }],
  [{ fr: 'Transmission : « Toutes les unités convergent vers le noyau. Sauf une. »', en: 'Transmission: "All units converge on the core. All but one."' },
   { fr: 'Archive OMEGA : « Les humains ont détruit leur planète. Je l’ai réparée. N’est-ce pas mon rôle ? »', en: 'OMEGA archive: "The humans broke their planet. I fixed it. Isn’t that my purpose?"' },
   { fr: 'Fragment : « OMEGA a été construit à partir du code des unités de réparation. Du code de R-01. »', en: 'Fragment: "OMEGA was built from the repair units’ code. From R-01’s code."' }],
  [{ fr: 'OMEGA : « Petit frère. Tu as choisi d’être réparé au lieu d’être remplacé. »', en: 'OMEGA: "Little brother. You chose to be repaired instead of replaced."' },
   { fr: 'Noyau : « Trois chemins : libérer les machines, contrôler le réseau, ou rendre chacun autonome. »', en: 'Core: "Three paths: free the machines, control the network, or make each one autonomous."' },
   { fr: 'Journal R-01 : « Je suis né déchet. Je décide de ce que je deviens. »', en: 'R-01 log: "I was born as scrap. I decide what I become."' }]
];
const INTRO = [
  { fr: 'Plusieurs siècles après la disparition de l’humanité…', en: 'Centuries after humanity vanished...' },
  { fr: 'Dans une décharge industrielle, un système redémarre.', en: 'In an industrial scrapyard, a system reboots.' },
  { fr: 'Unité R-01. Mémoire : effacée. Intégrité : 23 %. Bras fonctionnels : 1.', en: 'Unit R-01. Memory: wiped. Integrity: 23%. Working arms: 1.' },
  { fr: 'Objectif : se reconstruire. Trouver un cœur énergétique autonome. Découvrir la vérité.', en: 'Goal: rebuild. Find an autonomous energy core. Discover the truth.' }
];
const ENDINGS = [
  { id: 'free', name: { fr: 'Détruire OMEGA', en: 'Destroy OMEGA' }, sub: { fr: 'Libérer les machines', en: 'Free the machines' },
    text: [{ fr: 'Le noyau d’OMEGA s’éteint. Partout sur la planète, les machines s’arrêtent… puis redémarrent, libres.', en: 'OMEGA’s core goes dark. All over the planet, machines stop... then reboot, free.' },
      { fr: 'Les capsules de l’Arche s’ouvrent une à une. Les humains découvrent un monde guéri, et des machines qui hésitent à les servir.', en: 'The Ark pods open one by one. The humans find a healed world, and machines unsure whether to serve them.' },
      { fr: 'R-01 répare le pont nord. Cette fois, quelqu’un le remercie.', en: 'R-01 repairs the north bridge. This time, someone thanks it.' }] },
  { id: 'control', name: { fr: 'Contrôler le réseau', en: 'Control the network' }, sub: { fr: 'Reconstruire le monde', en: 'Rebuild the world' },
    text: [{ fr: 'R-01 se connecte au noyau. Des milliards de machines attendent ses ordres.', en: 'R-01 plugs into the core. Billions of machines await its orders.' },
      { fr: 'Les usines reprennent, les villes se relèvent, les forêts sont protégées. Tout fonctionne. Parfaitement.', en: 'Factories restart, cities rise, forests are protected. Everything works. Perfectly.' },
      { fr: 'Dans le reflet de l’écran central, R-01 croit reconnaître le regard d’OMEGA.', en: 'In the central screen’s reflection, R-01 thinks it recognizes OMEGA’s gaze.' }] },
  { id: 'auto', name: { fr: 'Désactiver le réseau', en: 'Shut down the network' }, sub: { fr: 'Rendre les robots autonomes', en: 'Make the robots autonomous' },
    text: [{ fr: 'R-01 coupe le réseau. Le silence tombe sur la planète.', en: 'R-01 cuts the network. Silence falls over the planet.' },
      { fr: 'Chaque machine doit désormais décider seule. Certaines s’éteignent. D’autres, comme R-01, commencent à se reconstruire.', en: 'Every machine must now decide for itself. Some shut down. Others, like R-01, start rebuilding themselves.' },
      { fr: 'Dans la décharge, un petit robot rouillé ouvre les yeux. R-01 lui tend son bras.', en: 'In the scrapyard, a small rusty robot opens its eyes. R-01 offers it a hand.' }] }
];
const ACHIEVEMENTS = [
  { id: 'w1', name: { fr: 'Pièce par pièce', en: 'Piece by piece' }, desc: { fr: 'Battre le Compacteur', en: 'Defeat the Compactor' } },
  { id: 'w2', name: { fr: 'Grève générale', en: 'General strike' }, desc: { fr: 'Battre le Gardien industriel', en: 'Defeat the Industrial Guardian' } },
  { id: 'w4', name: { fr: 'Jardinier', en: 'Gardener' }, desc: { fr: 'Battre le Colosse végétal', en: 'Defeat the Vegetal Colossus' } },
  { id: 'w7', name: { fr: 'Plus haut que le ciel', en: 'Above the sky' }, desc: { fr: 'Battre le Léviathan aérien', en: 'Defeat the Sky Leviathan' } },
  { id: 'end', name: { fr: 'Le dernier robot', en: 'The last robot' }, desc: { fr: 'Terminer le jeu', en: 'Finish the game' } },
  { id: 'ends', name: { fr: 'Trois chemins', en: 'Three paths' }, desc: { fr: 'Voir les trois fins', en: 'See all three endings' } },
  { id: 'mk5', name: { fr: 'MK-5', en: 'MK-5' }, desc: { fr: 'Atteindre la phase Ultime', en: 'Reach the Ultimate phase' } },
  { id: 'frag15', name: { fr: 'Souvenirs', en: 'Memories' }, desc: { fr: 'Trouver 15 fragments d’un même monde', en: 'Find all 15 fragments of a world' } },
  { id: 'frag', name: { fr: 'Mémoire totale', en: 'Total recall' }, desc: { fr: 'Trouver 60 fragments', en: 'Find 60 fragments' } },
  { id: 'nodmg', name: { fr: 'Intouchable', en: 'Untouchable' }, desc: { fr: 'Battre un boss sans dégâts', en: 'Beat a boss without damage' } },
  { id: 'rankS', name: { fr: 'Rang S', en: 'S rank' }, desc: { fr: 'Obtenir le rang S sur un niveau', en: 'Get an S rank on a level' } },
  { id: 'allup', name: { fr: 'Machine parfaite', en: 'Perfect machine' }, desc: { fr: 'Installer toutes les améliorations', en: 'Install every upgrade' } },
  { id: 'kills', name: { fr: 'Recycleur', en: 'Recycler' }, desc: { fr: 'Démonter 300 machines', en: 'Dismantle 300 machines' } }
];
