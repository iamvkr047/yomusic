import { parseAutoComplete, parseAutoCompleteMusic } from "./parsers/autoCompleteParser";
import {
  parseComments,
  parseCommentsNext,
  parseCommentsToken,
  parseSubthreads,
} from "./parsers/commentsParser";
import { parseMusicData } from "./parsers/musicDataParser";
import { parsePlaylistVideosNext } from "./parsers/playlistVideosNextParser";
import { parsePlaylistVideos } from "./parsers/playlistVideosParser";
import {
  parseRadioPlaylistNext,
  parseRadioPlaylistVideos,
} from "./parsers/radioPlaylistParser";
import { parseSearchResultsNext } from "./parsers/searchNextParser";
import { parseSearchResults } from "./parsers/searchParser";
import { parseVideoDetails } from "./parsers/videoDetailsParser";
import { PlaylistType } from "./types_api";
import { getmClient, isShortRDPlaylist, isShortRDToken } from "./utils";
import { getYoutubeInitData } from "./ytInitExtractor";

const MUSIC_CHANNEL_URL =
  "https://www.youtube.com/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ";
const PLAYLIST_BASE_URL = "https://www.youtube.com/playlist?list=";

class YTApi {
  private country = "IN";
  constructor(country?: string) {
    if (country) {
      this.country = country;
    }
  }

  public setCountry(country: string) {
    this.country = country.toUpperCase();
  }

  public async getMusicHomeFeed() {
    const initResult = await getYoutubeInitData(
      MUSIC_CHANNEL_URL,
      this.country
    );
    if (initResult == null || initResult.initData == null) {
      console.log("Failed to fetch YouTube data");
      return null;
    }

    const result = parseMusicData(initResult.initData);
    if (result == null) {
      console.log("Failed to parse YouTube music data");
      return null;
    }
    return result;
  }

  public async getPlaylistVideos(playlistId: string) {
    if (isShortRDPlaylist(playlistId)) {
      return this.getShortRDPlaylistVideos(playlistId);
    }
    try {
      const url = PLAYLIST_BASE_URL + playlistId;

      const initResult = await getYoutubeInitData(url, this.country);
      if (initResult == null || initResult.initData == null) {
        throw new Error("Failed to fetch playlist data");
      }

      const playlist = parsePlaylistVideos(initResult.initData);
      if (playlist == null) {
        throw new Error("Failed to parse playlist data");
      }

      return {
        playlist,
        context: initResult.context,
        apiToken: initResult.apiToken,
      };
    } catch (error) {
      console.log(
        "Error fetching playlist videos: " + (error as Error).message
      );
      return null;
    }
  }

  public async getShortRDPlaylistVideos(playlistId: string) {
    if (!isShortRDPlaylist(playlistId)) {
      throw new Error("Invalid short RD playlist ID: " + playlistId);
    }
    try {
      const url = PLAYLIST_BASE_URL + playlistId + "&playnext=1";

      const initResult = await getYoutubeInitData(url, this.country);
      if (initResult == null || initResult.initData == null) {
        throw new Error("Failed to fetch YouTube radio data");
      }

      const playlist = parseRadioPlaylistVideos(
        initResult.initData,
        playlistId
      );
      if (playlist == null) {
        throw new Error("Failed to parse YouTube radio playlist");
      }

      return {
        playlist,
        context: initResult.context,
        apiToken: initResult.apiToken,
      };
    } catch (error) {
      console.log(
        "Error in getShortRDPlaylistVideos: " + (error as Error).message
      );
      return null;
    }
  }

  public async getPlaylistVideosNext(
    token: string,
    clientContext: any,
    apiToken: string
  ) {
    if (isShortRDToken(token)) {
      return this.getNextShortRD(token, clientContext, apiToken);
    }
    try {
      const endpoint =
        "https://www.youtube.com/youtubei/v1/browse?key=" + apiToken;
      const payload = {
        context: clientContext ?? {},
        continuation: token,
      };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Next page request failed: " + response.status);
      }

      const json = await response.json();
      const result = parsePlaylistVideosNext(json);
      if (result == null) {
        throw new Error("Failed to parse continuation items");
      }

      return result;
    } catch (error) {
      console.log(
        "Error in getPlaylistVideosNext: " + (error as Error).message
      );
      return null;
    }
  }

  public async getNextShortRD(
    token: string,
    clientContext: any,
    apiToken: string
  ) {
    try {
      const tokenObj = JSON.parse(token);
      const params: string = tokenObj.params ?? "";
      const playlistId: string = tokenObj.playlistId ?? "";
      const playlistIndex: number = tokenObj.playlistIndex ?? 0;
      const videoId: string = tokenObj.videoId ?? "";

      const endpoint =
        "https://www.youtube.com/youtubei/v1/get_watch?key=" + apiToken;
      const payload = {
        context: clientContext ?? {},
        watchNextRequest: {
          params,
          playlistId,
          playlistIndex,
          racyCheckOk: false,
          videoId,
        },
      };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Next radio page request failed: " + response.status);
      }

      const responseText = await response.text();
      const result = parseRadioPlaylistNext(responseText, token);
      if (result == null) {
        throw new Error("Failed to parse radio continuation items");
      }

      return result;
    } catch (error) {
      console.log("Error in getNextShortRD: " + (error as Error).message);
      return null;
    }
  }

  public async validatePlaylistLink(
    searchQuery: string
  ): Promise<PlaylistType | null> {
    // Extract playlist ID from the URL to check for radio playlists
    try {
      const urlObj = new URL(searchQuery);
      const listParam = urlObj.searchParams.get("list");

      // Radio playlists (RD*) cannot be validated via oEmbed — fetch them directly
      if (listParam && listParam.startsWith("RD")) {
        if (isShortRDPlaylist(listParam)) {
          const result = await this.getShortRDPlaylistVideos(listParam);
          return result ? result.playlist : null;
        } else {
          const result = await this.getPlaylistVideos(listParam);
          return result ? result.playlist : null;
        }
      }
    } catch {
      // URL parsing failed — fall through to oEmbed validation
    }

    // Standard playlists (PL*) — validate via oEmbed
    try {
      const encodedUrl = encodeURIComponent(searchQuery);
      const oembedUrl =
        "https://www.youtube.com/oembed?url=" + encodedUrl + "&format=json";

      const response = await fetch(oembedUrl);
      if (!response.ok) {
        console.log("validatePlaylistLink: Invalid Link");
        return null;
      }

      const data = await response.json();
      const title: string = data.title ?? "";
      const thumbnail: string = data.thumbnail_url ?? "";
      const channel: string = data.author_name ?? "";
      const html: string = data.html ?? "";

      // Extract playlist ID from the oEmbed HTML embed code
      let playlistId: string | null = null;
      if (html.includes("list=")) {
        const idx = html.indexOf("list=");
        const sub = html.substring(idx + 5);
        const end = Math.min(
          ...[sub.indexOf("&"), sub.indexOf('"'), sub.indexOf("'")].filter(
            (i) => i !== -1
          )
        );
        playlistId = end !== Infinity ? sub.substring(0, end) : sub;
      }

      // Fallback: try the original URL's query param
      if (!playlistId) {
        try {
          playlistId = new URL(searchQuery).searchParams.get("list");
        } catch {}
      }

      if (!playlistId) {
        console.log("validatePlaylistLink: Could not extract playlist ID");
        return null;
      }

      return {
        playlistId,
        title,
        thumbnail,
        channel,
        isCustomChannel: false,
        videoItems: { items: [], nextPage: "" },
      };
    } catch (error) {
      console.log(
        "Error validating playlist link: " + (error as Error).message
      );
      return null;
    }
  }

  public async getAutoCompleteSearch(query: string) {
    try {
      const encodedQuery = encodeURIComponent(query);
      const url =
        "https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&q=" +
        encodedQuery;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Autocomplete request failed");
      }

      const text = await response.text();
      const suggestions = parseAutoComplete(text);
      return suggestions;
    } catch (error) {
      console.log(
        "Error in getAutoCompleteSearch: " + (error as Error).message
      );
      return null;
    }
  }

  public async search(term: string) {
    try {
      const encodedTerm = encodeURIComponent(term);
      const searchUrl =
        "https://www.youtube.com/results?search_query=" + encodedTerm;

      const initResult = await getYoutubeInitData(searchUrl, this.country);
      if (initResult == null || initResult.initData == null) {
        throw new Error("Failed to fetch search results");
      }

      const result = parseSearchResults(initResult.initData);
      return {
        result,
        context: initResult.context,
        apiToken: initResult.apiToken,
      };
    } catch (error) {
      console.log("Error in search: " + (error as Error).message);
      return null;
    }
  }

  public async getSearchNext(
    token: string,
    clientContext: any,
    apiToken: string
  ) {
    try {
      const endpoint =
        "https://www.youtube.com/youtubei/v1/search?key=" + apiToken;
      const payload = {
        context: clientContext ?? {},
        continuation: token,
      };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Search next page failed: " + response.status);
      }

      const json = await response.json();
      const result = parseSearchResultsNext(json);
      return result;
    } catch (error) {
      console.log("Error in getSearchNext: " + (error as Error).message);
      return null;
    }
  }

  /** COMMENTS */
  /** video top level comments */
  public async getVideoComments(videoId: string) {
    try {
      // 1. get video response and extract comments token
      const res = await getYoutubeInitData(
        `https://www.youtube.com/watch?v=${videoId}?&app=desktop`
      );
      if (!res) {
        throw new Error("fetch failed");
      }
      const tokenResult = parseCommentsToken(res.initData);
      if (!tokenResult) {
        throw new Error("cannot parse token");
      }
      const { token, total } = tokenResult;
      // 2. using this token get actual initial comments:
      const resComments = await fetch(
        `https://www.youtube.com/youtubei/v1/next?prettyPrint=false&alt=json&key=${res.apiToken}`,
        {
          headers: {
            accept: "*/*",
            "content-type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({
            context: res.context,
            continuation: token,
          }),
        }
      );
      const commentsData = await resComments.json();
      // 3. now parse data to proper formatted comments list:
      const commentsResult = parseComments(commentsData);
      if (!commentsData) {
        throw new Error("cannot parse comment list");
      }
      return {
        commentsResult,
        total,
        context: res.context,
        apiToken: res.apiToken,
      };
    } catch (error) {
      console.log("Error in getVideoComments: " + (error as Error).message);
      return null;
    }
  }

  /** video top level comments next batch */
  public async getVideoCommentsNext(
    token: string,
    clientContext: any,
    apiToken: string
  ) {
    try {
      const resComments = await fetch(
        `https://www.youtube.com/youtubei/v1/next?prettyPrint=false&alt=json&key=${apiToken}`,
        {
          headers: {
            accept: "*/*",
            "content-type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({
            context: clientContext,
            continuation: token,
          }),
        }
      );
      const commentsData = await resComments.json();
      const commentsResult = parseCommentsNext(commentsData);
      if (!commentsResult) {
        throw new Error("cannot parse next comment list");
      }
      return commentsResult;
    } catch (error) {
      console.log("Error in getVideoComments: " + (error as Error).message);
      return null;
    }
  }

  /** video comments have replies or subthreads
   * using subthread token, get replies
   * replies generally do not have further subthread/replies
   * so subthread or reply token will be mostly empty as expected.
   * max limit of reply is 20 at oce, if more, it will provide nextPageToken
   * use next page token in this same function to fetch more replies
   */
  public async getVideoCommentsSubThreads(
    token: string,
    clientContext: any,
    apiToken: string
  ) {
    const resComments = await fetch(
      `https://www.youtube.com/youtubei/v1/next?prettyPrint=false&alt=json&key=${apiToken}`,
      {
        headers: {
          accept: "*/*",
          "content-type": "application/json",
        },
        method: "POST",
        body: JSON.stringify({
          context: clientContext,
          continuation: token,
        }),
      }
    );
    const subThreadsData = await resComments.json();
    try {
      const commentsResult = parseSubthreads(subThreadsData);
      if (!commentsResult) {
        throw new Error("failed main");
      }
      return commentsResult;
    } catch (error) {
      console.log((error as Error).message);
      return null;
    }
  }

  public async getVideoDetails(videoId:string){
    try {
      const initResult = await getYoutubeInitData(`https://www.youtube.com/watch?v=${videoId}`, this.country);
      if (initResult == null || initResult.initData == null) {
        throw new Error("Failed to fetch playlist data");
      }
      const videoDetails = parseVideoDetails(initResult.playerData, initResult.initData)
      return {
        videoDetails,
      };
    } catch (error) {
      console.log("Error in getVideoAndChannelDetails: " + (error as Error).message);
      return null;
    }
  }

  // get music search suggestion - so sugession are more of music:
  public async getAutoCompleteMusicSearch(query: string) {
    try {
      const url = `https://music.youtube.com/youtubei/v1/music/get_search_suggestions?prettyPrint=false`;

      const response = await fetch(url, {
        method:"POST",
        body: JSON.stringify({
          input:query,
          ...getmClient(this.country)
        })
      });
      if (!response.ok) {
        throw new Error("Autocomplete request failed");
      }

      const json = await response.json();
      let suggestions = parseAutoCompleteMusic(json);
      // if music sugession is empty, fallback to yt for wide range search 
      if (!suggestions || suggestions.length <= 0) {
        const ytSearchSugg = await this.getAutoCompleteSearch(encodeURIComponent(query));
        suggestions = ytSearchSugg;
      }
      return suggestions;
    } catch (error) {
      console.log(
        "Error in getAutoCompleteMusicSearch: " + (error as Error).message
      );
      return null;
    }
  }
}

export const Yt = new YTApi();
