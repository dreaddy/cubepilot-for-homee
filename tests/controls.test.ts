import assert from 'node:assert/strict';
import test from 'node:test';
import { controlDirectory, matchesName } from '../mcp/src/controls.ts';
import { nodeView } from '../packages/homee-client/src/views.ts';
import type { HomeeNode } from '../packages/homee-client/src/types.ts';

function relay(id: number) {
  return nodeView({
    id, name: `Relais+${id}`, phonetic_name: 'Leselampe%2C+B%C3%BCcherlicht',
    attributes: [
      { id: 11, type: 1, editable: 1, instance: 1, name: 'Links' },
      { id: 12, type: 1, editable: 1, instance: 2, name: 'Rechts' },
      { id: 13, type: 3, editable: 0 },
    ],
  } as HomeeNode);
}

const nodes = [relay(1), relay(2), { ...relay(3), attributes: [] }];
const groups = [
  { id: 4, name: 'Büro', phoneticName: 'Arbeitszimmer', nodeIds: [1, 1, 3] },
  { id: 5, name: 'Lampen', nodeIds: [1, 2] },
];

test('Gleiche Rufnamen lassen sich über die Gruppe eingrenzen', () => {
  assert.equal(nodes[0].phoneticName, 'Leselampe, Bücherlicht');
  assert.equal(controlDirectory(nodes, groups, 'BÜCHER').length, 2);
  assert.deepEqual(controlDirectory(nodes, groups, 'leselampe', 4).map((n) => n.id), [1]);
  assert.deepEqual(controlDirectory(nodes, groups, undefined, 99), []);
  assert.equal(matchesName({ name: 'Relais 1' }, 'relais'), true);
});

test('Gruppenrufname findet nur steuerbare Geräte, mit allen Kanälen und ohne Messwerte', () => {
  const found = controlDirectory(nodes, groups, 'arbeitszimmer');
  assert.equal(found.length, 1);
  assert.deepEqual(found[0].groups.map((g) => g.name), ['Büro', 'Lampen']);
  assert.deepEqual(found[0].controls.map((a) => [a.id, a.instance, a.name]), [[11, 1, 'Links'], [12, 2, 'Rechts']]);
  assert.equal('value' in found[0].controls[0], false);
  assert.equal(controlDirectory(nodes, []).length, 2);
});
