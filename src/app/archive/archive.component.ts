import { Component, OnInit } from '@angular/core';
import { ArchiveYearGroup, getArchiveYears } from '../common/vol_issue_to_props_mapping';

@Component({
  selector: 'app-archive',
  templateUrl: './archive.component.html',
  styleUrls: ['./archive.component.css']
})
export class ArchiveComponent implements OnInit {
  archiveYears: ArchiveYearGroup[] = [];

  constructor() { }

  ngOnInit(): void {
    this.archiveYears = getArchiveYears();
  }

}
