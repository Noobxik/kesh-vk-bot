export type Known<T> = { known: true; value: T | null } | { known: false };

export type Lesson = {
  groupCode: string;
  date: string;
  number: number;
  startTime: Known<string>;
  endTime: Known<string>;
  subject: string;
  teacher: Known<string>;
  address: Known<string>;
  room: Known<string>;
  subgroup: Known<string>;
  note: Known<string>;
  source: { format: 'xlsx' | 'json'; location: string };
};

export type ImportScope = {
  weekStart: string;
  mode: 'full_week' | 'partial_dates';
  areas: Array<{ groupCode: string; date: string }>;
  confirmedEmptyAreas: Array<{ groupCode: string; date: string }>;
};

export type ImportIssue = {
  sourceLocation: string;
  code: string;
  message: string;
  blocking: boolean;
};

export type ParsedImport = {
  lessons: Lesson[];
  issues: ImportIssue[];
  sourceItems: Array<{ location: string; raw: unknown }>;
  issueAreas?: Array<{ groupCode: string; date: string; issue: ImportIssue }>;
};

export type Change = {
  kind: 'added' | 'removed' | 'modified' | 'moved';
  before: Lesson | null;
  after: Lesson | null;
  changedFields: string[];
  needsReview: boolean;
};

export type ScheduleResult = {
  status: 'not_loaded' | 'loaded';
  lessons: Lesson[];
};
