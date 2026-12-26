export type PartnerVoice = {
  id: string;
  partnerName: string;
  partnerMeta?: string;
  logo?: string;
  logoAlt?: string;
  highlightQuote: string;
  fullTestimonial?: string;
  personName?: string;
  designation?: string;
};

/**
 * Enchanting Madhya Pradesh B2B Portal — Trusted Partner Voices
 *
 * HOW TO ADD OR EDIT A PARTNER TESTIMONIAL:
 * 1. Save the partner's logo inside: public/images/partners/<partner-file>.png
 * 2. Add or edit an entry inside the `partnerVoices` array below.
 * 3. Omit `designation` (or leave it undefined) if the partner has no listed role.
 *
 * Counter formatting (`01 — XX`), Previous/Next wrapping, and "Read Full Note"
 * expansion adapt automatically to the number of entries in this list.
 */
export const partnerVoices: readonly PartnerVoice[] = [
  {
    id: "travel-xpedia",
    partnerName: "Travel Xpedia",
    logo: "/images/partners/travel-xpedia.png",
    logoAlt: "Travel Xpedia",
    personName: "Sagar Vaswani",
    designation: "Proprietor",
    highlightQuote:
      "Every aspect, from planning to execution, was handled with professionalism and attention to detail.",
    fullTestimonial:
      "I am immensely grateful to M/s Enchanting MP DMC for their outstanding service during our tour from June 3-9, 2024. Every aspect, from planning to execution, was handled with professionalism and attention to detail. The itinerary included key cultural landmarks like Mahakaleshwar, Omkareshwar, Bhimbetka, Sanchi Stupa, and Khajuraho. Accommodations and logistics were seamless. Special thanks to Mr. Ashish Prajapati for his exceptional support. The knowledgeable local guides enriched our experience. The tour was memorable and successful, with positive feedback from all participants. I highly recommend Enchanting MP for Madhya Pradesh tours and look forward to future collaborations.",
  },
  {
    id: "ottila-international",
    partnerName: "Ottila International",
    logo: "/images/partners/ottila-international.png",
    logoAlt: "Ottila International",
    personName: "Juee Parab",
    designation: "Senior Executive",
    highlightQuote:
      "We've been blown away by the in-depth knowledge and wonderful itineraries you and your team shared with us both before sales and after the sale.",
    fullTestimonial:
      "First and foremost, a huge thank you for the amazing support you've provided us with. We've been blown away by the in-depth knowledge and wonderful itineraries you and your team shared with us both before sales and after the sale. We are super eager to do more business with you and are totally on board to promote Madhya Pradesh- The Heart of Incredible India, as a stellar destination. We can't wait to kick-start this marketing initiative as soon as possible. Wishing you all the best for your upcoming projects!",
  },
  {
    id: "hotel-travelia",
    partnerName: "Hotel Travelia",
    logo: "/images/partners/hotel-travelia.png",
    logoAlt: "Hotel Travelia",
    personName: "Abhishek Sengupta",
    designation: "Director",
    highlightQuote:
      "We would like to extend our heartfelt appreciation to Enchanting Madhya Pradesh for seamlessly handling our Madhya Pradesh tours over the past two years.",
    fullTestimonial:
      "We would like to extend our heartfelt appreciation to Enchanting Madhya Pradesh for seamlessly handling our Madhya Pradesh tours over the past two years. Their dedication to excellence, attention to detail, and outstanding customer service have consistently exceeded our expectations. From well-planned itineraries to prompt support throughout the journey, the team ensured a smooth and memorable experience for all our clients. The positive feedback we continue to receive from our travelers is a true reflection of their professionalism and passion for showcasing the best of Madhya Pradesh. We look forward to continuing this successful partnership in the years ahead.",
  },
  {
    id: "jetsave-holidays",
    partnerName: "Jetsave Holidays",
    logo: "/images/partners/jetsave-holidays.png",
    logoAlt: "Jetsave Holidays",
    personName: "Mahesh Dhangwal",
    designation: "Team Leader",
    highlightQuote:
      "I am writing this mail to acknowledge the excellent services being provided by you & your team in recent years.",
    fullTestimonial:
      "I am writing this mail to acknowledge the excellent services being provided by you & your team in recent years. My overall experience has been outstanding with your office in all the departments whether it is TOT, presentation, price, follow up & execution of itinerary. Thank you once again and I look forward to making many bookings in future & happily recommend your services.",
  },
  {
    id: "services-international",
    partnerName: "Services International Ltd.",
    logo: "/images/partners/services-international.png",
    logoAlt: "Services International Ltd.",
    personName: "Rajesh Ranjan Sahay",
    designation: "Assistant Manager",
    highlightQuote:
      "Your commitment to delivering a high standard of service reflects your expertise in the region and establishes you as a trusted B2B partner for Madhya Pradesh.",
    fullTestimonial:
      "We would like to extend our sincere appreciation for the outstanding services consistently provided by your esteemed organization. As a dedicated Destination Management Company (DMC) for Madhya Pradesh, your team has demonstrated excellence across all operational aspects. Your arrangements related to accommodation, transportation, and gypsy services within national parks have been of top-tier quality. The professionalism and courtesy of your trained drivers, along with the deep knowledge and hospitality shown by your certified tour guides, have greatly enriched our clients' experiences. We are especially impressed with the way your team efficiently manages inbound guests, ensuring seamless coordination, personalized attention, and timely execution throughout the journey. Your commitment to delivering a high standard of service reflects your expertise in the region and establishes you as a trusted B2B partner for Madhya Pradesh.",
  },
  {
    id: "honey-vihar",
    partnerName: "Honey Vihar Leisure & Tours (P) Ltd.",
    logo: "/images/partners/honey-vihar.png",
    logoAlt: "Honey Vihar Leisure & Tours (P) Ltd.",
    personName: "Mallikarjun S Patil",
    highlightQuote:
      "The tour was well-organized, and time management was excellent.",
    fullTestimonial:
      "We are very happy with the service provided to our client. The tour was well-organized, and time management was excellent. Hotel accommodations were comfortable, and high-quality food was consistently provided throughout the trip. The 7-night, 8-day tour was truly amazing. Everything was handled professionally, ensuring a smooth and enjoyable experience. Thank you for the excellent service!",
  },
  {
    id: "trail-blazer",
    partnerName: "Trail Blazer Tours India Pvt. Ltd.",
    logo: "/images/partners/trail-blazer.png",
    logoAlt: "Trail Blazer Tours India Pvt. Ltd.",
    personName: "Vinod Joshi",
    highlightQuote:
      "Your team’s response to any concern or issues have been commendable and we are thoroughly satisfied.",
    fullTestimonial:
      "It was indeed pleasure availing your services . Your team’s response to any concern or issues have been commendable and we are thoroughly satisfied. Good wishes to Enchanting Madhya Pradesh. May your organization continue to grow by leaps and bounds.",
  },
];
