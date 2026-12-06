import { lazy, Suspense, useEffect, useRef } from 'react';
import { href, matchRoute, usePath } from './router';
import { HomePage } from './pages/HomePage';
import { RoleModelsPage } from './pages/RoleModelsPage';
import { SiggeAvatar } from './game/SiggeAvatar';
import { TeacherOverview } from './teacher/TeacherOverview';
import { LessonPage } from './teacher/LessonPage';
import { DiplomaPage } from './game/DiplomaPage';
import { getGame, getLesson } from './content/loader';

// Spelet (med Blockly) laddas först när det behövs – lärarsidorna blir snabba.
const GamePage = lazy(() => import('./game/GamePage').then((m) => ({ default: m.GamePage })));
const AngleLabPage = lazy(() => import('./game/AngleLabPage').then((m) => ({ default: m.AngleLabPage })));
const DailyPage = lazy(() => import('./teacher/DailyPage').then((m) => ({ default: m.DailyPage })));
const BoardPage = lazy(() => import('./teacher/BoardPage').then((m) => ({ default: m.BoardPage })));
const MyBadgesPage = lazy(() => import('./game/MyBadgesPage').then((m) => ({ default: m.MyBadgesPage })));
const FreeDrawPage = lazy(() => import('./game/FreeDrawPage').then((m) => ({ default: m.FreeDrawPage })));

export function App() {
  const path = usePath();
  const route = matchRoute(path);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  // En förebild öppnas som ruta ovanpå listan – det räknas inte som sidbyte.
  const pageKey = path.startsWith('/forebilder') ? '/forebilder' : path;

  // Vid sidbyte: flytta fokus till sidans rubrik så att skärmläsare och tangentbord hänger med.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.querySelector<HTMLElement>('h1')?.focus();
  }, [pageKey]);

  let page: React.ReactNode;
  switch (route.name) {
    case 'home':
      page = <HomePage />;
      break;
    case 'game': {
      const game = getGame(route.gameId);
      page = game ? <GamePage key={game.id} game={game} levelNumber={route.level} /> : <NotFound />;
      break;
    }
    case 'free': {
      const game = getGame(route.gameId);
      page = game?.freeDraw ? <FreeDrawPage key={game.id} game={game} /> : <NotFound />;
      break;
    }
    case 'angleLab': {
      const game = getGame(route.gameId);
      page = game?.angleLab ? <AngleLabPage key={game.id} game={game} /> : <NotFound />;
      break;
    }
    case 'diploma': {
      const game = getGame(route.gameId);
      page = game ? <DiplomaPage game={game} /> : <NotFound />;
      break;
    }
    case 'badges': {
      const game = getGame(route.gameId);
      page = game ? <MyBadgesPage game={game} /> : <NotFound />;
      break;
    }
    case 'board': {
      const lesson = getLesson(route.lessonId);
      page = lesson?.board ? <BoardPage lesson={lesson} /> : <NotFound />;
      break;
    }
    case 'daily':
      page = <DailyPage />;
      break;
    case 'roleModels':
      page = <RoleModelsPage personId={route.personId} />;
      break;
    case 'teacher':
      page = <TeacherOverview />;
      break;
    case 'lesson': {
      const lesson = getLesson(route.lessonId);
      page = lesson ? <LessonPage lesson={lesson} /> : <NotFound />;
      break;
    }
    default:
      page = <NotFound />;
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>
        Hoppa till innehållet
      </a>
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense
          fallback={
            <div className="loading" role="status">
              <SiggeAvatar size={96} mood="happy" />
              <p>Sigge gör sig redo …</p>
            </div>
          }
        >{page}</Suspense>
      </main>
    </>
  );
}

function NotFound() {
  useEffect(() => {
    document.title = 'Sidan finns inte – Sigge';
  }, []);
  return (
    <div className="page narrow">
      <h1 tabIndex={-1}>Sidan finns inte</h1>
      <p>
        <a className="button" href={href('/')}>Till startsidan</a>
      </p>
    </div>
  );
}
