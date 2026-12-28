import { CommentsType } from "../types_api";
export const parseCommentsToken = (
  initdata: any,
  sort: "top" | "newest" = "top" // by default is top
) => {
  const engagementPanels = initdata.engagementPanels;
  let targetPanel: any = null;
  for (const pl of engagementPanels) {
    const tid = pl.engagementPanelSectionListRenderer.targetId;
    if (tid && tid.includes("comment")) {
      // probably this is a targte comment pannel:
      targetPanel =
        pl.engagementPanelSectionListRenderer.header
          .engagementPanelTitleHeaderRenderer;
      break;
    }
  }
  if (!targetPanel) {
    return null;
  }
  const totalText: string = targetPanel.contextualInfo.runs[0].text;
  console.log({ totalText });
  const TOP_token: string =
    targetPanel.menu.sortFilterSubMenuRenderer.subMenuItems[0].serviceEndpoint
      .continuationCommand.token;
  console.log({ TOP_token });
  const Newest_token: string =
    targetPanel.menu.sortFilterSubMenuRenderer.subMenuItems[1].serviceEndpoint
      .continuationCommand.token;
  console.log({ Newest_token });
  return {
    total: totalText,
    token: sort === "top" ? TOP_token : Newest_token,
  };
};

export const parseComments = (initdata: any) => {
  let nextPageToken = "";
  const cMap = new Map<string, string>([]);

  try {
    const continuationItems =
      initdata.onResponseReceivedEndpoints[1].reloadContinuationItemsCommand
        .continuationItems; //[21]
    
        // fs.writeFileSync("./continuationItems.json",JSON.stringify(continuationItems),{encoding:"utf8"})

    continuationItems.forEach(
      (
        c: { commentThreadRenderer: any; continuationItemRenderer: any },
        i: number
      ) => {
        // console.log(c.commentThreadRenderer);
        console.log("=========itr:", i);
        if (c.commentThreadRenderer) {
          const ID =
            c.commentThreadRenderer.commentViewModel.commentViewModel.commentId;
            
          if (c.commentThreadRenderer.replies) {
            // subthread are either in 'subThreads' or 'contents'
            let subThreads = c.commentThreadRenderer.replies.commentRepliesRenderer.subThreads;
            if (!subThreads) {
                // maybe in contents
                subThreads = c.commentThreadRenderer.replies.commentRepliesRenderer.contents;
            }
            if (!subThreads) {
                console.log("cannot find subthread in replies");
            }else{
                // only proceed with valid subthreads
                const token = subThreads[0].continuationItemRenderer.continuationEndpoint
                    .continuationCommand.token;
                cMap.set(ID, token);
            }
          }
        } else if (c.continuationItemRenderer) {
          nextPageToken =
            c.continuationItemRenderer.continuationEndpoint.continuationCommand
              .token;
        }
      }
    );

    const mutations = initdata.frameworkUpdates.entityBatchUpdate.mutations;
    const commentsDataList: CommentsType[] = [];
    mutations.forEach((element:any) => {
      if (
        element.payload.commentEntityPayload &&
        element.payload.commentEntityPayload.properties
      ) {
        // is a comment item:
        const properties = element.payload.commentEntityPayload.properties;
        const author = element.payload.commentEntityPayload.author;
        const toolbar = element.payload.commentEntityPayload.toolbar;
        commentsDataList.push({
          commentId: properties.commentId,
          content: properties.content.content,
          publishedTime: properties.publishedTime,
          author: author.displayName,
          avatar: author.avatarThumbnailUrl,
          channelId: author.channelId,
          likesCount: toolbar.likeCountLiked,
          replyCount: toolbar.replyCount,
          subThreadToken: cMap.get(properties.commentId) || "",
        });
      }
    });

    return {
      commentsDataList,
      nextPageToken,
    };
  } catch (error) {
    console.log("ERROR:", (error as Error).message);
    return null;
  }
};

export const parseCommentsNext = (initdata: any) => {
  let nextPageToken = "";
  const cMap = new Map<string, string>([]);

  try {
    const continuationItems =
      initdata.onResponseReceivedEndpoints[0].appendContinuationItemsAction
        .continuationItems; //[21]
    
        // fs.writeFileSync("./continuationItems.json",JSON.stringify(continuationItems),{encoding:"utf8"})

    continuationItems.forEach(
      (
        c: { commentThreadRenderer: any; continuationItemRenderer: any },
        i: number
      ) => {
        if (c.commentThreadRenderer) {
          const ID =
            c.commentThreadRenderer.commentViewModel.commentViewModel.commentId;
            
          if (c.commentThreadRenderer.replies) {
            // subthread are either in 'subThreads' or 'contents'
            let subThreads = c.commentThreadRenderer.replies.commentRepliesRenderer.subThreads;
            if (!subThreads) {
                // maybe in contents
                subThreads = c.commentThreadRenderer.replies.commentRepliesRenderer.contents;
            }
            if (!subThreads) {
                console.log("cannot find subthread in replies");
            }else{
                // only proceed with valid subthreads
                const token = subThreads[0].continuationItemRenderer.continuationEndpoint
                    .continuationCommand.token;
                cMap.set(ID, token);
            }
          }
        } else if (c.continuationItemRenderer) {
          nextPageToken =
            c.continuationItemRenderer.continuationEndpoint.continuationCommand
              .token;
        }
      }
    );

    const mutations = initdata.frameworkUpdates.entityBatchUpdate.mutations;
    const commentsDataList: CommentsType[] = [];
    mutations.forEach((element:any) => {
      if (
        element.payload.commentEntityPayload &&
        element.payload.commentEntityPayload.properties
      ) {
        // is a comment item:
        const properties = element.payload.commentEntityPayload.properties;
        const author = element.payload.commentEntityPayload.author;
        const toolbar = element.payload.commentEntityPayload.toolbar;
        commentsDataList.push({
          commentId: properties.commentId,
          content: properties.content.content,
          publishedTime: properties.publishedTime,
          author: author.displayName,
          avatar: author.avatarThumbnailUrl,
          channelId: author.channelId,
          likesCount: toolbar.likeCountLiked,
          replyCount: toolbar.replyCount,
          subThreadToken: cMap.get(properties.commentId) || "",
        });
      }
    });

    return {
      commentsDataList,
      nextPageToken,
    };
  } catch (error) {
    console.log("ERROR:", (error as Error).message);
    return null;
  }
};


export const parseSubthreads = (initdata: any) => {
    let nextPageToken = "";
  
    try {
      const continuationItems =
        initdata.onResponseReceivedEndpoints[0].appendContinuationItemsAction
          .continuationItems; //[21]
  
      continuationItems.forEach(
        (c: { commentThreadRenderer: any; continuationItemRenderer: any }) => {
          if (c.continuationItemRenderer) {
            nextPageToken =
              c.continuationItemRenderer.button.buttonRenderer.command
                .continuationCommand.token;
          }
        }
      );
  
      const mutations = initdata.frameworkUpdates.entityBatchUpdate.mutations;
      const commentsDataList: CommentsType[] = [];
      mutations.forEach((element:any) => {
        if (
          element.payload.commentEntityPayload &&
          element.payload.commentEntityPayload.properties
        ) {
          // is a comment item:
          const properties = element.payload.commentEntityPayload.properties;
          const author = element.payload.commentEntityPayload.author;
          const toolbar = element.payload.commentEntityPayload.toolbar;
          commentsDataList.push({
            commentId: properties.commentId,
            content: properties.content.content,
            publishedTime: properties.publishedTime,
            author: author.displayName,
            avatar: author.avatarThumbnailUrl,
            channelId: author.channelId,
            likesCount: toolbar.likeCountLiked,
            replyCount: toolbar.replyCount || "0",
            subThreadToken: "", // always empty for subthread
          });
        }
      });
  
      return {
        commentsDataList,
        nextPageToken,
      };
    } catch (error) {
      console.log("ERROR:", (error as Error).message);
      return null;
    }
  };
