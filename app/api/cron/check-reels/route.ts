import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// Mock function to simulate fetching current totals from API
async function fetchCurrentTotals(channelLink: string) {
  // In a real application, you would use:
  // const apiKey = process.env.API_KEY_APIFY;
  // const response = await fetch(`https://api.apify.com/v2/actor-tasks/some-task/runs?token=${apiKey}&url=${channelLink}`);
  // return { total_posts: data.totalPosts, total_views: data.totalViews };

  console.log(`Cron: Fetching current totals for ${channelLink}...`);

  // Simulate an API response where numbers have increased slightly
  return {
    total_posts: 122, // e.g. 2 new posts
    total_views: 1550000 // e.g. 50k new views
  };
}

export async function GET(request: Request) {
  try {
    // 1. Fetch all editors who have a channel_link
    const { data: editors, error: editorsError } = await supabase.from('editors').select('*');
    
    if (editorsError || !editors) {
      throw new Error("Failed to fetch editors from Supabase");
    }

    let totalUpdated = 0;

    // 2. Iterate through editors and fetch new totals
    for (const editor of editors) {
      if (editor.channel_link) {
        const newStats = await fetchCurrentTotals(editor.channel_link);
        
        // 3. Update the editor row in database
        const { error: updateError } = await supabase
          .from('editors')
          .update({
            total_posts: newStats.total_posts,
            total_views: newStats.total_views
          })
          .eq('id', editor.id);

        if (updateError) {
          console.error(`Failed to update cron stats for editor ${editor.id}:`, updateError);
        } else {
          totalUpdated++;
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Cron job executed successfully. Scanned ${editors.length} accounts and updated stats for ${totalUpdated} editors.` 
    });
  } catch (error) {
    console.error("Cron Error:", error);
    return NextResponse.json({ success: false, error: 'Failed to run cron job' }, { status: 500 });
  }
}
