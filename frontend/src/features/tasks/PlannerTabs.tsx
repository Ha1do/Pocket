import { CalendarDays, CalendarRange } from "lucide-react";
import { NavLink } from "react-router";
import segmented from "../../components/ui/Segmented.module.css";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";

/** Secondary navigation inside the Tasks section: day plan vs. weekly schedule. */
export function PlannerTabs() {
  const { t } = useI18n();
  const tab = ({ isActive }: { isActive: boolean }) => cx(segmented.option, isActive && segmented.active);
  return (
    <nav className={cx(segmented.group, segmented.md)} aria-label={t.planner.views}>
      <NavLink to="/tasks" className={tab} end>
        <CalendarDays /> {t.planner.day}
      </NavLink>
      <NavLink to="/schedule" className={tab}>
        <CalendarRange /> {t.planner.weekly}
      </NavLink>
    </nav>
  );
}
