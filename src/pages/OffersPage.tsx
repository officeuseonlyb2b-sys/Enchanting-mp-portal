import { Link } from "../router/Router";
import { PackageCard } from "../components/packages/PackageCard";
import { ClockIcon } from "../components/icons/Icons";
import { PremiumTilt } from "../components/ui/PremiumTilt";
import type { LimitedOffer, TravelPackage } from "../types";

export interface OffersPageProps {
  activeOffers?: LimitedOffer[];
  offerPackages?: TravelPackage[];
}

export function OffersPage({
  activeOffers = [],
  offerPackages = [],
}: OffersPageProps = {}) {
  const hasActiveContent = activeOffers.length > 0 || offerPackages.length > 0;

  return (
    <div>
      <section className="bg-gradient-to-br from-[#3a2716] to-[#1c1610] text-ivory">
        <div
          className={`mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 ${
            hasActiveContent ? "py-16 lg:py-20" : "py-10 sm:py-12"
          }`}
        >
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#e0b07a] uppercase">
            <ClockIcon size={13} /> Limited time
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">
            {hasActiveContent ? "Offers currently on the desk" : "Limited Time Offers"}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ivory/75">
            {hasActiveContent
              ? "Seasonal tariffs, value-adds and early-bird holds — extended to credentialed partners, never shouted from the homepage banner."
              : "Seasonal trade tariffs, exclusive partner value-adds, and early-bird incentives appear here whenever active."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {hasActiveContent ? (
          <>
            {activeOffers.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {activeOffers.map((offer) => (
                  <PremiumTilt key={offer.id} strength="normal" className="h-full">
                    <article className="h-full overflow-hidden rounded-2xl bg-paper ring-1 ring-line md:flex">
                      <div className="md:w-44 md:shrink-0">
                        <img src={offer.image} alt="" className="h-40 w-full object-cover md:h-full" />
                      </div>
                      <div className="p-5">
                        <p className="text-[11px] font-semibold tracking-[0.14em] text-saffron-deep uppercase">
                          {offer.tag}
                        </p>
                        <h2 className="mt-1 font-display text-2xl leading-tight text-ink">{offer.title}</h2>
                        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{offer.summary}</p>
                        <p className="mt-3 text-[12px] text-ink-soft">Valid until {offer.validUntil}</p>
                        <Link
                          to="/create-query"
                          className="mt-4 inline-flex h-9 items-center rounded-md bg-[#c17a38] px-3 text-[12px] font-semibold text-white hover:bg-[#b06c30]"
                        >
                          Request this offer
                        </Link>
                      </div>
                    </article>
                  </PremiumTilt>
                ))}
              </div>
            )}

            {offerPackages.length > 0 && (
              <section className="mt-16">
                <h2 className="font-display text-3xl text-ink">Programmes carrying an offer</h2>
                <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {offerPackages.map((pkg) => (
                    <PackageCard key={pkg.id} pkg={pkg} />
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section
            aria-labelledby="offers-empty-heading"
            className="mx-auto max-w-2xl rounded-2xl bg-paper px-6 py-10 text-center ring-1 ring-line sm:px-10 sm:py-12"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
              <ClockIcon size={22} />
            </div>
            <h2
              id="offers-empty-heading"
              className="mt-4 font-display text-3xl text-ink sm:text-4xl"
            >
              No active offers at the moment
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted">
              Looking for a customised travel proposal? Share your requirements with our team.
            </p>
            <Link
              to="/create-query"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-forest px-6 text-[13px] font-semibold text-ivory transition-colors hover:bg-forest-deep"
            >
              Create Query <span aria-hidden="true">→</span>
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
