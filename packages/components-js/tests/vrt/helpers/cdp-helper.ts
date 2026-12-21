import type { Protocol } from 'devtools-protocol';

type BackendNodeId = Protocol.DOM.BackendNodeId;

export const resolveSelector = (
  selector: string
): { hostElementSelector: string; shadowRootNodeName: string; deepShadowRootNodeName: string } => {
  const [hostElementSelector, shadowRootNodeName, deepShadowRootNodeName] = selector.split('>>>').map((x) => {
    return x.trim();
  });

  return { hostElementSelector, shadowRootNodeName, deepShadowRootNodeName };
};

export const findBackendNodeIds = (currentNode: Protocol.DOM.Node, selector: string): BackendNodeId[] => {
  const attributes = currentNode.attributes || [];
  // support tag names, ids & class names
  if (
    currentNode.localName === selector ||
    (selector.startsWith('#') && selector.replace('#', '') === attributes[attributes.indexOf('id') + 1]) ||
    (selector.startsWith('.') && selector.replace('.', '') === attributes[attributes.indexOf('class') + 1])
  ) {
    return [currentNode.backendNodeId];
  } else if (currentNode.children) {
    return currentNode
      .children!.map((child) => findBackendNodeIds(child, selector))
      .flat()
      .filter(Boolean);
  } else {
    return [];
  }
};
