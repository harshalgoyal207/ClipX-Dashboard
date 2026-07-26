import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const APIFY_TOKEN = process.env.APIFY_API_TOKEN;

export const maxDuration = 60; // Max allowed on Vercel Hobby
export const dynamic = 'force-dynamic'; // Prevent static generation

export async function GET(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ success: false, message: 'Missing DB configuration' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '5', 10), 10); // Default 5 reels per invocation to fit in 10s Vercel limit
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const authHeader = request.headers.get('authorization');
    // If CRON_SECRET and Authorization header are present, validate them. Otherwise allow manual execution.
    if (process.env.CRON_SECRET && authHeader && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Fetch total count & chunked reels
    const { data: allReels, error: fetchError } = await supabase
      .from('reels')
      .select('*')
      .not('status', 'eq', 'Draft')
      .order('created_at', { ascending: false });

    if (fetchError || !allReels) throw new Error(`DB error: ${fetchError?.message}`);

    const totalReels = allReels.length;
    const currentChunk = allReels.slice(offset, offset + limit);
    const nextOffset = offset + currentChunk.length;
    const hasMore = nextOffset < totalReels;

    const updatedReels: any[] = [];
    const igReels = currentChunk.filter((r) => r.platform === 'Instagram');
    const nonIgReels = currentChunk.filter((r) => r.platform !== 'Instagram');

    // 1. Process Instagram Reels (Apify + HTML Embed Fallback)
    for (const reel of igReels) {
      let newViews = Number(reel.views) || 0;
      let newLikes = Number(reel.likes) || 0;
      let newComments = Number(reel.comments) || 0;

      let scraped = false;

      // Try Apify if token is set
      if (APIFY_TOKEN) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 6000);

          const apifyUrl = `https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;
          const apifyRes = await fetch(apifyUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ directUrls: [reel.url], resultsType: "details" }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (apifyRes.ok) {
            const items = await apifyRes.json();
            if (Array.isArray(items) && items.length > 0) {
              const igData = items[0];
              newViews = igData.videoPlayCount || igData.videoViewCount || igData.viewCount || newViews;
              newLikes = igData.likesCount || newLikes;
              newComments = igData.commentsCount || newComments;
              scraped = true;
            }
          }
        } catch (e: any) {
          console.error("Apify IG Error:", e?.message);
        }
      }

      // Fallback: Free Instagram Embed HTML Scraper
      if (!scraped) {
        try {
          const embedUrl = reel.url.replace(/\/$/, '') + '/embed/captioned/';
          const embedRes = await fetch(embedUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            signal: AbortSignal.timeout(3000)
          });
          if (embedRes.ok) {
            const html = await embedRes.text();
            const likesMatch = html.match(/([\d,]+)\s+likes/i);
            const viewsMatch = html.match(/([\d,]+)\s+views/i);

            if (likesMatch) newLikes = parseInt(likesMatch[1].replace(/,/g, ''), 10);
            if (viewsMatch) newViews = parseInt(viewsMatch[1].replace(/,/g, ''), 10);
          }
        } catch (e) {
          console.error("IG Embed Scraper Error:", e);
        }
      }

      // Update Database
      const { error: updateError } = await supabase
        .from('reels')
        .update({ views: newViews, likes: newLikes, comments: newComments })
        .eq('id', reel.id);

      if (!updateError) {
        updatedReels.push({ id: reel.id, url: reel.url, views: newViews, likes: newLikes });
      }
    }

    // 2. Process non-Instagram Reels (YouTube / TikTok)
    for (const reel of nonIgReels) {
      let newViews = Number(reel.views) || 0;
      let newLikes = Number(reel.likes) || 0;
      let newComments = Number(reel.comments) || 0;

      if (reel.platform === 'YouTube') {
        try {
          const res = await fetch(reel.url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(3000) });
          const html = await res.text();
          const viewMatch = html.match(/"viewCount":"(\d+)"/);
          const likeMatch = html.match(/"defaultText":\{"accessibility":\{"accessibilityData":\{"label":"(.*?) likes"/);
          
          if (viewMatch) newViews = parseInt(viewMatch[1], 10);
          if (likeMatch) newLikes = parseInt(likeMatch[1].replace(/,/g, ''), 10);
        } catch (e) {
          console.error("YouTube Fetch Error:", e);
        }
      } else if (reel.platform === 'TikTok') {
        try {
          const res = await fetch(reel.url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(3000) });
          const html = await res.text();
          const playMatch = html.match(/"playCount":(\d+)/);
          const likeMatch = html.match(/"diggCount":(\d+)/);
          
          if (playMatch) newViews = parseInt(playMatch[1], 10);
          if (likeMatch) newLikes = parseInt(likeMatch[1], 10);
        } catch (e) {
          console.error("TikTok Fetch Error:", e);
        }
      }

      if (newViews > (Number(reel.views) || 0) || newViews > 0) {
        const { error: updateError } = await supabase
          .from('reels')
          .update({ views: newViews, likes: newLikes, comments: newComments })
          .eq('id', reel.id);

        if (!updateError) {
          updatedReels.push({ id: reel.id, views: newViews });
        }
      }
    }

    return NextResponse.json({
      success: true,
      totalReels,
      offset,
      limit,
      processedInChunk: currentChunk.length,
      updatedCount: updatedReels.length,
      hasMore,
      nextOffset: hasMore ? nextOffset : null,
      nextUrl: hasMore ? `https://clipxdashboard.vercel.app/api/cron/update-views?limit=${limit}&offset=${nextOffset}` : null,
      data: updatedReels
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}


