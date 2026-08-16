import { Component } from '@angular/core';

interface Comment {
  id: string;
  author: string;
  content: string;
  createdAt: Date;
  resolved: boolean;
}

@Component({
  selector: 'app-comments-panel',
  templateUrl: './comments-panel.component.html',
  styleUrls: ['./comments-panel.component.scss']
})
export class CommentsPanelComponent {
  comments: Comment[] = [
    {
      id: '1',
      author: '张三',
      content: '这个流程是否需要添加审批环节？',
      createdAt: new Date(Date.now() - 3600000),
      resolved: false
    },
    {
      id: '2',
      author: '李四',
      content: '建议优化一下节点布局',
      createdAt: new Date(Date.now() - 86400000),
      resolved: true
    }
  ];

  newComment = '';

  addComment(): void {
    if (!this.newComment.trim()) return;

    this.comments.unshift({
      id: Date.now().toString(),
      author: '我',
      content: this.newComment,
      createdAt: new Date(),
      resolved: false
    });
    this.newComment = '';
  }

  resolveComment(comment: Comment): void {
    comment.resolved = !comment.resolved;
  }

  formatDate(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    return `${days}天前`;
  }
}
