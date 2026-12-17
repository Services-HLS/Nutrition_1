import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ReferenceFoods from './pages/foods/ReferenceFoods.jsx';
import FoodDetail from './pages/foods/FoodDetail.jsx';
import NutrientDataBank from './pages/nutrients/NutrientDataBank.jsx';
import FoodGroups from './pages/groups/FoodGroups.jsx';
import HouseholdMeasures from './pages/measures/HouseholdMeasures.jsx';
import DietaryRecalls from './pages/recalls/DietaryRecalls.jsx';
import RecallDetail from './pages/recalls/RecallDetail.jsx';
import FoodEntry from './pages/recalls/FoodEntry.jsx';
import NutrientAnalysis from './pages/analysis/NutrientAnalysis.jsx';
import FoodGroupAnalysis from './pages/analysis/FoodGroupAnalysis.jsx';
import Projects from './pages/projects/Projects.jsx';
import ProjectDetail from './pages/projects/ProjectDetail.jsx';
import Participants from './pages/participants/Participants.jsx';
import ParticipantDetail from './pages/participants/ParticipantDetail.jsx';
import Recipes from './pages/recipes/Recipes.jsx';
import RecipeDetail from './pages/recipes/RecipeDetail.jsx';
import FoodBaskets from './pages/baskets/FoodBaskets.jsx';
import BasketDetail from './pages/baskets/BasketDetail.jsx';
import BulkImport from './pages/import/BulkImport.jsx';
import Reports from './pages/reports/Reports.jsx';
import Exports from './pages/exports/Exports.jsx';
import Users from './pages/admin/Users.jsx';
import Roles from './pages/admin/Roles.jsx';
import Approvals from './pages/admin/Approvals.jsx';
import VersionManagement from './pages/admin/VersionManagement.jsx';
import AuditLogs from './pages/admin/AuditLogs.jsx';
import Settings from './pages/admin/Settings.jsx';
import Notifications from './pages/notifications/Notifications.jsx';
import EvaluationHub from './pages/evaluation/EvaluationHub.jsx';
import FoodLists from './pages/foodLists/FoodLists.jsx';
import FoodListDetail from './pages/foodLists/FoodListDetail.jsx';
import WorkQueue from './pages/work/WorkQueue.jsx';
import AccessDenied from './components/common/AccessDenied.jsx';

const ALL_STAFF = ['admin', 'researcher', 'operator'];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />

        <Route path="users" element={<ProtectedRoute roles={['admin']}><Users /></ProtectedRoute>} />
        <Route path="roles" element={<ProtectedRoute roles={['admin']}><Roles /></ProtectedRoute>} />
        <Route path="food-groups" element={<ProtectedRoute roles={['admin']}><FoodGroups /></ProtectedRoute>} />
        <Route path="measures" element={<ProtectedRoute roles={['admin']}><HouseholdMeasures /></ProtectedRoute>} />
        <Route path="approvals" element={<ProtectedRoute roles={['admin']}><Approvals /></ProtectedRoute>} />
        <Route path="versions" element={<ProtectedRoute roles={['admin']}><VersionManagement /></ProtectedRoute>} />
        <Route path="audit-logs" element={<ProtectedRoute roles={['admin']}><AuditLogs /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute roles={['admin']}><Settings /></ProtectedRoute>} />

        <Route path="foods" element={<ReferenceFoods />} />
        <Route path="foods/:foodId" element={<FoodDetail />} />
        <Route path="nutrients" element={<NutrientDataBank />} />

        <Route
          path="recipes"
          element={<ProtectedRoute roles={ALL_STAFF}><Recipes /></ProtectedRoute>}
        />
        <Route
          path="recipes/:id"
          element={<ProtectedRoute roles={ALL_STAFF}><RecipeDetail /></ProtectedRoute>}
        />
        <Route
          path="baskets"
          element={<ProtectedRoute roles={ALL_STAFF}><FoodBaskets /></ProtectedRoute>}
        />
        <Route
          path="baskets/:id"
          element={<ProtectedRoute roles={ALL_STAFF}><BasketDetail /></ProtectedRoute>}
        />
        <Route
          path="analysis/food-groups"
          element={<ProtectedRoute roles={ALL_STAFF}><FoodGroupAnalysis /></ProtectedRoute>}
        />
        <Route
          path="analysis/diversity"
          element={<Navigate to="/analysis/food-groups" replace />}
        />
        <Route
          path="reports"
          element={<ProtectedRoute roles={ALL_STAFF}><Reports /></ProtectedRoute>}
        />

        <Route path="notifications" element={<Notifications />} />
        <Route path="evaluation" element={<EvaluationHub />} />
        <Route path="food-lists" element={<FoodLists />} />
        <Route path="food-lists/:listId" element={<FoodListDetail />} />
        <Route path="work-queue" element={<WorkQueue />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="participants" element={<Participants />} />
        <Route path="participants/:id" element={<ParticipantDetail />} />
        <Route path="recalls" element={<DietaryRecalls />} />
        <Route path="recalls/:recallId/entry" element={<FoodEntry />} />
        <Route path="recalls/:recallId" element={<RecallDetail />} />
        <Route path="food-entry" element={<FoodEntry />} />
        <Route path="food-entry/:recallId" element={<FoodEntry />} />
        <Route path="import" element={<BulkImport />} />
        <Route
          path="analysis/nutrients"
          element={<ProtectedRoute roles={ALL_STAFF}><NutrientAnalysis /></ProtectedRoute>}
        />
        <Route
          path="exports"
          element={<ProtectedRoute roles={ALL_STAFF}><Exports /></ProtectedRoute>}
        />
      </Route>

      <Route
        path="*"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="*" element={<AccessDenied pathname="unknown" />} />
      </Route>
    </Routes>
  );
}
