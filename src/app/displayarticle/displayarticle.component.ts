import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FlatTreeControl } from '@angular/cdk/tree';
import { MatTreeFlatDataSource, MatTreeFlattener } from '@angular/material/tree';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiDataService } from '../Services/api-data.service';
import { DownloadFileService } from '../Services/download-file.service';
import mappings, {
  getUploadVolumeOptions,
  getVolumeDisplayName,
  UploadVolumeOption
} from '../common/vol_issue_to_props_mapping';
import { FileUrlService } from '../Services/file-url.service';
import { NotificationService } from '../Services/notification.service';
import { AuthService } from '../Services/auth.service';
import { isFileTooLarge, MAX_UPLOAD_SIZE_LABEL } from '../common/file-upload.constants';
interface FoodNode {
  name: string;
  children?: FoodNode[];
}
const TREE_DATA: FoodNode[] = [
  {
    name: '2021',
    children: [
      { name: 'Volume 1, Issue 1' },

    ]
  }];
interface ExampleFlatNode {
  expandable: boolean;
  name: string;
  level: number;
}

@Component({
  selector: 'app-displayarticle',
  templateUrl: './displayarticle.component.html',
  styleUrls: ['./displayarticle.component.css']
})
export class DisplayarticleComponent implements OnInit, OnDestroy {
  select: any;
  Data: any = {};
  article: [];
  // id; 
  isloading = true;
  original = "Original Research";
  mappings: any = {};
  publicViewVolumes: string[];

  // Admin edit state
  isAdmin = false;
  isEditing = false;
  isSaving = false;
  saveStepMessage = '';
  editForm: FormGroup;
  volumeOptions: UploadVolumeOption[] = [];
  researchTypes: string[] = [
    'Original Research',
    'Review Article',
    'Science News and Notes',
    'Short Communication',
    'Editorial',
    'Other'
  ];
  selectedFile: File | null = null;
  fileError = '';
  isDragOver = false;
  readonly maxUploadSizeLabel = MAX_UPLOAD_SIZE_LABEL;
  private authSubscription: Subscription;

  get isPublicVolume(): boolean {
    if (!this.select || !this.publicViewVolumes) {
      return false;
    }
    return this.publicViewVolumes.includes(String(this.select.vol_issue).split('.')[0]);
  }

  get viewOnly(): boolean {
    if (!this.select) {
      return false;
    }
    if (this.select.isOpenAccess) {
      return true;
    }
    return this.isPublicVolume;
  }

  get canDownload(): boolean {
    return Boolean(this.select && this.publicViewVolumes && !this.isPublicVolume);
  }

  get isCustomResearch(): boolean {
    return this.editForm && this.editForm.get('research').value === 'Other';
  }

  get abstractLength(): number {
    const val = (this.editForm && this.editForm.get('abstract').value) || '';
    return val.length;
  }

  constructor(
    private activatedRoute: ActivatedRoute,
    private apidata: ApiDataService,
    private downloadFileService: DownloadFileService,
    private fileUrls: FileUrlService,
    private notifications: NotificationService,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    this.dataSource.data = TREE_DATA;
    this.mappings = mappings;
    this.volumeOptions = getUploadVolumeOptions();
    this.editForm = this.fb.group({
      vol_issue: ['', Validators.required],
      research: ['Original Research', Validators.required],
      customResearch: [''],
      receivedDate: [''],
      isOpenAccess: [false],
      title: ['', Validators.required],
      author: ['', Validators.required],
      aboutAuthor: [''],
      jname: [''],
      keywords: [''],
      abstract: ['', Validators.required],
      citethisArticle: ['']
    });
  }
  private _transformer = (node: FoodNode, level: number) => {
    return {
      expandable: !!node.children && node.children.length > 0,
      name: node.name,
      level: level,
    };
  }

  treeControl = new FlatTreeControl<ExampleFlatNode>(
    node => node.level, node => node.expandable);

  treeFlattener = new MatTreeFlattener(
    this._transformer, node => node.level, node => node.expandable, node => node.children);

  dataSource = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);
  hasChild = (_: number, node: ExampleFlatNode) => node.expandable;

  ngOnInit() {
    this.fileUrls.publicViewVolumes$.subscribe(volumes => this.publicViewVolumes = volumes,
      error => this.notifications.backendError(error, 'Unable to load publication access settings.'));
    // console.log("on ng init ");

    this.authSubscription = this.authService.user.subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.checkAdminStatus();
      } else {
        this.isAdmin = false;
        this.isEditing = false;
      }
    });

    this.activatedRoute.queryParams.subscribe(params => {
      const itemId = params['item_id'];
      console.log("item id = ", itemId);
      this.isEditing = false;
      this.apidata.getData(`/author/articles/${itemId}`)
        .subscribe((res: any) => {
          this.select = JSON.parse(res);
          this.Data = JSON.parse(res);
          // console.log("select = ",this.select);
          this.isloading = false;
        });

    });

  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  private checkAdminStatus(): void {
    this.apidata.getData('/author/admin-status').subscribe({
      next: (res: any) => {
        this.isAdmin = Boolean(res && res.isAdmin);
        if (!this.isAdmin) {
          this.isEditing = false;
        }
      },
      error: () => {
        this.isAdmin = false;
        this.isEditing = false;
      }
    });
  }

  startEdit(): void {
    if (!this.isAdmin || !this.select) {
      return;
    }
    const currentVol = this.select.vol_issue ? String(this.select.vol_issue) : '';
    this.volumeOptions = getUploadVolumeOptions();
    if (currentVol && !this.volumeOptions.some(o => o.value === currentVol)) {
      this.volumeOptions = [
        { value: currentVol, label: getVolumeDisplayName(currentVol), year: 0, volume: 0 },
        ...this.volumeOptions
      ];
    }

    const currentResearch = (this.select.research || 'Original Research').trim();
    const isPreset = this.researchTypes.includes(currentResearch) && currentResearch !== 'Other';

    this.editForm.reset({
      vol_issue: currentVol,
      research: isPreset ? currentResearch : 'Other',
      customResearch: isPreset ? '' : currentResearch,
      receivedDate: this.select.receivedDate || '',
      isOpenAccess: Boolean(this.select.isOpenAccess),
      title: this.select.title || '',
      author: this.select.author || '',
      aboutAuthor: this.select.aboutAuthor || '',
      jname: this.select.jname || '',
      keywords: this.select.keywords || '',
      abstract: this.select.abstract || '',
      citethisArticle: this.select.citethisArticle || ''
    });

    this.selectedFile = null;
    this.fileError = '';
    this.isDragOver = false;
    this.saveStepMessage = '';
    this.isEditing = true;
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.selectedFile = null;
    this.fileError = '';
    this.saveStepMessage = '';
  }

  autoFillCitation(): void {
    const author = (this.editForm.get('author').value || '').trim();
    const title = (this.editForm.get('title').value || '').trim();
    const volIssue = (this.editForm.get('vol_issue').value || '').trim();
    const opt = this.volumeOptions.find(o => o.value === volIssue);

    if (!author || !title) {
      this.notifications.warning('Please enter Author and Article Title first to generate a citation.');
      return;
    }

    let volPart = volIssue;
    if (opt && opt.year) {
      volPart = opt.issue
        ? `${opt.volume}(${opt.issue})(${opt.year})`
        : `${opt.volume}(${opt.year})`;
    }

    const citation = `${author}, ${title}, J. Innovation Sciences and Sustainable Technologies, ${volPart}, `;
    this.editForm.get('citethisArticle').setValue(citation);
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

  saveEdit(): void {
    if (!this.isAdmin || this.isSaving || !this.select) {
      return;
    }

    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) {
      this.notifications.warning('Please fill in all required fields.');
      return;
    }

    const researchValue = this.isCustomResearch
      ? (this.editForm.get('customResearch').value || '').trim()
      : this.editForm.get('research').value;

    if (!researchValue) {
      this.notifications.warning('Please specify the Article Category.');
      return;
    }

    const payload = {
      title: (this.editForm.get('title').value || '').trim(),
      author: (this.editForm.get('author').value || '').trim(),
      aboutAuthor: (this.editForm.get('aboutAuthor').value || '').trim(),
      jname: (this.editForm.get('jname').value || '').trim(),
      research: researchValue,
      keywords: (this.editForm.get('keywords').value || '').trim(),
      abstract: (this.editForm.get('abstract').value || '').trim(),
      receivedDate: (this.editForm.get('receivedDate').value || '').trim(),
      citethisArticle: (this.editForm.get('citethisArticle').value || '').trim(),
      vol_issue: this.editForm.get('vol_issue').value,
      isOpenAccess: Boolean(this.editForm.get('isOpenAccess').value)
    };

    this.isSaving = true;
    this.saveStepMessage = this.selectedFile
      ? 'Step 1 of 2: Saving article details...'
      : 'Saving article details...';

    this.apidata.patchData(`/author/articles/${this.select.item_id}`, payload).subscribe({
      next: (res: any) => {
        const updatedArticle = (res && res.article) || { ...this.select, ...payload };
        this.select = updatedArticle;
        this.Data = updatedArticle;

        if (this.selectedFile) {
          this.uploadReplacementPdf(updatedArticle);
        } else {
          this.isSaving = false;
          this.saveStepMessage = '';
          this.isEditing = false;
          this.notifications.success('Article updated successfully.');
        }
      },
      error: (error) => {
        this.isSaving = false;
        this.saveStepMessage = '';
        this.notifications.backendError(error, 'Failed to update article.');
      }
    });
  }

  private uploadReplacementPdf(article: any): void {
    this.saveStepMessage = 'Step 2 of 2: Uploading new PDF and removing old PDF from Cloudinary...';
    const formData = new FormData();
    formData.append('formId', article._id);
    formData.append('article', this.selectedFile, this.selectedFile.name);

    this.apidata.postFormData('/author/articlefilesubmission', formData).subscribe({
      next: (fileRes: any) => {
        if (fileRes && fileRes.article) {
          this.select = fileRes.article;
          this.Data = fileRes.article;
        }
        this.isSaving = false;
        this.saveStepMessage = '';
        this.selectedFile = null;
        this.isEditing = false;
        const msg = fileRes && fileRes.oldPdfDeleted
          ? 'Article updated, new PDF uploaded, and previous PDF deleted from Cloudinary.'
          : 'Article updated and new PDF uploaded successfully.';
        this.notifications.success(msg);
      },
      error: (error) => {
        this.isSaving = false;
        this.saveStepMessage = '';
        this.notifications.backendError(
          error,
          'Article details were saved, but PDF replacement failed. Please try uploading the PDF again.'
        );
      }
    });
  }

  getVolumeName(volIssue: string): string {
    return getVolumeDisplayName(volIssue);
  }

  downloadFile(event: Event, item_id) {
    event.preventDefault();
    if (!this.canDownload) {
      this.notifications.warning('Downloads are unavailable. Please use View for public volumes.');
      return;
    }
    console.log("downloding mthod");
    // this.activatedRoute.queryParams.subscribe(params => {
    //   const itemId = params['item_id'];
    // this.apidata.getData(`/author/downloads/${itemId}`).subscribe();
    // })
    this.downloadFileService.downloadFileByItemId(item_id);
    this.apidata.getData(`/author/downloads/${item_id}`).subscribe();
  }
}
