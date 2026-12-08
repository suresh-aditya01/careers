import naacLogo from '../assets/naac-logo.svg';
import siteLogo from '../assets/site-logo.svg';

export default function SiteHeader() {
  return (
    <header className="main_header">
      <div className="au-container-fluid main_header-inner">
        <div className="brand-group">
          <div className="site_brand">
            <img src={siteLogo} alt="Aditya University" />
          </div>
          <div className="naac_logo">
            <img src={naacLogo} alt="NAAC A++ Accredited" />
          </div>
        </div>
      </div>
    </header>
  );
}
