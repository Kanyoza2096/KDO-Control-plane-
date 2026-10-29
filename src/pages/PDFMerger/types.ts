export interface DocumentFile {
  id: string;
  name: string;
  size: string;
  pages: number;
  selected: boolean;
}

export interface PDFExportOptions {
  watermark: boolean;
  compressImages: boolean;
  encryptAES256: boolean;
}
