import { site } from "@/content/site";
import { CKMark } from "@/components/logo";

function SocialIcon({ name }: { name: "linkedin" | "instagram" }) {
  if (name === "linkedin") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.98 3.5A2.5 2.5 0 1 0 5 8.5a2.5 2.5 0 0 0-.02-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.75V21H18.6v-5.4c0-1.29-.02-2.95-1.8-2.95-1.8 0-2.08 1.4-2.08 2.85V21H10z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Column({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <div className="eyebrow">{title}</div>
      <ul className="mt-5 space-y-3">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} className="text-[14.5px] leading-snug text-muted transition-colors hover:text-foreground">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const { footer, brand, contact } = site;
  return (
    <footer className="border-t border-border bg-panel">
      <div className="mx-auto max-w-[1200px] px-6 py-16 md:px-10">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-3">
            <div className="flex items-center gap-3 text-foreground">
              <CKMark className="h-9 w-auto" />
              <span className="text-xl font-semibold uppercase tracking-[0.2em]">{brand.name}</span>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-muted">
              {brand.legalName} — {brand.tagline}. Est. {brand.est}, {brand.location}.
            </p>
            <a href="/contact" className="btn-pill btn-primary mt-6">
              Schedule Consultation
            </a>

            <div className="mt-7 flex items-center gap-3">
              {footer.social.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Criska on ${s.label}`}
                  title={s.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-border text-muted transition-colors hover:border-foreground hover:text-foreground"
                >
                  <SocialIcon name={s.icon} />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <Column title="Quick Links" links={footer.quickLinks} />
          </div>
          <div className="lg:col-span-3">
            <Column title="Our Services" links={footer.services} />
          </div>
          <div className="lg:col-span-2">
            <Column title="Industries" links={footer.industries} />
          </div>
          <div className="lg:col-span-2">
            <Column title="Resources" links={footer.resources} />
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-border pt-8 md:flex-row md:items-center md:justify-between">
          <div className="text-[12px] uppercase tracking-[0.1em] text-faint">{footer.fine}</div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            <a href="/privacy" className="hover:text-foreground">Privacy Policy</a>
            <a href="/terms" className="hover:text-foreground">Terms of Service</a>
            <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="hover:text-foreground">{contact.phone}</a>
            <a href={`mailto:${contact.emails[0]}`} className="hover:text-foreground">{contact.emails[0]}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
