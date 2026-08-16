import { Injectable } from '@angular/core';
import { DiagramData, ValidationError, Node } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class ValidationService {
  validate(data: DiagramData): ValidationError[] {
    const errors: ValidationError[] = [];

    errors.push(...this.validateStartNode(data.nodes));
    errors.push(...this.validateReachableNodes(data));
    errors.push(...this.validateDecisionNodes(data));
    errors.push(...this.validateDeadPaths(data));
    errors.push(...this.validateNoCycles(data));

    return errors;
  }

  private validateStartNode(nodes: Node[]): ValidationError[] {
    const startNodes = nodes.filter(n => n.type === 'start');

    if (startNodes.length === 0) {
      return [{
        type: 'missing_start_node',
        message: '流程图必须有且仅有一个开始节点',
        severity: 'error'
      }];
    } else if (startNodes.length > 1) {
      return [{
        type: 'multiple_start_nodes',
        message: '流程图只能有一个开始节点',
        nodeIds: startNodes.map(n => n.id),
        severity: 'error'
      }];
    }
    return [];
  }

  private validateReachableNodes(data: DiagramData): ValidationError[] {
    const startNode = data.nodes.find(n => n.type === 'start');
    if (!startNode) return [];

    const visited = new Set<string>();
    this.dfs(startNode.id, data.edges, visited);

    const unreachable = data.nodes.filter(n => !visited.has(n.id));
    if (unreachable.length > 0) {
      return [{
        type: 'unreachable_nodes',
        message: `存在 ${unreachable.length} 个无法从开始节点到达的节点`,
        nodeIds: unreachable.map(n => n.id),
        severity: 'warning'
      }];
    }
    return [];
  }

  private dfs(nodeId: string, edges: any[], visited: Set<string>): void {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);

    edges.filter(e => e.sourceId === nodeId).forEach(edge => {
      this.dfs(edge.targetId, edges, visited);
    });
  }

  private validateDecisionNodes(data: DiagramData): ValidationError[] {
    const errors: ValidationError[] = [];

    data.nodes.filter(n => n.type === 'decision').forEach(node => {
      const outgoing = data.edges.filter(e => e.sourceId === node.id);

      if (outgoing.length !== 2) {
        errors.push({
          type: 'invalid_decision_outgoing',
          message: `判断节点 "${node.title}" 必须有且仅有两个出口连线`,
          nodeIds: [node.id],
          severity: 'error'
        });
      }
    });

    return errors;
  }

  private validateDeadPaths(data: DiagramData): ValidationError[] {
    const endNodes = data.nodes.filter(n => n.type === 'end').map(n => n.id);
    if (endNodes.length === 0) {
      return [{
        type: 'missing_end_node',
        message: '流程图至少需要一个结束节点',
        severity: 'warning'
      }];
    }

    const deadPathNodes: string[] = [];
    data.nodes.forEach(node => {
      if (node.type === 'end') return;
      if (!this.canReachEnd(node.id, endNodes, data.edges, new Set())) {
        deadPathNodes.push(node.id);
      }
    });

    if (deadPathNodes.length > 0) {
      return [{
        type: 'dead_path',
        message: `存在 ${deadPathNodes.length} 个无法到达结束节点的死路径`,
        nodeIds: deadPathNodes,
        severity: 'warning'
      }];
    }
    return [];
  }

  private canReachEnd(nodeId: string, endNodes: string[], edges: any[], visited: Set<string>): boolean {
    if (endNodes.includes(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    visited.add(nodeId);

    return edges.filter(e => e.sourceId === nodeId).some(edge => {
      return this.canReachEnd(edge.targetId, endNodes, edges, visited);
    });
  }

  private validateNoCycles(data: DiagramData): ValidationError[] {
    const visited = new Set<string>();
    const recStack = new Set<string>();
    const cycleNodes: string[] = [];

    for (const node of data.nodes) {
      if (this.hasCycle(node.id, data.edges, visited, recStack, cycleNodes)) {
        break;
      }
    }

    if (cycleNodes.length > 0) {
      return [{
        type: 'cycle_detected',
        message: '流程图中存在循环',
        nodeIds: cycleNodes,
        severity: 'error'
      }];
    }
    return [];
  }

  private hasCycle(nodeId: string, edges: any[], visited: Set<string>, recStack: Set<string>, cycleNodes: string[]): boolean {
    if (!visited.has(nodeId)) {
      visited.add(nodeId);
      recStack.add(nodeId);

      for (const edge of edges.filter(e => e.sourceId === nodeId)) {
        if (!visited.has(edge.targetId) && this.hasCycle(edge.targetId, edges, visited, recStack, cycleNodes)) {
          cycleNodes.push(nodeId);
          return true;
        } else if (recStack.has(edge.targetId)) {
          cycleNodes.push(nodeId, edge.targetId);
          return true;
        }
      }
    }
    recStack.delete(nodeId);
    return false;
  }
}
