// Compares src/data.ts (compiled to dist/data.js) with the Food and Mead tables on
// valheim.weirdgloop.org. Reads only, changes nothing. One line per difference.
// Exit 0: same. Exit 1: differences. Exit 2: the wiki could not be read or its tables changed shape.
//   npm run wiki          against the live wiki
//   node wiki-check.mjs --self   the parser against two fixed rows, no network (part of npm test)
// Compared: which foods and meads exist, biome, health, stamina, eitr, hp/tick, duration, items per
// craft, feast or not, ingredients; for meads batch size, ingredients, duration and cooldown.
// Not compared: stations (the wiki shows them as icons) and the effect wording of meads.
import { ITEMS } from './dist/data.js';

const API = 'https://valheim.weirdgloop.org/api.php?action=parse&prop=wikitext&format=json&formatversion=2&page=';
/** on the wiki's Mead table, but bought from a trader, so not in data.ts (CONTEXT.md, Data) */
const NOT_CRAFTED = ['love potion'];

const key = (s) => s.trim().toLowerCase();
const link = (cell) => /\[\[([^\]|]+)/.exec(cell)?.[1].trim();
const num = (cell) => Number(/\d+/.exec(cell.replace(/<[^>]+>/g, ''))?.[0] ?? 0);
/** seconds: {{Duration|1200|...}}, or a hand-written 50:00 */
const duration = (cell) => {
  const clock = /^(\d+):(\d\d)$/.exec(cell);
  return clock ? 60 * clock[1] + Number(clock[2]) : Number(/\{\{Duration\|(\d+)/.exec(cell)?.[1] ?? NaN);
};
const mats = (cell, re) => Object.fromEntries([...cell.matchAll(re)].map((m) => [key(m.groups.name), Number(m.groups.q)]));
/** table rows as arrays of cells; handles both "a || b" on one line and one "|cell" per line */
const tableRows = (table) =>
  table
    .split(/\n\|-.*/)
    .map((row) => row.trim().replace(/^\{\|.*\n?/, '').split(/[ \t]*(?:\|\||!!)[ \t]*|\n[|!]/).map((c) => c.replace(/^[|!]/, '').trim()))
    .filter((cells) => cells.length > 3);

export function parseFood(wikitext) {
  const out = new Map();
  const list = wikitext.split(/\n==[^=]/)[1] ?? '';
  for (const section of list.split(/\n===/).slice(1)) {
    const biome = section.slice(0, section.indexOf('===')).trim();
    const [head, ...rows] = tableRows(section);
    const col = (name) => head.findIndex((c) => c.replace(/.*\|/, '').trim().toLowerCase().startsWith(name));
    const at = { health: col('health'), stamina: col('stamina'), eitr: col('eitr'), healing: col('healing'), duration: col('duration'), recipe: col('recipe') };
    for (const cells of rows) {
      const name = link(cells[0] ?? '');
      if (!name) continue;
      const recipe = cells[at.recipe] ?? '';
      out.set(key(name), {
        name,
        biome,
        health: num(cells[at.health]),
        stamina: num(cells[at.stamina]),
        eitr: at.eitr < 0 ? 0 : num(cells[at.eitr]),
        healing: num(cells[at.healing]),
        duration: duration(cells[at.duration]),
        yield: Number(/\(x(\d+)\)/.exec(recipe)?.[1] ?? 1),
        feast: /\(10 uses\)/.test(recipe),
        materials: mats(recipe, /\{\{ingredient\|(?<q>\d+)\|(?<name>[^}|]+)/gi),
      });
    }
  }
  return out;
}

export function parseMead(wikitext) {
  const out = new Map();
  const [head, ...rows] = tableRows(wikitext.slice(wikitext.indexOf('{|')));
  const col = (name) => head.findIndex((c) => c.toLowerCase().includes(name));
  const at = { recipe: col('base recipe'), output: col('output'), duration: col('duration'), cooldown: col('cooldown') };
  for (const cells of rows) {
    const name = link(cells[0] ?? '');
    if (!name || NOT_CRAFTED.includes(key(name))) continue;
    out.set(key(name), {
      name,
      yield: num(cells[at.output]),
      duration: duration(cells[at.duration]),
      cooldown: duration(cells[at.cooldown]),
      materials: mats(cells[at.recipe] ?? '', /\{\{Item Link\|(?<name>[^}|]+)\|(?<q>\d+)/gi),
    });
  }
  return out;
}

/** our rows in the wiki's shape */
function ours(kind) {
  return new Map(
    ITEMS.filter((i) => i[kind]).map((i) => {
      const materials = Object.fromEntries(Object.entries(i.recipe?.materials ?? {}).map(([m, q]) => [key(m), q]));
      const y = i.recipe?.yield ?? 1;
      const row = i.food
        ? { name: i.name, biome: i.biome, health: i.food.health, stamina: i.food.stamina, eitr: i.food.eitr, healing: i.food.healing, duration: i.food.duration, yield: y, feast: !!i.food.feast, materials }
        : { name: i.name, yield: y, duration: i.mead.duration, cooldown: i.mead.cooldown, materials };
      return [key(i.name), row];
    }),
  );
}

export function diff(label, mine, wiki) {
  const lines = [];
  for (const [k, w] of wiki) if (!mine.has(k)) lines.push(`${label} on the wiki, not in data.ts: ${w.name}`);
  for (const [k, m] of mine) {
    const w = wiki.get(k);
    if (!w) {
      lines.push(`${label} in data.ts, not on the wiki: ${m.name}`);
      continue;
    }
    for (const f of Object.keys(m)) {
      if (f === 'name') continue;
      const [a, b] = f === 'materials' ? [m, w].map((r) => Object.entries(r.materials).sort().map(([n, q]) => `${q} ${n}`).join(', ')) : [String(m[f]), String(w[f])];
      if (a !== b) lines.push(`${m.name}, ${f}: data.ts ${a || 'none'}, wiki ${b || 'none'}`);
    }
  }
  return lines;
}

async function wikitext(page) {
  const res = await fetch(API + page, { headers: { 'user-agent': 'food-planner-data-check/1.0 (monthly, 2 requests)' } });
  if (!res.ok) throw new Error(`${page}: HTTP ${res.status}`);
  const text = (await res.json()).parse?.wikitext;
  if (typeof text !== 'string') throw new Error(`${page}: no wikitext in the answer`);
  return text;
}

function self() {
  const food = parseFood(`intro
==List of foods==
=== Black Forest ===
{| class="wikitable sortable
|-
! Name !! Icon !! Health !! Stamina !! Eitr
!Total!! Healing<br><small>(hp/tick)</small> !! data-sort-type="number" | Duration !! Recipe !! Source
|-
|[[Queen's Jam]] || [[File:Queen's Jam.png|32px]] || 14 || 40 ||
|54|| 2 || {{Duration|1200|format=M|table=y}} || (x4): {{ingredient|8|Raspberries}}, {{ingredient|6|Blueberries}} || {{image link|Cauldron|size=32px}}1*
|-
|[[Some Feast]]<ref name="feast"/> || [[File:x.png|32px]] || 65 || 65 || 33
|163|| 5 || {{Duration|3000|format=M|table=y}} || (10 uses): {{ingredient|1|Honey}} || x
|}
==Ranked foods==
`);
  const mead = parseMead(`== List of meads ==
{| class="sortable wikitable"
!Name
!Icon
! Mead base
!Mead base recipe
!Recipe output
!Effect
!Duration
!Cooldown
|-
|[[Minor Stamina Mead]]
|[[File:a.png|48px]]
|[[File:b.png|48px|link=b]]
|{{Item Link|Honey|10}}<br>
{{Item Link|Yellow Mushroom|10}}
|6
| 80 stamina
|{{Duration|2}}
|{{Duration|120}}
|-
|[[Love Potion]]
|x
|x
|x
|1
|x
|{{Duration|2}}
|{{Duration|2}}
|}`);
  const want = {
    food: [
      ["queen's jam", { name: "Queen's Jam", biome: 'Black Forest', health: 14, stamina: 40, eitr: 0, healing: 2, duration: 1200, yield: 4, feast: false, materials: { raspberries: 8, blueberries: 6 } }],
      ['some feast', { name: 'Some Feast', biome: 'Black Forest', health: 65, stamina: 65, eitr: 33, healing: 5, duration: 3000, yield: 1, feast: true, materials: { honey: 1 } }],
    ],
    mead: [['minor stamina mead', { name: 'Minor Stamina Mead', yield: 6, duration: 2, cooldown: 120, materials: { honey: 10, 'yellow mushroom': 10 } }]],
  };
  const got = { food: [...food], mead: [...mead] };
  const jam = new Map([["queen's jam", { ...want.food[0][1], stamina: 41 }]]);
  const lines = diff('Food', jam, food);
  const wantLines = ['Food on the wiki, not in data.ts: Some Feast', "Queen's Jam, stamina: data.ts 41, wiki 40"];
  if (JSON.stringify(got) !== JSON.stringify(want) || JSON.stringify(lines) !== JSON.stringify(wantLines)) {
    console.log(`FAIL wiki-check parser\n${JSON.stringify(got)}\n${JSON.stringify(lines)}`);
    process.exit(1);
  }
  console.log('wiki-check parser passes');
}

if (process.argv.includes('--self')) self();
else {
  try {
    const [food, mead] = [parseFood(await wikitext('Food')), parseMead(await wikitext('Mead'))];
    // a renamed heading or column would otherwise read as "everything differs"
    if (food.size < 80 || mead.size < 15 || [...food.values()].some((f) => Number.isNaN(f.duration))) throw new Error(`tables changed shape: ${food.size} foods, ${mead.size} meads parsed`);
    const lines = [...diff('Food', ours('food'), food), ...diff('Mead', ours('mead'), mead)];
    console.log(lines.length ? lines.join('\n') : `same as the wiki: ${food.size} foods, ${mead.size} meads`);
    process.exit(lines.length ? 1 : 0);
  } catch (e) {
    console.log(`could not compare: ${e.message}`);
    process.exit(2);
  }
}
