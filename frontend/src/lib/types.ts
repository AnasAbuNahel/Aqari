export type Purpose = "sale" | "rent";
export type Kind = "apartment" | "villa" | "townhouse" | "land" | "office" | "shop";
export type Status = "draft" | "pending" | "published" | "rejected" | "closed";
export type Stage = "new" | "contacted" | "viewing" | "negotiation" | "won" | "lost";
export type Channel = "call" | "whatsapp" | "email";

export interface User { id: number; email: string; full_name: string; is_staff: boolean }
export interface District { id: number; name_en: string; name_ar: string }
export interface City {
  id: number; name_en: string; name_ar: string; country: "SA" | "AE"; currency: "SAR" | "AED";
  lat: number; lng: number; listings_count: number; districts: District[];
}
export interface Card {
  id: number; slug: string; purpose: Purpose; kind: Kind; title_en: string; title_ar: string; price: string;
  currency: string; rent_period: "" | "yearly" | "monthly"; city: number; city_name_en: string; city_name_ar: string;
  district: number; district_name_en: string; district_name_ar: string; lat: number; lng: number;
  bedrooms: number; bathrooms: number; area_m2: number; furnished: boolean; featured: boolean;
  cover: string | null; agent_verified: boolean; published_at: string | null;
}
export interface Image { id: number; image: string; width: number; height: number; position: number }
export interface Agent {
  id: number; display_name: string; agency_name: string; fal_license: string; phone: string; whatsapp: string;
  bio: string; verified: boolean;
}
export interface Detail extends Card {
  description_en: string; description_ar: string; amenities: string[]; ad_license: string; images: Image[];
  agent: Agent; price_per_m2: number; views: number; is_favorite: boolean;
}
export interface AgentListing {
  id: number; slug: string; purpose: Purpose; kind: Kind; title_en: string; title_ar: string; description_en: string;
  description_ar: string; price: string; currency: string; rent_period: "" | "yearly" | "monthly"; city: number;
  district: number; lat: number; lng: number; bedrooms: number; bathrooms: number; area_m2: number;
  furnished: boolean; amenities: string[]; ad_license: string; status: Status; rejection_reason: string;
  views: number; images: Image[]; inquiries_count: number; published_at: string | null; updated_at: string;
}
export interface Note { id: number; text: string; created_at: string }
export interface Inquiry {
  id: number; listing: number; listing_slug: string; listing_title_en: string; listing_title_ar: string;
  name: string; phone: string; email: string; message: string; preferred_channel: Channel; stage: Stage;
  notes: Note[]; created_at: string; updated_at: string;
}
export interface Page<T> { count: number; next: string | null; previous: string | null; results: T[] }
export interface MarketRow { city: number; name_en: string; name_ar: string; currency: string; purpose: Purpose; avg_price_per_m2: number; count: number }
export interface AgentDashboard {
  listings: Partial<Record<Status, number>>; views: number; leads: Record<Stage, number>; new_this_week: number;
  win_rate: number | null; top_listings: { id: number; slug: string; title_en: string; title_ar: string; views: number; inquiries: number }[];
}
