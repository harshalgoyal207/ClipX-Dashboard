import { NextResponse } from 'next/server';
import { ApifyClient } from 'apify-client';
import { createClient } from '@supabase/supabase-js';

const apifyClient = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
});

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: Request) {
    return handleScrape(null);
}

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => ({}));
        return handleScrape(body.editorId);
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}

async function handleScrape(editorId: string | null) {
    try {
        // Fetch editors
        let editorsQuery = supabase.from('editors').select('*');
        if (editorId) {
            editorsQuery = editorsQuery.eq('id', editorId);
        }

        const { data: editors, error: editorsError } = await editorsQuery;
        
        if (editorsError || !editors || editors.length === 0) {
            return NextResponse.json({ error: 'Editors not found' }, { status: 404 });
        }

        const newEditorUrls: string[] = [];
        const existingEditorUrls: string[] = [];

        // Determine which editors are new vs existing by checking if they have any reels
        for (const editor of editors) {
            let link = (editor.channel_link || '').trim();
            if (!link) continue;

            const { count } = await supabase
                .from('reels')
                .select('*', { count: 'exact', head: true })
                .eq('editor_id', editor.id);

            if (count === 0) {
                newEditorUrls.push(link);
            } else {
                existingEditorUrls.push(link);
            }
        }

        if (newEditorUrls.length === 0 && existingEditorUrls.length === 0) {
            return NextResponse.json({ error: 'No valid Instagram URLs found in channel_link' }, { status: 400 });
        }

        let allItems: any[] = [];

        // Run for NEW editors (Scrape ALL)
        if (newEditorUrls.length > 0) {
            const runNew = await apifyClient.actor("apify/instagram-reel-scraper").call({
                includeDownloadedVideo: false,
                includeSharesCount: false,
                includeTranscript: false,
                skipPinnedPosts: false,
                skipTrialReels: false,
                resultsLimit: 200,
                username: newEditorUrls,
            });
            const { items } = await apifyClient.dataset(runNew.defaultDatasetId).listItems();
            allItems = allItems.concat(items);
        }

        // Run for EXISTING editors (Scrape only last 7 days)
        if (existingEditorUrls.length > 0) {
            const runExisting = await apifyClient.actor("apify/instagram-reel-scraper").call({
                includeDownloadedVideo: false,
                includeSharesCount: false,
                includeTranscript: false,
                skipPinnedPosts: false,
                skipTrialReels: false,
                resultsLimit: 30, 
                username: existingEditorUrls,
            });
            const { items } = await apifyClient.dataset(runExisting.defaultDatasetId).listItems();
            allItems = allItems.concat(items);
        }

        let updatedViewsCount = 0;
        let newReelsCount = 0;
        let skippedReels = 0;
        const unmatchedUsernames = new Set<string>();

        // 1. Group JSON items by username to process in bulk
        const itemsByUsername = new Map<string, any[]>();
        for (const item of allItems) {
            const ownerUsername = item.ownerUsername;
            if (!ownerUsername) continue;
            if (!itemsByUsername.has(ownerUsername)) {
                itemsByUsername.set(ownerUsername, []);
            }
            itemsByUsername.get(ownerUsername)!.push(item);
        }

        // 2. Process per matched editor
        for (const [ownerUsername, items] of Array.from(itemsByUsername.entries())) {
            const editor = editors.find((e: any) => {
                const eName = e.name.toLowerCase().trim();
                const uName = String(ownerUsername).toLowerCase().trim();
                let eLink = (e.channel_link || '').toLowerCase().trim();
                
                let extractedUsername = '';
                if (eLink.includes('instagram.com/')) {
                   const parts = eLink.split('instagram.com/');
                   if (parts.length > 1) {
                     extractedUsername = parts[1].split('?')[0].split('/')[0];
                   }
                }
                
                return eName === uName || 
                       eName.replace(/\s+/g, '_') === uName || 
                       eName.replace(/\s+/g, '') === uName || 
                       extractedUsername === uName || 
                       eLink.endsWith(`/${uName}`) || 
                       eLink.endsWith(`/${uName}/`);
            });

            if (editor) {
                // Fetch all existing reels for this editor in ONE go
                const { data: existingReels } = await supabase
                    .from('reels')
                    .select('id, url, views')
                    .eq('editor_id', editor.id);

                const existingReelsMap = new Map<string, any>();
                if (existingReels) {
                    for (const r of existingReels) {
                        existingReelsMap.set(r.url, r);
                    }
                }

                const urlsToInsert = new Set<string>();
                const newReelsToInsert = [];
                const updates = [];

                for (const item of items) {
                    const reelUrl = item.url;
                    if (!reelUrl) continue;

                    const parsedViews = parseInt(item.videoPlayCount || item.viewCount || item.views || item.playCount || 0, 10);
                    const views = isNaN(parsedViews) ? 0 : parsedViews;
                    const title = item.caption || item.title || '';
                    const playUrl = item.videoUrl || item.displayUrl || '';

                    const existingReel = existingReelsMap.get(reelUrl);
                    if (existingReel) {
                        if (views > existingReel.views) {
                            updates.push(
                                supabase.from('reels').update({ views }).eq('id', existingReel.id).then(({ error }) => {
                                    if (error) console.error('Update error:', error);
                                    return { error };
                                })
                            );
                            updatedViewsCount++;
                        }
                    } else {
                        if (!urlsToInsert.has(reelUrl)) {
                            urlsToInsert.add(reelUrl);
                            newReelsToInsert.push({
                                editor_id: editor.id,
                                url: reelUrl,
                                title: title,
                                views: views,
                                play_url: playUrl
                            });
                        } else {
                            skippedReels++;
                        }
                    }
                }

                // Run updates in chunks of 50 to avoid connection limits
                for (let i = 0; i < updates.length; i += 50) {
                    const results = await Promise.all(updates.slice(i, i + 50));
                    for (const res of results) {
                        if (res && res.error) throw new Error(`Update failed: ${res.error.message}`);
                    }
                }

                // Bulk insert new reels in chunks of 1000
                if (newReelsToInsert.length > 0) {
                    const chunkSize = 1000;
                    for (let i = 0; i < newReelsToInsert.length; i += chunkSize) {
                        const chunk = newReelsToInsert.slice(i, i + chunkSize);
                        const { error } = await supabase.from('reels').insert(chunk);
                        if (error) {
                            throw new Error(`Insert failed: ${error.message}`);
                        }
                        newReelsCount += chunk.length;
                    }
                }
            } else {
                unmatchedUsernames.add(ownerUsername);
            }
        }

        // Recalculate totals for the editors
        for (const editor of editors) {
            const { data: allReels } = await supabase
                .from('reels')
                .select('views')
                .eq('editor_id', editor.id);
                
            if (allReels) {
                const totalViews = allReels.reduce((sum, reel) => sum + (reel.views || 0), 0);
                const totalPosts = allReels.length;

                await supabase
                    .from('editors')
                    .update({ total_views: totalViews, total_posts: totalPosts })
                    .eq('id', editor.id);
            }
        }

        return NextResponse.json({ 
            success: true, 
            message: `Scraped successfully. Added ${newReelsCount} new reels and updated views for ${updatedViewsCount} existing reels.` 
        });

    } catch (error: any) {
        console.error('Error in scrape-reels:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
