import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { cn } from '../../utils/cn';
import { Link, useNavigate } from '../../router/Router';
import { ChevronDownIcon, UserIcon } from '../icons/Icons';
import { getPortalAgentAuthClient, verifyAgentApproval } from '../../lib/portalAgentAuth';

type AgentAuthSnapshot = {
  user: User | null;
  approved: boolean;
};

let sharedSnapshot: AgentAuthSnapshot = { user: null, approved: false };
const subscribers = new Set<(snap: AgentAuthSnapshot) => void>();
let activeAuthSubscription: { unsubscribe: () => void } | null = null;

function notifySubscribers(next: AgentAuthSnapshot) {
  sharedSnapshot = next;
  subscribers.forEach((cb) => cb(next));
}

function subscribeAgentAuth(cb: (snap: AgentAuthSnapshot) => void) {
  subscribers.add(cb);
  cb(sharedSnapshot);

  if (!activeAuthSubscription) {
    const client = getPortalAgentAuthClient();
    if (client) {
      const refresh = async () => {
        const { data } = await client.auth.getUser();
        if (subscribers.size === 0) return;
        const approved = data.user ? await verifyAgentApproval(client) : false;
        notifySubscribers({ user: data.user, approved });
      };
      void refresh().catch(() => {
        if (subscribers.size > 0) notifySubscribers({ user: null, approved: false });
      });
      const { data: { subscription } } = client.auth.onAuthStateChange(() => {
        // Avoid synchronous Supabase auth calls inside the auth-state callback.
        window.setTimeout(() => {
          if (subscribers.size > 0) void refresh();
        }, 0);
      });
      activeAuthSubscription = subscription;
    }
  }

  return () => {
    subscribers.delete(cb);
    if (subscribers.size === 0 && activeAuthSubscription) {
      activeAuthSubscription.unsubscribe();
      activeAuthSubscription = null;
    }
  };
}

export function usePortalAgent() {
  const [snapshot, setSnapshot] = useState(sharedSnapshot);
  useEffect(() => subscribeAgentAuth(setSnapshot), []);
  return snapshot;
}

export type AgentAccessMenuProps = {
  compact?: boolean;
  iconOnly?: boolean;
  fullWidth?: boolean;
  className?: string;
  onAction?: () => void;
};

export function AgentAccessMenu({
  compact = false,
  iconOnly = false,
  fullWidth = false,
  className,
  onAction,
}: AgentAccessMenuProps) {
  const navigate = useNavigate();
  const { user, approved } = usePortalAgent();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);



  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  const signOut = async () => {
    const client = getPortalAgentAuthClient();
    if (client) await client.auth.signOut();
    setOpen(false);
    notifySubscribers({ user: null, approved: false });
    onAction?.();
    navigate('/#agent-access');
  };

  const buttonClasses = cn(
    'emp-agent-nav-link nav-agent-button',
    iconOnly && 'nav-agent-button--icon',
    !iconOnly && compact && 'nav-agent-button--compact',
    fullWidth && 'nav-agent-button--full',
    className,
  );

  if (!user) {
    return (
      <Link
        to="/#agent-access"
        onClick={onAction}
        aria-label={iconOnly ? 'Agent Login' : undefined}
        className={buttonClasses}
      >
        <UserIcon size={iconOnly ? 18 : 19} className="nav-agent-icon" />
        {!iconOnly && <span className="whitespace-nowrap">Agent Login</span>}
      </Link>
    );
  }

  const displayName = String(
    user.user_metadata?.first_name || user.email?.split('@')[0] || 'Agent',
  );

  return (
    <div ref={containerRef} className={cn('emp-agent-account', fullWidth && 'w-full')}>
      <button
        type="button"
        className={buttonClasses}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={iconOnly ? `${displayName} account` : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <UserIcon size={iconOnly ? 18 : 19} className="nav-agent-icon" />
        {!iconOnly && (
          <span className="nav-agent-name">
            {displayName}
          </span>
        )}
        <ChevronDownIcon
          size={13}
          className={cn(
            'nav-agent-chevron',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div className="emp-agent-account-menu" role="menu">
          <p className="emp-agent-account-name truncate">{displayName}</p>
          <p>{approved ? 'Approved B2B agent' : 'Agent approval pending'}</p>
          <button type="button" role="menuitem" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
