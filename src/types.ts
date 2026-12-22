export type AspectRatioOption =
  | 'original'
  | '1:1'
  | '16:9'
  | '4:3'
  | '5:4'
  | '1.9:1'
  | '9:16'
  | '3:4'
  | '4:5'
  | 'custom';

export type CustomAspectUnit = 'ratio' | 'px';

export type FitMode = 'crop' | 'mirror' | 'blur' | 'ai-gradient' | 'solid';

export type OutputFormat =
  | 'image/webp'
  | 'image/jpeg'
  | 'image/png'
  | 'image/gif'
  | 'image/avif'
  | 'image/heic'
  | 'image/jxl'
  | 'image/svg+xml';

export type ResizePreset = 'original' | '3840' | '1920' | '1280' | '1080' | 'custom';

export type DestinationType = 'local-folder' | 'zip' | 'remote' | 'drive';

export type RemoteProtocol = 'sftp' | 'ftp' | 'ftps';

export interface AiFramingSuggestion {
  anchorX: number;
  anchorY: number;
  bgColorStart: string;
  bgColorEnd: string;
  gradientAngle: number;
  blurRadius: number;
  note: string;
}

export interface QueuedImage {
  id: string;
  file: File;
  name: string;
  originalWidth: number;
  originalHeight: number;
  originalSize: number;
  originalMime: string;
  previewUrl: string;
  thumbUrl: string;
  status: 'ready' | 'analyzing' | 'processing' | 'saved' | 'error';
  statusMessage?: string;
  outputSize?: number;
  aiSuggestion?: AiFramingSuggestion;
}

export interface ProcessingSettings {
  aspectRatio: AspectRatioOption;
  customAspectUnit: CustomAspectUnit;
  customAspectW: number;
  customAspectH: number;
  fitMode: FitMode;
  anchorX: number; // 0..1
  anchorY: number; // 0..1
  blurRadius: number; // 10..60
  solidColor: string;
  transparentBg: boolean;
  removeColorKey: boolean;
  colorKeyHex: string;
  colorKeyTolerance: number; // 0..100
  format: OutputFormat;
  quality: number; // 0.1..1
  resizePreset: ResizePreset;
  customMaxWidth: number;
  suffix: string;
  autoSaveOnDrop: boolean;
}

export interface RemoteProfile {
  protocol: RemoteProtocol;
  host: string;
  port: string;
  username: string;
  remoteDir: string;
}

export interface HistoryRecord {
  id: string;
  filename: string;
  outputFilename: string;
  thumbnailDataUrl: string;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  originalSize: number;
  outputSize: number;
  aspectRatio: AspectRatioOption;
  fitMode: FitMode;
  format: OutputFormat;
  destination: DestinationType;
  destinationLabel: string;
  timestamp: number;
  status: 'saved' | 'error';
  errorMessage?: string;
}

export interface DriveFolder {
  id: string;
  name: string;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

export type AppView = 'batch' | 'history' | 'destinations' | 'linux';
