import type { ImportIssue, ImportScope, ParsedImport } from '../schedule/model.js';
import { importAreaKey, sameUnresolvedSlot, validateImportScope } from './contracts.js';

export function validateParsedImport(parsed: ParsedImport, scope: ImportScope): ImportIssue[] {
  let scopeKeys: Set<string>;
  try {
    scopeKeys = validateImportScope(scope);
  } catch (error) {
    return [{
      sourceLocation: 'scope',
      code: 'invalid_scope',
      message: error instanceof Error ? error.message : String(error),
      blocking: true,
    }];
  }

  const issues = [...parsed.issues];
  const issueKeys = new Set(issues.map((issue) => `${issue.sourceLocation}\u0000${issue.code}`));
  const add = (issue: ImportIssue) => {
    const key = `${issue.sourceLocation}\u0000${issue.code}`;
    if (!issueKeys.has(key)) {
      issueKeys.add(key);
      issues.push(issue);
    }
  };
  const lessonsInScope: ParsedImport['lessons'] = [];
  for (const lesson of parsed.lessons) {
    const area = importAreaKey(lesson.groupCode, lesson.date);
    if (!scopeKeys.has(area)) {
      add({
        sourceLocation: lesson.source.location,
        code: 'lesson_outside_scope',
        message: 'Parsed lesson falls outside the declared import scope.',
        blocking: true,
      });
      continue;
    }
    if (lessonsInScope.some((existing) => sameUnresolvedSlot(existing, lesson))) {
      add({
        sourceLocation: lesson.source.location,
        code: 'duplicate_slot',
        message: 'The same group and lesson number appears more than once without distinct subgroup identifiers.',
        blocking: true,
      });
    }
    lessonsInScope.push(lesson);
  }

  const confirmedEmpty = new Set(scope.confirmedEmptyAreas.map((area) => importAreaKey(area.groupCode, area.date)));
  for (const area of scope.areas) {
    const areaKey = importAreaKey(area.groupCode, area.date);
    const hasLesson = parsed.lessons.some((lesson) => importAreaKey(lesson.groupCode, lesson.date) === areaKey);
    if (!hasLesson && !confirmedEmpty.has(areaKey)) {
      add({
        sourceLocation: `scope.${area.groupCode}.${area.date}`,
        code: 'empty_area_unconfirmed',
        message: 'The declared area has no parsed lessons and was not explicitly confirmed empty.',
        blocking: true,
      });
    }
  }
  return issues;
}
