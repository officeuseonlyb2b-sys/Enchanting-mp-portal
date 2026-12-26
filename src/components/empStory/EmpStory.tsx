import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "../../router/Router";
import { destinationMediaCatalogue } from "../../data/destinationMediaCatalogue";
import "./EmpStory.css";

// Root paths keep artwork working on nested routes with the inline production build.
const art = {
  "--ej-panorama": 'url("/images/emp-story/panorama.webp")',
  "--ej-river": 'url("/images/emp-story/river.webp")',
} as CSSProperties;
const media = destinationMediaCatalogue.bhedaghat.roles;
// Confirm with operations before publication.
const network = [
  [200, "Curated Tour Packages"],
  [35, "Destinations Covered"],
  [300, "Partner Hotels"],
  [280, "Vehicles Across Categories"],
  [100, "Bilingual Guides"],
  [500, "Travel Partners"],
] as const;

const REVEAL_SELECTOR = [
  ".ej-hero .ej-kicker",
  ".ej-hero h1",
  ".ej-intro",
  ".ej-album",
  ".ej-story > div:last-child",
  ".ej-dark .ej-kicker",
  ".ej-dark h2",
  ".ej-dark h3",
  ".ej-stats",
  ".ej-benefits > .ej-kicker",
  ".ej-benefits > h2",
  ".ej-benefits > p",
  ".ej-steps",
  ".ej-list article",
  ".ej-portal > div:first-child",
  ".ej-guide h3",
  ".ej-guide article",
  ".ej-quote .ej-kicker",
  ".ej-quote blockquote",
  ".ej-end",
].join(", ");

const COUNTER_DURATION_MS = 1200;

export function EmpStory() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = Array.from(node.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    const counters = Array.from(node.querySelectorAll<HTMLElement>("[data-target]"));
    const activeState = new WeakMap<Element, boolean>();
    let counterFrame = 0;
    let initFrame = 0;
    let observer: IntersectionObserver | null = null;

    const renderCounters = (fraction: number) => {
      for (const counterEl of counters) {
        const targetVal = Number(counterEl.dataset.target || 0);
        counterEl.textContent = `${Math.round(targetVal * fraction)}+`;
      }
    };

    const stopCounters = (snapToTarget: boolean) => {
      if (counterFrame) {
        cancelAnimationFrame(counterFrame);
        counterFrame = 0;
      }
      renderCounters(snapToTarget ? 1 : 0);
    };

    const startCounters = () => {
      stopCounters(false);
      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - startTime) / COUNTER_DURATION_MS));
        renderCounters(1 - (1 - t) ** 3);
        if (t < 1) {
          counterFrame = requestAnimationFrame(tick);
        } else {
          counterFrame = 0;
        }
      };
      counterFrame = requestAnimationFrame(tick);
    };

    const revealImmediately = () => {
      observer?.disconnect();
      if (initFrame) {
        cancelAnimationFrame(initFrame);
        initFrame = 0;
      }
      node.removeAttribute("data-ej-motion");
      for (const el of targets) {
        el.removeAttribute("data-ej-reveal");
        el.style.removeProperty("--ej-delay");
        activeState.set(el, true);
      }
      stopCounters(true);
    };

    const setupRepeatableObserver = () => {
      observer?.disconnect();
      if (reduced.matches) {
        revealImmediately();
        return;
      }

      // Assign stagger delays for multi-item lists
      for (const el of targets) {
        if (el.matches(".ej-list article, .ej-guide article") && el.parentElement) {
          const siblingIdx = Array.from(el.parentElement.children)
            .filter((child) => child.tagName === "ARTICLE")
            .indexOf(el);
          const delayMs = Math.min(4, Math.max(0, siblingIdx)) * 55;
          el.style.setProperty("--ej-delay", `${delayMs}ms`);
        } else if (el.matches(".ej-hero h1")) {
          el.style.setProperty("--ej-delay", "70ms");
        } else {
          el.style.removeProperty("--ej-delay");
        }
        el.setAttribute("data-ej-reveal", "hidden");
        activeState.set(el, false);
      }

      renderCounters(0);
      node.setAttribute("data-ej-motion", "on");

      observer = new IntersectionObserver(
        (entries) => {
          if (reduced.matches) return;
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            const wasActive = activeState.get(el) ?? false;

            if (!entry.isIntersecting) {
              // Reset only once completely outside viewport so partial visibility never flickers
              if (wasActive) {
                activeState.set(el, false);
                el.setAttribute("data-ej-reveal", "hidden");
                if (el.classList.contains("ej-stats")) {
                  stopCounters(false);
                }
              }
              continue;
            }

            if (!wasActive && (entry.intersectionRatio >= 0.02 || entry.boundingClientRect.height >= window.innerHeight * 0.85)) {
              activeState.set(el, true);
              el.setAttribute("data-ej-reveal", "visible");
              if (el.classList.contains("ej-stats")) {
                startCounters();
              }
            }
          }
        },
        { threshold: [0, 0.02] },
      );

      // Observe after initial hidden style frame commits so initial viewport items animate cleanly
      initFrame = requestAnimationFrame(() => {
        initFrame = 0;
        if (reduced.matches) return;
        for (const el of targets) {
          observer?.observe(el);
        }
      });
    };

    setupRepeatableObserver();

    const handleMotionChange = () => {
      setupRepeatableObserver();
    };
    reduced.addEventListener("change", handleMotionChange);

    return () => {
      reduced.removeEventListener("change", handleMotionChange);
      observer?.disconnect();
      if (initFrame) cancelAnimationFrame(initFrame);
      stopCounters(true);
      node.removeAttribute("data-ej-motion");
      for (const el of targets) {
        el.removeAttribute("data-ej-reveal");
        el.style.removeProperty("--ej-delay");
      }
    };
  }, []);

  return (
    <article className="emp-journal" ref={root} style={art}>
      <div className="ej-hero">
        <span className="ej-kicker">About us　 /　 Who we are</span>
        <h1>
          We Know Madhya Pradesh.
          <br />
          <i>We Help You Sell It Better.</i>
        </h1>
      </div>
      <div className="ej-journal">
        <section className="ej-intro">
          <h3>
            Enchanting Madhya Pradesh is a destination management company and B2B travel platform
            dedicated to one state.
          </h3>
          <p>
            Based in Gwalior, with a branch in Delhi NCR, we are a specialised business unit of
            Arpita Travels Pvt. Ltd., established in 2010. We bring local knowledge, travel products
            and technology together to help travel agents and tour operators sell Madhya Pradesh
            with confidence.
          </p>
        </section>

        <section className="ej-grid ej-story">
          <div className="ej-album">
            <img
              src={media.themes.marble.url}
              loading="lazy"
              decoding="async"
              alt="Boats between the marble cliffs of Bhedaghat"
            />
            <img
              className="ej-print"
              src={media.highlights["boat-ride"].url}
              loading="lazy"
              decoding="async"
              alt="A boat trip on the Narmada"
            />
            <em>Bhedaghat, on the Narmada</em>
          </div>
          <div>
            <span className="ej-kicker">Our story</span>
            <h2>
              An International Perspective.
              <br />
              <i>A Local Beginning.</i>
            </h2>
            <p>
              Our founder led the Latin American and Spanish-speaking markets in India’s inbound
              travel industry. As international partners asked for fresh experiences in India, he saw
              an opportunity to build journeys around places travellers often overlooked.
            </p>
            <p>
              Madhya Pradesh was a natural starting point. Its central location and extraordinary
              variety gave travel companies room to offer something different.
            </p>
            <p>
              We began by helping international partners understand the destination and expand their
              itineraries. The same work with domestic travel companies led us to build a dedicated
              B2B portal for Madhya Pradesh.
            </p>
          </div>
        </section>
      </div>
      <section className="ej-dark">
        <span className="ej-kicker">Our mission</span>
        <h2>
          To make Madhya Pradesh one of India’s most sought-after and commercially viable
          destinations by giving travel professionals the knowledge, products, pricing, technology
          and local support they need.
        </h2>
        <span className="ej-kicker">Our strength in numbers</span>
        <h3>One State. An Extensive Network. One Trusted Partner.</h3>
        <div className="ej-stats">
          {network.map(([n, label]) => (
            <div key={label}>
              <b data-target={n}>{n}+</b>
              {label}
            </div>
          ))}
        </div>
      </section>

      <section className="ej-benefits">
        <span className="ej-kicker">Why travel agents choose us</span>
        <h2>
          What Makes Us <i>Different?</i>
        </h2>
        <p>
          Our work with you can begin before your first enquiry. Choose a journey, learn the route
          and promote it under your own brand. When a client responds, our Gwalior team helps refine
          the quote and looks after your guests on the ground.
        </p>
        <div className="ej-steps" role="list">
          <div role="listitem">Learn</div>
          <span aria-hidden="true">→</span>
          <div role="listitem">Promote</div>
          <span aria-hidden="true">→</span>
          <div role="listitem">Generate Enquiries</div>
          <span aria-hidden="true">→</span>
          <div role="listitem">Quote</div>
          <span aria-hidden="true">→</span>
          <div role="listitem">Convert</div>
          <span aria-hidden="true">→</span>
          <div role="listitem">Deliver</div>
        </div>
        <div className="ej-list">
          <article>
            <b>01</b>
            <h3>One State, One Specialisation</h3>
            <p>
              Work with a team dedicated to planning and operating journeys across Madhya Pradesh.
            </p>
          </article>
          <article>
            <b>02</b>
            <h3>Destination Research</h3>
            <p>Pair familiar landmarks with lesser-known places and local experiences.</p>
          </article>
          <article>
            <b>03</b>
            <h3>Instant Package Pricing</h3>
            <p>Check prices for eligible packages while your client is still on the call.</p>
          </article>
          <article>
            <b>04</b>
            <h3>Knowledge Before Selling</h3>
            <p>Use route, season and travel-time guidance to explain what fits your client’s dates.</p>
          </article>
          <article>
            <b>05</b>
            <h3>Ready-to-Sell Itineraries</h3>
            <p>Adapt prepared journeys to your client’s pace, interests and budget.</p>
          </article>
          <article>
            <b>06</b>
            <h3>Marketing Under Your Brand</h3>
            <p>Promote journeys with white-label flyers and itineraries bearing your agency’s name.</p>
          </article>
          <article>
            <b>07</b>
            <h3>A Specialist Within Reach</h3>
            <p>Explore options online and speak to a destination specialist for custom requests.</p>
          </article>
          <article>
            <b>08</b>
            <h3>Local Accountability</h3>
            <p>
              Our team coordinates hotels, drivers and guides and helps resolve issues during the
              trip.
            </p>
          </article>
          <article>
            <b>09</b>
            <h3>Respect for Your Business</h3>
            <p>
              Your business details stay confidential. We support your guests under your brand.
            </p>
          </article>
        </div>
      </section>

      <section className="ej-grid ej-portal">
        <div>
          <span className="ej-kicker">Our exclusive B2B portal</span>
          <h2>
            Destination Expertise,
            <br />
            <i>Powered by Technology.</i>
          </h2>
          <p>
            Whether you’re planning your first Madhya Pradesh trip or your fiftieth, the portal
            brings destination information, itineraries, instant pricing for eligible packages,
            marketing resources and personal assistance into one place.
          </p>
          <p>
            Compare options, respond faster and get help from a local specialist when a client needs
            something different.
          </p>
          <img
            src={media.highlights["yogini-temple"].url}
            loading="lazy"
            decoding="async"
            alt="Chausath Yogini Temple, Bhedaghat"
          />
        </div>
        <div className="ej-guide">
          <h3>Our G.U.I.D.E. Philosophy</h3>
          <article>
            <b>G</b>
            <p>
              <strong>Get Information</strong>Find essential destination and travel information.
            </p>
          </article>
          <article>
            <b>U</b>
            <p>
              <strong>Understand</strong>Learn how destinations, connections and itineraries fit
              together.
            </p>
          </article>
          <article>
            <b>I</b>
            <p>
              <strong>Inspire</strong>Discover fresh holiday ideas for your clients.
            </p>
          </article>
          <article>
            <b>D</b>
            <p>
              <strong>Display</strong>Present curated travel products under your own brand.
            </p>
          </article>
          <article>
            <b>E</b>
            <p>
              <strong>Engage</strong>Turn conversations with clients into enquiries and bookings.
            </p>
          </article>
        </div>
      </section>

      <section className="ej-quote">
        <img loading="lazy" decoding="async" alt="" src={media.hero.url} />
        <span className="ej-kicker">Our partnership philosophy</span>
        <blockquote>
          “We work behind your brand, so you can stand confidently in front of your clients.”
        </blockquote>
      </section>

      <section className="ej-end">
        <h2>
          Your Client. Your Brand. <i>Our Expertise.</i>
        </h2>
        <p>
          Every client you entrust to us represents a relationship you’ve worked hard to build. We
          protect that relationship through transparent business practices, confidentiality,
          white-label support and dependable local operations.
        </p>
        <h3>Let’s Grow Madhya Pradesh Together.</h3>
        <div className="ej-buttons">
          <Link to="/packages">Explore Our Packages　→</Link>
          <Link to="/agent/register">Become a Travel Partner　→</Link>
        </div>
      </section>
    </article>
  );
}
