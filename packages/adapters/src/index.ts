// Dịch vụ ngoài: nơi duy nhất được gọi mạng ra ngoài hệ thống (luật 6). App học sinh không import gói này.
export { ServiceError } from './errors';
export type { ServiceFailure } from './errors';
export { NAME_MARK, maskNames } from './mask';
export { TIMEOUT_MS, runService } from './run';
export type { CallRecord, RunOptions } from './run';
export { PronunciationSchema, SentSchema, TranscriptSchema, judgeSchema, suggestSchema } from './schemas';
export { simulated } from './simulated';
export { SERVICE_SOURCES, ServiceSource, ServiceSources, adapterFor } from './sources';
export type {
  Adapters,
  AiJudge,
  AudioInput,
  JudgeRequest,
  JudgeResult,
  ParentMessage,
  ParentMessenger,
  PronunciationAssessor,
  PronunciationRequest,
  PronunciationResult,
  Reply,
  ServiceName,
  SpeechToText,
  SuggestRequest,
  Suggestions,
} from './types';
