import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const APIFY_TOKEN = process.env.APIFY_API_TOKEN;

export const maxDuration = 60; // Max duration for Vercel Hobby

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing DB configuration');
      return NextResponse.json({ error: 'Configuration Error' }, { status: 500 });
    }

    if (!APIFY_TOKEN) {
      console.error('Missing APIFY_API_TOKEN');
      return NextResponse.json({ error: 'Configuration Error' }, { status: 500 });
    }

    // 1. Parse the Webhook payload from Apify
    let payload;
    try {
      payload = await request.json();
    } catch (err) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    // Ensure it's the correct event
    if (payload.eventType !== 'ACTOR.RUN.SUCCEEDED') {
      return NextResponse.json({ message: 'Ignored non-success event' });
    }

    const datasetId = payload.resource?.defaultDatasetId;
    if (!datasetId) {
      return NextResponse.json({ error: 'Missing datasetId in webhook payload' }, { status: 400 });
    }

    // 2. Fetch the dataset items from Apify
    const datasetUrl = `https://api.apify.com/v2/datasets/${datasetId}/items?token=${APIFY_TOKEN}`;
    const datasetRes = await fetch(datasetUrl);
    if (!datasetRes.ok) {
      const errText = await datasetRes.text();
      console.error("Failed to fetch Apify dataset:", errText);
      return NextResponse.json({ error: 'Failed to fetch dataset' }, { status: 500 });
    }

    const items = await datasetRes.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Dataset was empty' });
    }

    // 3. Connect to Supabase and get all Instagram reels
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: dbReels, error: fetchError } = await supabase
      .from('reels')
      .select('id, url, views, likes, comments')
      .eq('platform', 'Instagram');

    if (fetchError || !dbReels) {
      console.error('DB Error fetching reels:', fetchError);
      return NextResponse.json({ error: 'DB Fetch Error' }, { status: 500 });
    }

    let updatedCount = 0;

    // 4. Update the database in chunks to avoid overwhelming Supabase or hitting Vercel timeouts
    const BATCH_SIZE = 50;
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const batchItems = items.slice(i, i + BATCH_SIZE);
      
      const updatePromises = batchItems.map(async (igData: any) => {
        // Find matching reel in our database
        const reel = dbReels.find(
          (r) => 
            r.url === igData.url || 
            r.url === igData.inputUrl || 
            (igData.shortCode && r.url.includes(igData.shortCode))
        );

        if (reel) {
          const newViews = igData.videoPlayCount || igData.videoViewCount || igData.viewCount || Number(reel.views) || 0;
          const newLikes = igData.likesCount || Number(reel.likes) || 0;
          const newComments = igData.commentsCount || Number(reel.comments) || 0;

          // Only update if counts are greater to avoid reverting data
          if (newViews > (Number(reel.views) || 0) || newViews > 0) {
            const { error: updateError } = await supabase
              .from('reels')
              .update({ views: newViews, likes: newLikes, comments: newComments })
              .eq('id', reel.id);

            if (!updateError) {
              return true;
            } else {
              console.error(`Failed to update reel ${reel.id}:`, updateError);
            }
          }
        }
        return false;
      });

      const results = await Promise.all(updatePromises);
      updatedCount += results.filter(Boolean).length;
    }

    return NextResponse.json({ success: true, totalProcessed: items.length, updatedCount });

  } catch (error: any) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
