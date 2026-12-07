export type PixelbotCategory = {
  id: number;
  name: string;
};

export type PixelbotDocument = {
  id: number;
  categoryId: number;
  docKey: string;
  title: string;
  description: string;
  releaseDate: string | null;
  filename: string;
  mediaType: string;
};

export type PixelbotDocumentsIndex = {
  categories: PixelbotCategory[];
  documents: PixelbotDocument[];
};

export type PixelbotDocumentUploadEntry =
  | {
      status: 'ready';
      s3Key: string;
      filename: string;
      mediaType: string;
      title: string;
      description: string;
      releaseDate: string | null;
    }
  | {
      status: 'error';
      filename: string;
      error: string;
    };

export type PixelbotDocumentSaveEntry = {
  id?: number;
  categoryId: number;
  title: string;
  description: string;
  releaseDate: string | null;
  s3Key?: string;
  filename?: string;
  mediaType?: string;
};

export const pixelbotDocumentStatus = (releaseDate: string | null) =>
  !releaseDate || releaseDate <= new Date().toISOString().slice(0, 10) ? 'Live' : 'Scheduled';

export const formatReleaseDate = (releaseDate: string | null) => releaseDate ?? '—';

/** The editable part of a document, shared by the add-documents modal and this popup. */
export type DocumentDraft = {
  title: string;
  description: string;
  releaseDate: string | null;
  categoryId: number | null;
};

export const isDraftComplete = (draft: DocumentDraft) =>
  draft.categoryId !== null && !!draft.releaseDate;
