import { Route, Routes } from 'react-router-dom';
import { EngineerLayout } from './EngineerLayout';
import {
  EngineerAuditPage,
  EngineerDashboardPage,
  EngineerEnginePage,
  EngineerQueuePage,
  EngineerReleasesPage,
  EngineerReviewsPage,
} from './EngineerPages';

/**
 * VinylMode Engineer environment, mounted at /engineer/* by the app router only
 * when ENGINEER_PREVIEW_ENABLED (compile-time). Uses descendant routes so the
 * whole environment lives in one lazily loaded chunk.
 */
export function EngineerApp({ preview }: { preview?: boolean }) {
  return (
    <Routes>
      <Route element={<EngineerLayout preview={preview} />}>
        <Route index element={<EngineerDashboardPage />} />
        <Route path="queue" element={<EngineerQueuePage />} />
        <Route path="reviews" element={<EngineerReviewsPage />} />
        <Route path="releases" element={<EngineerReleasesPage />} />
        <Route path="engine" element={<EngineerEnginePage />} />
        <Route path="audit" element={<EngineerAuditPage />} />
      </Route>
    </Routes>
  );
}
