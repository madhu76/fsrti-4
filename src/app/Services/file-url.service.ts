import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { AuthService } from './auth.service';
import { ApiDataService } from './api-data.service';
import { shareReplay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class FileUrlService {
  readonly publicViewVolumes$ = this.http
    .get<string[]>(this.apiDataService.url + '/author/articles/pdf-url', {
      params: new HttpParams().set('accessPolicy', 'true')
    })
    .pipe(shareReplay(1));

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private apiDataService: ApiDataService
  ) { }

  getPdfUrlByItemId(item_id, forDownload: boolean = false) {
    let headers = new HttpHeaders();
    if (this.authService.accessToken) {
      headers = headers.set('Authorization', 'Bearer ' + this.authService.accessToken);
    }
    let params = new HttpParams().set('item_id', String(item_id));
    if (forDownload) {
      params = params.set('download', 'true');
    }
    return this.http.get(this.apiDataService.url + '/author/articles/pdf-url', {
      responseType: 'text',
      headers,
      params
    });
  }

}
