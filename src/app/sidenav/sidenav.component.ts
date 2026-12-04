import { Component, OnInit } from '@angular/core';
import {FlatTreeControl} from '@angular/cdk/tree';
import {MatTreeFlatDataSource, MatTreeFlattener} from '@angular/material/tree';
import { getVolumeTreeData, VolumeTreeNode } from '../common/vol_issue_to_props_mapping';

interface ExampleFlatNode {
  expandable: boolean;
  name: string;
  level: number;
  route?: string;
  volIssue?: string;
}

@Component({
  selector: 'app-sidenav',
  templateUrl: './sidenav.component.html',
  styleUrls: ['./sidenav.component.css']
})
export class SidenavComponent implements OnInit {

  constructor() {
    this.dataSource.data = getVolumeTreeData();
  }

  private _transformer = (node: VolumeTreeNode, level: number) => {
    return {
      expandable: !!node.children && node.children.length > 0,
      name: node.name,
      level: level,
      route: node.route,
      volIssue: node.volIssue,
    };
  }

  treeControl = new FlatTreeControl<ExampleFlatNode>(
      node => node.level, node => node.expandable);

  treeFlattener = new MatTreeFlattener(
      this._transformer, node => node.level, node => node.expandable, node => node.children);

  dataSource = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);

  ngOnInit(): void {

  }

  hasChild = (_: number, node: ExampleFlatNode) => node.expandable;
  showShortDesciption = true;

}
