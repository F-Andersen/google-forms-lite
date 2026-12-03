import { Link, NavLink, Outlet } from 'react-router';
import { cx } from '../shared/lib/cx';
import { paths } from './paths';
import styles from './AppLayout.module.css';

const navClassName = ({ isActive }: { isActive: boolean }) =>
  cx(styles.navLink, isActive && styles.navLinkActive);

export const AppLayout = () => (
  <div className={styles.shell}>
    <a className={styles.skipLink} href="#main">
      Skip to content
    </a>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link to={paths.home} className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true" />
          Forms Lite
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <NavLink to={paths.home} end className={navClassName}>
            Forms
          </NavLink>
          <NavLink to={paths.newForm} className={navClassName}>
            New form
          </NavLink>
        </nav>
      </div>
    </header>
    <main id="main" className={styles.main} tabIndex={-1}>
      <Outlet />
    </main>
    <footer className={styles.footer}>
      <span>Forms Lite</span>
      <span>In-memory store · data resets on server restart</span>
    </footer>
  </div>
);
