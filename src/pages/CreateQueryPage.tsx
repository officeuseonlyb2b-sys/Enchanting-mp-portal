// EMP V28 - Portal Agent Query -> protected CRM submission.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useSearchParams } from '../router/Router';
import { getSupabaseBrowserUrl, getSupabaseClient, getSupabaseClientBoundary } from '../lib/supabaseClient';
import { destinations } from '../data/destinations';
import { listPublishedPackages } from '../features/package-detail/packageService';

type QueryForm = {
  marketRegion: string; queryType: string; queryFor: string; queryBaseCity: string;
  sourceType: string; contactPerson: string; contactNumber: string; emailId: string;
  conversationMedium: string; tourStartDate: string; tourEndDate: string;
  costingBasis: string; tourStartCity: string; tourEndCity: string;
  paxMode: 'exact' | 'range'; adults: string; children: string; singleSharing: string;
  childAges: string[]; minPax: string; maxPax: string;
  hotelFrom: string; hotelTo: string; bottomLineRate: string; topLineRate: string;
  destination: string; programmeSlug: string; notes: string;
};
type Profile = { approved: boolean; name: string; agency: string; email: string; phone: string; city: string };
type PackageOption = { slug: string; title: string; code: string };
const MARKETS = ['Domestic - North','Domestic - South','Domestic - West','Domestic - East','Inbound - French','Inbound - Spanish','Inbound - German','Inbound - USA','Inbound - UK','Inbound - Middle East','Inbound - Far East','Inbound - Asia Pacific','Inbound - Russia'];
const TYPES = ['Regular Tour Package - FIT','Regular Tour Package - GIT',"Women's Exclusive",'Senior Citizen Exclusive','School Group','College Group','Business Travel','MICE','SIC - Departure','Fixed Group Departure','Group Join-In','Kitchen Group','Customized'];
const QUERY_FOR = ['Package','Land Part','Land Part + Meals','Accommodation Part'];
const SOURCES = ['Partner','Direct','Agent'];
const CONVERSATIONS = ['Email','WhatsApp'];
const BASIS = ['FIT','GIT','Fixed Group Departure','Group Join-In','SIC Departure','Customised / Component'];
const HOTELS = ['Budget','Excellent Budget','3 Star','3 Star Deluxe','4 Star','4 Star Superior','5 Star','5 Star Deluxe','Luxury / Experiential','Homestays'];
const newForm = (): QueryForm => ({
  marketRegion:'',queryType:'Regular Tour Package - FIT',queryFor:'Package',queryBaseCity:'',sourceType:'Agent',contactPerson:'',
  contactNumber:'',emailId:'',conversationMedium:'Email',tourStartDate:'',tourEndDate:'',
  costingBasis:'FIT',tourStartCity:'',tourEndCity:'',paxMode:'exact',adults:'2',children:'0',
  singleSharing:'0',childAges:[],minPax:'',maxPax:'',hotelFrom:'',hotelTo:'',
  bottomLineRate:'',topLineRate:'',destination:'',programmeSlug:'',notes:''
});
const fieldStyle = 'mt-1.5 h-11 w-full rounded-md border border-line bg-cream px-3 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-forest';
const asMessage = (value: unknown) => value instanceof Error ? value.message : typeof value === 'string' ? value : 'Unexpected CRM connection error';
// EMP V30 - flexible agent Query and accurate protected backend status.
// EMP V29 - reuse the already-authenticated Portal agent session.
// The catalogue client deliberately does not persist Auth; Portal login may use
// its own Supabase client and a different valid storage key. Find only Supabase
// session-shaped records on THIS origin, then let Supabase Auth verify/refresh
// the session before the server authorizes the approved Agent identity.
// Never use a displayed agent name, a browser flag or an Agent Master row as
// authorization, and never print/return the credential in an error message.
let persistentAuthClient: SupabaseClient | undefined;
type StoredAgentSession = { access_token: string; refresh_token: string; expires_at?: number };
function locallyStoredAgentSessions(): StoredAgentSession[] {
  if (typeof window === 'undefined') return [];
  const found: StoredAgentSession[] = [];
  const seen = new Set<string>();
  const pattern = /^(sb-[a-z0-9_-]+-auth-token|supabase\.auth\.token|[a-z0-9_.:-]*(?:portal|agent)[a-z0-9_.:-]*(?:auth|session)[a-z0-9_.:-]*)$/i;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      for (let i = 0; i < Math.min(storage.length, 250); i++) {
        const key = storage.key(i);
        if (!key || !pattern.test(key)) continue;
        const raw = storage.getItem(key);
        if (!raw || raw.length > 16000) continue;
        let root: unknown;
        try { root = JSON.parse(raw); } catch { continue; }
        if (!root || typeof root !== 'object' || Array.isArray(root)) continue;
        const data = root as Record<string, unknown>;
        const nested = data.currentSession || data.session || data.data || data;
        if (!nested || typeof nested !== 'object' || Array.isArray(nested)) continue;
        const session = nested as Record<string, unknown>;
        const access = session.access_token;
        const refresh = session.refresh_token;
        if (typeof access !== 'string' || !access.startsWith('eyJ') ||
            typeof refresh !== 'string' || refresh.length < 8 || seen.has(access)) continue;
        seen.add(access);
        found.push({access_token: access, refresh_token: refresh,
          expires_at: typeof session.expires_at === 'number' ? session.expires_at : undefined});
      }
    } catch { /* blocked storage must not crash the Portal */ }
  }
  return found.sort((a,b)=>(b.expires_at||0)-(a.expires_at||0)).slice(0,12);
}
async function agentSession() {
  const publicClient = getSupabaseClient();
  if (!publicClient) throw new Error('CRM Portal connection is not configured.');
  const current = await publicClient.auth.getSession();
  if (current.data.session?.access_token) return { client: publicClient, session: current.data.session };
  const boundary = getSupabaseClientBoundary();
  const authUrl = getSupabaseBrowserUrl();
  if (!boundary || !authUrl) throw new Error('CRM Portal login connection is not configured.');
  if (!persistentAuthClient) persistentAuthClient = createClient(authUrl, boundary.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  const existing = await persistentAuthClient.auth.getSession();
  if (existing.data.session?.access_token) return { client: publicClient, session: existing.data.session };
  for (const candidate of locallyStoredAgentSessions()) {
    try {
      // setSession verifies/refeshes via Supabase Auth; a stale, cross-project
      // or fabricated session cannot make the protected CRM Edge approve a user.
      const restored = await persistentAuthClient.auth.setSession({
        access_token: candidate.access_token, refresh_token: candidate.refresh_token,
      });
      if (!restored.error && restored.data.session?.access_token)
        return { client: publicClient, session: restored.data.session };
    } catch { /* try the next same-origin agent session */ }
  }
  throw new Error('Your Portal account is visible, but its secure login session is not available to this Query form. Open Agent Login in this same tab and sign in once to reconnect.');
}
async function invokeQuery(action: 'profile' | 'submit', form?: QueryForm, submissionId?: string) {
  const { client, session } = await agentSession();
  const { data, error } = await client.functions.invoke('portal-submit-query', {
    body: action === 'profile' ? {action} : {action,form,submissionId},
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (error) {
    // A Supabase Functions HTTP error includes a parsed JSON body in context.
    let reason = error.message;
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try { const body = await context.json() as { error?: string }; reason = body.error || reason; } catch { /* retain network reason */ }
    }
    const status = typeof context?.status === 'number' ? context.status : 0;
    // An unregistered Edge Function is an infrastructure error, NOT a failed
    // Portal login. Never ask a signed-in agent to reauthenticate for a 404.
    if (status === 404 || /^(?:Not found|Function not found)$/i.test(reason.trim())) {
      throw new Error('CRM Query service unavailable (HTTP 404). Your Portal login need not be repeated. The staging Query endpoint must be registered before submissions can be received.');
    }
    throw new Error(reason || 'CRM submission failed');
  }
  return data as Record<string, unknown> | null;
}
function Field({label, required, children}: {label: string; required?: boolean; children: ReactNode}) {
  return <label className="block text-[12px] font-semibold text-ink-muted">
    {label} {required && <span className="text-red-600">*</span>}{children}
  </label>;
}
function Dropdown({label,value,options,onChange,required}: {
  label:string; value:string; options:readonly string[]; onChange:(value:string)=>void; required?:boolean;
}) {
  return <Field label={label} required={required}><select className={fieldStyle} required={required} value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">Select</option>{options.map(option=><option key={option} value={option}>{option}</option>)}
  </select></Field>;
}
function TextEntry({label,value,onChange,required,type='text',placeholder=''}: {
  label:string;value:string;onChange:(v:string)=>void;required?:boolean;type?:string;placeholder?:string;
}) {
  return <Field label={label} required={required}><input className={fieldStyle} type={type} required={required}
    placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} /></Field>;
}
function Section({title,children}: {title:string;children:ReactNode}) {
  return <section className="space-y-4"><h2 className="border-b border-line pb-2 text-[13px] font-bold uppercase tracking-wide text-forest">{title}</h2>
    <div className="grid gap-4 md:grid-cols-3">{children}</div></section>;
}

export function CreateQueryPage() {
  const params = useSearchParams();
  const [form,setForm] = useState<QueryForm>(newForm);
  const [profile,setProfile] = useState<Profile>();
  const [packages,setPackages] = useState<PackageOption[]>([]);
  const [checking,setChecking] = useState(true);
  const [submitting,setSubmitting] = useState(false);
  const [error,setError] = useState('');
  const [receipt,setReceipt] = useState('');
  const submissionId = useRef<string>('');
  const set = <K extends keyof QueryForm>(key:K,value:QueryForm[K]) => setForm(current=>({...current,[key]:value}));
  const [retryCount,setRetryCount] = useState(0);
  useEffect(() => {
    const packageSlug = params.get('package') || '';
    const destinationSlug = params.get('destination') || '';
    setForm(current=>({...current,programmeSlug:packageSlug,destination:destinationSlug}));
    let active=true;
    setChecking(true);
    setError('');
    void (async()=>{
      try {
        const result=await invokeQuery('profile');
        if(!active) return;
        if(!result?.approved) throw new Error('An approved Portal Agent login is required.');
        const p:Profile={approved:true,name:String(result.name||''),agency:String(result.agency||''),
          email:String(result.email||''),phone:String(result.phone||''),city:String(result.city||'')};
        setProfile(p);
        setForm(current=>({...current,contactPerson:current.contactPerson||p.name,
          contactNumber:current.contactNumber||p.phone,emailId:current.emailId||p.email,
          queryBaseCity:current.queryBaseCity||p.city}));
        try {
          const published = await listPublishedPackages({limit:100});
          if(active) setPackages(published.map(pkg=>({slug:pkg.slug,title:pkg.title,code:pkg.code})));
        } catch (packageError) {
          // Query submission remains available even if an optional programme list
          // cannot be refreshed; the protected server validates the submission.
          console.warn('[CreateQueryPage] published programme list unavailable', packageError);
        }
      } catch(e) {if(active){setProfile(undefined);setError(asMessage(e));}}
      finally {if(active)setChecking(false);}
    })();
    return()=>{active=false;};
  }, [retryCount]);
  useEffect(()=>{
    const retry=()=>setRetryCount(value=>value+1);
    window.addEventListener('focus',retry);
    window.addEventListener('pageshow',retry);
    window.addEventListener('storage',retry);
    return()=>{window.removeEventListener('focus',retry);window.removeEventListener('pageshow',retry);
      window.removeEventListener('storage',retry);};
  },[]);

  const submit = async (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !profile?.approved) return;
    setError('');
    // Travel dates can be confirmed later in CRM; validate only when supplied.
    if (form.tourStartDate && form.tourEndDate && form.tourEndDate < form.tourStartDate) {
      setError('Tour end date cannot be earlier than the start date.');return;
    }
    if (form.paxMode === 'range' && (+form.minPax < 1 || +form.maxPax < +form.minPax)) {
      setError('Enter a valid minimum and maximum traveller count.');return;
    }
    if (form.paxMode === 'exact' && (+form.adults + +form.children + +form.singleSharing < 1 ||
        form.childAges.length !== +form.children || form.childAges.some(a=>a===''))) {
      setError('Enter all travellers and the age of every child.');return;
    }
    if (!form.destination && !form.programmeSlug && !form.notes.trim() && !form.tourStartCity.trim()) {
      setError('Add a destination, a programme, tour starting city or a short requirement note so the CRM team knows what you need.');return;
    }
    if(!submissionId.current) submissionId.current=crypto.randomUUID();
    setSubmitting(true);
    try {
      const response=await invokeQuery('submit',form,submissionId.current);
      if(!response?.saved || typeof response.queryId!=='string' || !response.queryId.trim())
        throw new Error('The CRM did not confirm that this Query was saved.');
      setReceipt(response.queryId);
      submissionId.current='';
    } catch(e) {setError(asMessage(e));}
    finally {setSubmitting(false);}
  };

  if(receipt) return <main className="mx-auto max-w-xl px-5 py-24 text-center">
    <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-forest text-ivory text-2xl">✓</div>
    <h1 className="mt-5 font-display text-4xl text-ink">Query submitted to CRM</h1>
    <p className="mt-4 text-ink-muted">Your Query <strong>{receipt}</strong> has been saved in Enchanting Madhya Pradesh CRM and is awaiting assignment by our team.</p>
    <button type="button" onClick={()=>{setReceipt('');setForm(newForm());setError('');}}
      className="mt-7 rounded bg-forest px-5 py-3 text-ivory">Create another Query</button>
  </main>;

  return <main className="mx-auto max-w-[1260px] px-4 py-10 sm:px-6">
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs uppercase tracking-[.16em] text-ink-muted">Trade desk · B2B</p>
        <h1 className="mt-2 font-display text-4xl text-ink">Create New Query</h1>
        <p className="mt-2 text-sm text-ink-muted">Use only the details you know. Approved agent details link automatically; missing trip specifics can be confirmed by our CRM team.</p></div>
      <div className="rounded-lg border border-line bg-paper px-4 py-3 text-sm text-ink">
        {profile?<><strong>{profile.name || 'Approved B2B Agent'}</strong><span className="block text-ink-muted">{profile.agency}</span></>:
          <span>{checking?'Verifying B2B Agent login…':error.includes('HTTP 404')?'CRM Query service unavailable':'Agent verification pending'}</span>}
      </div>
    </div>
    {error && <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
      {error} {!profile && <>{!error.includes('HTTP 404') && <a className="ml-2 underline font-semibold" href="/#agent-access">Agent Login</a>}
        <button type="button" disabled={checking} onClick={()=>setRetryCount(value=>value+1)}
          className="ml-3 underline font-semibold disabled:opacity-50">Retry verification</button></>}
    </div>}
    <form onSubmit={submit} className="space-y-9 rounded-xl border border-line bg-paper p-5 shadow-[var(--shadow-soft)] md:p-8">
      <Section title="Lead Information">
        <Field label="Market source" required><input readOnly value="B2B" className={fieldStyle+' opacity-80'} /></Field>
        <Dropdown label="Market / region" value={form.marketRegion} onChange={v=>set('marketRegion',v)} options={MARKETS}/>
        <Dropdown label="Query type" value={form.queryType} onChange={v=>set('queryType',v)} options={TYPES}/>
        <Dropdown label="Query for" value={form.queryFor} onChange={v=>set('queryFor',v)} options={QUERY_FOR}/>
        <TextEntry label="Query base city" value={form.queryBaseCity} onChange={v=>set('queryBaseCity',v)}/>
        <Dropdown label="Source type" value={form.sourceType} onChange={v=>set('sourceType',v)} options={SOURCES}/>
        <Field label="B2B Agent (from verified login)"><input readOnly value={profile?.agency||''} className={fieldStyle+' opacity-80'} /></Field>
        <TextEntry label="Contact person" value={form.contactPerson} onChange={v=>set('contactPerson',v)}/>
        <TextEntry label="Contact number" value={form.contactNumber} onChange={v=>set('contactNumber',v)}/>
        <TextEntry label="Email ID" type="email" value={form.emailId} onChange={v=>set('emailId',v)}/>
        <Dropdown label="Conversation medium" value={form.conversationMedium} onChange={v=>set('conversationMedium',v)} options={CONVERSATIONS}/>
      </Section>
      <Section title="Travel & Commercial">
        <TextEntry label="Tour starting date" type="date" value={form.tourStartDate} onChange={v=>set('tourStartDate',v)}/>
        <TextEntry label="Tour ending date" type="date" value={form.tourEndDate} onChange={v=>set('tourEndDate',v)}/>
        <Dropdown label="Costing basis" value={form.costingBasis} onChange={v=>set('costingBasis',v)} options={BASIS}/>
        <TextEntry label="Tour starting city" value={form.tourStartCity} onChange={v=>set('tourStartCity',v)}/>
        <TextEntry label="Tour ending city" value={form.tourEndCity} onChange={v=>set('tourEndCity',v)}/>
        <Field label="Manager assignment"><div className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">This Query will enter CRM Assignment Desk as Awaiting Assignment.</div></Field>
      </Section>
      <section className="space-y-4"><h2 className="border-b border-line pb-2 text-[13px] font-bold uppercase tracking-wide text-forest">Pax & Traveller Details</h2>
        <div className="flex gap-2"><button type="button" onClick={()=>set('paxMode','exact')}
          className={'rounded px-4 py-2 text-xs font-semibold '+(form.paxMode==='exact'?'bg-forest text-ivory':'bg-cream text-ink')}>Exact Travellers</button>
          <button type="button" onClick={()=>set('paxMode','range')}
          className={'rounded px-4 py-2 text-xs font-semibold '+(form.paxMode==='range'?'bg-forest text-ivory':'bg-cream text-ink')}>Pax Range</button></div>
        <div className="grid gap-4 md:grid-cols-3">
          {form.paxMode==='exact'?<>
            <TextEntry label="Adults" type="number" value={form.adults} onChange={v=>set('adults',v)} required/>
            <TextEntry label="Children" type="number" value={form.children} onChange={v=>{
              const count=Math.max(0,Math.min(20,Math.floor(Number(v)||0)));
              setForm(f=>({...f,children:v,childAges:Array.from({length:count},(_,i)=>f.childAges[i]||'')}));
            }}/>
            <TextEntry label="Single sharing (SS)" type="number" value={form.singleSharing} onChange={v=>set('singleSharing',v)}/>
            {form.childAges.map((age,index)=><TextEntry key={index} label={`Age of child ${index+1}`} type="number" value={age}
              onChange={v=>setForm(f=>({...f,childAges:f.childAges.map((old,i)=>i===index?v:old)}))} required/>)}
          </>:<>
            <TextEntry label="Minimum pax" type="number" value={form.minPax} onChange={v=>set('minPax',v)} required/>
            <TextEntry label="Maximum pax" type="number" value={form.maxPax} onChange={v=>set('maxPax',v)} required/>
          </>}
          <Dropdown label="Hotel category — from" value={form.hotelFrom} onChange={v=>set('hotelFrom',v)} options={HOTELS}/>
          <Dropdown label="Hotel category — to" value={form.hotelTo} onChange={v=>set('hotelTo',v)} options={HOTELS}/>
          <TextEntry label="Indicative budget — minimum (INR)" type="number" value={form.bottomLineRate} onChange={v=>set('bottomLineRate',v)}/>
          <TextEntry label="Indicative budget — maximum (INR)" type="number" value={form.topLineRate} onChange={v=>set('topLineRate',v)}/>
          <Field label="Destination interest"><select className={fieldStyle} value={form.destination} onChange={e=>set('destination',e.target.value)}>
            <option value="">Select a destination</option>{destinations.map(d=><option key={d.id} value={d.slug}>{d.name}</option>)}
          </select></Field>
          <Field label="Interested programme"><select className={fieldStyle} value={form.programmeSlug} onChange={e=>set('programmeSlug',e.target.value)}>
            <option value="">No specific programme</option>{packages.map(p=><option key={p.slug} value={p.slug}>{p.code} · {p.title}</option>)}
          </select></Field>
          <Field label="Notes / special requirements"><textarea className={fieldStyle+' !h-24 resize-y'} value={form.notes}
            onChange={e=>set('notes',e.target.value)} placeholder="Hotel preference, guide language, activities, special requirements…"/></Field>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-xs text-ink-muted">Fields marked * are required. Query ID is generated automatically by CRM.</p>
        <button type="submit" disabled={submitting || checking || !profile?.approved}
          className="rounded-md bg-forest px-6 py-3 text-sm font-semibold text-ivory disabled:cursor-not-allowed disabled:opacity-50">
          {submitting?'Saving to CRM…':'Submit Query to CRM'}</button>
      </div>
    </form>
  </main>;
}
