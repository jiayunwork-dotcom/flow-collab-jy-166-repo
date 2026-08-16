import { Component } from '@angular/core';
import { Router } from '@angular/router';

interface Diagram {
  id: string;
  name: string;
  description: string;
  updatedAt: Date;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent {
  diagrams: Diagram[] = [
    { id: '1', name: '订单处理流程', description: '电商订单处理的完整流程图', updatedAt: new Date() },
    { id: '2', name: '用户注册流程', description: '新用户注册及验证流程', updatedAt: new Date(Date.now() - 86400000) },
    { id: '3', name: '审批流程', description: '内部项目审批流程图', updatedAt: new Date(Date.now() - 172800000) }
  ];

  constructor(private router: Router) {}

  createNewDiagram(): void {
    const newId = Date.now().toString();
    this.diagrams.unshift({
      id: newId,
      name: '新流程图',
      description: '点击编辑开始创建',
      updatedAt: new Date()
    });
    this.router.navigate(['/diagram', newId]);
  }

  openDiagram(id: string): void {
    this.router.navigate(['/diagram', id]);
  }

  deleteDiagram(id: string): void {
    this.diagrams = this.diagrams.filter(d => d.id !== id);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }
}
