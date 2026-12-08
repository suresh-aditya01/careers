import { useEffect, useState } from 'react';
import ApplicationForm from './components/ApplicationForm';
import CareerDetail from './components/CareerDetail';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';
import { CAREER_CARDS, ROLE_CONFIGS } from './data/careersData';
import './styles/careers.css';

function parseRouteFromHash() {
  const raw = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  if (!raw) return { mode: 'list', target: '' };

  if (raw.startsWith('detail/')) {
    const slug = raw.slice('detail/'.length);
    const match = CAREER_CARDS.find((c) => c.slug === slug || c.id === slug);
    if (match) return { mode: 'detail', target: match.id };
  }

  if (raw.startsWith('apply/')) {
    const id = raw.slice('apply/'.length);
    if (Object.prototype.hasOwnProperty.call(ROLE_CONFIGS, id)) {
      return { mode: 'apply', target: id };
    }
  }

  if (Object.prototype.hasOwnProperty.call(ROLE_CONFIGS, raw)) {
    return { mode: 'apply', target: raw };
  }

  return { mode: 'list', target: '' };
}

function updateUrlHash(nextHash) {
  const nextUrl = nextHash
    ? `#${nextHash}`
    : `${window.location.pathname}${window.location.search}`;
  window.history.pushState(null, '', nextUrl);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return parseRouteFromHash();
}

export default function App() {
  const [route, setRoute] = useState(parseRouteFromHash);

  useEffect(() => {
    const syncRoute = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const navigate = (nextHash) => {
    setRoute(updateUrlHash(nextHash));
  };

  const openDetail = (career) => navigate(`detail/${encodeURIComponent(career.slug)}`);
  const openApply = (id) => navigate(`apply/${encodeURIComponent(id)}`);
  const goHome = () => navigate('');

  const selectedCareer = CAREER_CARDS.find((c) => c.id === route.target);

  return (
    <>
      <SiteHeader />

      <main className="site_main">
        <section className="innercommon_title">
          <div className="au-container">
            <div className="inner_title">
              <h1 className="title42">Careers</h1>
            </div>
          </div>
        </section>

        {route.mode === 'detail' && selectedCareer ? (
          <CareerDetail career={selectedCareer} onBack={goHome} onApply={openApply} />
        ) : route.mode === 'apply' && route.target ? (
          <ApplicationForm key={route.target} rectype={route.target} onBack={goHome} />
        ) : (
          <section className="current_opening">
            <div className="au-container">
              <div className="opening_main">
                <h3>Current Openings</h3>

                {CAREER_CARDS.map((job) => (
                  <article key={job.id} className="opening_item">
                    <div className="opening_item1">
                      <h5>{job.title}</h5>
                      <div className="job_date">
                        <p>
                          <strong>Date : </strong>
                          {job.postedDate}
                        </p>
                        <p className="job_openings">
                          <strong>Openings : </strong>
                          {job.openings}
                        </p>
                      </div>
                    </div>

                    <div className="opening_item2">
                      <button
                        type="button"
                        className="apply_btn view-job"
                        onClick={() => openDetail(job)}
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        className="apply_btn"
                        onClick={() => openApply(job.id)}
                      >
                        Apply Now
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </>
  );
}
