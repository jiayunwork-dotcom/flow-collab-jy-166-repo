import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { User, OnlineUser, WSMessage, Node, Edge, Lane } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class CollaborationService {
  private socket: WebSocket | null = null;
  private messageSubject = new Subject<WSMessage>();
  private onlineUsersSubject = new Subject<OnlineUser[]>();
  private onlineUsers: Map<string, OnlineUser> = new Map();

  message$: Observable<WSMessage> = this.messageSubject.asObservable();
  onlineUsers$: Observable<OnlineUser[]> = this.onlineUsersSubject.asObservable();

  connect(diagramId: string, user: User): void {
    const url = `${environment.wsUrl}/${diagramId}?user_id=${user.id}&username=${user.username}&color=${user.color}`;
    this.socket = new WebSocket(url);

    this.socket.onmessage = (event) => {
      const message: WSMessage = JSON.parse(event.data);
      this.handleMessage(message);
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.onlineUsers.clear();
    this.onlineUsersSubject.next([]);
  }

  private handleMessage(message: WSMessage): void {
    switch (message.type) {
      case 'user_join':
        const users: OnlineUser[] = message.payload;
        users.forEach(u => this.onlineUsers.set(u.userId, u));
        this.onlineUsersSubject.next(Array.from(this.onlineUsers.values()));
        break;
      case 'user_leave':
        this.onlineUsers.delete(message.userId);
        this.onlineUsersSubject.next(Array.from(this.onlineUsers.values()));
        break;
      case 'cursor_move':
        const cursorUser = this.onlineUsers.get(message.userId);
        if (cursorUser) {
          cursorUser.cursorX = message.payload.x;
          cursorUser.cursorY = message.payload.y;
          this.onlineUsersSubject.next(Array.from(this.onlineUsers.values()));
        }
        break;
      case 'node_select':
        const selectUser = this.onlineUsers.get(message.userId);
        if (selectUser) {
          selectUser.selectedNode = message.payload.nodeId;
          this.onlineUsersSubject.next(Array.from(this.onlineUsers.values()));
        }
        break;
      default:
        this.messageSubject.next(message);
    }
  }

  sendCursorMove(x: number, y: number): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'cursor_move',
        payload: { x, y }
      }));
    }
  }

  sendNodeSelect(nodeId: string | null): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'node_select',
        payload: { nodeId }
      }));
    }
  }

  sendNodeAdd(node: Node): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'node_add',
        payload: node
      }));
    }
  }

  sendNodeUpdate(node: Node): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'node_update',
        payload: node
      }));
    }
  }

  sendNodeDelete(nodeId: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'node_delete',
        payload: { nodeId }
      }));
    }
  }

  sendEdgeAdd(edge: Edge): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'edge_add',
        payload: edge
      }));
    }
  }

  sendEdgeUpdate(edge: Edge): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'edge_update',
        payload: edge
      }));
    }
  }

  sendEdgeDelete(edgeId: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'edge_delete',
        payload: { edgeId }
      }));
    }
  }

  sendLaneUpdate(lane: Lane): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'lane_update',
        payload: lane
      }));
    }
  }
}
