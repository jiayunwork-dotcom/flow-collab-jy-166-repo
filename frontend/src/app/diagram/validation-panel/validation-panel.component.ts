import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ValidationError, Node } from '../../models/models';

@Component({
  selector: 'app-validation-panel',
  templateUrl: './validation-panel.component.html',
  styleUrls: ['./validation-panel.component.scss']
})
export class ValidationPanelComponent {
  @Input() errors: ValidationError[] = [];
  @Input() nodes: Node[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() focusNode = new EventEmitter<string>();

  getErrorIcon(type: string): string {
    const iconMap: Record<string, string> = {
      'missing_start_node': '⭕',
      'multiple_start_nodes': '⭕',
      'unreachable_nodes': '🔗',
      'invalid_decision_outgoing': '◇',
      'dead_path': '💀',
      'cycle_detected': '🔄',
      'missing_end_node': '⭕'
    };
    return iconMap[type] || '⚠️';
  }

  getNodeName(nodeId: string): string {
    const node = this.nodes.find(n => n.id === nodeId);
    return node ? node.title : nodeId;
  }

  getNodeNames(nodeIds?: string[]): string {
    if (!nodeIds || nodeIds.length === 0) return '';
    return nodeIds.map(id => this.getNodeName(id)).join('、');
  }

  onCardClick(error: ValidationError): void {
    if (error.nodeIds && error.nodeIds.length > 0) {
      this.focusNode.emit(error.nodeIds[0]);
    }
  }

  formatSeverity(severity: string): string {
    return severity === 'error' ? '错误' : '警告';
  }

  trackByIndex(index: number): number {
    return index;
  }
}
