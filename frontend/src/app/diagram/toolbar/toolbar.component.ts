import { Component, EventEmitter, Output, Input } from '@angular/core';

@Component({
  selector: 'app-toolbar',
  templateUrl: './toolbar.component.html',
  styleUrls: ['./toolbar.component.scss']
})
export class ToolbarComponent {
  @Input() selectedNodeCount = 0;
  @Output() addNode = new EventEmitter<string>();
  @Output() export = new EventEmitter<string>();
  @Output() validate = new EventEmitter<void>();
  @Output() zoomIn = new EventEmitter<void>();
  @Output() zoomOut = new EventEmitter<void>();
  @Output() resetZoom = new EventEmitter<void>();
  @Output() autoLayout = new EventEmitter<string>();
  @Output() align = new EventEmitter<string>();
  @Output() distribute = new EventEmitter<string>();
  @Output() showVersionHistory = new EventEmitter<void>();

  nodeTypes = [
    { type: 'start', label: '开始' },
    { type: 'end', label: '结束' },
    { type: 'process', label: '处理' },
    { type: 'decision', label: '判断' },
    { type: 'subprocess', label: '子流程' }
  ];

  addNodeType(type: string): void {
    this.addNode.emit(type);
  }

  exportAs(format: string): void {
    this.export.emit(format);
  }

  doValidate(): void {
    this.validate.emit();
  }

  doZoomIn(): void {
    this.zoomIn.emit();
  }

  doZoomOut(): void {
    this.zoomOut.emit();
  }

  doResetZoom(): void {
    this.resetZoom.emit();
  }

  doAutoLayout(type: string): void {
    this.autoLayout.emit(type);
  }

  doAlign(type: string): void {
    this.align.emit(type);
  }

  doDistribute(type: string): void {
    this.distribute.emit(type);
  }

  doShowVersionHistory(): void {
    this.showVersionHistory.emit();
  }
}
