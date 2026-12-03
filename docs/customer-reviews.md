# Customer reviews and shop map link

Migration: `supabase/migrations/20261203162915_customer_reviews.sql`. Apply using the normal Supabase migration process before deploying the UI. The schema stores one Wafa rating per customer card, optional feedback tags and comment, first Google Maps link opens, and owner-only summary metrics. Google counts represent unique customers who opened the configured shop link, not completed Google reviews. Wallet totals count distinct customers with a current pass registration, even if a pass is registered on multiple devices.

A shop owner configures the public Google Maps location or review link under Dashboard → Shop settings. Only HTTPS Google Maps links are accepted. Customers choose Turkish, English, or Arabic on their first card visit; the chosen language is stored separately from the owner's dashboard language. They can rate Wafa from the card, then optionally open the shop's Maps link. Ratings are visible to the shop owner and Wafa, and the form tells customers this before submission.

The dashboard displays the Wafa rating average and count, unique customers who opened Google Maps, current customers with an Apple Wallet registration, and the ten latest Wafa responses. It does not claim to know whether a Google review was submitted. No review or Maps-open data is fabricated for production screens.
