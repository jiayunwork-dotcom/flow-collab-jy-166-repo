import { Injectable } from '@angular/core';
import { DiagramData, ValidationError } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class ExportService {
  exportToJSON(data: DiagramData): Blob {
    const json = JSON.stringify(data, null, 2);
    return new Blob([json], { type: 'application/json' });
  }

  exportToSVG(data: DiagramData): Blob {
    const svg = this.generateSVG(data);
    return new Blob([svg], { type: 'image/svg+xml' });
  }

  exportToBPMN(data: DiagramData): Blob {
    const bpmn = this.generateBPMN(data);
    return new Blob([bpmn], { type: 'application/xml' });
  }

  private generateSVG(data: DiagramData): string {
    const padding = 50;
    let minX = Infinity, minY = Infinity, maxX = 0, maxY = 0;

    data.nodes.forEach(node => {
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + node.width);
      maxY = Math.max(maxY, node.y + node.height);
    });

    const width = maxX - minX + padding * 2;
    const height = maxY - minY + padding * 2;

    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
      <polygon points="0 0, 10 3.5, 0 7" fill="#333"/>
    </marker>
  </defs>
  <rect width="100%" height="100%" fill="#f5f5f5"/>`;

    data.lanes.forEach(lane => {
      const x = lane.x - minX + padding;
      const y = lane.y - minY + padding;
      svg += `
  <rect x="${x}" y="${y}" width="${lane.width}" height="${lane.height}" 
        fill="#e8e8e8" stroke="#ccc" stroke-width="1"/>
  <text x="${x + 5}" y="${y + 20}" font-family="Arial" font-size="14" fill="#666">${lane.title}</text>`;
    });

    data.edges.forEach(edge => {
      let path = '';
      if (edge.points && edge.points.length > 1) {
        const points = edge.points.map(p => `${p.x - minX + padding},${p.y - minY + padding}`).join(' ');
        if (edge.style === 'bezier') {
          path = `<path d="M ${points.split(' ').slice(0, 1)} C ${points.split(' ').slice(1).join(' ')}"`;
        } else {
          path = `<polyline points="${points}"`;
        }
      } else {
        const sourceNode = data.nodes.find(n => n.id === edge.sourceId);
        const targetNode = data.nodes.find(n => n.id === edge.targetId);
        if (sourceNode && targetNode) {
          const sx = sourceNode.x + sourceNode.width / 2 - minX + padding;
          const sy = sourceNode.y + sourceNode.height - minY + padding;
          const tx = targetNode.x + targetNode.width / 2 - minX + padding;
          const ty = targetNode.y - minY + padding;
          path = `<line x1="${sx}" y1="${sy}" x2="${tx}" y2="${ty}"`;
        }
      }

      if (path) {
        svg += `
  ${path} stroke="${edge.color}" stroke-width="${edge.thickness}" fill="none" marker-end="url(#arrowhead)"/>`;
      }
    });

    data.nodes.forEach(node => {
      const x = node.x - minX + padding;
      const y = node.y - minY + padding;

      let shape = '';
      switch (node.type) {
        case 'start':
        case 'end':
          shape = `<ellipse cx="${x + node.width / 2}" cy="${y + node.height / 2}" rx="${node.width / 2}" ry="${node.height / 2}"`;
          break;
        case 'decision':
          const points = [
            `${x + node.width / 2},${y}`,
            `${x + node.width},${y + node.height / 2}`,
            `${x + node.width / 2},${y + node.height}`,
            `${x},${y + node.height / 2}`
          ].join(' ');
          shape = `<polygon points="${points}"`;
          break;
        case 'subprocess':
          shape = `<rect x="${x + 2}" y="${y}" width="${node.width - 4}" height="${node.height}"`;
          break;
        default:
          shape = `<rect x="${x}" y="${y}" width="${node.width}" height="${node.height}"`;
      }

      svg += `
  ${shape} fill="${node.color}" stroke="#333" stroke-width="${node.type === 'end' ? 3 : 1}" rx="${node.type === 'start' || node.type === 'end' ? 0 : 5}"/>
  <text x="${x + node.width / 2}" y="${y + node.height / 2 + 5}" text-anchor="middle" font-family="Arial" font-size="12" fill="white">${node.title}</text>`;
    });

    svg += '\n</svg>';
    return svg;
  }

  private generateBPMN(data: DiagramData): string {
    const bpmnId = 'FlowCollab_' + Date.now();
    return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="${bpmnId}"
                  targetNamespace="http://flowcollab.com/bpmn">
  <bpmn:process id="Process_1" isExecutable="false">
${data.nodes.map(node => this.nodeToBPMN(node)).join('\n')}
${data.edges.map(edge => this.edgeToBPMN(edge)).join('\n')}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
${data.nodes.map(node => this.nodeShapeToBPMN(node)).join('\n')}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
  }

  private nodeToBPMN(node: any): string {
    switch (node.type) {
      case 'start':
        return `    <bpmn:startEvent id="${node.id}" name="${node.title}"/>`;
      case 'end':
        return `    <bpmn:endEvent id="${node.id}" name="${node.title}"/>`;
      case 'process':
        return `    <bpmn:task id="${node.id}" name="${node.title}"/>`;
      case 'decision':
        return `    <bpmn:exclusiveGateway id="${node.id}" name="${node.title}"/>`;
      case 'subprocess':
        return `    <bpmn:subProcess id="${node.id}" name="${node.title}"/>`;
      default:
        return '';
    }
  }

  private edgeToBPMN(edge: any): string {
    return `    <bpmn:sequenceFlow id="${edge.id}" sourceRef="${edge.sourceId}" targetRef="${edge.targetId}" name="${edge.label || ''}"/>`;
  }

  private nodeShapeToBPMN(node: any): string {
    return `      <bpmndi:BPMNShape id="Shape_${node.id}" bpmnElement="${node.id}">
        <dc:Bounds x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}"/>
      </bpmndi:BPMNShape>`;
  }
}
