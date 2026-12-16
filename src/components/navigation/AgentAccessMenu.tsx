import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Link, useNavigate } from '../../router/Router';
import { getPortalAgentAuthClient, verifyAgentApproval } from '../../lib/portalAgentAuth';

export function AgentAccessMenu({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [approved, setApproved] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const client = getPortalAgentAuthClient();
    if (!client) return;
    let live = true;
    const refresh = async () => {
      const { data } = await client.auth.getUser();
      if (!live) return;
      setUser(data.user);
      setApproved(data.user ? await verifyAgentApproval(client) : false);
    };
    void refresh().catch(() => { if (live) { setUser(null); setApproved(false); } });
    const { data: { subscription } } = client.auth.onAuthStateChange(() => {
      // Avoid synchronous Supabase auth calls inside the auth-state callback.
      window.setTimeout(() => { if (live) void refresh(); }, 0);
    });
    return () => { live = false; subscription.unsubscribe(); };
  }, []);

  const signOut = async () => {
    const client = getPortalAgentAuthClient();
    if (client) await client.auth.signOut();
    setOpen(false);
    setUser(null);
    setApproved(false);
    navigate('/#agent-access');
  };

  if (!user) return (
    <Link to="/#agent-access" className={compact ? 'emp-agent-nav-link emp-agent-nav-link--compact' : 'emp-agent-nav-link'}>
      Agent Login
    </Link>
  );

  return (
    <div className="emp-agent-account">
      <button type="button" className="emp-agent-nav-link" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {String(user.user_metadata?.first_name || user.email?.split('@')[0] || 'Agent')} <span aria-hidden="true">⌄</span>
      </button>
      {open && <div className="emp-agent-account-menu" role="menu">
        <p>{approved ? 'Approved B2B agent' : 'Agent approval pending'}</p>
        <button type="button" role="menuitem" onClick={() => void signOut()}>Sign out</button>
      </div>}
    </div>
  );
}
