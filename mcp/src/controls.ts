import type { NodeView } from '../../packages/homee-client/src/views.ts';

export interface Group {
  id: number;
  name: string;
  phoneticName?: string;
  nodeIds: number[];
}

// Rufnamen nicht aufteilen oder einzelnen Kanälen zuordnen.
export function matchesName(item: { name: string; phoneticName?: string }, search?: string) {
  const term = search?.trim().toLowerCase();
  return !term || item.name.toLowerCase().includes(term) || !!item.phoneticName?.toLowerCase().includes(term);
}

export function controlDirectory(nodes: NodeView[], groups: Group[], search?: string, groupId?: number) {
  const memberships = new Map<number, Omit<Group, 'nodeIds'>[]>();
  for (const { id, name, phoneticName, nodeIds } of groups) {
    if (groupId !== undefined && id !== groupId) continue;
    const group = { id, name, ...(phoneticName && { phoneticName }) };
    for (const nodeId of new Set(nodeIds)) {
      const list = memberships.get(nodeId) ?? [];
      list.push(group);
      memberships.set(nodeId, list);
    }
  }

  return nodes.flatMap((node) => {
    const groups = memberships.get(node.id) ?? [];
    if (groupId !== undefined && !groups.length) return [];
    if (!matchesName(node, search) && !groups.some((g) => matchesName(g, search))) return [];
    const controls = node.attributes.filter((a) => a.editable).map((a) => ({
      id: a.id, type: a.typeName, ...(a.name && { name: a.name }), instance: a.instance,
      min: a.min, max: a.max, step: a.step, ...(a.unit && { unit: a.unit }),
    }));
    if (!controls.length) return [];
    return [{
      id: node.id, name: node.name, ...(node.phoneticName && { phoneticName: node.phoneticName }),
      profile: node.profileName, groups, controls,
    }];
  });
}
