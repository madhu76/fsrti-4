import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiDataService } from '../Services/api-data.service';
import { NotificationService } from '../Services/notification.service';
import { isFileTooLarge, MAX_UPLOAD_SIZE_LABEL } from '../common/file-upload.constants';
import {
  getUploadVolumeOptions,
  getVolumeDisplayName,
  UploadVolumeOption
} from '../common/vol_issue_to_props_mapping';

@Component({
  selector: 'app-admin-article-upload',
  templateUrl: './admin-article-upload.component.html',
  styleUrls: ['./admin-article-upload.component.css']
})
export class AdminArticleUploadComponent implements OnInit {
  articleForm: FormGroup;
  volumeOptions: UploadVolumeOption[] = [];
  researchTypes: string[] = [
    'Original Research',
    'Review Article',
    'Science News and Notes',
    'Short Communication',
    'Editorial',
    'Other'
  ];

  isCheckingAuth = true;
  isAdmin = false;
  needsLogin = false;

  selectedFile: File | null = null;
  fileError = '';
  isDragOver = false;
  readonly maxUploadSizeLabel = MAX_UPLOAD_SIZE_LABEL;

  isSubmitting = false;
  submitStepMessage = '';
  createdArticle: any = null;
  publishedArticle: any = null;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiDataService,
    private notificationService: NotificationService
  ) {
    this.volumeOptions = getUploadVolumeOptions();
    const defaultVolume = this.volumeOptions.length > 0 ? this.volumeOptions[0].value : '';
    const defaultDate = this.getDefaultMonthYear();

    this.articleForm = this.fb.group({
      vol_issue: [defaultVolume, Validators.required],
      research: ['Original Research', Validators.required],
      customResearch: [''],
      receivedDate: [defaultDate, Validators.required],
      isOpenAccess: [false],
      title: ['', Validators.required],
      author: ['', Validators.required],
      aboutAuthor: [''],
      jname: [''],
      keywords: ['', Validators.required],
      abstract: ['', Validators.required],
      citethisArticle: ['']
    });
  }

  ngOnInit(): void {
    this.verifyAdminAccess();
  }

  private verifyAdminAccess(): void {
    this.isCheckingAuth = true;
    this.needsLogin = false;
    this.apiService.getData('/author/manuscript').subscribe({
      next: (response: any) => {
        this.isAdmin = Boolean(response && response.isAdmin);
        this.isCheckingAuth = false;
      },
      error: (error) => {
        this.isAdmin = false;
        this.needsLogin = error && error.status === 401;
        this.isCheckingAuth = false;
      }
    });
  }

  private getDefaultMonthYear(): string {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const now = new Date();
    return `${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  get isCustomResearch(): boolean {
    return this.articleForm.get('research').value === 'Other';
  }

  get abstractLength(): number {
    const val = this.articleForm.get('abstract').value || '';
    return val.length;
  }

  getSelectedVolumeName(volIssue: string): string {
    return getVolumeDisplayName(volIssue);
  }

  autoFillCitation(): void {
    const author = (this.articleForm.get('author').value || '').trim();
    const title = (this.articleForm.get('title').value || '').trim();
    const volIssue = (this.articleForm.get('vol_issue').value || '').trim();
    const opt = this.volumeOptions.find(o => o.value === volIssue);

    if (!author || !title) {
      this.notificationService.warning('Please enter Author and Article Title first to generate a citation.');
      return;
    }

    let volPart = volIssue;
    if (opt) {
      volPart = opt.issue
        ? `${opt.volume}(${opt.issue})(${opt.year})`
        : `${opt.volume}(${opt.year})`;
    }

    const citation = `${author}, ${title}, J. Innovation Sciences and Sustainable Technologies, ${volPart}, `;
    this.articleForm.get('citethisArticle').setValue(citation);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
    const files = event.dataTransfer && event.dataTransfer.files;
    if (files && files.length > 0) {
      this.validateAndSelectFile(files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.validateAndSelectFile(input.files[0]);
    }
  }

  private validateAndSelectFile(file: File): void {
    this.fileError = '';
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      this.selectedFile = null;
      this.fileError = 'Only PDF files (.pdf) are supported.';
      return;
    }
    if (isFileTooLarge(file)) {
      this.selectedFile = null;
      this.fileError = `File exceeds the maximum allowed size of ${MAX_UPLOAD_SIZE_LABEL}.`;
      return;
    }
    this.selectedFile = file;
  }

  removeSelectedFile(): void {
    this.selectedFile = null;
    this.fileError = '';
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  onSubmit(): void {
    if (this.isSubmitting) {
      return;
    }

    // If metadata was already saved and only the PDF upload failed previously, retry PDF upload directly
    if (this.createdArticle && this.createdArticle._id) {
      if (!this.selectedFile) {
        this.fileError = 'Please select the article PDF file to complete publishing.';
        return;
      }
      this.uploadPdfForArticle(this.createdArticle);
      return;
    }

    this.articleForm.markAllAsTouched();
    if (this.articleForm.invalid) {
      this.notificationService.warning('Please fill in all required fields.');
      return;
    }

    const researchValue = this.isCustomResearch
      ? (this.articleForm.get('customResearch').value || '').trim()
      : this.articleForm.get('research').value;

    if (!researchValue) {
      this.notificationService.warning('Please specify the Research Type.');
      return;
    }

    if (!this.selectedFile) {
      this.fileError = 'Please attach the article PDF file.';
      this.notificationService.warning('Please attach the article PDF file.');
      return;
    }

    const payload = {
      title: (this.articleForm.get('title').value || '').trim(),
      author: (this.articleForm.get('author').value || '').trim(),
      aboutAuthor: (this.articleForm.get('aboutAuthor').value || '').trim(),
      jname: (this.articleForm.get('jname').value || '').trim(),
      research: researchValue,
      keywords: (this.articleForm.get('keywords').value || '').trim(),
      abstract: (this.articleForm.get('abstract').value || '').trim(),
      receivedDate: (this.articleForm.get('receivedDate').value || '').trim(),
      citethisArticle: (this.articleForm.get('citethisArticle').value || '').trim(),
      vol_issue: this.articleForm.get('vol_issue').value,
      isOpenAccess: Boolean(this.articleForm.get('isOpenAccess').value),
      isTrue: true
    };

    this.isSubmitting = true;
    this.submitStepMessage = 'Step 1 of 2: Saving article metadata...';

    this.apiService.postData('/author/articlesubmission', payload).subscribe({
      next: (articleRes: any) => {
        if (!articleRes || !articleRes._id) {
          this.isSubmitting = false;
          this.submitStepMessage = '';
          this.notificationService.error('Unexpected response while saving article metadata.');
          return;
        }
        this.createdArticle = articleRes;
        this.uploadPdfForArticle(articleRes);
      },
      error: (error) => {
        this.isSubmitting = false;
        this.submitStepMessage = '';
        this.notificationService.backendError(error, 'Failed to save article metadata.');
      }
    });
  }

  private uploadPdfForArticle(articleRes: any): void {
    this.isSubmitting = true;
    this.submitStepMessage = 'Step 2 of 2: Uploading article PDF...';

    const formData = new FormData();
    formData.append('formId', articleRes._id);
    formData.append('article', this.selectedFile, this.selectedFile.name);

    this.apiService.postFormData('/author/articlefilesubmission', formData).subscribe({
      next: (fileRes: any) => {
        this.isSubmitting = false;
        this.submitStepMessage = '';
        this.publishedArticle = (fileRes && fileRes.article) || articleRes;
        this.createdArticle = null;
        this.notificationService.success('Article published successfully!');
      },
      error: (error) => {
        this.isSubmitting = false;
        this.submitStepMessage = '';
        this.notificationService.backendError(
          error,
          'Article metadata was saved, but PDF upload failed. Click "Retry PDF Upload" to try again.'
        );
      }
    });
  }

  resetForm(): void {
    const defaultVolume = this.volumeOptions.length > 0 ? this.volumeOptions[0].value : '';
    this.articleForm.reset({
      vol_issue: defaultVolume,
      research: 'Original Research',
      customResearch: '',
      receivedDate: this.getDefaultMonthYear(),
      isOpenAccess: false,
      title: '',
      author: '',
      aboutAuthor: '',
      jname: '',
      keywords: '',
      abstract: '',
      citethisArticle: ''
    });
    this.selectedFile = null;
    this.fileError = '';
    this.createdArticle = null;
    this.publishedArticle = null;
    this.submitStepMessage = '';
  }
}
