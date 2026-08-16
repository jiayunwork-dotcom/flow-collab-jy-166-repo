import { Component, Input } from '@angular/core';
import { Node } from '../../models/models';

@Component({
  selector: 'app-properties-panel',
  templateUrl: './properties-panel.component.html',
  styleUrls: ['./properties-panel.component.scss']
})
export class PropertiesPanelComponent {
  @Input() node: Node | null = null;
}
