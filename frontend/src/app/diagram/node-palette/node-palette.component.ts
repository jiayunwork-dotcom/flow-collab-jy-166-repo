import { Component } from '@angular/core';

@Component({
  selector: 'app-node-palette',
  templateUrl: './node-palette.component.html',
  styleUrls: ['./node-palette.component.scss']
})
export class NodePaletteComponent {
  nodeTypes = [
    { type: 'start', label: '开始', color: '#4CAF50' },
    { type: 'end', label: '结束', color: '#F44336' },
    { type: 'process', label: '处理', color: '#2196F3' },
    { type: 'decision', label: '判断', color: '#FF9800' },
    { type: 'subprocess', label: '子流程', color: '#9C27B0' }
  ];
}
