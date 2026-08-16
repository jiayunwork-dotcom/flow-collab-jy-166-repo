import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Diagram, DiagramData, Node, Edge, Lane, NodeType } from '../models/models';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class DiagramService {
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Authorization': `Bearer ${this.authService.token}`
    });
  }

  list(): Observable<Diagram[]> {
    return this.http.get<Diagram[]>(`${environment.apiUrl}/diagrams`, {
      headers: this.getHeaders()
    });
  }

  get(id: string): Observable<Diagram> {
    return this.http.get<Diagram>(`${environment.apiUrl}/diagrams/${id}`, {
      headers: this.getHeaders()
    });
  }

  create(name: string, description: string): Observable<Diagram> {
    const emptyData: DiagramData = { nodes: [], edges: [], lanes: [] };
    return this.http.post<Diagram>(`${environment.apiUrl}/diagrams`, {
      name,
      description,
      data: emptyData
    }, {
      headers: this.getHeaders()
    });
  }

  update(id: string, diagram: Partial<Diagram>): Observable<Diagram> {
    return this.http.put<Diagram>(`${environment.apiUrl}/diagrams/${id}`, diagram, {
      headers: this.getHeaders()
    });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/diagrams/${id}`, {
      headers: this.getHeaders()
    });
  }

  getVersions(id: string): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/diagrams/${id}/versions`, {
      headers: this.getHeaders()
    });
  }

  rollback(id: string, version: number): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/diagrams/${id}/versions/${version}/rollback`, {}, {
      headers: this.getHeaders()
    });
  }

  generateId(): string {
    return 'node_' + Math.random().toString(36).substr(2, 9);
  }

  createNode(type: NodeType, x: number, y: number): Node {
    const defaults = {
      start: { width: 60, height: 60, color: '#4CAF50', title: '开始' },
      end: { width: 60, height: 60, color: '#F44336', title: '结束' },
      process: { width: 120, height: 80, color: '#2196F3', title: '处理' },
      decision: { width: 100, height: 100, color: '#FF9800', title: '判断' },
      subprocess: { width: 140, height: 100, color: '#9C27B0', title: '子流程' },
      connector: { width: 40, height: 40, color: '#607D8B', title: '' }
    };

    const config = defaults[type];
    return {
      id: this.generateId(),
      type,
      x,
      y,
      width: config.width,
      height: config.height,
      title: config.title,
      description: '',
      color: config.color,
      icon: ''
    };
  }

  createEdge(sourceId: string, targetId: string): Edge {
    return {
      id: 'edge_' + Math.random().toString(36).substr(2, 9),
      sourceId,
      targetId,
      sourceAnchor: 'bottom',
      targetAnchor: 'top',
      style: 'orthogonal',
      arrowType: 'target',
      color: '#333333',
      thickness: 2,
      label: ''
    };
  }

  createLane(type: 'horizontal' | 'vertical', x = 50, y = 50, width = 600, height = 300): Lane {
    return {
      id: 'lane_' + Math.random().toString(36).substr(2, 9),
      type,
      title: '泳道',
      x,
      y,
      width,
      height,
      order: 0,
      nodeIds: []
    };
  }
}
