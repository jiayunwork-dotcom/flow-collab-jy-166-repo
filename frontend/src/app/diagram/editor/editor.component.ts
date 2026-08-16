import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { Node, Edge, Lane, OnlineUser, Point, WSMessage, ValidationError, Comment, OperationRecord, OperationType } from '../../models/models';
import { AuthService } from '../../services/auth.service';
import { DiagramService } from '../../services/diagram.service';
import { CanvasService } from '../../services/canvas.service';
import { CollaborationService } from '../../services/collaboration.service';
import { ExportService } from '../../services/export.service';
import { ValidationService } from '../../services/validation.service';
import { CommentService } from '../../services/comment.service';
import { OperationHistoryService } from '../../services/operation-history.service';

@Component({
  selector: 'app-editor',
  templateUrl: './editor.component.html',
  styleUrls: ['./editor.component.scss']
})
export class DiagramEditorComponent implements OnInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<SVGSVGElement>;

  private get svgRect(): DOMRect {
    return this.canvasRef.nativeElement.getBoundingClientRect();
  }

  diagramId!: string;
  nodes: Node[] = [];
  edges: Edge[] = [];
  lanes: Lane[] = [];
  selectedNode: Node | null = null;
  selectedNodeIds: string[] = [];
  onlineUsers: OnlineUser[] = [];
  zoom = 1;
  pan: Point = { x: 0, y: 0 };
  dragState: { node: Node | null; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean } = { node: null, offsetX: 0, offsetY: 0, startX: 0, startY: 0, moved: false };
  alignmentGuides: { horizontal: number[]; vertical: number[] } = { horizontal: [], vertical: [] };
  creatingEdge = false;
  edgeStartNode: Node | null = null;
  edgeStartAnchor = '';
  tempEdgeEnd: Point = { x: 0, y: 0 };
  isPanning = false;
  panStart: Point = { x: 0, y: 0 };
  showVersionHistory = false;
  showValidationPanel = false;
  validationErrors: ValidationError[] = [];
  highlightedNodeId: string | null = null;

  showCommentInput = false;
  commentInputPosition: Point = { x: 0, y: 0 };
  commentInputNodeId: string | null = null;
  newCommentContent = '';
  comments: Comment[] = [];

  replyingToCommentId: string | null = null;
  replyContent = '';

  isReplaying = false;
  showReplayPanel = false;
  replayRecords: OperationRecord[] = [];

  get rootComments(): Comment[] {
    return this.comments.filter(c => !c.parentId);
  }

  get commentsWithVisibleTooltip(): Comment[] {
    return this.rootComments.filter(c => c.showTooltip);
  }

  showCommentTooltip(comment: Comment): void {
    comment.showTooltip = true;
  }

  hideCommentTooltip(comment: Comment): void {
    comment.showTooltip = false;
  }

  private subscriptions: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private diagramService: DiagramService,
    public canvasService: CanvasService,
    private collaborationService: CollaborationService,
    private exportService: ExportService,
    private validationService: ValidationService,
    private commentService: CommentService,
    private operationHistoryService: OperationHistoryService
  ) {}

  ngOnInit(): void {
    this.diagramId = this.route.snapshot.params['id'];

    this.subscriptions.push(
      this.canvasService.nodes$.subscribe(nodes => {
        this.nodes = nodes;
        const updatedNode = nodes.find(n => n.id === this.selectedNode?.id);
        if (updatedNode) {
          this.selectedNode = updatedNode;
        }
      }),
      this.canvasService.edges$.subscribe(edges => this.edges = edges),
      this.canvasService.lanes$.subscribe(lanes => this.lanes = lanes),
      this.canvasService.selectedNode$.subscribe(node => {
        this.selectedNode = node;
        this.collaborationService.sendNodeSelect(node?.id || null);
      }),
      this.canvasService.zoom$.subscribe(zoom => this.zoom = zoom),
      this.canvasService.pan$.subscribe(pan => this.pan = pan),
      this.collaborationService.onlineUsers$.subscribe(users => this.onlineUsers = users),
      this.collaborationService.message$.subscribe(message => this.handleCollaborationMessage(message)),
      this.operationHistoryService.isReplaying$.subscribe(val => this.isReplaying = val)
    );

    this.mockLoadData();
    this.connectToCollaboration();
  }

  private connectToCollaboration(): void {
    const user = this.authService.currentUser;
    if (user) {
      this.collaborationService.connect(this.diagramId, user);
    }
  }

  private handleCollaborationMessage(message: WSMessage): void {
    if (this.isReplaying) return;

    switch (message.type) {
      case 'node_add':
        this.canvasService.addNode(message.payload);
        break;
      case 'node_update':
        this.canvasService.updateNode(message.payload.id, message.payload);
        break;
      case 'node_delete':
        this.canvasService.deleteNode(message.payload.nodeId);
        break;
      case 'edge_add':
        this.canvasService.addEdge(message.payload);
        break;
      case 'edge_update':
        this.canvasService.updateEdge(message.payload.id, message.payload);
        break;
      case 'edge_delete':
        this.canvasService.deleteEdge(message.payload.edgeId);
        break;
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.collaborationService.disconnect();
  }

  private getOperatorInfo(): { name: string; color: string } {
    const user = this.authService.currentUser;
    return {
      name: user?.username || '未知用户',
      color: user?.color || '#999999'
    };
  }

  private mockLoadData(): void {
    const nodes: Node[] = [
      { id: 'node1', type: 'start', x: 100, y: 100, width: 60, height: 60, title: '开始', description: '', color: '#4CAF50', icon: '' },
      { id: 'node2', type: 'process', x: 100, y: 250, width: 120, height: 80, title: '处理1', description: '', color: '#2196F3', icon: '' },
      { id: 'node3', type: 'decision', x: 100, y: 420, width: 100, height: 100, title: '判断', description: '', color: '#FF9800', icon: '' },
      { id: 'node4', type: 'process', x: 300, y: 550, width: 120, height: 80, title: '处理2', description: '', color: '#2196F3', icon: '' },
      { id: 'node5', type: 'end', x: 300, y: 700, width: 60, height: 60, title: '结束', description: '', color: '#F44336', icon: '' }
    ];

    const edges: Edge[] = [
      { id: 'edge1', sourceId: 'node1', targetId: 'node2', sourceAnchor: 'bottom', targetAnchor: 'top', style: 'orthogonal', arrowType: 'target', color: '#333333', thickness: 2, label: '' },
      { id: 'edge2', sourceId: 'node2', targetId: 'node3', sourceAnchor: 'bottom', targetAnchor: 'top', style: 'orthogonal', arrowType: 'target', color: '#333333', thickness: 2, label: '' },
      { id: 'edge3', sourceId: 'node3', targetId: 'node4', sourceAnchor: 'right', targetAnchor: 'left', style: 'orthogonal', arrowType: 'target', color: '#333333', thickness: 2, label: '是', condition: '是' },
      { id: 'edge4', sourceId: 'node4', targetId: 'node5', sourceAnchor: 'bottom', targetAnchor: 'top', style: 'orthogonal', arrowType: 'target', color: '#333333', thickness: 2, label: '' }
    ];

    const lanes: Lane[] = [
      { id: 'lane1', type: 'horizontal', title: '泳道1', x: 50, y: 50, width: 600, height: 300, order: 0, nodeIds: [] },
      { id: 'lane2', type: 'horizontal', title: '泳道2', x: 50, y: 370, width: 600, height: 400, order: 1, nodeIds: [] }
    ];

    this.canvasService.loadData(nodes, edges, lanes);
  }

  onMouseDown(event: MouseEvent, node?: Node): void {
    if (this.isReplaying) return;

    if (event.button === 1 || (event.button === 0 && event.altKey)) {
      event.preventDefault();
      this.isPanning = true;
      this.panStart = { x: event.clientX - this.pan.x * this.zoom, y: event.clientY - this.pan.y * this.zoom };
      return;
    }

    if (node) {
      event.stopPropagation();
      if (event.shiftKey) {
        this.toggleNodeSelection(node.id);
      } else {
        if (!this.selectedNodeIds.includes(node.id)) {
          this.selectedNodeIds = [node.id];
        }
        this.canvasService.selectNode(node);
      }
      const { x, y } = this.getLogicalCoords(event);
      this.dragState = {
        node,
        offsetX: x - node.x,
        offsetY: y - node.y,
        startX: node.x,
        startY: node.y,
        moved: false
      };
    } else {
      this.canvasService.selectNode(null);
      this.selectedNodeIds = [];
    }
  }

  toggleNodeSelection(nodeId: string): void {
    const index = this.selectedNodeIds.indexOf(nodeId);
    if (index > -1) {
      this.selectedNodeIds.splice(index, 1);
    } else {
      this.selectedNodeIds.push(nodeId);
    }
  }

  private getLogicalCoords(event: MouseEvent): Point {
    const rect = this.svgRect;
    const x = (event.clientX - rect.left) / this.zoom - this.pan.x;
    const y = (event.clientY - rect.top) / this.zoom - this.pan.y;
    return { x, y };
  }

  onMouseMove(event: MouseEvent): void {
    if (this.isReplaying) return;

    const { x, y } = this.getLogicalCoords(event);
    this.collaborationService.sendCursorMove(x, y);

    if (this.isPanning) {
      const newPanX = (event.clientX - this.panStart.x) / this.zoom;
      const newPanY = (event.clientY - this.panStart.y) / this.zoom;
      this.canvasService.setPan({ x: newPanX, y: newPanY });
      return;
    }

    if (this.dragState.node) {
      const newNode = { ...this.dragState.node, x: x - this.dragState.offsetX, y: y - this.dragState.offsetY };
      this.canvasService.updateNode(this.dragState.node.id, { x: newNode.x, y: newNode.y });
      this.alignmentGuides = this.canvasService.getAlignmentGuides(newNode, this.dragState.node.id);
      if (Math.abs(newNode.x - this.dragState.startX) > 3 || Math.abs(newNode.y - this.dragState.startY) > 3) {
        this.dragState.moved = true;
      }
    }

    if (this.creatingEdge) {
      this.tempEdgeEnd = { x, y };
    }
  }

  onMouseUp(event: MouseEvent): void {
    if (this.isReplaying) return;

    this.isPanning = false;

    if (this.dragState.node) {
      const movedNode = this.dragState.node;
      const oldX = this.dragState.startX;
      const oldY = this.dragState.startY;
      const wasMoved = this.dragState.moved;
      this.canvasService.snapNodePosition(movedNode);
      this.dragState = { node: null, offsetX: 0, offsetY: 0, startX: 0, startY: 0, moved: false };
      this.alignmentGuides = { horizontal: [], vertical: [] };

      if (wasMoved) {
        const snappedNode = this.nodes.find(n => n.id === movedNode.id);
        if (snappedNode && (Math.abs(snappedNode.x - oldX) > 3 || Math.abs(snappedNode.y - oldY) > 3)) {
          const operator = this.getOperatorInfo();
          this.operationHistoryService.record(
            'MOVE_NODE',
            operator.name,
            operator.color,
            `移动了节点 ${snappedNode.title}`,
            this.nodes.map(n => n.id === snappedNode.id ? { ...n, x: oldX, y: oldY } : { ...n }),
            [...this.edges],
            [...this.lanes],
            this.nodes,
            this.edges,
            this.lanes
          );
        }
      }
    }

    if (this.creatingEdge) {
      const { x, y } = this.getLogicalCoords(event);
      const targetNode = this.canvasService.getNodeAtPosition(x, y);
      if (targetNode && this.edgeStartNode && targetNode.id !== this.edgeStartNode.id) {
        const targetAnchor = this.getClosestAnchor(targetNode, x, y);
        this.completeEdgeCreation(targetNode, targetAnchor);
      } else {
        this.cancelEdgeCreation();
      }
    }
  }

  onAnchorClick(event: MouseEvent, node: Node, anchor: string): void {
    if (this.isReplaying) return;
    event.stopPropagation();
    if (!this.creatingEdge) {
      this.startEdgeCreation(node, anchor);
    } else if (this.edgeStartNode && node.id !== this.edgeStartNode.id) {
      this.completeEdgeCreation(node, anchor);
    }
  }

  private getClosestAnchor(node: Node, x: number, y: number): string {
    const anchors = ['top', 'bottom', 'left', 'right'];
    let closest = 'top';
    let minDist = Infinity;

    for (const anchor of anchors) {
      const pos = this.canvasService.getNodeAnchor(node, anchor);
      const dist = Math.sqrt(Math.pow(pos.x - x, 2) + Math.pow(pos.y - y, 2));
      if (dist < minDist) {
        minDist = dist;
        closest = anchor;
      }
    }

    return closest;
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.1 : 0.1;
    this.canvasService.setZoom(this.zoom + delta);
  }

  addNode(type: string, x: number, y: number): void {
    if (this.isReplaying) return;

    const beforeNodes = [...this.nodes];
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];

    const node = this.diagramService.createNode(type as any, x, y);
    this.canvasService.addNode(node);
    this.collaborationService.sendNodeAdd(node);

    const operator = this.getOperatorInfo();
    this.operationHistoryService.record(
      'ADD_NODE',
      operator.name,
      operator.color,
      `添加了节点 ${node.title}`,
      beforeNodes,
      beforeEdges,
      beforeLanes,
      this.nodes,
      this.edges,
      this.lanes
    );
  }

  deleteNode(nodeId: string): void {
    if (this.isReplaying) return;

    const beforeNodes = [...this.nodes];
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];
    const deletedNode = this.nodes.find(n => n.id === nodeId);

    this.canvasService.deleteNode(nodeId);
    this.collaborationService.sendNodeDelete(nodeId);

    const operator = this.getOperatorInfo();
    this.operationHistoryService.record(
      'DELETE_NODE',
      operator.name,
      operator.color,
      `删除了节点 ${deletedNode?.title || nodeId}`,
      beforeNodes,
      beforeEdges,
      beforeLanes,
      this.nodes,
      this.edges,
      this.lanes
    );
  }

  startEdgeCreation(node: Node, anchor: string): void {
    if (this.isReplaying) return;
    this.creatingEdge = true;
    this.edgeStartNode = node;
    this.edgeStartAnchor = anchor;
    const startPos = this.canvasService.getNodeAnchor(node, anchor);
    this.tempEdgeEnd = { ...startPos };
  }

  completeEdgeCreation(targetNode: Node, targetAnchor: string): void {
    if (this.edgeStartNode && this.edgeStartNode.id !== targetNode.id) {
      const beforeNodes = [...this.nodes];
      const beforeEdges = [...this.edges];
      const beforeLanes = [...this.lanes];

      const edge = this.diagramService.createEdge(this.edgeStartNode.id, targetNode.id);
      edge.sourceAnchor = this.edgeStartAnchor;
      edge.targetAnchor = targetAnchor;
      this.canvasService.addEdge(edge);
      this.collaborationService.sendEdgeAdd(edge);

      const operator = this.getOperatorInfo();
      this.operationHistoryService.record(
        'ADD_EDGE',
        operator.name,
        operator.color,
        `创建了连线 ${this.edgeStartNode.title} → ${targetNode.title}`,
        beforeNodes,
        beforeEdges,
        beforeLanes,
        this.nodes,
        this.edges,
        this.lanes
      );
    }
    this.cancelEdgeCreation();
  }

  cancelEdgeCreation(): void {
    this.creatingEdge = false;
    this.edgeStartNode = null;
    this.edgeStartAnchor = '';
  }

  addHorizontalLane(): void {
    if (this.isReplaying) return;

    const beforeNodes = [...this.nodes];
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];

    const lane = this.diagramService.createLane('horizontal');
    const maxY = this.lanes.reduce((max, l) => Math.max(max, l.y + l.height), 50);
    lane.y = maxY + 20;
    lane.x = 50;
    lane.width = 600;
    lane.height = 250;
    lane.title = `泳道${this.lanes.length + 1}`;
    this.canvasService.addLane(lane);

    const operator = this.getOperatorInfo();
    this.operationHistoryService.record(
      'ADD_LANE',
      operator.name,
      operator.color,
      `添加了水平泳道 ${lane.title}`,
      beforeNodes,
      beforeEdges,
      beforeLanes,
      this.nodes,
      this.edges,
      this.lanes
    );
  }

  addVerticalLane(): void {
    if (this.isReplaying) return;

    const beforeNodes = [...this.nodes];
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];

    const lane = this.diagramService.createLane('vertical');
    const maxX = this.lanes.reduce((max, l) => Math.max(max, l.x + l.width), 50);
    lane.x = maxX + 20;
    lane.y = 50;
    lane.width = 250;
    lane.height = 600;
    lane.title = `泳道${this.lanes.length + 1}`;
    this.canvasService.addLane(lane);

    const operator = this.getOperatorInfo();
    this.operationHistoryService.record(
      'ADD_LANE',
      operator.name,
      operator.color,
      `添加了垂直泳道 ${lane.title}`,
      beforeNodes,
      beforeEdges,
      beforeLanes,
      this.nodes,
      this.edges,
      this.lanes
    );
  }

  getEdgeStartPoint(): Point {
    if (!this.edgeStartNode) {
      return { x: 0, y: 0 };
    }
    return this.canvasService.getNodeAnchor(this.edgeStartNode, this.edgeStartAnchor);
  }

  exportToJSON(): void {
    const blob = this.exportService.exportToJSON({ nodes: this.nodes, edges: this.edges, lanes: this.lanes });
    this.downloadFile(blob, 'diagram.json');
  }

  exportToSVG(): void {
    const blob = this.exportService.exportToSVG({ nodes: this.nodes, edges: this.edges, lanes: this.lanes });
    this.downloadFile(blob, 'diagram.svg');
  }

  exportToBPMN(): void {
    const blob = this.exportService.exportToBPMN({ nodes: this.nodes, edges: this.edges, lanes: this.lanes });
    this.downloadFile(blob, 'diagram.bpmn');
  }

  private downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  getEdgePointsStr(edge: Edge): string {
    if (!edge.points) return '';
    return edge.points.map(p => p.x + ',' + p.y).join(' ');
  }

  validate(): void {
    this.validationErrors = this.validationService.validate({ nodes: this.nodes, edges: this.edges, lanes: this.lanes });
    this.showValidationPanel = true;
  }

  closeValidationPanel(): void {
    this.showValidationPanel = false;
  }

  focusOnNode(nodeId: string): void {
    const node = this.nodes.find(n => n.id === nodeId);
    if (!node || !this.canvasRef) return;

    const canvasRect = this.canvasRef.nativeElement.getBoundingClientRect();
    const centerX = (canvasRect.width / 2) / this.zoom - node.x - node.width / 2;
    const centerY = (canvasRect.height / 2) / this.zoom - node.y - node.height / 2;

    this.canvasService.setPan({ x: centerX, y: centerY });

    this.highlightedNodeId = nodeId;
    setTimeout(() => {
      this.highlightedNodeId = null;
    }, 3000);
  }

  onCanvasContextMenu(event: MouseEvent, node?: Node): void {
    if (this.isReplaying) return;
    event.preventDefault();
    event.stopPropagation();

    const { x, y } = this.getLogicalCoords(event);
    this.commentInputPosition = { x, y };
    this.commentInputNodeId = node ? node.id : null;
    this.showCommentInput = true;
  }

  submitComment(): void {
    if (!this.newCommentContent.trim()) return;

    const user = this.authService.currentUser;
    const comment: Comment = {
      id: 'comment_' + Date.now(),
      diagramId: this.diagramId,
      authorId: user?.id || 'anonymous',
      parentId: undefined,
      nodeId: this.commentInputNodeId || undefined,
      positionX: this.commentInputPosition.x,
      positionY: this.commentInputPosition.y,
      content: this.newCommentContent.trim(),
      resolved: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      replies: []
    };

    this.comments.push(comment);
    this.newCommentContent = '';
    this.showCommentInput = false;
  }

  onCommentKeydown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.ctrlKey && keyboardEvent.key === 'Enter') {
      this.submitComment();
    }
  }

  cancelComment(): void {
    this.showCommentInput = false;
    this.newCommentContent = '';
  }

  getCommentPosition(comment: Comment): Point {
    if (comment.nodeId) {
      const node = this.nodes.find(n => n.id === comment.nodeId);
      if (node) {
        return { x: node.x + node.width, y: node.y - 10 };
      }
    }
    return { x: comment.positionX || 0, y: comment.positionY || 0 };
  }

  startReply(commentId: string): void {
    this.replyingToCommentId = commentId;
    this.replyContent = '';
  }

  cancelReply(): void {
    this.replyingToCommentId = null;
    this.replyContent = '';
  }

  submitReply(parentComment: Comment): void {
    if (!this.replyContent.trim() || !parentComment.replies) return;

    const user = this.authService.currentUser;
    const reply: Comment = {
      id: 'reply_' + Date.now(),
      diagramId: this.diagramId,
      authorId: user?.id || 'anonymous',
      parentId: parentComment.id,
      content: this.replyContent.trim(),
      resolved: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    parentComment.replies.push(reply);
    this.replyingToCommentId = null;
    this.replyContent = '';
  }

  onReplyKeydown(event: Event, parentComment: Comment): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.ctrlKey && keyboardEvent.key === 'Enter') {
      this.submitReply(parentComment);
    }
  }

  resolveComment(comment: Comment): void {
    comment.resolved = !comment.resolved;
    comment.updatedAt = new Date();
  }

  formatDate(date: Date): string {
    const d = new Date(date);
    return d.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.comment-input-container') && !target.closest('.context-menu-trigger')) {
      this.showCommentInput = false;
    }
  }

  autoLayout(type: string): void {
    if (this.isReplaying) return;

    const beforeNodes = this.nodes.map(n => ({ ...n }));
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];

    if (type === 'hierarchical') {
      this.canvasService.autoLayoutHierarchical('TB');
    } else if (type === 'grid') {
      this.canvasService.autoLayoutGrid();
    }

    const operator = this.getOperatorInfo();
    this.operationHistoryService.record(
      'AUTO_LAYOUT',
      operator.name,
      operator.color,
      `执行了${type === 'hierarchical' ? '层次' : '网格'}布局`,
      beforeNodes,
      beforeEdges,
      beforeLanes,
      this.nodes,
      this.edges,
      this.lanes
    );
  }

  alignNodes(alignment: string): void {
    if (this.isReplaying) return;
    if (this.selectedNodeIds.length < 2) return;
    this.canvasService.alignNodes(alignment as any, this.selectedNodeIds);
  }

  distributeNodes(distribution: string): void {
    if (this.isReplaying) return;
    if (this.selectedNodeIds.length < 3) return;
    this.canvasService.distributeNodes(distribution as any, this.selectedNodeIds);
  }

  exportToPNG(): void {
    const svgElement = this.canvasRef.nativeElement;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 2000;
    canvas.height = 2000;

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = '#f5f5f5';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) {
            this.downloadFile(blob, 'diagram.png');
          }
        }, 'image/png');
      }
    };

    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.src = url;
  }

  toggleVersionHistory(): void {
    this.showVersionHistory = !this.showVersionHistory;
  }

  onNodePropertyChange(nodeId: string, property: string, value: string): void {
    if (this.isReplaying) return;

    const beforeNodes = this.nodes.map(n => ({ ...n }));
    const beforeEdges = [...this.edges];
    const beforeLanes = [...this.lanes];
    const node = this.nodes.find(n => n.id === nodeId);

    this.canvasService.updateNode(nodeId, { [property]: value });

    if (node) {
      const operator = this.getOperatorInfo();
      let propLabel = property;
      if (property === 'title') propLabel = '标题';
      else if (property === 'color') propLabel = '颜色';
      else if (property === 'description') propLabel = '描述';

      this.operationHistoryService.record(
        'UPDATE_NODE_PROPERTY',
        operator.name,
        operator.color,
        `修改了节点 ${node.title} 的${propLabel}`,
        beforeNodes,
        beforeEdges,
        beforeLanes,
        this.nodes,
        this.edges,
        this.lanes
      );
    }
  }

  toggleReplayPanel(): void {
    if (this.showReplayPanel) {
      this.exitReplay();
      return;
    }

    if (this.operationHistoryService.allRecords.length === 0) return;

    this.operationHistoryService.enterReplayMode(this.nodes, this.edges, this.lanes);
    this.replayRecords = [...this.operationHistoryService.allRecords];
    this.showReplayPanel = true;

    setTimeout(() => {
      this.onReplayFrameChange(-1);
    }, 0);
  }

  onReplayFrameChange(frame: number): void {
    const snapshot = this.operationHistoryService.getSnapshotAtFrame(frame);
    this.canvasService.loadData(snapshot.nodes, snapshot.edges, snapshot.lanes);
  }

  exitReplay(): void {
    const snapshot = this.operationHistoryService.exitReplayMode();
    if (snapshot) {
      this.canvasService.loadData(snapshot.nodes, snapshot.edges, snapshot.lanes);
    }
    this.showReplayPanel = false;
    this.replayRecords = [];
  }
}
