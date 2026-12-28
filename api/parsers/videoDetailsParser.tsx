export const parseVideoDetails = (playerData: any,initData:any) => {
    const { videoId, title, lengthSeconds, channelId, shortDescription, viewCount, author } = playerData.videoDetails;
    const { category, publishDate, likeCount } = playerData.microformat.playerMicroformatRenderer;
    // get channel related details:
    const k = initData.contents.twoColumnWatchNextResults.results.results.contents;
    // need to find videoSecondaryInfoRenderer tab:
    let  videoOwnerRenderer:any = null;
    k.forEach((element:any) => {
        if (element.videoSecondaryInfoRenderer) {
            // this is the tab
            videoOwnerRenderer = element.videoSecondaryInfoRenderer.owner.videoOwnerRenderer;
        }
    });
    let urls: string[] = [];
    if (videoOwnerRenderer.attributedTitle ||videoOwnerRenderer.avatarStack ) {
        // collaborated channel
        const {avatars} = videoOwnerRenderer.avatarStack.avatarStackViewModel;
        urls = avatars.map((a:any)=>a.avatarViewModel.image.sources[0].url)
    }else if(videoOwnerRenderer.thumbnail){
        urls = [videoOwnerRenderer.thumbnail.thumbnails[1].url];
    }
    
    return {
        videoId,
        title,
        duration: lengthSeconds,
        shortDescription,
        viewCount,
        category,
        publishDate,
        likeCount,
        channel:author,
        channelId,
        channelThumbnail: urls,
        subscriberCountText:videoOwnerRenderer.subscriberCountText ? videoOwnerRenderer.subscriberCountText.simpleText : '', // '525k subscribers'
    }
}