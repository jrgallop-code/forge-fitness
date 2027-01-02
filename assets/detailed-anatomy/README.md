# Detailed full-body anatomy trial
Artwork and traced muscle masks from [js-rich-body-highlighter](https://github.com/crmapache/js-rich-body-highlighter) (MIT), pinned at commit 3d7b33cd7278bdeaf70f32d95500e50f09dcc91e.
Default male/female (mesomorph) artwork, both themes, front/back. Masks are in js/core/detailed-anatomy-masks.js. Coordinates use the upstream 1365 × 2048 canvas at 96 DPI (25.4 mm/96 px).
Level Up's existing group credit, strength and recovery calculation code is unchanged. The upstream groups are mapped visually to existing Level Up groups; unsupported neck and hip flexor masks are left natural. Anterior shin (tibialis) masks are displayed with Level Up’s existing Calves/lower-leg group without changing exercise credits.
Set DETAILED_BODY_TEST to false in js/core/detailed-anatomy.js to use the retained legacy full-body renderers. Individual-muscle exercise guide assets are unchanged.

2027-01-02: replaced all four front images with the user-supplied sculpted face artwork (face-v2). Back artwork, original masks, transparent canvas and MIT license remain unchanged.
