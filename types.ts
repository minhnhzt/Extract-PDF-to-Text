
export interface ExtractedField {
  key: string;
  value: string;
}

export type DocumentType = 'Import' | 'Export' | 'Unknown';

export interface ExtractedData {
  fileName: string;
  documentType: DocumentType;
  fields: ExtractedField[];
}

export interface GeminiResponse {
    documentType: DocumentType;
    fields: ExtractedField[];
}

export type FileStatus = 'pending' | 'processing' | 'success' | 'error';

export interface ProcessingStatus {
  [fileName: string]: {
    status: FileStatus;
    message?: string;
  };
}
