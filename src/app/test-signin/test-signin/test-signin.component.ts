import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../Services/auth.service';
import { ApiDataService } from '../../Services/api-data.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-test-signin',
  templateUrl: './test-signin.component.html',
  styleUrls: ['./test-signin.component.css']
})
export class TestSigninComponent implements OnInit {
  isDev = !environment.production;
  statusMessage = '';

  constructor(
    private http: HttpClient,
    public authService: AuthService,
    private apiDataService: ApiDataService,
    private router: Router
  ) { }

  ngOnInit(): void {
  }

  loginAs(role: 'admin' | 'subscriber' | 'reader', redirectTo?: string): void {
    if (!this.isDev) {
      return;
    }
    this.http.get<any>(`${this.apiDataService.url}/dev/token?role=${role}`).subscribe({
      next: (res) => {
        this.authService.handleCredentialResponse({ credential: res.token } as any);
        this.statusMessage = `Signed in as ${res.user.name} (${res.user.email})`;
        if (redirectTo) {
          this.router.navigate([redirectTo]);
        }
      },
      error: (err) => {
        this.statusMessage = 'Failed to fetch local dev token: ' + (err.message || err.status);
      }
    });
  }

}
