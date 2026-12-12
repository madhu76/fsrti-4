import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiDataService } from '../Services/api-data.service';

@Component({
  selector: 'app-journal-header',
  templateUrl: './journal-header.component.html',
  styleUrls: ['./journal-header.component.css']
})
export class JournalHeaderComponent implements OnInit {
  searchQuery = '';
  totalViews = 0;
  totalDownloads = 0;
  totalArticles = 0;
  statsLoaded = false;

  constructor(private router: Router, private apiData: ApiDataService) {}

  ngOnInit(): void {
    this.apiData.getData('/author/articles').subscribe(
      (articles: any) => {
        if (Array.isArray(articles)) {
          this.totalArticles = articles.length;
          this.totalViews = articles.reduce((sum, a) => sum + (Number(a.views) || 0), 0);
          this.totalDownloads = articles.reduce((sum, a) => sum + (Number(a.downloads) || 0), 0);
          this.statsLoaded = true;
        }
      },
      () => {
        this.statsLoaded = false;
      }
    );
  }

  onSearch(event: Event): void {
    event.preventDefault();
    const q = (this.searchQuery || '').trim();
    if (q) {
      this.router.navigate(['/articles'], { queryParams: { q } });
    } else {
      this.router.navigate(['/articles'], { queryParams: { vol_issue: '6' } });
    }
  }
}
