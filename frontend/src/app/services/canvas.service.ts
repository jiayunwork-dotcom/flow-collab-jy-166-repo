import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Node, Edge, Lane, Point, EdgeStyle } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class CanvasService {
  private nodesSubject = new BehaviorSubject<Node[]>([]);
  private edgesSubject = new BehaviorSubject<Edge[]>([]);
  private lanesSubject = new BehaviorSubject<Lane[]>([]);
  private selectedNodeSubject = new BehaviorSubject<Node | null>(null);
  private zoomSubject = new BehaviorSubject<number>(1);
  private panSubject = new BehaviorSubject<Point>({ x: 0, y: 0 });
  private gridSize = 20;
  private snapThreshold = 5;

  nodes$ = this.nodesSubject.asObservable();
  edges$ = this.edgesSubject.asObservable();
  lanes$ = this.lanesSubject.asObservable();
  selectedNode$ = this.selectedNodeSubject.asObservable();
  zoom$ = this.zoomSubject.asObservable();
  pan$ = this.panSubject.asObservable();

  get nodes(): Node[] {
    return this.nodesSubject.value;
  }

  get edges(): Edge[] {
    return this.edgesSubject.value;
  }

  get lanes(): Lane[] {
    return this.lanesSubject.value;
  }

  get selectedNode(): Node | null {
    return this.selectedNodeSubject.value;
  }

  get zoom(): number {
    return this.zoomSubject.value;
  }

  get pan(): Point {
    return this.panSubject.value;
  }

  loadData(nodes: Node[], edges: Edge[], lanes: Lane[]): void {
    this.nodesSubject.next(nodes);
    this.edgesSubject.next(edges);
    this.lanesSubject.next(lanes);
    this.updateEdgePaths();
  }

  addNode(node: Node): void {
    const nodes = [...this.nodes, node];
    this.nodesSubject.next(nodes);
    this.updateEdgePaths();
  }

  updateNode(nodeId: string, updates: Partial<Node>): void {
    const nodes = this.nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n);
    this.nodesSubject.next(nodes);
    this.updateEdgePaths();
  }

  deleteNode(nodeId: string): void {
    const nodes = this.nodes.filter(n => n.id !== nodeId);
    const edges = this.edges.filter(e => e.sourceId !== nodeId && e.targetId !== nodeId);
    this.nodesSubject.next(nodes);
    this.edgesSubject.next(edges);
  }

  selectNode(node: Node | null): void {
    this.selectedNodeSubject.next(node);
  }

  addEdge(edge: Edge): void {
    const edges = [...this.edges, edge];
    this.edgesSubject.next(edges);
    this.updateEdgePaths();
  }

  updateEdge(edgeId: string, updates: Partial<Edge>): void {
    const edges = this.edges.map(e => e.id === edgeId ? { ...e, ...updates } : e);
    this.edgesSubject.next(edges);
  }

  deleteEdge(edgeId: string): void {
    const edges = this.edges.filter(e => e.id !== edgeId);
    this.edgesSubject.next(edges);
  }

  addLane(lane: Lane): void {
    const lanes = [...this.lanes, lane];
    this.lanesSubject.next(lanes);
  }

  updateLane(laneId: string, updates: Partial<Lane>): void {
    const lanes = this.lanes.map(l => l.id === laneId ? { ...l, ...updates } : l);
    this.lanesSubject.next(lanes);
  }

  deleteLane(laneId: string): void {
    const lanes = this.lanes.filter(l => l.id !== laneId);
    this.lanesSubject.next(lanes);
  }

  setZoom(zoom: number): void {
    this.zoomSubject.next(Math.max(0.25, Math.min(2, zoom)));
  }

  setPan(pan: Point): void {
    this.panSubject.next(pan);
  }

  snapToGrid(value: number): number {
    return Math.round(value / this.gridSize) * this.gridSize;
  }

  snapNodePosition(node: Node): void {
    const newX = this.snapToGrid(node.x);
    const newY = this.snapToGrid(node.y);
    this.updateNode(node.id, { x: newX, y: newY });
  }

  getNodeAnchor(node: Node, anchor: string): Point {
    const centerX = node.x + node.width / 2;
    const centerY = node.y + node.height / 2;

    switch (anchor) {
      case 'top':
        return { x: centerX, y: node.y };
      case 'bottom':
        return { x: centerX, y: node.y + node.height };
      case 'left':
        return { x: node.x, y: centerY };
      case 'right':
        return { x: node.x + node.width, y: centerY };
      default:
        return { x: centerX, y: centerY };
    }
  }

  private updateEdgePaths(): void {
    const edges = this.edges.map(edge => {
      if (edge.style === 'orthogonal') {
        return { ...edge, points: this.calculateOrthogonalPath(edge) };
      } else if (edge.style === 'bezier') {
        return { ...edge, points: this.calculateBezierPath(edge) };
      }
      return edge;
    });
    this.edgesSubject.next(edges);
  }

  private calculateOrthogonalPath(edge: Edge): Point[] {
    const sourceNode = this.nodes.find(n => n.id === edge.sourceId);
    const targetNode = this.nodes.find(n => n.id === edge.targetId);

    if (!sourceNode || !targetNode) {
      return [];
    }

    const source = this.getNodeAnchor(sourceNode, edge.sourceAnchor);
    const target = this.getNodeAnchor(targetNode, edge.targetAnchor);

    const points: Point[] = [source];
    const obstacles = this.nodes.filter(n => n.id !== sourceNode.id && n.id !== targetNode.id);

    let currentPos = { ...source };
    const maxIterations = 10;
    let iteration = 0;

    while (iteration < maxIterations && !this.pointsEqual(currentPos, target)) {
      const nextPoint = this.findNextOrthogonalPoint(currentPos, target, obstacles, edge.sourceAnchor);
      if (!nextPoint || this.pointsEqual(nextPoint, currentPos)) {
        break;
      }
      points.push(nextPoint);
      currentPos = nextPoint;
      iteration++;
    }

    points.push(target);
    return points;
  }

  private pointsEqual(p1: Point, p2: Point): boolean {
    return Math.abs(p1.x - p2.x) < 1 && Math.abs(p1.y - p2.y) < 1;
  }

  private findNextOrthogonalPoint(current: Point, target: Point, obstacles: Node[], sourceAnchor: string): Point | null {
    const dx = target.x - current.x;
    const dy = target.y - current.y;

    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      return target;
    }

    const moveHorizontal = Math.abs(dx) > Math.abs(dy) || ['left', 'right'].includes(sourceAnchor);
    
    if (moveHorizontal && Math.abs(dx) > 10) {
      const stepX = dx > 0 ? Math.min(100, dx) : Math.max(-100, dx);
      const candidate = { x: current.x + stepX, y: current.y };
      
      if (!this.lineIntersectsAnyNode(current, candidate, obstacles)) {
        return candidate;
      }
      
      const avoidY = this.findAvoidY(current, obstacles, dy > 0);
      if (avoidY !== current.y) {
        return { x: current.x, y: avoidY };
      }
    }

    if (Math.abs(dy) > 10) {
      const stepY = dy > 0 ? Math.min(100, dy) : Math.max(-100, dy);
      const candidate = { x: current.x, y: current.y + stepY };
      
      if (!this.lineIntersectsAnyNode(current, candidate, obstacles)) {
        return candidate;
      }
      
      const avoidX = this.findAvoidX(current, obstacles, dx > 0);
      if (avoidX !== current.x) {
        return { x: avoidX, y: current.y };
      }
    }

    return {
      x: current.x + (dx > 0 ? 30 : -30),
      y: current.y + (dy > 0 ? 30 : -30)
    };
  }

  private lineIntersectsAnyNode(p1: Point, p2: Point, obstacles: Node[]): boolean {
    for (const node of obstacles) {
      if (this.lineIntersectsNode(p1, p2, node)) {
        return true;
      }
    }
    return false;
  }

  private lineIntersectsNode(p1: Point, p2: Point, node: Node): boolean {
    const padding = 10;
    const rect = {
      x: node.x - padding,
      y: node.y - padding,
      width: node.width + 2 * padding,
      height: node.height + 2 * padding
    };

    const minX = Math.min(p1.x, p2.x);
    const maxX = Math.max(p1.x, p2.x);
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);

    return !(maxX < rect.x || minX > rect.x + rect.width || 
             maxY < rect.y || minY > rect.y + rect.height);
  }

  private findAvoidY(current: Point, obstacles: Node[], goDown: boolean): number {
    const step = goDown ? 20 : -20;
    let y = current.y;
    
    for (let i = 0; i < 20; i++) {
      y += step;
      const lineEnd = { x: current.x + 100, y };
      if (!this.lineIntersectsAnyNode(current, lineEnd, obstacles)) {
        return y;
      }
    }
    return current.y;
  }

  private findAvoidX(current: Point, obstacles: Node[], goRight: boolean): number {
    const step = goRight ? 20 : -20;
    let x = current.x;
    
    for (let i = 0; i < 20; i++) {
      x += step;
      const lineEnd = { x, y: current.y + 100 };
      if (!this.lineIntersectsAnyNode(current, lineEnd, obstacles)) {
        return x;
      }
    }
    return current.x;
  }

  private calculateBezierPath(edge: Edge): Point[] {
    const sourceNode = this.nodes.find(n => n.id === edge.sourceId);
    const targetNode = this.nodes.find(n => n.id === edge.targetId);

    if (!sourceNode || !targetNode) {
      return [];
    }

    const source = this.getNodeAnchor(sourceNode, edge.sourceAnchor);
    const target = this.getNodeAnchor(targetNode, edge.targetAnchor);

    const dx = Math.abs(target.x - source.x);
    const offset = Math.max(50, dx * 0.3);

    return [
      source,
      { x: source.x + offset, y: source.y },
      { x: target.x - offset, y: target.y },
      target
    ];
  }

  getNodeAtPosition(x: number, y: number): Node | null {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      if (x >= node.x && x <= node.x + node.width &&
          y >= node.y && y <= node.y + node.height) {
        return node;
      }
    }
    return null;
  }

  getAlignmentGuides(draggingNode: Node, excludeId: string): { horizontal: number[], vertical: number[] } {
    const horizontal: number[] = [];
    const vertical: number[] = [];

    for (const node of this.nodes) {
      if (node.id === excludeId) continue;

      if (Math.abs(node.y - draggingNode.y) <= this.snapThreshold) {
        horizontal.push(node.y);
      }
      if (Math.abs((node.y + node.height) - (draggingNode.y + draggingNode.height)) <= this.snapThreshold) {
        horizontal.push(node.y + node.height);
      }
      if (Math.abs((node.y + node.height / 2) - (draggingNode.y + draggingNode.height / 2)) <= this.snapThreshold) {
        horizontal.push(node.y + node.height / 2);
      }

      if (Math.abs(node.x - draggingNode.x) <= this.snapThreshold) {
        vertical.push(node.x);
      }
      if (Math.abs((node.x + node.width) - (draggingNode.x + draggingNode.width)) <= this.snapThreshold) {
        vertical.push(node.x + node.width);
      }
      if (Math.abs((node.x + node.width / 2) - (draggingNode.x + draggingNode.width / 2)) <= this.snapThreshold) {
        vertical.push(node.x + node.width / 2);
      }
    }

    return { horizontal, vertical };
  }

  autoLayoutHierarchical(direction: 'TB' | 'LR' = 'TB'): void {
    const startNodes = this.nodes.filter(n => n.type === 'start');
    if (startNodes.length === 0) return;

    const visited = new Set<string>();
    const levels: Node[][] = [];
    const levelGap = 150;
    const nodeGap = 50;

    const queue: { node: Node; level: number }[] = startNodes.map(n => ({ node: n, level: 0 }));

    while (queue.length > 0) {
      const { node, level } = queue.shift()!;
      if (visited.has(node.id)) continue;
      visited.add(node.id);

      if (!levels[level]) levels[level] = [];
      levels[level].push(node);

      const outgoingEdges = this.edges.filter(e => e.sourceId === node.id);
      for (const edge of outgoingEdges) {
        const targetNode = this.nodes.find(n => n.id === edge.targetId);
        if (targetNode && !visited.has(targetNode.id)) {
          queue.push({ node: targetNode, level: level + 1 });
        }
      }
    }

    const nodesByLane = this.groupNodesByLane();

    levels.forEach((levelNodes, levelIndex) => {
      let currentOffset = 100;

      for (const node of levelNodes) {
        const lane = node.laneId ? this.lanes.find(l => l.id === node.laneId) : null;
        
        if (direction === 'TB') {
          const y = lane ? lane.y + 50 + levelIndex * levelGap : 100 + levelIndex * levelGap;
          this.updateNode(node.id, { x: currentOffset, y });
        } else {
          const x = lane ? lane.x + 50 + levelIndex * levelGap : 100 + levelIndex * levelGap;
          this.updateNode(node.id, { x, y: currentOffset });
        }
        currentOffset += node.width + nodeGap;
      }
    });

    this.updateEdgePaths();
  }

  autoLayoutGrid(): void {
    const nodesByLane = this.groupNodesByLane();
    const columnCount = 4;
    const cellWidth = 200;
    const cellHeight = 150;

    for (const [laneId, laneNodes] of Object.entries(nodesByLane)) {
      const lane = laneId ? this.lanes.find(l => l.id === laneId) : null;
      const startX = lane ? lane.x + 50 : 50;
      const startY = lane ? lane.y + 50 : 50;

      laneNodes.forEach((node, index) => {
        const col = index % columnCount;
        const row = Math.floor(index / columnCount);
        this.updateNode(node.id, {
          x: startX + col * cellWidth,
          y: startY + row * cellHeight
        });
      });
    }

    this.updateEdgePaths();
  }

  private groupNodesByLane(): Record<string, Node[]> {
    const groups: Record<string, Node[]> = { '': [] };
    for (const lane of this.lanes) {
      groups[lane.id] = [];
    }
    for (const node of this.nodes) {
      const laneId = node.laneId || '';
      if (groups[laneId]) {
        groups[laneId].push(node);
      } else {
        groups[''].push(node);
      }
    }
    return groups;
  }

  alignNodes(alignment: 'left' | 'right' | 'top' | 'bottom' | 'centerH' | 'centerV', selectedNodeIds: string[]): void {
    const selectedNodes = this.nodes.filter(n => selectedNodeIds.includes(n.id));
    if (selectedNodes.length < 2) return;

    const referenceValue = this.getAlignmentReferenceValue(selectedNodes, alignment);

    for (const node of selectedNodes) {
      switch (alignment) {
        case 'left':
          this.updateNode(node.id, { x: referenceValue });
          break;
        case 'right':
          this.updateNode(node.id, { x: referenceValue - node.width });
          break;
        case 'top':
          this.updateNode(node.id, { y: referenceValue });
          break;
        case 'bottom':
          this.updateNode(node.id, { y: referenceValue - node.height });
          break;
        case 'centerH':
          this.updateNode(node.id, { x: referenceValue - node.width / 2 });
          break;
        case 'centerV':
          this.updateNode(node.id, { y: referenceValue - node.height / 2 });
          break;
      }
    }
  }

  private getAlignmentReferenceValue(nodes: Node[], alignment: string): number {
    switch (alignment) {
      case 'left':
        return Math.min(...nodes.map(n => n.x));
      case 'right':
        return Math.max(...nodes.map(n => n.x + n.width));
      case 'top':
        return Math.min(...nodes.map(n => n.y));
      case 'bottom':
        return Math.max(...nodes.map(n => n.y + n.height));
      case 'centerH':
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x + n.width));
        return (minX + maxX) / 2;
      case 'centerV':
        const minY = Math.min(...nodes.map(n => n.y));
        const maxY = Math.max(...nodes.map(n => n.y + n.height));
        return (minY + maxY) / 2;
      default:
        return 0;
    }
  }

  distributeNodes(distribution: 'horizontal' | 'vertical', selectedNodeIds: string[]): void {
    const selectedNodes = [...this.nodes.filter(n => selectedNodeIds.includes(n.id))];
    if (selectedNodes.length < 3) return;

    if (distribution === 'horizontal') {
      selectedNodes.sort((a, b) => a.x - b.x);
      const totalSpace = selectedNodes[selectedNodes.length - 1].x - 
                         (selectedNodes[0].x + selectedNodes[0].width);
      const nodeSpace = selectedNodes.slice(1, -1).reduce((sum, n) => sum + n.width, 0);
      const gap = (totalSpace - nodeSpace) / (selectedNodes.length - 1);

      let currentX = selectedNodes[0].x + selectedNodes[0].width + gap;
      for (let i = 1; i < selectedNodes.length - 1; i++) {
        this.updateNode(selectedNodes[i].id, { x: currentX });
        currentX += selectedNodes[i].width + gap;
      }
    } else {
      selectedNodes.sort((a, b) => a.y - b.y);
      const totalSpace = selectedNodes[selectedNodes.length - 1].y - 
                         (selectedNodes[0].y + selectedNodes[0].height);
      const nodeSpace = selectedNodes.slice(1, -1).reduce((sum, n) => sum + n.height, 0);
      const gap = (totalSpace - nodeSpace) / (selectedNodes.length - 1);

      let currentY = selectedNodes[0].y + selectedNodes[0].height + gap;
      for (let i = 1; i < selectedNodes.length - 1; i++) {
        this.updateNode(selectedNodes[i].id, { y: currentY });
        currentY += selectedNodes[i].height + gap;
      }
    }
  }
}
