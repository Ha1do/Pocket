import { CalendarDays, CalendarRange, LayoutList } from "lucide-react";
import { NavLink } from "react-router";
import segmented from "../../components/ui/Segmented.module.css";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import styles from "./PlannerTabs.module.css";

/** Secondary navigation inside the Tasks section: day plan, weekly schedule, overview of the next weeks. */
export function PlannerTabs() {
  const { t } = useI18n();
  const tab = ({ isActive }: { isActive: boolean }) => cx(segmented.option, isActive && segmented.active);
  return (
    <nav className={cx(segmented.group, segmented.md, styles.tabs)} aria-label={t.planner.views}>
      <NavLink to="/tasks" className={tab} end title={t.planner.day}>
        <CalendarDays /> <span className={styles.label}>{t.planner.day}</span>
      </NavLink>
      <NavLink to="/schedule" className={tab} title={t.planner.weekly}>
        <CalendarRange /> <span className={styles.label}>{t.planner.weekly}</span>
      </NavLink>
      <NavLink to="/tasks/overview" className={tab} title={t.planner.overview}>
        <LayoutList /> <span className={styles.label}>{t.planner.overview}</span>
      </NavLink>
    </nav>
  );
}
