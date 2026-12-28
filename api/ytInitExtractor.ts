const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export const getYoutubeInitData = async (
  url: string,
  country: string = "IN"
) => {
  try {
    const separator = url.includes("?") ? "&" : "?";
    const fullUrl = url + separator + "gl=" + country + "&app=desktop";
    const response = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "User-Agent": USER_AGENT,
        "Sec-Ch-Ua":
          '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
        "Sec-Ch-Ua-Mobile": "?0",
        "Sec-Ch-Ua-Platform": "Windows",
        Origin: "https://www.youtube.com",
        Referer: "https://www.youtube.com",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch");
    }

    const pageHtml = await response.text();
    return extractInitResult(pageHtml);
  } catch (error) {
    console.log("Network error: " + (error as Error).message);
    return null;
  }
};

const extractInitResult = (pageHtml: string) => {
  let initData = "";
  let apiToken = "";
  let context:any = "";
  let playerData = "";

  const ytInitData = pageHtml.split("var ytInitialData =");
  if (ytInitData && ytInitData.length > 1) {
    const data = ytInitData[1].split("</script>")[0].slice(0, -1);

    if (pageHtml.split("innertubeApiKey").length > 1) {
      const apiKeyPart = pageHtml.split("innertubeApiKey")[1];
      if (apiKeyPart) {
        apiToken = apiKeyPart.trim().split(",")[0].split('"')[2];
      }
    }

    if (pageHtml.split("INNERTUBE_CONTEXT").length > 1) {
      const contextPart = pageHtml.split("INNERTUBE_CONTEXT")[1];
      if (contextPart) {
        context = JSON.parse(contextPart.trim().slice(2, -2));
      }
    }

    initData = JSON.parse(data);

    try {
      const playerDataMatch = pageHtml.match(
        /ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;/
      );
      playerData = playerDataMatch ? JSON.parse(playerDataMatch[1]) : null;
    } catch (error) {}
    return { initData, apiToken, context, playerData };
  } else {
    console.log("Cannot parse YouTube initialization data");
    return null;
  }
};
