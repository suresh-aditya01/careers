import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

const RECAPTCHA_SCRIPT_ID = 'google-recaptcha-api-script';
let recaptchaLoadPromise = null;

function ensureRecaptchaScript() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.grecaptcha?.render) {
    return Promise.resolve(window.grecaptcha);
  }
  if (recaptchaLoadPromise) return recaptchaLoadPromise;

  recaptchaLoadPromise = new Promise((resolve, reject) => {
    const onReady = () => {
      if (window.grecaptcha?.ready) {
        window.grecaptcha.ready(() => resolve(window.grecaptcha));
      } else {
        resolve(window.grecaptcha);
      }
    };

    const existing = document.getElementById(RECAPTCHA_SCRIPT_ID);
    if (existing) {
      if (window.grecaptcha?.render) {
        onReady();
      } else {
        existing.addEventListener('load', onReady, { once: true });
        existing.addEventListener('error', reject, { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.id = RECAPTCHA_SCRIPT_ID;
    script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = onReady;
    script.onerror = () => reject(new Error('Failed to load Google reCAPTCHA'));
    document.body.appendChild(script);
  });

  return recaptchaLoadPromise;
}

const GoogleRecaptcha = forwardRef(function GoogleRecaptcha(
  { sitekey, onChange, onExpired },
  ref
) {
  const hostRef = useRef(null);
  const widgetIdRef = useRef(null);
  const callbacksRef = useRef({ onChange, onExpired });
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    callbacksRef.current = { onChange, onExpired };
  }, [onChange, onExpired]);

  useImperativeHandle(ref, () => ({
    reset() {
      if (widgetIdRef.current !== null && window.grecaptcha?.reset) {
        window.grecaptcha.reset(widgetIdRef.current);
      }
      callbacksRef.current.onChange?.(null);
    },
  }));

  useEffect(() => {
    let active = true;
    ensureRecaptchaScript()
      .then((grecaptcha) => {
        if (!active || !hostRef.current || !grecaptcha?.render) return;
        if (widgetIdRef.current !== null) return;
        widgetIdRef.current = grecaptcha.render(hostRef.current, {
          sitekey,
          callback: (token) => callbacksRef.current.onChange?.(token),
          'expired-callback': () => {
            callbacksRef.current.onChange?.(null);
            callbacksRef.current.onExpired?.();
          },
          'error-callback': () => {
            callbacksRef.current.onChange?.(null);
          },
        });
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });

    return () => {
      active = false;
    };
  }, [sitekey]);

  if (loadFailed) {
    return (
      <p className="field-error" style={{ marginTop: 4 }}>
        Unable to load reCAPTCHA widget. Please check your internet connection and refresh.
      </p>
    );
  }

  return <div ref={hostRef} className="recaptcha-widget-container" />;
});

export default GoogleRecaptcha;
