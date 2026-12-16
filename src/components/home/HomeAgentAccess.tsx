import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from '../../router/Router';
import { getPortalAgentAuthClient, verifyAgentApproval } from '../../lib/portalAgentAuth';
import './HomeAgentAccess.css';

type Notice = { type: 'error' | 'success' | 'info'; text: string } | null;

/** Home-banner agent access. CRM approval always remains server-authoritative. */
export function HomeAgentAccess() {
  const navigate = useNavigate();
  const [registerOpen, setRegisterOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [revealPassword, setRevealPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [registrationNotice, setRegistrationNotice] = useState<Notice>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [approved, setApproved] = useState(false);

  useEffect(() => {
    let live = true;
    const client = getPortalAgentAuthClient();
    if (client) {
      void client.auth.getUser().then(async ({ data }) => {
        if (!live) return;
        if (data.user) {
          setSignedIn(true);
          const isApproved = await verifyAgentApproval(client);
          if (live) setApproved(isApproved);
        }
      }).catch(() => {});
    }
    const openFromHash = () => {
      if (window.location.hash === '#agent-register') setRegisterOpen(true);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => { live = false; window.removeEventListener('hashchange', openFromHash); };
  }, []);

  useEffect(() => {
    if (!registerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRegisterOpen(false);
    };
    document.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', escape);
    };
  }, [registerOpen]);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Agent authentication is not configured for this Portal environment.');
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setPassword('');
      setSignedIn(true);
      const isApproved = await verifyAgentApproval(client);
      setApproved(isApproved);
      if (isApproved) navigate('/packages');
      else setNotice({ type: 'info', text: 'Signed in. Your agency account is awaiting CRM administrator approval. Private pricing remains locked.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Could not sign in. Please try again.' });
    } finally { setBusy(false); }
  };

  const sendReset = async () => {
    setNotice(null);
    if (!email.trim()) {
      setNotice({ type: 'info', text: 'Please enter your email address first, then select Forgot Password.' });
      return;
    }
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Password reset is not configured in this Portal environment.');
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/agent/reset-password`,
      });
      if (error) throw error;
      setNotice({ type: 'success', text: 'If this email is registered, you will receive a password reset link.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Could not send reset link.' });
    } finally { setBusy(false); }
  };

  const register = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegistrationNotice(null);
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const field = (key: string) => String(data.get(key) || '').trim();
    const password = field('password');
    const confirmation = field('confirm_password');
    const fullName = field('full_name');
    if (!fullName) {
      setRegistrationNotice({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (password.length < 8) {
      setRegistrationNotice({ type: 'error', text: 'Use a password of at least 8 characters.' });
      return;
    }
    if (confirmation && password !== confirmation) {
      setRegistrationNotice({ type: 'error', text: 'Password and Confirm Password must match.' });
      return;
    }
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Agent registration is not configured for this Portal environment.');
      const keys = [
        'agency_name', 'address', 'country', 'city', 'zip_code', 'office_number',
        'website', 'gst_status', 'first_name', 'last_name', 'designation', 'phone',
      ] as const;
      const metadata: Record<string, string> = {};
      for (const key of keys) metadata[key] = field(key);
      const nameParts = fullName.split(/\s+/);
      metadata.first_name = nameParts.shift() || '';
      metadata.last_name = nameParts.join(' ');
      metadata.full_name = fullName;
      const { error } = await client.auth.signUp({
        email: field('email'),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { ...metadata, registration_source: 'enchanting-mp-b2b-portal', requested_role: 'b2b_agent' },
        },
      });
      if (error) throw error;
      formElement.reset();
      setRegistrationNotice({
        type: 'success',
        text: import.meta.env.MODE === 'staging'
          ? 'If this is a new email, your registration has been submitted for CRM administrator review. No verification email is sent during staging testing. Private pricing remains locked until approval.'
          : 'If this is a new email, check your inbox for verification. Your registration will appear in CRM for approval before private B2B pricing is enabled.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed. Please try again.';
      setRegistrationNotice({ type: 'error', text: /signups not allowed|signup[_ ]disabled/i.test(message)
        ? 'New user signups are disabled in the connected Supabase Auth project. CRM administrator must enable email registration for this environment.'
        : message });
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (client) await client.auth.signOut();
      setSignedIn(false);
      setApproved(false);
      setNotice({ type: 'success', text: 'You have signed out.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Could not sign out.' });
    } finally { setBusy(false); }
  };

  return <>
    <aside className="emp-home-auth-card" id="agent-access" aria-label="B2B agent login and registration">
      <span className="emp-home-auth-kicker">ENCHANTING MADHYA PRADESH · B2B</span>
      <h2>{signedIn ? 'Welcome, trade partner' : 'Sign in to continue'}</h2>
      <p className="emp-home-auth-subtitle">{signedIn ? 'Your agent account status' : 'Enter your agent email address to log in.'}</p>
      <div className="emp-home-auth-tabs" role="group" aria-label="Agent access options">
        <button type="button" className="emp-home-auth-tab is-active" onClick={() => { setRegisterOpen(false); setNotice(null); }} aria-pressed="true">Login</button>
        <button type="button" className="emp-home-auth-tab" onClick={() => { setRegisterOpen(true); setRegistrationNotice(null); }} aria-pressed="false">Register</button>
      </div>
      {signedIn ? <div className="emp-home-auth-session">
        <p>{approved ? 'Approved B2B agent' : 'Agency approval pending'}</p>
        <span>{approved ? 'You can continue to our trade packages.' : 'CRM administrator approval is required before viewing private prices.'}</span>
        {approved && <button type="button" className="emp-home-auth-primary" onClick={() => navigate('/packages')}>Explore Packages</button>}
        <button type="button" className="emp-home-auth-secondary" onClick={() => void signOut()} disabled={busy}>Sign out</button>
      </div> : <form className="emp-home-auth-login" onSubmit={(event) => void signIn(event)}>
        <label>Email <span>*</span><input type="email" name="email" required autoComplete="username" placeholder="Enter your email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password <span>*</span><span className="emp-home-auth-password"><input type={revealPassword ? 'text' : 'password'} name="password" required autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" onClick={() => setRevealPassword((value) => !value)} aria-label={revealPassword ? 'Hide password' : 'Show password'}>{revealPassword ? 'Hide' : 'Show'}</button></span></label>
        <button className="emp-home-auth-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Login with Email'}</button>
      </form>}
      {notice && <p role={notice.type === 'error' ? 'alert' : 'status'} className={`emp-home-auth-message emp-home-auth-message--${notice.type}`}>{notice.text}</p>}
      {!signedIn && <>
        {import.meta.env.MODE !== 'staging' && <button type="button" className="emp-home-auth-forgot" disabled={busy} onClick={() => void sendReset()}>Forgot Password?</button>}
        <p className="emp-home-auth-footer">New travel agency? <button type="button" onClick={() => setRegisterOpen(true)}>Register here</button></p>
      </>}
    </aside>

    {registerOpen && <div className="emp-home-auth-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRegisterOpen(false); }}>
      <section className="emp-home-auth-register" role="dialog" aria-modal="true" aria-labelledby="emp-home-auth-registration-title">
        <header className="emp-home-auth-register-header">
          <div><span className="emp-home-auth-kicker">EXCLUSIVE B2B PORTAL</span><h2 id="emp-home-auth-registration-title">Agent Registration</h2><p>Name, email and password are required. All agency and contact details are optional.</p></div>
          <button type="button" className="emp-home-auth-close" onClick={() => setRegisterOpen(false)} aria-label="Close registration form">×</button>
        </header>
        <form className="emp-home-auth-register-form" onSubmit={(event) => void register(event)}>
          <div className="emp-home-auth-form-columns">
            <fieldset><legend>Agent Details (Optional)</legend>
              <AgentField label="Agency Name" name="agency_name" autoComplete="organization" />
              <AgentField label="Address" name="address" autoComplete="street-address" />
              <div className="emp-home-auth-field-pair"><AgentField label="Country" name="country" autoComplete="country-name" /><AgentField label="City" name="city" autoComplete="address-level2" /></div>
              <div className="emp-home-auth-field-pair"><AgentField label="ZIP Code" name="zip_code" autoComplete="postal-code" /><AgentField label="Office No." name="office_number" type="tel" /></div>
              <AgentField label="Website" name="website" placeholder="https://youragency.com" />
              <div className="emp-home-auth-reg-field"><span>GST Status (Optional)</span><div className="emp-home-auth-gst"><label><input type="radio" name="gst_status" value="registered" /> Registered</label><label><input type="radio" name="gst_status" value="applied" /> Applied</label><label><input type="radio" name="gst_status" value="not_registered" /> Not Registered</label></div></div>
            </fieldset>
            <fieldset><legend>Main User Details</legend>
              <AgentField label="Full Name" name="full_name" autoComplete="name" required />
              <AgentField label="Email Address" name="email" type="email" autoComplete="email" required />
              <AgentField label="Designation" name="designation" autoComplete="organization-title" />
              <AgentField label="Phone Number" name="phone" type="tel" autoComplete="tel" />
              <AgentField label="Password" name="password" type="password" minLength={8} autoComplete="new-password" required />
              <AgentField label="Confirm Password" name="confirm_password" type="password" minLength={8} autoComplete="new-password" />
              <p className="emp-home-auth-terms">Your registration is a request for agency verification and CRM administrator approval.</p>
            </fieldset>
          </div>
          {registrationNotice && <p role={registrationNotice.type === 'error' ? 'alert' : 'status'} className={`emp-home-auth-message emp-home-auth-message--${registrationNotice.type}`}>{registrationNotice.text}</p>}
          <p className="emp-home-auth-approval">Registration is a request. Trade pricing is available only after CRM administrator approval.</p>
          <button type="submit" className="emp-home-auth-primary emp-home-auth-submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit Registration'}</button>
          <button type="button" className="emp-home-auth-register-back" onClick={() => setRegisterOpen(false)}>Already registered? Back to Login</button>
        </form>
      </section>
    </div>}
  </>;
}

function AgentField({ label, name, type = 'text', autoComplete, placeholder, minLength, required = false }: {
  label: string; name: string; type?: string; autoComplete?: string; placeholder?: string; minLength?: number; required?: boolean;
}) {
  return <label className="emp-home-auth-reg-field">
    <span>{label}{required && <em> *</em>}</span>
    <input type={type} name={name} required={required} autoComplete={autoComplete} placeholder={placeholder ?? `Enter ${label.toLowerCase()}`} minLength={minLength} />
  </label>;
}
