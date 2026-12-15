
/* =========================================
   EVERUS — SUPABASE CONFIGURATION
   Simon ♥ Leslie
========================================= */

(function () {
    "use strict";

    const SUPABASE_URL = "https://alvrkjgifkeytbxczgvx.supabase.co";

    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_em2uIeLKTa8USnQGN5uavg_ONwF03do";

    if (!window.supabase || !window.supabase.createClient) {
        console.error("EverUs: Supabase library has not loaded.");
        return;
    }

    if (window.everUsSupabase) {
        return;
    }

    window.everUsSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );

    console.log("EverUs Supabase connection initialized ♥");

})();
