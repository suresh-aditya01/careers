import { useEffect, useState } from 'react';
import {
  fetchPublicCards,
  formatDisplayDate,
  getCachedPublicCards,
  prefetchPublicCardBySlug,
  prefetchPublicCardForm,
} from './api/careersApi';
import ApplicationForm from './components/ApplicationForm';
import CareerDetail from './components/CareerDetail';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';

function parseRouteFromLocation() {
  const cleanPath = decodeURIComponent(window.location.pathname || '').replace(/^\/+|\/+$/g, '');
  if (cleanPath.startsWith('detail/')) {
    const target = cleanPath.slice('detail/'.length).trim();
    if (target) return { mode: 'detail', target };
  }
  if (cleanPath.startsWith('apply/')) {
    const target = cleanPath.slice('apply/'.length).trim();
    if (target) return { mode: 'apply', target };
  }

  // Backward compatibility if an old #detail/... or #apply/... link is opened
  const rawHash = decodeURIComponent(window.location.hash.replace(/^#/, '').trim());
  if (rawHash.startsWith('detail/')) {
    const target = rawHash.slice('detail/'.length).trim();
    if (target) return { mode: 'detail', target };
  }
  if (rawHash.startsWith('apply/')) {
    const target = rawHash.slice('apply/'.length).trim();
    if (target) return { mode: 'apply', target };
  }

  return { mode: 'list', target: '' };
}

function updateBrowserPath(nextPath) {
  const targetUrl = `${nextPath || '/'}${window.location.search || ''}`;
  const currentUrl = `${window.location.pathname}${window.location.search || ''}${window.location.hash || ''}`;
  if (currentUrl !== targetUrl) {
    window.history.pushState(null, '', targetUrl);
  }
}

export default function App() {
  const [route, setRoute] = useState(parseRouteFromLocation);
  const [cards, setCards] = useState(() => getCachedPublicCards() || []);
  const [loadingCards, setLoadingCards] = useState(() => !getCachedPublicCards());
  const [cardsError, setCardsError] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublicCards()
      .then((list) => {
        if (!active) return;
        setCards(list);
        setCardsError('');
        list
          .filter((item) => item?.slug && !item.isExpired && !item.isApplicationClosed)
          .slice(0, 6)
          .forEach((item) => {
            prefetchPublicCardForm(item.slug);
          });
      })
      .catch((err) => {
        if (!active) return;
        setCardsError(err.message || 'Unable to load current openings. Please try again later.');
      })
      .finally(() => {
        if (active) setLoadingCards(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onRouteChange = () => {
      setRoute(parseRouteFromLocation());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const handleRetryCards = async () => {
    setLoadingCards(true);
    setCardsError('');
    try {
      const list = await fetchPublicCards({ force: true });
      setCards(list);
      list
        .filter((item) => item?.slug && !item.isExpired && !item.isApplicationClosed)
        .slice(0, 6)
        .forEach((item) => {
          prefetchPublicCardForm(item.slug);
        });
    } catch (err) {
      setCardsError(err.message || 'Unable to load current openings. Please try again later.');
    } finally {
      setLoadingCards(false);
    }
  };

  const findCardByTarget = (target) => {
    if (!target) return null;
    const normalized = String(target).toLowerCase();
    return (
      cards.find((c) => String(c.slug || '').toLowerCase() === normalized) ||
      cards.find((c) => String(c.rectype || '') === String(target)) ||
      null
    );
  };

  const navigate = (nextPath) => {
    updateBrowserPath(nextPath);
    setRoute(parseRouteFromLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoList = () => {
    navigate('/');
  };

  const handleOpenDetail = (card) => {
    navigate(`/detail/${encodeURIComponent(card.slug)}`);
  };

  const handleOpenApply = (card) => {
    if (card?.isExpired || card?.isApplicationClosed) return;
    navigate(`/apply/${encodeURIComponent(card.slug)}`);
  };

  const activeCard = route.target ? findCardByTarget(route.target) : null;
  const activeSlug = activeCard?.slug || route.target;

  return (
    <>
      <SiteHeader />

      <main className="site_main">
        {/* Page Title Banner */}
        <section className="innercommon_title">
          <div className="au-container">
            <div className="inner_title">
              <h1 className="title42">Careers</h1>
            </div>
          </div>
        </section>

        {route.mode === 'detail' && activeSlug ? (
          <CareerDetail
            key={activeSlug}
            slug={activeSlug}
            initialCareer={activeCard}
            onBack={handleGoList}
            onApply={handleOpenApply}
          />
        ) : route.mode === 'apply' && activeSlug ? (
          <ApplicationForm
            key={activeSlug}
            slug={activeSlug}
            initialCard={activeCard}
            onBack={handleGoList}
          />
        ) : (
          <section className="current_opening">
            <div className="au-container">
              <div className="opening_main">
                <h3>Current Openings</h3>

                {loadingCards && cards.length === 0 ? (
                  <div className="openings_list" aria-hidden="true">
                    {[0, 1].map((idx) => (
                      <div key={idx} className="opening_item opening_item_skeleton">
                        <div className="opening_item1" style={{ width: '100%' }}>
                          <div className="portal-skeleton-line portal-skeleton-title" />
                          <div className="portal-skeleton-line portal-skeleton-meta" />
                        </div>
                        <div className="opening_item2">
                          <div className="portal-skeleton-btn" />
                          <div className="portal-skeleton-btn" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : cardsError && cards.length === 0 ? (
                  <div className="portal-alert-error portal-error-with-retry">
                    <span>{cardsError}</span>
                    <button type="button" className="apply_btn view-job" onClick={handleRetryCards}>
                      Retry
                    </button>
                  </div>
                ) : cards.length === 0 ? (
                  <div className="portal-status-box">
                    No current openings at this time. Please check back soon.
                  </div>
                ) : (
                  <div className="openings_list">
                    {cards.map((job) => {
                      const postedDisplay = formatDisplayDate(job.postedDate || job.createdAt);
                      const lastDateDisplay = formatDisplayDate(job.lastDate);
                      const isClosed = Boolean(job.isExpired || job.isApplicationClosed);

                      return (
                        <div key={job._id || job.slug} className="opening_item">
                          <div className="opening_item1">
                            <h5>{job.title}</h5>
                            <div className="job_date">
                              {postedDisplay && (
                                <p>
                                  <strong>Date : </strong>
                                  {postedDisplay}
                                </p>
                              )}
                              {lastDateDisplay && (
                                <p>
                                  <strong>Last Date : </strong>
                                  {lastDateDisplay}
                                </p>
                              )}
                              {isClosed && (
                                <p className="job_closed_text">
                                  <strong>Status : </strong>Closed
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="opening_item2">
                            <button
                              type="button"
                              className="apply_btn view-job"
                              onMouseEnter={() => {
                                prefetchPublicCardBySlug(job.slug);
                                if (!isClosed) prefetchPublicCardForm(job.slug);
                              }}
                              onFocus={() => {
                                prefetchPublicCardBySlug(job.slug);
                                if (!isClosed) prefetchPublicCardForm(job.slug);
                              }}
                              onClick={() => handleOpenDetail(job)}
                            >
                              View Details
                            </button>

                            <button
                              type="button"
                              className="apply_btn"
                              disabled={isClosed}
                              title={
                                isClosed
                                  ? `Applications closed on ${lastDateDisplay || 'closing date'}`
                                  : `Apply for ${job.title}`
                              }
                              onMouseEnter={() => {
                                if (!isClosed) prefetchPublicCardForm(job.slug);
                              }}
                              onFocus={() => {
                                if (!isClosed) prefetchPublicCardForm(job.slug);
                              }}
                              onClick={() => handleOpenApply(job)}
                            >
                              {isClosed ? 'Closed' : 'Apply Now'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </>
  );
}
