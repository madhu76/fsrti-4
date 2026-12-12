import { Component, Input, NO_ERRORS_SCHEMA } from '@angular/core';
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { ApiDataService } from '../Services/api-data.service';
import { AuthService } from '../Services/auth.service';
import { DownloadFileService } from '../Services/download-file.service';
import { FileUrlService } from '../Services/file-url.service';
import { NotificationService } from '../Services/notification.service';
import { DisplayarticleComponent } from './displayarticle.component';

@Component({ selector: 'app-pdf-viewer', template: '<button>View</button>' })
class PdfViewerStub {
  @Input() itemId: string;
}

describe('DisplayarticleComponent public access', () => {
  let component: DisplayarticleComponent;
  let fixture: ComponentFixture<DisplayarticleComponent>;
  let policy: Subject<string[]>;
  let downloads: jasmine.SpyObj<DownloadFileService>;
  let api: jasmine.SpyObj<ApiDataService>;
  let authStub: { isAuthenticated: boolean; user: BehaviorSubject<any> };

  beforeEach(async(() => {
    policy = new Subject<string[]>();
    downloads = jasmine.createSpyObj('DownloadFileService', ['downloadFileByItemId']);
    api = jasmine.createSpyObj('ApiDataService', ['getData', 'patchData', 'postFormData']);
    api.getData.and.callFake((route: string) => {
      if (route === '/author/admin-status') {
        return of({ isAdmin: true });
      }
      return of(JSON.stringify({
        _id: 'mongo-id-1',
        vol_issue: '1.1',
        item_id: 'article-1',
        title: 'Original Title',
        author: 'Original Author',
        abstract: 'Original Abstract',
        research: 'Original Research',
        isOpenAccess: false
      }));
    });
    api.patchData.and.returnValue(of({
      success: true,
      article: {
        _id: 'mongo-id-1',
        vol_issue: '6',
        item_id: 'article-1',
        title: 'Edited Title',
        author: 'Original Author',
        abstract: 'Original Abstract',
        research: 'Original Research',
        isOpenAccess: true
      }
    }));
    api.postFormData.and.returnValue(of({
      success: true,
      oldPdfDeleted: true,
      article: {
        _id: 'mongo-id-1',
        vol_issue: '6',
        item_id: 'article-1',
        title: 'Edited Title',
        author: 'Original Author',
        abstract: 'Original Abstract',
        research: 'Original Research',
        isOpenAccess: true,
        fileId: 'new-file-id'
      }
    }));
    authStub = { isAuthenticated: false, user: new BehaviorSubject<any>({}) };
    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [DisplayarticleComponent, PdfViewerStub],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ActivatedRoute, useValue: { queryParams: of({ item_id: 'article-1' }) } },
        { provide: ApiDataService, useValue: api },
        { provide: AuthService, useValue: authStub },
        { provide: DownloadFileService, useValue: downloads },
        { provide: FileUrlService, useValue: { publicViewVolumes$: policy } },
        { provide: NotificationService, useValue: jasmine.createSpyObj('Notifications', ['warning', 'backendError', 'success']) }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DisplayarticleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('hides download until policy is loaded, then shows only View for public volumes', () => {
    expect(fixture.nativeElement.querySelector('#downloadpass')).toBeNull();
    policy.next(['1', '2']);
    for (const issue of ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4']) {
      component.select.vol_issue = issue;
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-pdf-viewer')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('#downloadpass')).toBeNull();
    }
    component.downloadFile(new Event('click'), 'article-1');
    expect(downloads.downloadFileByItemId).not.toHaveBeenCalled();
    expect(api.getData).toHaveBeenCalledTimes(1);
  });

  it('preserves downloads for later volumes and follows future policy changes', () => {
    policy.next(['1', '2']);
    component.select.vol_issue = '3.2';
    fixture.detectChanges();
    fixture.nativeElement.querySelector('#downloadpass').click();
    expect(downloads.downloadFileByItemId).toHaveBeenCalledWith('article-1');
    expect(api.getData).toHaveBeenCalledWith('/author/downloads/article-1');
    policy.next(['1', '2', '3']);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#downloadpass')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-pdf-viewer')).not.toBeNull();
  });

  it('shows both View and Download for open-access articles in non-public volumes', () => {
    policy.next(['1', '2']);
    component.select.vol_issue = '6';
    component.select.isOpenAccess = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-pdf-viewer')).not.toBeNull();
    const downloadLink = fixture.nativeElement.querySelector('#downloadpass');
    expect(downloadLink).not.toBeNull();
    downloadLink.click();
    expect(downloads.downloadFileByItemId).toHaveBeenCalledWith('article-1');
    expect(api.getData).toHaveBeenCalledWith('/author/downloads/article-1');
  });

  it('hides the Edit Article button for non-admins and shows it with PDF disclaimer for admins', () => {
    expect(fixture.nativeElement.querySelector('#adminEditArticleBtn')).toBeNull();

    authStub.isAuthenticated = true;
    authStub.user.next({ email: 'admin@jisst.com' });
    fixture.detectChanges();

    const editBtn = fixture.nativeElement.querySelector('#adminEditArticleBtn');
    expect(editBtn).not.toBeNull();
    editBtn.click();
    fixture.detectChanges();

    const disclaimer = fixture.nativeElement.querySelector('#pdfDeleteDisclaimer');
    expect(disclaimer).not.toBeNull();
    expect(disclaimer.textContent).toContain('permanently delete the old PDF');

    component.editForm.patchValue({ title: 'Edited Title', vol_issue: '6', isOpenAccess: true });
    component.selectedFile = new File(['%PDF-1.4'], 'updated.pdf', { type: 'application/pdf' });
    component.saveEdit();

    expect(api.patchData).toHaveBeenCalledWith(
      '/author/articles/article-1',
      jasmine.objectContaining({ title: 'Edited Title', vol_issue: '6', isOpenAccess: true })
    );
    expect(api.postFormData).toHaveBeenCalledWith('/author/articlefilesubmission', jasmine.any(FormData));
    expect(component.isEditing).toBeFalse();
    expect(component.select.title).toBe('Edited Title');
  });
});
