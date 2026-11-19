import { GraduationCap, ListChecks, Moon, Refrigerator, Sun } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { LOCALES, useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { useTheme } from "../../lib/theme";
import { IconButton } from "../ui/Button";
import { Segmented } from "../ui/Segmented";
import styles from "./Navbar.module.css";

export function Navbar() {
  const { pathname } = useLocation();
  const { theme, toggle } = useTheme();
  const { t, locale, setLocale } = useI18n();

  const sections = [
    { to: "/tasks", label: t.nav.tasks, icon: ListChecks, matches: ["/tasks", "/schedule"] },
    { to: "/study", label: t.nav.study, icon: GraduationCap, matches: ["/study"] },
    { to: "/inventory", label: t.nav.inventory, icon: Refrigerator, matches: ["/inventory"] },
  ];

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <NavLink to="/tasks" className={styles.brand}>
          <span className={styles.logo} aria-hidden>
            <svg viewBox="0 0 32 32">
              <path d="M9 10h14v7a7 7 0 0 1-14 0z" />
            </svg>
          </span>
          Pocket
        </NavLink>

        <nav className={styles.switcher} aria-label={t.nav.sections}>
          {sections.map(({ to, label, icon: Icon, matches }) => {
            const active = matches.some((m) => pathname.startsWith(m));
            return (
              <NavLink key={to} to={to} className={cx(styles.tab, active && styles.active)}>
                <Icon />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className={styles.right}>
          <Segmented size="sm" ariaLabel={t.nav.language} value={locale} onChange={setLocale} options={LOCALES} />
          <IconButton label={theme === "dark" ? t.nav.lightTheme : t.nav.darkTheme} onClick={toggle}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </IconButton>
        </div>
      </div>
    </header>
  );
}
