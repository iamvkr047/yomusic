export interface YoutubeInitData {
  initdata: any;
  apiToken: string;
  context: any;
  playerData: any;
}

export type VideoType = {
  videoId: string;
  title: string;
  duration: number; // seconds
  channel: string;
};

export type PlaylistType = {
  playlistId: string;
  thumbnail: string;
  title: string;
  channel: string;
  isCustomChannel: boolean; // always false
  videoItems: {
    items: VideoType[];
    nextPage: string;
  };
  total?: number;
};

export type SearchType = {
  contents: { data: VideoType | PlaylistType | ChannelType; type: 'video' | 'playlist' | 'channel' }[];
  nextPage: string;
};

export type homeSongsType = {
  music?: {
    title: string;
    content: {
      videoId: string;
      title: string;
    }[];
  }[];
  albums?: {
    title: string;
    content: {
      playlistId: string;
      title: string;
      thumbnail: string;
    }[];
  }[];
};


export type CommentsType = {
  commentId: string;
  content: string;
  publishedTime: string;
  author: string;
  avatar: string;
  channelId: string;
  likesCount: string;
  replyCount: string;
  subThreadToken: string;
};

export type ChannelType = {
  channelId: string;
  title: string;
  thumbnail: string;
  videoCountText: string;
};
