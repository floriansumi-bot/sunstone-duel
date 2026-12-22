/* Open Quest: Sunstone Duel, set 1 "The Sunstone of Hollowmere", card data v0.5.
   fac: H Hollowmere, R Red Fang, N Neutral.  kind: ally, spell, trap, weapon, relic, location, token.
   cost = sun power.  deck = copies in the starter deck (0 = deck-building card).
   tgt = what the effect aims at: enemy (enemy ally or monster), foe (enemy ally), ally (friendly ally), friend (friendly ally or your hero). */
export const VERSION = 'v0.5';
export const HEROES = [
  { id: 'roland', name: 'Roland', sub: 'of the Blackstone Clan', fac: 'H', hp: 28, power: ['Behind My Shield', 'Give one of your allies **Guard**, +1 Attack and +2 health.'], trait: ['Stubborn as Stone', 'Roland takes 1 less damage from enemy allies.'], flavor: '"Ten years on the mountain passes. You\'re nothing new."' },
  { id: 'ilsa', name: 'Ilsa Brightwater', sub: 'Priestess of Lord Barney', fac: 'H', hp: 28, power: ['Healing Word', 'Restore 6 health to your hero or one of your allies. Draw a card.'], trait: ['Morning Blessing', 'When one of your spells takes effect, give one of your allies +2 to Attack and health.'], flavor: '"I\'d rather pray than fight. You\'ve left me no choice."' },
  { id: 'grizznak', name: 'Grizznak', sub: 'Boss of the Red Fang', fac: 'R', hp: 28, power: ['Call the Fang', 'Put two Goblin tokens into play.'], trait: ['Minions! Minions!', 'Once a day, one of your Goblins can take a hit meant for Grizznak, even from a monster.'], flavor: '"The shiny rock is Mine, little heroes!"' },
  { id: 'snag', name: 'Snag', sub: 'Feeder of Wolves', fac: 'R', hp: 28, power: ['Supper for the Wolves', 'Give one of your Beasts +3 to Attack and health, or put two Wolf Pup tokens into play.'], trait: ['Bucket of Scraps', 'When you kill a monster, draw a card.'], flavor: '"Don\'t hurt Snag! Snag just feeds them!"' },
];

const C = [];
const c = (id, name, fac, kind, cost, deck, text, flavor, x = {}) => C.push({ id, name, fac, kind, cost, deck, text, flavor, ...x });
// ---------------------------------------------------------------- Hollowmere
c('tamsin', 'Tamsin', 'H', 'ally', 1, 1, '**Swift**.', '"I could have handled it," she said, once the stirges were dead.', { sub: "Oswin's Granddaughter", tribe: 'Villager', atk: 3, hp: 1, kw: 'swift', one: 1 });
c('pip', 'Pip', 'H', 'ally', 1, 1, '**Hidden**.\nWhen Pip dies, draw a card.', '"I didn\'t tell anyone, \'cause I thought I\'d get in trouble."', { sub: "the Miller's Son", tribe: 'Villager', atk: 1, hp: 1, kw: 'hidden', one: 1 });
c('sacred-flame', 'Sacred Flame', 'H', 'spell', 1, 1, 'Deal 4 Radiant damage to an enemy.', '"Let the light judge you." (Ilsa)', { tribe: 'Radiant', tgt: 'enemy' });
c('potion', 'Healing Potion', 'H', 'spell', 1, 0, 'Restore 6 health to your hero or one of your allies.', 'Maren handed over the last two in the village and forgot to mention that they were the last.', { tribe: 'Item', tgt: 'friend' });
c('lantern', 'Hooded Lantern', 'H', 'relic', 1, 1, "On your turn, discard this to look at the card in the enemy's Mist. You may then call it. Draw a card.", 'The lights out in the marsh are the warm yellow of windows. There are no houses out there.', { tribe: 'Tool' });
c('oswin', 'Oswin', 'H', 'ally', 2, 1, '**Arrival:** Restore 4 health to your hero or one of your allies.', 'He thanked the strangers with a handshake, and went on shaking until Tamsin made him stop.', { sub: "Tamsin's Grandfather", tribe: 'Villager', atk: 2, hp: 4, tgt: 'friend', one: 1 });
c('sedge', 'Mother Sedge', 'H', 'ally', 2, 1, '**Arrival:** Restore another of your allies to full health.', '"Everything on this bench is good for you. Some of it even tastes like it."', { sub: 'Herbwife', tribe: 'Villager', atk: 2, hp: 3, tgt: 'ally', one: 1 });
c('ysolde-captive', 'Ysolde', 'H', 'ally', 2, 1, "Can't attack.\nOnce a day, give another of your allies +2 Attack this turn.", '"About time!" she shouted at her rescuers, through the bars.', { sub: 'Captive', tribe: 'Mage', atk: 0, hp: 5, kw: 'noattack', one: 1 });
c('battleaxe', 'Chipped Battleaxe', 'H', 'weapon', 2, 1, "An ally this hits and doesn't kill is **Prone**.", 'Roland has carried it for ten years. He has been offered better ones and took it personally.', { atk: 3, uses: 2 });
c('shield-faith', 'Shield of Faith', 'H', 'trap', 2, 2, '**Snare:** when an enemy ally attacks.\nStop the attack. That ally is **Prone**.', '"Hold on, everyone. Help is only a word away." (Ilsa)', { tribe: 'Radiant', tgt: 'foe' });
c('ansel', 'Ansel', 'H', 'ally', 3, 1, '**Arrival:** Give +2 Attack to another of your allies or to your Weapon.', '"Nets, nails and hinges, mostly. But I know which end of an axe matters."', { sub: 'the Smith', tribe: 'Villager', atk: 3, hp: 3, tgt: 'ally', one: 1 });
c('jory', 'Jory', 'H', 'ally', 3, 1, '**Arrival:** Draw a card.', '"I came for the eel fair. There is no eel fair. So: everything must go."', { sub: 'Pedlar', tribe: 'Villager', atk: 3, hp: 4, one: 1 });
c('guiding-bolt', 'Guiding Bolt', 'H', 'spell', 3, 2, 'Deal 5 Radiant damage to an enemy. Draw a card.', 'After that the goblin was easy to find. He was the one glowing.', { tribe: 'Radiant', tgt: 'enemy' });
c('hesk', 'Hesk', 'H', 'ally', 4, 1, '**Ranged**.\n**Arrival:** Choose an enemy ally. It is **Prone**.', 'He draws you a map of the marsh and hands it over. "Don\'t drown," he says.', { sub: 'Half-Orc Hunter', tribe: 'Villager', atk: 3, hp: 4, kw: 'ranged', tgt: 'foe', one: 1 });
c('ysolde', 'Ysolde', 'H', 'ally', 4, 1, '**Arrival:** Draw 2 cards.', '"And yes, I took it. Go on, say it."', { sub: "Corwin's Apprentice", tribe: 'Mage', atk: 4, hp: 5, levelup: 'Ysolde, Captive', on: 'ysolde-captive', one: 1 });
c('corwin', 'Corwin', 'H', 'ally', 4, 1, 'At your Dawn, Corwin takes 1 damage.', 'It was no accident, he says. Somebody chose him.', { sub: 'Cursed', tribe: 'Mage', atk: 5, hp: 7, one: 1 });
c('bonfires', 'Light the Bonfires', 'H', 'spell', 4, 1, 'Deal 3 Fire damage to each enemy.', 'They burned the fences first, then the carts, then the furniture.', { tribe: 'Fire' });
c('bless', 'Bless', 'H', 'spell', 4, 1, 'Give each of your allies +1 to Attack and health. Draw a card.', 'Ilsa prays on the jetty at first light. After a bad night, people find reasons to stand near her.', { tribe: 'Blessing' });
c('fisher', 'Lake Spearfisher', 'H', 'ally', 5, 2, '**Ranged**.', 'The far shore has been gone for four days. The eels still need catching.', { tribe: 'Villager', atk: 4, hp: 4, kw: 'ranged' });
c('bryn', 'Bryn Coldwater', 'H', 'ally', 5, 1, 'At your Dusk, restore 2 health to your hero and to each of your allies.', '"You\'ll want gossip. I\'ve got gossip."', { sub: 'Innkeeper', tribe: 'Villager', atk: 4, hp: 6, one: 1 });
c('corwin-healed', 'Corwin', 'H', 'ally', 5, 1, '**Arrival:** Deal 3 Fire damage to an enemy.', 'He opened his eyes, saw Ysolde, and started to laugh, and then to cry.', { sub: 'Curse Broken', tribe: 'Mage', atk: 5, hp: 6, tgt: 'enemy', levelup: 'Corwin, Cursed', on: 'corwin', one: 1 });
c('maren', 'Maren Ashby', 'H', 'ally', 6, 1, '**Guard**.\n**Arrival:** Give each of your other allies +1 to Attack and health.', '"I speak for this village, when it lets me."', { sub: 'Elder of Hollowmere', tribe: 'Villager', atk: 4, hp: 7, kw: 'guard', one: 1 });
c('militia', 'Hollowmere Militia', 'H', 'ally', 6, 2, '**Guard**.', 'Billhooks, eel spears, and one sword that Ansel made for practice.', { tribe: 'Villager', atk: 5, hp: 7, kw: 'guard', levelup: 'any Villager', on: '@Villager' });
c('wildfire', "Corwin's Wildfire", 'H', 'spell', 7, 1, 'Deal 4 Fire damage to each enemy.', 'He had been in bed for weeks. Nobody had thought to take away his staff.', { tribe: 'Fire' });
c('bruna', 'Bruna', 'H', 'ally', 8, 1, '**Guard**.\nYour other allies have +1 Attack.', '"You walk where I walk. You eat when I say. And when I say run, you don\'t ask which way."', { sub: 'Sergeant of Kortega', tribe: 'Dwarf', atk: 6, hp: 8, kw: 'guard', one: 1 });
c('dawnbreak', 'Dawnbreak', 'H', 'spell', 9, 1, 'Deal 5 Radiant damage to each enemy. Restore 8 health to your hero.', '"Even the longest night ends." (Ilsa)', { tribe: 'Radiant' });
c('tracks', 'Tracks in the Mud', 'H', 'spell', 1, 0, 'Look at the top 3 cards of your deck. Take one and put the rest on the bottom.', 'Small boots, light on their feet, heading north. No goblin made these.', { tribe: 'Lore' });
c('holy-water', 'Holy Water', 'H', 'spell', 2, 0, 'Deal 2 Radiant damage to an enemy. Restore 2 health to your hero.', 'Ilsa fills the bottles in the lake at sunrise. Roland has asked twice if it is just lake water.', { tribe: 'Radiant', tgt: 'enemy' });
c('forge', 'Anvil and Hammer', 'H', 'spell', 3, 0, 'Give one of your allies +2 to Attack and health.', 'Ansel charges by the hour, and works faster when there is something in the reeds.', { tribe: 'Item', tgt: 'ally' });
c('torn-page', 'Torn Page', 'H', 'spell', 3, 0, 'Draw 3 cards.', '"It won\'t wake for me. The name must still be up at Kharn\'s Watch. Forgive me."', { tribe: 'Lore' });
c('cider', 'Hot Cider', 'H', 'spell', 3, 0, 'Restore 5 health to your hero and 2 to each of your allies.', "Bryn brings it without being asked, and won't say what else is in it.", { tribe: 'Item' });
c('gate', 'Hold the Gate', 'H', 'spell', 5, 0, 'Give each of your allies **Guard** and +2 health.', 'The dwarves carved faces over the gate to frighten visitors. The goblins painted fangs on them.', { tribe: 'Order' });
// ---------------------------------------------------------------- Red Fang
c('goblin-minion', 'Goblin Minion', 'R', 'ally', 1, 2, '**Cowardly**.', '"Me first! No, you first!"', { tribe: 'Goblin', atk: 2, hp: 2, kw: 'cowardly' });
c('stirge', 'Stirge', 'R', 'ally', 1, 2, '**Flying**.\nWhen this deals damage, restore 1 health to your hero.', 'Each one hums a single note. If you can hear a tune, you are already surrounded.', { tribe: 'Beast', atk: 1, hp: 3, kw: 'flying', weak: 'Radiant' });
c('arrows', 'Red Fang Arrows', 'R', 'spell', 1, 1, 'Deal 4 damage to an enemy.', 'Black fletching, and a red band painted round the shaft. Hesk pulled this one out of a deer.', { tribe: 'Volley', tgt: 'enemy' });
c('grubnik', 'Grubnik', 'R', 'ally', 2, 1, "**Cowardly**.\n**Arrival:** Look at the enemy's hand and Mist.", '"Mercy! Mercy! Grubnik knows things!"', { sub: 'Knows Things', tribe: 'Goblin', atk: 3, hp: 2, kw: 'cowardly', one: 1 });
c('cutthroat', 'Red Fang Cutthroat', 'R', 'ally', 2, 2, '**Hidden**.', 'The rest of the Red Fang shout before they stab. He has asked them to stop.', { tribe: 'Goblin', atk: 3, hp: 2, kw: 'hidden' });
c('wolf', 'Fenwood Wolf', 'R', 'ally', 2, 2, 'This has +1 Attack while you have another Beast.', 'Ribs showing, and a red rag round its neck so that the goblins can tell it from the others.', { tribe: 'Beast', atk: 3, hp: 3, weak: 'Fire' });
c('scimitar', 'Rusted Scimitar', 'R', 'weapon', 2, 1, 'Deals 1 extra damage to allies.', 'There was already blood on it when the goblins found it.', { atk: 2, uses: 2 });
c('ambush', 'False Campfire', 'R', 'trap', 2, 2, '**Snare:** when an enemy ally attacks.\nDeal 4 damage to it before the fight.', 'They left the fire burning, the dice on the blanket and most of a chicken.', { tribe: 'Trick', tgt: 'foe' });
c('goblin-warrior', 'Goblin Warrior', 'R', 'ally', 3, 2, '', '"Your teeth will make a fine necklace."', { tribe: 'Goblin', atk: 4, hp: 4, levelup: 'any Goblin', on: '@Goblin' });
c('archer', 'Red Fang Archer', 'R', 'ally', 3, 2, '**Ranged**.', 'He sits up on the broken wall because the two by the fire cheat at dice.', { tribe: 'Goblin', atk: 4, hp: 3, kw: 'ranged' });
c('torchbearer', 'Goblin Torchbearer', 'R', 'ally', 3, 1, '**Arrival:** Deal 2 Fire damage to an enemy.', 'He has been to Hollowmere once, to look at the roofs.', { tribe: 'Goblin', atk: 3, hp: 2, tgt: 'enemy' });
c('hoard', 'Shiny Hoard', 'R', 'spell', 3, 1, 'Draw 3 cards.', 'Forty-five gold, a silver drinking horn, and a stone lamp that none of them can switch off.', { tribe: 'Loot' });
c('pack', 'The Fenwood Pack', 'R', 'ally', 4, 1, '**Arrival:** Put a Wolf Pup token into play.', "Snag saves them the good scraps. They haven't bitten him since spring.", { tribe: 'Beast', atk: 5, hp: 5, levelup: 'any Beast', on: '@Beast', weak: 'Fire' });
c('brute', 'Red Fang Brute', 'R', 'ally', 4, 2, '**Guard**.', 'The others stand behind him in a fight. He takes it as a compliment.', { tribe: 'Goblin', atk: 4, hp: 6, kw: 'guard' });
c('stolen', 'Stolen in the Night', 'R', 'spell', 4, 0, "Take an enemy Weapon or Relic. If there isn't one, draw 2 cards.", 'The lock on the cradle was opened without a scratch, so nobody blamed the goblins.', { tribe: 'Trick' });
c('rider', 'Goblin on a Wolf', 'R', 'ally', 5, 2, '**Swift**.', 'Nobody asked the wolf. They did ask the goblin, and he said no.', { tribe: 'Goblin', atk: 6, hp: 4, kw: 'swift' });
c('feast', 'Red Fang Feast', 'R', 'spell', 5, 1, 'Restore 2 health to each of your allies. They have +2 Attack this turn.', 'Oswin is missing three goats. The goblins say they found them.', { tribe: 'Revel' });
c('warband', 'Red Fang Warband', 'R', 'spell', 6, 1, 'Put four Goblin tokens into play. Your Goblins have +2 Attack this turn.', '"For the boss! Mostly for the boss!"', { tribe: 'Revel' });
c('crownguard', 'Crown Guard', 'R', 'ally', 7, 1, '**Guard**.\n**Arrival:** Deal 3 damage to an enemy.', "They taste Grizznak's dinner before he does. There have been four of them this year.", { sub: 'of the Red Fang', tribe: 'Goblin', atk: 6, hp: 7, kw: 'guard', tgt: 'enemy', levelup: 'any Goblin', on: '@Goblin' });
c('mire-ogre', 'Mire Ogre', 'R', 'ally', 8, 1, '**Arrival:** Deal 3 damage to an enemy.', 'The Red Fang pay it a goat a week. Last week they were a goat short, and now they are a goblin short.', { sub: 'Paid in Goats', tribe: 'Giant', atk: 7, hp: 9, tgt: 'enemy' });
c('burn', 'Burn the Reed Roofs', 'R', 'spell', 9, 1, 'Deal 3 Fire damage to each enemy and 5 to the enemy hero.', 'From the tower wall it looked like sunrise. The goblins cheered.', { tribe: 'Fire' });
c('mist', 'The Mist Rolls In', 'R', 'spell', 3, 0, 'Your allies become **Hidden**.', 'Fenwood paths are there one moment and gone the next.', { tribe: 'Trick' });
c('crown', 'Bow to the Crown', 'R', 'spell', 3, 0, 'Your Goblins have +2 Attack this turn.', '"Kneel, or be stepped on!" said Grizznak, from the top of a box.', { tribe: 'Revel' });
c('red-forge', 'Red Fang Forge', 'R', 'spell', 4, 0, 'Give two of your allies +1 Attack and +2 health.', 'They have hammered that breastplate for a week. It is still three sizes too big for Grizznak.', { tribe: 'Item', tgt: 'ally' });
// ---------------------------------------------------------------- Neutral
c('sunstone', 'The Sunstone', 'N', 'relic', 3, 0, 'Count your day as 2 higher.\nAt your Dusk, your hero takes 1 damage.', 'It burned in the shrine for two hundred years, and held back the mist. Three nights ago it vanished.', { sub: 'Cracked', tribe: 'Artefact', deckH: 1, deckR: 1, one: 1 });
c('aurel', 'Aurel', 'N', 'relic', 5, 0, 'Count your day as 2 higher.\nAt your Dusk, restore 2 health to your hero.', 'The dwarves cut its name into the tower wall. Reading it does nothing. You have to sing it.', { sub: 'the Calmed Stone', tribe: 'Artefact', levelup: 'The Sunstone', on: 'sunstone', one: 1 });
c('shard', 'Golden Shard', 'N', 'spell', 4, 0, 'Your hero takes 3 damage. You may invoke two extra cards this turn.', 'When the stone split in two, this piece was still warm.', { tribe: 'Item' });
c('market', 'Market Day', 'N', 'spell', 4, 0, 'Restore 4 health to your hero. Draw 2 cards.', 'Salt, lamp oil, onions, and more eels than anyone came for.', { tribe: 'Trade' });

export const CARDS = C;
export const LOCATIONS = [
  ['loc-square', 'Hollowmere Square', 'At your Dawn, restore 1 health to your hero.', 'BRAVE SOULS WANTED. HOLLOWMERE PAYS IN SILVER AND GRATITUDE. Someone has scratched underneath: "mostly gratitude".'],
  ['loc-inn', 'The Drowned Duck', 'When you rest, draw 2 cards instead of 1.', '"What I haven\'t had in three days is one cheerful face in this room." (Bryn)'],
  ['loc-fenwood', 'The Fenwood', 'A player who kills a monster draws a card.', 'Black water, drowned trees, and crows that watch from the dead branches.'],
  ['loc-kennel', 'The Kennel', 'Allies with sun power 1 or 2 get +1 to Attack and health when they arrive.', 'It reeks of dog from two rooms away. Snag says you stop noticing.'],
  ['loc-mill', 'The Mill', 'When a card of yours comes out of the Mist at your Dawn, draw a card.', 'Pip hid behind the flour sacks for two days before anyone thought to ask him what he had seen.'],
  ['loc-watch', "Kharn's Watch", 'Allies with **Guard** get +2 health when they arrive.', 'The top half was sheared off long ago. The goblins live in what was left.'],
  ['loc-hall', 'The Hall of Faces', 'The player who loses a call takes 2 extra damage.', 'Six dwarf statues: joy, anger, grief, fear, pride, and one that is simply asleep.'],
  ['loc-door', 'The Deep Door', 'Both players count their day as 1 higher. At your Dusk, your hero takes 1 damage.', 'Something on the other side knocks three times, then waits.'],
].map(([id, name, text, flavor]) => ({ id, name, text, flavor, fac: 'N', kind: 'location' }));

export const TOKENS = [
  { id: 'tok-goblin', name: 'Goblin', fac: 'R', kind: 'token', tribe: 'Goblin', cost: 0, atk: 1, hp: 1, text: '', flavor: '"Eek! Uh... charge?"', art: 'goblin-minion' },
  { id: 'tok-pup', name: 'Wolf Pup', fac: 'R', kind: 'token', tribe: 'Beast', cost: 0, atk: 2, hp: 1, text: '', flavor: 'Snag has named every one of them Snag.', art: 'wolf-pup' },
  { id: 'tok-wolf', name: 'Tamed Wolf', fac: 'N', kind: 'token', tribe: 'Beast', cost: 0, atk: 3, hp: 3, text: '', flavor: "It follows you at a distance and won't eat while you are looking.", art: 'wolf' },
];

const m = (id, name, sub, tier, atk, hp, text, bounty, weak, kw, flavor) => ({ id, name, sub, tier, atk, hp, text, bounty, weak, kw, flavor, fac: 'W', kind: 'monster' });
export const MONSTERS = [
  m('m-stirges', 'Mist Stirges', 'a swarm', 1, 3, 4, '**Flying**.', 'Restore 3 health to your hero and draw a card.', 'Radiant', 'flying', 'In the village square they were the size of a fist.'),
  m('m-alpha', 'Fenwood Alpha', 'dire wolf', 1, 4, 5, 'An ally it strikes is **Prone**.', 'Put the Tamed Wolf token into play.', 'Fire', '', 'There is no red rag round its neck. Snag tried once.'),
  m('m-wisp', "Will-o'-Wisp", 'marsh light', 1, 3, 4, "Spells can't hurt it.", 'Count your day as 2 higher this turn.', 'Radiant', '', 'From a distance it looks like a lit window. Travellers have tried to knock.'),
  m('m-eel', 'The Old Eel', 'giant eel', 1, 3, 6, 'An ally it strikes is **Prone**.', 'Restore 6 health to your hero.', '', '', 'Nobody has told Jory why the eel fair was called off.'),
  m('m-troll', 'Bog Troll', '', 2, 5, 7, 'At night, it gets back 2 health.', 'Give each of your allies +1 to Attack and health.', 'Fire', '', "The scar from the fire is the only part of it that hasn't grown back."),
  m('m-spider', 'Marsh Spider', 'giant spider', 2, 4, 7, "A Guard it strikes can't hit back.", 'Draw 3 cards.', 'Fire', '', "Its webs hang across the old road, at about the height of a rider's neck."),
  m('m-ghoul', 'Ghoul of the Drowned Mill', '', 2, 4, 7, 'When it kills an ally, it gets back all its health.', 'Return the ally with the most sun power from your discard pile to your hand.', 'Radiant', '', 'Hollowmere built its new mill well away from the water.'),
  m('m-owlbear', 'Owlbear', '', 2, 6, 7, 'This ignores **Guard** and strikes the ally with the most Attack.', 'You may invoke an extra card this turn.', '', '', 'Old Tobin swears that it hooted first. He left the wagon.'),
  m('m-sentry', "Kharn's Last Sentry", 'dwarf wight', 3, 6, 9, 'Takes 1 less damage from each attack.', 'Give each of your allies +2 to Attack and health.', 'Radiant', '', 'His orders were to open the door only to kin. He asks everyone, in dwarvish, and waits for the answer.'),
  m('m-ogre', 'Ogre of the Old Road', '', 3, 8, 9, '', 'Deal 5 damage to the enemy hero.', '', '', 'It stops every cart and holds out a hand. Nobody has worked out what it wants.'),
  m('m-hag', 'Fenwood Hag', '', 3, 5, 9, 'When it strikes, that player also discards a random card.', 'The enemy discards 2 cards. You draw 2.', 'Fire', '', 'She sold a fisherman a full net for his name. He is still looking for it.'),
  m('m-dragon', 'Mirewing', 'young black dragon', 3, 7, 9, "**Flying**.\nWhen it strikes, that player's allies take 1 damage each.", 'Restore 6 health to your hero and draw 2 cards.', 'Radiant', 'flying', 'Corwin says that forty is young for a dragon.'),
];

export const BY_ID = {};
for (const x of [...C, ...TOKENS, ...LOCATIONS, ...MONSTERS, ...HEROES]) BY_ID[x.id] = x;
/* index used to write decks compactly in the network messages */
export const POOL = C.map((x) => x.id);
export const starter = (fac) => C.flatMap((x) => Array((x.fac === fac ? x.deck : 0) + (x['deck' + fac] || 0)).fill(x.id));
export const FAC_NAME = { H: 'Hollowmere', R: 'Red Fang', N: 'Neutral', W: 'The Wilds' };
export const REMIND = {
  Guard: "While it is upright, enemies can't attack its hero.", Swift: 'Can attack the day it arrives.', Hidden: "Can't be attacked or chosen by the enemy until it attacks. Until then it isn't on watch and can't Guard.",
  Ranged: 'Takes no damage back when it attacks, except from Ranged.', Flying: 'Ignores Guard and allies on watch when it attacks.', Cowardly: 'Goes back to your hand when it dies.',
  Prone: "Can't attack, Guard or be on watch until the end of its owner's next turn.",
  Arrival: 'Happens when the card comes into play from your hand, from the Mist or by rising from another card.', Snare: 'Only works from the Mist, and is never a bluff.',
};
