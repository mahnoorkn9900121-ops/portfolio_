const VISITOR_STORAGE_KEY = 'mk_anon_visitor_id';
const SESSION_STORAGE_KEY = 'mk_anon_session_id';
const CONSENT_STORAGE_KEY = 'mk_analytics_consent';

export type ConsentChoice = 'accepted' | 'declined' | null;

export function getAnalyticsConsent(): ConsentChoice {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'declined') return val;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function setAnalyticsConsent(choice: 'accepted' | 'declined'): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // ignore storage errors
  }
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateAnonymousVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const created = generateId();
    localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return generateId();
  }
}

function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const created = generateId();
    sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateId();
  }
}

export class PortfolioAnalyticsTracker {
  private sessionId = getOrCreateSessionId();
  private visitorId = getOrCreateAnonymousVisitorId();
  private activePageviewId: string | null = null;
  private activeSection = 'Hero';
  private lastTickMs = Date.now();
  private heartbeatTimer: number | null = null;
  private started = false;

  start(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    this.lastTickMs = Date.now();
    void this.trackSection('Hero', '/');

    this.heartbeatTimer = window.setInterval(() => {
      void this.flushHeartbeat();
    }, 15_000);

    window.addEventListener('pagehide', this.handleLeave);
    window.addEventListener('pageshow', this.handlePageShow);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    window.removeEventListener('pagehide', this.handleLeave);
    window.removeEventListener('pageshow', this.handlePageShow);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  getIds(): { sessionId: string; visitorId: string } | null {
    if (!this.started) return null;
    return {
      sessionId: this.sessionId,
      visitorId: this.visitorId,
    };
  }

  async trackSection(sectionName: string, pagePath = window.location.pathname): Promise<void> {
    if (!this.started) return;
    // Flush previous section elapsed seconds first
    await this.flushHeartbeat();

    this.activeSection = sectionName;
    this.lastTickMs = Date.now();

    try {
      const screenResolution = `${window.screen.width}x${window.screen.height}`;
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const res = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.sessionId,
          visitorId: this.visitorId,
          pagePath,
          sectionName,
          referrer: document.referrer || '',
          screenResolution,
          timezone,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { pageviewId?: string };
        if (data.pageviewId) {
          this.activePageviewId = data.pageviewId;
        }
      }
    } catch {
      // Ignore network interruptions silently
    }
  }

  private async flushHeartbeat(): Promise<void> {
    if (!this.started || document.visibilityState === 'hidden') return;
    const now = Date.now();
    const deltaSec = Math.max(0, Math.round((now - this.lastTickMs) / 1000));
    this.lastTickMs = now;

    try {
      await fetch('/api/analytics/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.sessionId,
          pageviewId: this.activePageviewId,
          sectionName: this.activeSection,
          durationSeconds: deltaSec,
        }),
      });
    } catch {
      // ignore
    }
  }

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      const deltaSec = Math.max(0, Math.round((Date.now() - this.lastTickMs) / 1000));
      this.lastTickMs = Date.now();
      const payload = JSON.stringify({
        sessionId: this.sessionId,
        pageviewId: this.activePageviewId,
        durationSeconds: deltaSec,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/analytics/heartbeat', payload);
      }
    } else {
      this.lastTickMs = Date.now();
    }
  };

  private handleLeave = (): void => {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    const deltaSec = Math.max(0, Math.round((Date.now() - this.lastTickMs) / 1000));
    const payload = JSON.stringify({
      sessionId: this.sessionId,
      pageviewId: this.activePageviewId,
      durationSeconds: deltaSec,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics/leave', payload);
    }
  };

  private handlePageShow = (event: PageTransitionEvent): void => {
    if (event.persisted && this.started && this.heartbeatTimer === null) {
      this.lastTickMs = Date.now();
      this.heartbeatTimer = window.setInterval(() => {
        void this.flushHeartbeat();
      }, 15_000);
    }
  };
}
