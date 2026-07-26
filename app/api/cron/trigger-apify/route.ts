import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const APIFY_TOKEN = process.env.APIFY_API_TOKEN;

export const maxDuration = 60; 
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ success: false, message: 'Missing DB configuration' }, { status: 500 });
    }
    if (!APIFY_TOKEN) {
      return NextResponse.json({ success: false, message: 'Missing APIFY_API_TOKEN in environment variables' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Optional auth check (allow manual visits)
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all Instagram reels that need updating
    const { data: reels, error: fetchError } = await supabase
      .from('reels')
      .select('url')
      .not('status', 'eq', 'Draft')
      .eq('platform', 'Instagram');

    if (fetchError || !reels) {
      throw new Error(`DB error: ${fetchError?.message}`);
    }

    if (reels.length === 0) {
      return NextResponse.json({ success: true, message: 'No Instagram reels found to scrape.' });
    }

    // Apify limits directUrls to some amount, but 389 should be completely fine in a single array.
    const urls = reels.map((r) => r.url);
    
    // Create the webhook payload
    const webhookUrl = 'https://clipxdashboard.vercel.app/api/webhooks/apify';
    const webhooks = [{
      eventTypes: ["ACTOR.RUN.SUCCEEDED"],
      requestUrl: webhookUrl
    }];
    
    // Apify requires the webhooks parameter to be a Base64-encoded JSON string
    const base64Webhooks = Buffer.from(JSON.stringify(webhooks)).toString('base64');
    // Allocate 4096MB of memory to prevent Out-Of-Memory (exit code 137) errors on Apify
    const apifyUrl = `https://api.apify.com/v2/acts/apify~instagram-scraper/runs?token=${APIFY_TOKEN}&memory=4096&webhooks=${base64Webhooks}`;

    // Start the Apify Actor Run Asynchronously
    const apifyRes = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        directUrls: urls, 
        resultsType: "details" 
      }),
    });

    if (!apifyRes.ok) {
      const errRes = await apifyRes.text();
      return NextResponse.json({ success: false, message: 'Failed to start Apify', error: errRes }, { status: 500 });
    }

    const apifyData = await apifyRes.json();

    return NextResponse.json({
      success: true,
      message: 'Apify background scraping job started successfully!',
      urlsToScrape: urls.length,
      runId: apifyData.data?.id,
      webhookConfigured: webhookUrl
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
