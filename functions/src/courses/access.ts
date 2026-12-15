export function hasLessonAccess(isFreePreview: boolean, isEnrolled: boolean): boolean {
  return isFreePreview || isEnrolled;
}
