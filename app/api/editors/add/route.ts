import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

async function fetchAccountTotals(channelLink: string) {
  const apiKey = process.env.APIFY_API_TOKEN;
  if (!apiKey) {
    console.warn("APIFY_API_TOKEN is missing. Returning 0s.");
    return { total_posts: 0, total_views: 0 };
  }

  try {
    console.log(`Fetching stats from Apify for ${channelLink}...`);

    // Parse the username out of the URL (e.g., https://instagram.com/username)
    let username = channelLink;
    try {
      const urlObj = new URL(channelLink);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length > 0) {
        username = pathParts[0];
      }
    } catch (e) {
      // If it's not a valid URL, assume they just typed the username
      username = channelLink.replace('@', '');
    }

    // Call Apify Instagram Profile Scraper (run synchronously and get dataset)
    const response = await fetch(
      `https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [username] })
      }
    );

    if (!response.ok) {
      console.error("Apify error:", await response.text());
      return { total_posts: 0, total_views: 0 };
    }

    const data = await response.json();
    if (data && data.length > 0) {
      const profile = data[0];
      const postsCount = profile.postsCount || 0;
      
      // Instagram doesn't natively expose "Total Profile Views" like YouTube does.
      // So we will estimate it by summing the views of the latest posts that the scraper grabbed.
      let totalViews = 0;
      if (profile.latestPosts && Array.isArray(profile.latestPosts)) {
        totalViews = profile.latestPosts.reduce((acc: number, post: any) => {
          return acc + (post.videoViewCount || post.playCount || post.viewCount || 0);
        }, 0);
      }

      return {
        total_posts: postsCount,
        total_views: totalViews
      };
    }
  } catch (err) {
    console.error("Failed to fetch from Apify:", err);
  }

  return { total_posts: 0, total_views: 0 };
}

export async function POST(request: Request) {
  try {
    const editorData = await request.json();
    
    let initialStats = { total_posts: 0, total_views: 0 };
    if (editorData.channel_link) {
      initialStats = await fetchAccountTotals(editorData.channel_link);
    }
    
    const editorToInsert = {
      ...editorData,
      total_posts: initialStats.total_posts,
      total_views: initialStats.total_views
    };

    // 1. Add Editor to the database with initial totals
    const { data: newEditor, error: editorError } = await supabase
      .from('editors')
      .insert([editorToInsert])
      .select()
      .single();

    if (editorError || !newEditor) {
      return NextResponse.json({ success: false, error: editorError?.message }, { status: 400 });
    }

    return NextResponse.json({ 
      success: true, 
      editor: newEditor,
      message: `Editor added successfully with starting totals of ${initialStats.total_posts} posts and ${initialStats.total_views} views.` 
    });
  } catch (error) {
    console.error("API Error adding editor:", error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
