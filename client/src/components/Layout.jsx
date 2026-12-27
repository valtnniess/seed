import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AGE_GROUPS } from '../constants.js';
import { useAgeGroup } from '../hooks/useAgeGroup.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';
import { SeedLogo } from './Illustrations.jsx';
import { AgeDialog } from './AgeSelector.jsx';

const navClass = ({ isActive }) =>
  `rounded-full px-4 py-2 font-semibold transition hover:bg-midnight/10 ${isActive ? 'bg-midnight/10 text-berry' : 'text-midnight'}`;

function Header() {
  const [open, setOpen] = useState(false);
  const { ageGroup, openAgeDialog } = useAgeGroup();
  const group = AGE_GROUPS.find((g) => g.id === ageGroup);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 border-b border-midnight/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2" aria-label="SEED, ir al inicio" onClick={close}>
          <SeedLogo />
          <span className="font-display text-2xl font-bold tracking-wide text-midnight">SEED</span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navClass}>
            Inicio
          </NavLink>
          <NavLink to="/aprender" className={navClass}>
            Aprender
          </NavLink>
          <NavLink to="/privacidad" className={navClass}>
            Privacidad
          </NavLink>
        </nav>
        <div className="flex items-center gap-2">
          {group && (
            <button
              type="button"
              onClick={openAgeDialog}
              className="btn btn-ghost !min-h-10 !px-4 text-sm"
              aria-label={`Grupo de edad: ${group.name}. Cambiar`}
            >
              {group.name}
              <span className="hidden font-normal sm:inline"> · {group.range}</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost !min-h-10 !px-4 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Cerrar' : 'Menú'}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Principal (móvil)" className="flex flex-col gap-1 border-t border-midnight/10 px-4 py-3 md:hidden">
          <NavLink to="/" end className={navClass} onClick={close}>
            Inicio
          </NavLink>
          <NavLink to="/aprender" className={navClass} onClick={close}>
            Aprender
          </NavLink>
          <NavLink to="/privacidad" className={navClass} onClick={close}>
            Privacidad
          </NavLink>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { data } = useAsync((signal) => api.site(signal), []);
  const c = data?.contact ?? {};
  const pending = <span className="italic text-cream/60">pendiente de configurar</span>;
  return (
    <footer className="on-dark mt-20 bg-midnight text-cream">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <SeedLogo className="h-9 w-9" />
            <span className="font-display text-2xl font-bold">SEED</span>
          </div>
          <p className="mt-3 text-cream/80">Cada conocimiento es una semilla. Cada semilla puede cambiar algo.</p>
          <p className="mt-2 text-sm text-cream/70">Aprendizaje breve, accesible e interactivo, pensado desde Puriscal, Costa Rica.</p>
        </div>
        <div>
          <h2 className="font-sans text-sm font-bold uppercase tracking-widest text-lime">Contacto</h2>
          <ul className="mt-3 space-y-1 text-cream/90">
            <li>Correo: {c.email ?? pending}</li>
            <li>Teléfono: {c.phone ?? pending}</li>
            <li>Redes: {c.social ?? pending}</li>
          </ul>
        </div>
        <div>
          <h2 className="font-sans text-sm font-bold uppercase tracking-widest text-lime">Créditos</h2>
          <p className="mt-3 text-cream/90">Creado con amor por Valentina Bustamante Salazar. Un proyecto que busca acercar el conocimiento a todas las personas.</p>
          <p className="mt-2 text-sm text-cream/70">
            Sin publicidad, sin rastreo y sin cuentas.{' '}
            <Link to="/privacidad" className="underline underline-offset-4">
              Cómo cuidamos tu privacidad
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" key={pathname} tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
      <AgeDialog />
    </>
  );
}
