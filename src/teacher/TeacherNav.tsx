import { lessons } from '../content/loader';
import { href, usePath } from '../router';
import { SiteHeader } from '../pages/SiteChrome';

export function TeacherHeader() {
  const path = usePath();
  const lesson = lessons[0] ? `/larare/${lessons[0].id}` : '/larare';
  return (
    <SiteHeader
      className="no-print"
      label="Lärarmeny"
      settings={false}
      links={[
        { href: href('/dagens'), label: 'Dagens Sigge', current: path === '/dagens' },
        { href: href(lesson), label: 'Lektionen', current: path === lesson },
        { href: href('/larare'), label: 'Lgr-översikt', current: path === '/larare' },
        { href: href('/'), label: 'Elevsidan' },
      ]}
    />
  );
}
