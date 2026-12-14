import { Route, Routes } from 'react-router';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { NotFoundView } from '../components/shared/NotFoundView.jsx';
import { RouteBoundary } from './RouteBoundary.jsx';
import { RequireSession } from './RequireSession.jsx';
import { PAGE_IDS, ROUTES } from './routes.js';
import HomePage from '../pages/Home/HomePage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import WeeklySchedulePage from '../pages/WeeklySchedulePage.jsx';
import SemesterPlannerPage from '../pages/SemesterPlannerPage.jsx';
import StudyPlannerPage from '../pages/StudyPlanner/StudyPlannerPage.jsx';
import ExamCountdownPage from '../pages/ExamCountdown/ExamCountdownPage.jsx';
import MajorExplorerPage from '../pages/MajorExplorer/MajorExplorerPage.jsx';
import SkillTreePage from '../pages/SkillTree/SkillTreePage.jsx';
import CareerRoadmapPage from '../pages/CareerRoadmap/CareerRoadmapPage.jsx';
import UniversityJourneyPage from '../pages/UniversityJourney/UniversityJourneyPage.jsx';
import ResourcesHubPage from '../pages/ResourcesHub/ResourcesHubPage.jsx';
import StudentChallengesPage from '../pages/StudentChallenges/StudentChallengesPage.jsx';
import DecisionSimulatorPage from '../pages/DecisionSimulator/DecisionSimulatorPage.jsx';
import StudentProfilePage from '../pages/StudentProfile/StudentProfilePage.jsx';
import AchievementsPage from '../pages/Achievements/AchievementsPage.jsx';

const protectedPages = [
  [PAGE_IDS.PAGE_DASHBOARD, DashboardPage],
  [PAGE_IDS.PAGE_WEEKLY_SCHEDULE, WeeklySchedulePage],
  [PAGE_IDS.PAGE_SEMESTER_PLANNER, SemesterPlannerPage],
  [PAGE_IDS.PAGE_STUDY_PLANNER, StudyPlannerPage],
  [PAGE_IDS.PAGE_EXAM_COUNTDOWN, ExamCountdownPage],
  [PAGE_IDS.PAGE_MAJOR_EXPLORER, MajorExplorerPage],
  [PAGE_IDS.PAGE_SKILL_TREE, SkillTreePage],
  [PAGE_IDS.PAGE_CAREER_ROADMAP, CareerRoadmapPage],
  [PAGE_IDS.PAGE_UNIVERSITY_JOURNEY, UniversityJourneyPage],
  [PAGE_IDS.PAGE_RESOURCES_HUB, ResourcesHubPage],
  [PAGE_IDS.PAGE_STUDENT_CHALLENGES, StudentChallengesPage],
  [PAGE_IDS.PAGE_DECISION_SIMULATOR, DecisionSimulatorPage],
  [PAGE_IDS.PAGE_STUDENT_PROFILE, StudentProfilePage],
  [PAGE_IDS.PAGE_ACHIEVEMENTS, AchievementsPage],
];

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route
          index
          element={
            <RouteBoundary>
              <HomePage />
            </RouteBoundary>
          }
        />
        <Route path="*" element={<NotFoundView />} />
      </Route>
      <Route element={<RequireSession />}>
        <Route element={<AppLayout />}>
          {protectedPages.map(([id, Page]) => (
            <Route
              key={id}
              path={ROUTES[id].path}
              element={
                <RouteBoundary key={id}>
                  <Page />
                </RouteBoundary>
              }
            />
          ))}
        </Route>
      </Route>
    </Routes>
  );
}
