'use strict';
// Generates rules/rules.json from curated lists. Sources:
//  - Runeword tiers: maxroll.gg/d2/tierlists/runeword-tier-list (May 2024; D/F folded into C)
//  - Unique/set value groups: purediablo.com/strategy/what-diablo-2-resurrected-items-to-keep
// Run: node scripts/rules/make-rules.js  (prints names that don't match game data)
const fs = require('fs');
const path = require('path');
const { loadGameData } = require('../../src/core/gamedata');
const { normalize } = require('../../src/core/fuzzy');

const split = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const groups = {
  S: split("Annihilus, Arachnid Mesh, Bul-Kathos' Wedding Band, Harlequin Crest, Hellfire Torch, Mara's Kaleidoscope, Rainbow Facet, Skin of the Vipermagi, The Stone of Jordan, Wisp Projector, War Traveler, Crown of Ages, Death's Fathom, Death's Web, Eschuta's Temper, Griffon's Eye, Nightwing's Veil, Ormus' Robes, Tal Rasha's Adjudication, Tal Rasha's Guardianship"),
  A: split("Blade of Ali Baba, Chance Guards, Gheed's Fortune, Goldwrap, Nagelring, Skullder's Ire, The Oculus, Andariel's Visage, Crown of Thieves, Duriel's Shell, Giant Skull, Guillaume's Face, Shaftstop, Stealskull, The Reaper's Toll, Vampire Gaze, Dracul's Grasp, Gore Rider, Herald of Zakarum, Highlord's Wrath, Immortal King's Soul Cage, Metalgrid, Raven Frost, Ribcracker, Sandstorm Trek, Shadow Dancer, Steelrend, Stormlash, Tomb Reaver, Verdungo's Hearty Cord, Aldur's Advance, Boneflame, Boneshade, Homunculus, Magefist, Ondal's Wisdom, Thunderstroke, Titan's Revenge, Angelic Halo, Angelic Wings, Immortal King's Stone Crusher, Immortal King's Will, Laying of Hands, M'avina's Caster, M'avina's True Sight, Natalya's Soul, Tal Rasha's Fine-Spun Cloth, Trang-Oul's Claws, Trang-Oul's Girth"),
  B: split("Arkaine's Valor, Arreat's Face, Cerebus' Bite, Guardian Angel, Heaven's Light, Lightsabre, Schaefer's Hammer, Stormshield, String of Ears, Waterwalk, Darkforce Spawn, Head Hunter's Glory, Jalal's Mane, Kira's Guardian, Lacerator, Marrowwalk, Razortail, Silkweave, Thundergod's Vigor, Warshrike, Windforce, Wizardspike, Cow King's Hide, Cow King's Horns, Cow King's Hooves, Gull, Griswold's Valor, Milabrega's Orb, Sander's Paragon, Tancred's Hobnails, Tancred's Weird, Tarnhelm, Vidala's Fetlock, Vidala's Snare, Azurewrath, Boneflesh, Bonehew, Crow Caw, Darkglow, Griswold's Heart, Haemosu's Adamant, Hawkmail, Hwanin's Justice, Kelpie Snare, Leviathan, Rattlecage, Sazabi's Ghost Liberator, Spire of Honor, Tal Rasha's Horadric Crest, The Battlebranch, The Gladiator's Bane, Undead Crown, Veil of Steel, Witchwild String, Woestave, Wormskull, Atma's Scarab, The Cranium Basher, Buriza-Do Kyanon, Demon Limb, Dwarf Star, Goblin Toe, Goldskin, Halaberd's Reign, Heart Carver, Hotspur, Infernostride, Moser's Blessed Circle, Nature's Peace, Nightsmoke, Nokozan Relic, Peasant Crown, Raven Claw, Rune Master, The Rising Sun, Saracen's Chance, Seraph's Hymn, Silks of the Victor, Spellsteel, Telling of Beads, The Cat's Eye, The Eye of Etlich, Widowmaker, Wolfhowl"),
  // patch 3.3 buffed these; old guide lists them as trash, so lift to C until re-rated
  C: split("Bloodletter, Rogue's Bow, Blinkbat's Form, Angelic Mantle, Angelic Sickle"),
  D: split("Atma's Wail, Biggin's Bonnet, Black Hades, Blackhorn's Face, Blackoak Shield, Bladebuckle, Bverrit Keep, Coif of Glory, Corpsemourn, Darksight Helm, Demonhorn's Edge, Dragonscale, Duskdeep, Gerke's Sanctuary, Ghoulhide, Gravepalm, Greyform, Gloom's Trap, Gorefoot, Heavenly Garb, Howltusk, Iceblink, Iron Pelt, Lance Guard, Lenymo, Medusa's Gaze, Pelta Lunata, Skin of the Flayed One, Snakecord, Sparking Mail, Spike Thorn, Spirit Forge, Spirit Keeper, Steel Carapace, Steel Shade, Stormchaser, Stormguild, Swordback Hold, The Centurion, The Face of Horror, Toothrow, Treads of Cthon, Umbral Disk, Visceratuant, Venom Grip, Venom Ward, Carrion Wind, Manald Heal, The Mahim-Oak Curio, Arioc's Needle, Athena's Wrath, Axe of Fechmar, Bane Ash, Baezil's Vortex, Bing Sz Wang, Blackbog's Sharp, Blackleach Blade, Blacktongue, Bladebone, Blastbark, Blood Raven's Charge, Bloodmoon, Bloodthief, Bloodrise, Boneslayer Blade, Brainhew, Carin Shard, Chromatic Ire, Cliffkiller, Cloudcrack, Coldkill, Coldsteel Eye, Crainte Vomir, Cranebeak, Culwen's Point, Dark Clan Crusher, Deathbit, Deathspade, Demon's Arch, Demon Machine, Dimoak's Hew, Djinn Slayer, Doomslinger, Eaglehorn, Earth Shifter, Endlesshail, Ethereal Edge, Executioner's Justice, Felloak, Firelizard's Talons, Flamebellow, Fleshrender, Frostwind, Gimmershred, Ginther's Rift, Ghostflame, Gravenspine, Grim's Burning Dead, Griswold's Edge, Gleamscythe, Goreshovel, Guardian Naga, Gut Siphon, Hand of Blessed Light, Headstriker, Hellcast, Hellclap, Hellrack, Hellplague, Hexfire, Hone Sundan, Horizon's Tornado, Humongous, Husoldal Evo, Ichorsting, Ironstone, Islestrike, Kinemil's Awl, Knell Striker, Lance of Yaggai, Langer Briser, Leadcrow, Lycander's Aim, Lycander's Flank, Magewrath, Messerschmidt's Reaver, Moonfall, Nord's Tenderizer, Pierre Tombale Couant, Plague Bearer, Pluckeye, Pompeii's Wrath, Pus Spitter, Radament's Sphere, Rakescar, Razor's Edge, Razortine, Riphook, Ripsaw, Rusthandle, Serpent Lord, Shadowfang, Shadow Killer, Skewer of Krintiz, Skull Splitter, Skystrike, Skull Collector, Soul Harvest, Soulfeast Tine, Soulflay, Spineripper, Spire of Lazarus, Steel Pillar, Steeldriver, Steelgoad, Stone Crusher, Stoneraven, Stormeye, Stormrider, Stormspike, Stormspire, Stormstrike, Stoutnail, Sureshrill Frost, Swordguard, The Atlantean, The Chieftain, The Diggler, The Dragon Chang, The Fetid Sprinkler, The Gavel of Pain, The General's Tan Do Li Ga, The Grim Reaper, The Impaler, The Iron Jang Bong, The Jade Tan Do, The Meat Scraper, The Minotaur, The Patriarch, The Salamander, The Scalper, The Tannr Gorerod, The Vile Husk, Todesfaelle Flamme, Torch of Iro, Ume's Lament, Viperfork, Warlord's Trust, Witherstring, Zakarum's Hand, Aldur's Deception, Aldur's Rhythm, Aldur's Stony Gaze, Arcanna's Deathwand, Arcanna's Flesh, Arcanna's Head, Arcanna's Sign, Bul-Kathos' Sacred Charge, Bul-Kathos' Tribal Guardian, Cathan's Mesh, Cathan's Rule, Cathan's Seal, Cathan's Sigil, Cathan's Visage, Civerb's Cudgel, Civerb's Icon, Civerb's Ward, Cleglaw's Claw, Cleglaw's Pincers, Cleglaw's Tooth, Taebaek's Glory, Dangoon's Teaching, Ondal's Almighty, Dark Adherent, Rite of Passage, Hwanin's Refuge, Hwanin's Splendor, Isenhart's Case, Isenhart's Horns, Isenhart's Lightbrand, Isenhart's Parry, Milabrega's Diadem, Milabrega's Robe, Milabrega's Rod, Naj's Circlet, Sazabi's Cobalt Redeemer, Tancred's Crowbill, Tancred's Skull, Tancred's Spine, Vidala's Ambush, Vidala's Barb"),
};
const rw = {
  S: split("Call to Arms, Enigma, Flame, Fortitude, Grief, Heart of the Oak, Infinity, Insight, Last Wish, Mosaic, Phoenix, Spirit, Stealth"),
  A: split("Ancient's Pledge, Beast, Breath of the Dying, Bulwark, Chains of Honor, Crescent Moon, Doom, Dream, Edge, Hustle (weapon), Leaf, Lore, Oath, Obedience, Plague, Rhyme, Smoke, Treachery, White, Wisdom"),
  B: split("Black, Bramble, Cure, Dragon, Duress, Exile, Faith, Hand of Justice, Harmony, Hustle (armor), Ice, Lawbringer, Memory, Metamorphosis, Obsession, Peace, Pride, Sanctuary, Unbending Will, Wealth"),
};
const goodBases = [
  ['Monarch', [4], 'Spirit, Exile'], ['Crystal Sword', [4, 5], 'Spirit, Call to Arms'], ['Phase Blade', [5], 'Grief, Breath of the Dying'],
  ['Berserker Axe', [5], 'Grief, Breath of the Dying, Death'], ['Flail', [4, 5], 'Heart of the Oak, Call to Arms'],
  ['Thresher', [4], 'Insight, Infinity (merc)'], ['Giant Thresher', [4], 'Insight, Infinity (merc)'],
  ['Cryptic Axe', [4], 'Insight, Infinity (merc)'], ['Great Poleaxe', [4], 'Insight, Infinity (merc)'],
  ['Colossus Voulge', [4], 'Insight, Infinity (merc)'], ['Archon Plate', [3, 4], 'Enigma, Chains of Honor, Fortitude'],
  ['Dusk Shroud', [3, 4], 'Enigma, Chains of Honor, Fortitude'], ['Wyrmhide', [3, 4], 'Enigma, Chains of Honor'],
  ['Mage Plate', [3], 'Enigma'], ['Sacred Targe', [4], 'Spirit, Dream, Exile'], ['Vortex Shield', [4], 'Spirit, Dream, Exile'],
  ['Kurast Shield', [4], 'Spirit, Dream'], ['Zakarum Shield', [4], 'Spirit, Dream'], ['Quilted Armor', [2], 'Stealth (đầu game)'],
  ['Leather Armor', [2], 'Stealth (đầu game)'], ['Broad Sword', [4], 'Spirit (đầu game)'], ['Bone Visage', [3], 'Dream'],
  ['War Pike', [6], 'Last Wish'], ['Hydra Bow', [5], 'Faith (merc)'],
];

const gd = loadGameData();
const known = new Set([...gd.uniques, ...gd.sets].map((u) => normalize(u.name)));
const knownRw = new Set(gd.runewords.map((r) => normalize(r.name)));
const knownBase = new Set(gd.bases.map((b) => normalize(b.name)));
const uniqueTiers = {};
for (const [tier, names] of Object.entries(groups)) for (const n of names) {
  if (!known.has(normalize(n))) console.warn('unique/set not in data:', n);
  if (!uniqueTiers[n]) uniqueTiers[n] = tier;
}
const runewordTiers = {};
for (const [tier, names] of Object.entries(rw)) for (const n of names) {
  if (!knownRw.has(normalize(n))) console.warn('runeword not in data:', n);
  runewordTiers[n] = tier;
}
for (const [n] of goodBases) if (!knownBase.has(normalize(n))) console.warn('base not in data:', n);

const rules = {
  patch: '3.3',
  sources: ['https://maxroll.gg/d2/tierlists/runeword-tier-list', 'https://www.purediablo.com/strategy/what-diablo-2-resurrected-items-to-keep'],
  uniqueTiers, // uniques and set items share one table
  runeMinKeepRank: 20,
  runewordTiers,
  goodBases: goodBases.map(([name, sockets, note]) => ({ name, sockets, note })),
  valuableAffixes: {
    jewel: ['dmg%', 'swing1', 'swing2', 'swing3', 'res-all', 'dmg-max'],
    charm: ['skilltab', 'hp', 'res-all', 'mag%', 'move1', 'move2', 'move3'],
    rare: ['cast1', 'cast2', 'cast3', 'move1', 'move2', 'move3', 'res-all', 'allskills', 'skilltab', 'swing1', 'swing2', 'swing3', 'str', 'dex', 'hp', 'mag%', 'dmg%'],
    magic: ['skilltab', 'allskills', 'cast1', 'cast2', 'cast3', 'swing1', 'swing2', 'swing3', 'res-all', 'hp', 'mag%', 'move1', 'move2', 'move3'],
  },
};
fs.writeFileSync(path.join(__dirname, '../../rules/rules.json'), JSON.stringify(rules, null, 1));
console.log('uniques/sets rated:', Object.keys(uniqueTiers).length, 'runewords rated:', Object.keys(runewordTiers).length);
