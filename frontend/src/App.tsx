import { Navigate, Route, Routes } from "react-router";
import { Navbar } from "./components/layout/Navbar";
import { InventoryPage } from "./features/inventory/InventoryPage";
import { SchedulePage } from "./features/schedule/SchedulePage";
import { StudyPage } from "./features/study/StudyPage";
import { SubjectPage } from "./features/study/SubjectPage";
import { OverviewPage } from "./features/tasks/OverviewPage";
import { TasksPage } from "./features/tasks/TasksPage";

export function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/tasks" replace />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/tasks/overview" element={<OverviewPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/study" element={<StudyPage />} />
        <Route path="/study/:id" element={<SubjectPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="*" element={<Navigate to="/tasks" replace />} />
      </Routes>
    </>
  );
}
