export interface User {
  id: string;
  username: string;
  email: string;
  color: string;
}

export interface Diagram {
  id: string;
  name: string;
  description: string;
  data: DiagramData;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DiagramData {
  nodes: Node[];
  edges: Edge[];
  lanes: Lane[];
}

export interface Node {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  description: string;
  color: string;
  icon: string;
  laneId?: string;
  data?: Record<string, any>;
}

export type NodeType = 'start' | 'end' | 'process' | 'decision' | 'subprocess' | 'connector';

export interface Edge {
  id: string;
  sourceId: string;
  targetId: string;
  sourceAnchor: string;
  targetAnchor: string;
  style: EdgeStyle;
  arrowType: ArrowType;
  color: string;
  thickness: number;
  label: string;
  condition?: string;
  points?: Point[];
}

export type EdgeStyle = 'straight' | 'orthogonal' | 'bezier';
export type ArrowType = 'none' | 'source' | 'target' | 'both';

export interface Lane {
  id: string;
  type: 'horizontal' | 'vertical';
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  order: number;
  nodeIds: string[];
}

export interface Point {
  x: number;
  y: number;
}

export interface OnlineUser {
  userId: string;
  username: string;
  color: string;
  cursorX: number;
  cursorY: number;
  selectedNode?: string;
}

export interface Comment {
  id: string;
  diagramId: string;
  authorId: string;
  parentId?: string;
  nodeId?: string;
  positionX?: number;
  positionY?: number;
  content: string;
  resolved: boolean;
  createdAt: Date;
  updatedAt: Date;
  replies?: Comment[];
  showTooltip?: boolean;
}

export interface ValidationError {
  type: string;
  message: string;
  nodeIds?: string[];
  edgeIds?: string[];
  severity: 'error' | 'warning';
}

export interface WSMessage {
  type: string;
  userId: string;
  payload: any;
}

export type OperationType =
  | 'ADD_NODE'
  | 'DELETE_NODE'
  | 'MOVE_NODE'
  | 'ADD_EDGE'
  | 'DELETE_EDGE'
  | 'UPDATE_NODE_PROPERTY'
  | 'ADD_LANE'
  | 'DELETE_LANE'
  | 'AUTO_LAYOUT';

export interface DiagramSnapshot {
  nodes: Node[];
  edges: Edge[];
  lanes: Lane[];
}

export interface OperationRecord {
  id: number;
  type: OperationType;
  timestamp: Date;
  operatorName: string;
  operatorColor: string;
  beforeSnapshot: DiagramSnapshot;
  afterSnapshot: DiagramSnapshot;
  description: string;
}

export const OPERATION_LABELS: Record<OperationType, string> = {
  ADD_NODE: '添加了节点',
  DELETE_NODE: '删除了节点',
  MOVE_NODE: '移动了节点',
  ADD_EDGE: '创建了连线',
  DELETE_EDGE: '删除了连线',
  UPDATE_NODE_PROPERTY: '修改了节点属性',
  ADD_LANE: '添加了泳道',
  DELETE_LANE: '删除了泳道',
  AUTO_LAYOUT: '执行了自动布局',
};

export const OPERATION_ICONS: Record<OperationType, string> = {
  ADD_NODE: '➕',
  DELETE_NODE: '🗑️',
  MOVE_NODE: '✋',
  ADD_EDGE: '🔗',
  DELETE_EDGE: '✂️',
  UPDATE_NODE_PROPERTY: '✏️',
  ADD_LANE: '🏊',
  DELETE_LANE: '🗑️',
  AUTO_LAYOUT: '📐',
};
