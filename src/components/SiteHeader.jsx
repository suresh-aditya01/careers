import naacLogo from '../assets/naac-logo.svg';
import siteLogo from '../assets/site-logo.svg';

export default function SiteHeader() {
  return (
    <header className="main_header">
      <div className="au-container-fluid main_header-inner">
        <div className="brand-group">
          <div className="site_brand">
            <a href="https://www.adityauniversity.in/"><img src={siteLogo} alt="Aditya University" /></a>
          </div>
          <div className="naac_logo">
            <img src={naacLogo} alt="NAAC A++ Accredited" />
          </div>
        </div>
      </div>
    </header>
  );
}
