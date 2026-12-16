import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from '../router/Router';
import { media } from '../data/media';
import { getPortalAgentAuthClient, verifyAgentApproval } from '../lib/portalAgentAuth';
import './AgentAuthPage.css';

type Mode = 'login' | 'register' | 'reset-password';
type RegistrationFields = {
  agency_name: string;
  address: string;
  country: string;
  city: string;
  zip_code: string;
  office_number: string;
  website: string;
  gst_status: 'registered' | 'applied' | 'not_registered';
  first_name: string;
  last_name: string;
  email: string;
  designation: string;
  phone: string;
  password: string;
  confirm_password: string;
};

const emptyForm: RegistrationFields = {
  agency_name: '', address: '', country: '', city: '', zip_code: '', office_number: '',
  website: '', gst_status: 'not_registered', first_name: '', last_name: '',
  email: '', designation: '', phone: '', password: '', confirm_password: '',
};

function FormField({ label, name, type = 'text', required = true, value, onChange, autoComplete, placeholder }: {
  label: string;
  name: keyof RegistrationFields;
  type?: string;
  required?: boolean;
  value: string;
  onChange: (name: keyof RegistrationFields, value: string) => void;
  autoComplete?: string;
  placeholder?: string;
}) {
  return <label className="emp-agent-field">
    <span>{label}{required && <em aria-label="required"> *</em>}</span>
    <input name={name} type={type} required={required} value={value} onChange={(event) => onChange(name, event.target.value)} autoComplete={autoComplete} placeholder={placeholder || `Enter ${label.toLowerCase()}`} />
  </label>;
}

function Notice({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  return <div className={`emp-agent-notice emp-agent-notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function AgentAuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState<RegistrationFields>(emptyForm);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [approved, setApproved] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => { setError(''); setSuccess(''); }, [mode]);
  const update = (key: keyof RegistrationFields, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(''); setSuccess(''); setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Agent authentication is not configured for this Portal environment.');
      const { error: signInError } = await client.auth.signInWithPassword({ email: loginEmail.trim(), password: loginPassword });
      if (signInError) throw signInError;
      setLoginPassword('');
      const allowed = await verifyAgentApproval(client);
      setApproved(allowed);
      if (allowed) navigate('/packages');
      else setSuccess('Signed in successfully. Your agency account is awaiting B2B administrator approval. Pricing access is not enabled yet.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  };

  const register = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(''); setSuccess('');
    if (!accepted) { setError('Please accept the terms and conditions.'); return; }
    if (form.password.length < 8) { setError('Use a password of at least 8 characters.'); return; }
    if (form.password !== form.confirm_password) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Agent registration is not configured for this Portal environment.');
      const { password, confirm_password, ...agencyDetails } = form;
      const { error: signUpError } = await client.auth.signUp({
        email: form.email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/agent/login`,
          data: { ...agencyDetails, registration_source: 'enchanting-mp-b2b-portal', requested_role: 'b2b_agent' },
        },
      });
      if (signUpError) throw signUpError;
      setForm((current) => ({ ...current, password: '', confirm_password: '' }));
      setSuccess('Registration request received by authentication service. Please check your email to verify the account. Trade pricing remains locked until the CRM administrator separately approves your agency.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to register. Please try again.');
    } finally { setBusy(false); }
  };

  const sendReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setSuccess('');
    if (!loginEmail.trim()) { setError('Enter your email address above to request a reset link.'); return; }
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Password reset is not configured for this Portal environment.');
      const { error: resetError } = await client.auth.resetPasswordForEmail(loginEmail.trim(), {
        redirectTo: `${window.location.origin}/agent/reset-password`,
      });
      if (resetError) throw resetError;
      setSuccess('If the email address has an account, a password reset link will be sent.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to send reset email.'); }
    finally { setBusy(false); }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setSuccess('');
    if (newPassword.length < 8 || newPassword !== confirmNewPassword) { setError('Passwords must match and contain at least 8 characters.'); return; }
    setBusy(true);
    try {
      const client = getPortalAgentAuthClient();
      if (!client) throw new Error('Password reset is not configured.');
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (sessionError || !session) throw new Error('Reset link has expired. Request a new password reset email.');
      const { error: updateError } = await client.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setNewPassword(''); setConfirmNewPassword('');
      setSuccess('Password updated. You may now sign in.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to reset password.'); }
    finally { setBusy(false); }
  };

  return <div className="emp-agent-auth">
    {mode === 'register' ? <>
      <div className="emp-agent-register-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(10,27,20,.78), rgba(10,27,20,.28)), url('${media.tigerKanhaWalk}')` }}>
        <div className="emp-agent-register-hero-inner">
          <span>Exclusive B2B Partner Access</span>
          <h1>Agent Registration</h1>
          <p>Join our network of trusted travel trade partners.</p>
          <nav aria-label="Breadcrumb"><Link to="/">Home</Link> <span>›</span> Registration</nav>
        </div>
      </div>
      <section className="emp-agent-register-section">
        <div className="emp-agent-register-intro">
          <div><span className="emp-agent-eyebrow">ENCHANTING MADHYA PRADESH</span><h2>Become a trade partner</h2></div>
          <p>Existing partner? <Link to="/agent/login">Sign in instead</Link></p>
        </div>
        <form className="emp-agent-register-form" onSubmit={(event) => void register(event)}>
          <div className="emp-agent-form-columns">
            <fieldset className="emp-agent-form-column">
              <legend>Agency Details</legend>
              <FormField label="Agency Name" name="agency_name" value={form.agency_name} onChange={update} autoComplete="organization" />
              <FormField label="Address" name="address" value={form.address} onChange={update} autoComplete="street-address" />
              <div className="emp-agent-grid-2"><FormField label="Country" name="country" value={form.country} onChange={update} autoComplete="country-name" /><FormField label="City" name="city" value={form.city} onChange={update} autoComplete="address-level2" /></div>
              <div className="emp-agent-grid-2"><FormField label="ZIP Code" name="zip_code" value={form.zip_code} onChange={update} autoComplete="postal-code" /><FormField label="Office Number" name="office_number" type="tel" value={form.office_number} onChange={update} /></div>
              <FormField label="Website" name="website" type="text" value={form.website} onChange={update} placeholder="https://youragency.com" />
              <div className="emp-agent-field"><span>GST Status <em>*</em></span><div className="emp-agent-gst" role="radiogroup" aria-label="GST status">
                {([['registered','Registered'],['applied','Applied'],['not_registered','Not Registered']] as const).map(([value,label]) => <label key={value}><input type="radio" name="gst_status" checked={form.gst_status === value} onChange={() => update('gst_status', value)} /> {label}</label>)}
              </div></div>
            </fieldset>
            <fieldset className="emp-agent-form-column">
              <legend>Main User Details</legend>
              <div className="emp-agent-grid-2"><FormField label="First Name" name="first_name" value={form.first_name} onChange={update} autoComplete="given-name" /><FormField label="Last Name" name="last_name" value={form.last_name} onChange={update} autoComplete="family-name" /></div>
              <FormField label="Email Address" name="email" type="email" value={form.email} onChange={update} autoComplete="email" />
              <FormField label="Designation" name="designation" value={form.designation} onChange={update} autoComplete="organization-title" />
              <FormField label="Phone Number" name="phone" type="tel" value={form.phone} onChange={update} autoComplete="tel" />
              <FormField label="Password" name="password" type="password" value={form.password} onChange={update} autoComplete="new-password" />
              <FormField label="Confirm Password" name="confirm_password" type="password" value={form.confirm_password} onChange={update} autoComplete="new-password" />
              <label className="emp-agent-terms"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} required /> I agree to the terms and conditions and consent to verification of my agency details.</label>
            </fieldset>
          </div>
          {error && <Notice kind="error">{error}</Notice>}
          {success && <Notice kind="success">{success}</Notice>}
          <p className="emp-agent-approval-hint">Registration does not automatically grant confidential trade prices. Access is activated only after manual CRM approval.</p>
          <button className="emp-agent-primary emp-agent-register-submit" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit Registration'}</button>
        </form>
      </section>
    </> : <section className="emp-agent-login-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(6,30,22,.75), rgba(5,31,21,.2)), url('${media.safariRiver}')` }}>
      <div className="emp-agent-login-inner">
        <div className="emp-agent-hero-copy">
          <span className="emp-agent-eyebrow">THE LAND OF MAGIC & MYSTERIES</span>
          <h1>India's Wildlife Capital: Where Tigers Rule</h1>
          <p>Explore the wild heart of India, where tigers roam, leopards prowl, and the country's rarest wildlife thrives in its natural realm.</p>
          <Link className="emp-agent-hero-cta" to="/packages">Explore Our Journeys <span aria-hidden="true">→</span></Link>
        </div>
        <div className="emp-agent-login-card">
          <span className="emp-agent-card-eyebrow">EXCLUSIVE B2B PARTNER PORTAL</span>
          <h2>{mode === 'reset-password' ? 'Reset your password' : 'Sign in to continue'}</h2>
          <p className="emp-agent-card-description">{mode === 'reset-password' ? 'Choose a new password for your agent account.' : 'Access your agency account and exclusive travel trade services.'}</p>
          <div className="emp-agent-tabs" role="navigation" aria-label="Agent authentication">
            <Link to="/agent/login" className="emp-agent-tab active" aria-current="page">Login</Link>
            <Link to="/agent/register" className="emp-agent-tab">Register</Link>
          </div>
          {mode === 'reset-password' ? <form onSubmit={(event) => void updatePassword(event)} className="emp-agent-login-form">
            <label className="emp-agent-field"><span>New Password *</span><input type="password" minLength={8} required autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
            <label className="emp-agent-field"><span>Confirm New Password *</span><input type="password" minLength={8} required autoComplete="new-password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} /></label>
            <button className="emp-agent-primary" disabled={busy}>{busy ? 'Saving…' : 'Update Password'}</button>
          </form> : <form className="emp-agent-login-form" onSubmit={(event) => void login(event)}>
            <label className="emp-agent-field"><span>Email *</span><input type="email" required autoComplete="username" placeholder="Enter your email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} /></label>
            <label className="emp-agent-field"><span>Password *</span><span className="emp-agent-password-wrap"><input type={showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Enter your password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></span></label>
            <button className="emp-agent-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Login with Email'}</button>
          </form>}
          {error && <Notice kind="error">{error}</Notice>}
          {success && <Notice kind="success">{success}</Notice>}
          {approved && <Notice kind="success">Approved agent access confirmed.</Notice>}
          {mode !== 'reset-password' && <form className="emp-agent-reset-form" onSubmit={(event) => void sendReset(event)}>
            <button type="submit" className="emp-agent-reset-link" disabled={busy}>Forgot Password? Send reset link</button>
          </form>}
          <p className="emp-agent-login-footer">New agency? <Link to="/agent/register">Create your partner account</Link></p>
        </div>
      </div>
    </section>}
  </div>;
}
