import { Component } from '@angular/core';

interface Version {
  id: string;
  version: number;
  author: string;
  createdAt: Date;
  summary: string;
}

@Component({
  selector: 'app-version-history',
  templateUrl: './version-history.component.html',
  styleUrls: ['./version-history.component.scss']
})
export class VersionHistoryComponent {
  versions: Version[] = [
    {
      id: '1',
      version: 3,
      author: '张三',
      createdAt: new Date(),
      summary: '添加了决策节点'
    },
    {
      id: '2',
      version: 2,
      author: '李四',
      createdAt: new Date(Date.now() - 3600000),
      summary: '修改了处理节点标题'
    },
    {
      id: '3',
      version: 1,
      author: '张三',
      createdAt: new Date(Date.now() - 86400000),
      summary: '初始版本'
    }
  ];

  rollback(version: Version): void {
    console.log('Rollback to version:', version.version);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }
}
