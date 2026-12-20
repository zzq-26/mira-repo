class ComicWalker extends ComicSource {
  name = "カドコミ";
  key = "comic_walker";
  version = "1.0.3";
  minAppVersion = "1.6.0";
  url = "https://cdn.jsdelivr.net/gh/zzq-26/mira-repo@master/comic_walker.js";

  api_key = "ytBrdQ2ZYdRQguqEusVLxQVUgakNnVht";

  latestVersion = "1.7.1";

  api_base = "https://mobileapp.comic-walker.com";

  get headers() {
    const headers = {
      "X-API-Environment-Key": this.api_key,
      "User-Agent": `BookWalkerApp/${this.latestVersion} (Android 13)`,
      "Host": "mobileapp.comic-walker.com",
      "Content-Type": "application/json"
    };
    const token = this.loadData("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  async refreshToken() {
    // 直接发请求，不走 this.request：request 在 unauthorized 时会回调
    // refreshToken，若此处再走 request 会无限递归刷 token（重试风暴）。
    const resp = await Network.post(
      `${this.api_base}/v1/users`,
      this.headers,
    );
    const res = JSON.parse(resp.body);
    const token = res?.resources?.access_token;
    if (!token) {
      throw new Error(
        `カドコミ获取令牌失败（状态码 ${resp.status}，${res?.code || ""} ${res?.message || ""}），请稍后重试或更新源`,
      );
    }
    this.saveData("token", token);
    return token;
  }

  async fetchLatestVersion() {
    try {
      const resp = await Network.get(
        "https://itunes.apple.com/lookup?bundleId=jp.co.bookwalker.cwapp.ios&country=jp",
      );
      if (resp.status == 200) {
        const v = JSON.parse(resp.body)?.results?.[0]?.version;
        if (v && /^[\d.]+$/.test(v)) this.latestVersion = v;
      }
    } catch (_) {}
  }

  async request(url, headers, method = "GET", data, retried = false) {
    let response;
    if (method === "GET") {
      response = await Network.get(url, headers);
    } else if (method === "POST") {
      response = await Network.post(url, headers, data);
    } else {
      throw new Error(`Unsupported method: ${method}`);
    }
    if (response.status === 204) {
      return response;
    }
    let parsed;
    try {
      parsed = JSON.parse(response.body);
    } catch (_) {
      throw new Error(`カドコミ接口返回异常（状态码 ${response.status}），请检查网络或换节点重试`);
    }
    // unauthorized：令牌过期；upgrade_required：UA 版本号低于服务端最低要求
    // （硬编码默认版本会随 App 更新过期）；invalid_request_parameter 且无
    // resources：多半是没带上 Authorization。统一刷新版本+令牌后重试一次。
    const needRetry =
      parsed.code === "unauthorized" ||
      parsed.code === "upgrade_required" ||
      (parsed.code && parsed.resources === undefined);
    if (needRetry && !retried) {
      if (parsed.code === "upgrade_required") {
        await this.fetchLatestVersion();
      }
      await this.refreshToken();
      return this.request(url, this.headers, method, data, true);
    }
    if (parsed.code && parsed.resources === undefined && parsed.plans === undefined) {
      throw new Error(
        `カドコミ接口错误（${parsed.code} ${parsed.message || ""}），请稍后重试或更新源`,
      );
    }
    return parsed;
  }

  async init() {
    await this.fetchLatestVersion();
    try {
      await this.refreshToken();
    } catch (_) {
      // The anonymous token service may be temporarily unavailable.
      // Defer the failure until a request actually needs authentication.
    }
  }

  explore = [
    {
      title: "カドコミ",
      type: "singlePageWithMultiPart",
      load: async () => {
        const res = await this.request(
          `${this.api_base}/v2/screens/home`,
          this.headers,
        );

        const result = {};

        const newArrivals = (res.resources?.new_arrival_comics || []).map((item) =>
          new Comic({
            id: item.id,
            title: item.title,
            cover: item.thumbnail_1x1 || "",
            tags: item.comic_labels?.map((l) => l.name) || [],
          }),
        );
        result["今日の更新"] = newArrivals;

        const attention = (res.resources?.attention_comics || []).map((item) =>
          new Comic({
            id: item.comic_id,
            title: item.title,
            cover: item.image_url || "",
            tags: item.comic_labels?.map((l) => l.name) || [],
          }),
        );
        result["注目作品"] = attention;

        for (const pickup of res.resources?.pickup_comics || []) {
            const comics = (pickup.comics || []).map((item) =>
                new Comic({
                    id: item.id,
                    title: item.title,
                    cover: item.thumbnail_1x1 || "",
                    tags: item.comic_labels?.map((l) => l.name) || [],
                }),
            );
            result[pickup.name] = comics;
        }

        const newSerialization = (res.resources?.new_serialization_comics || []).map((item) =>
            new Comic({
                id: item.id,
                title: item.title,
                cover: item.thumbnail_1x1 || "",
                tags: item.comic_labels?.map((l) => l.name) || [],
            }),
        );
        result["新連載"] = newSerialization;

        if (!newArrivals.length && !attention.length && !newSerialization.length) {
          throw new Error("カドコミ探索数据为空，可能是地区限制或接口变更，请换日本节点重试或更新源");
        }
        return result;
      },
    },
  ];

  search = {
    load: async (keyword, _, page) => {
      const res = await this.request(
        `${this.api_base}/v1/search/comics?keyword=${keyword}&limit=20&offset=${
          (page - 1) * 20
        }`,
        this.headers,
      );

      const comics = (res.resources || []).map((item) =>
        new Comic({
          id: item.id,
          title: item.title,
          cover: item.thumbnail_1x1 || "",
          tags: [
            ...(item.authors?.map((a) => a.name) || []),
            ...(item.comic_labels?.map((l) => l.name) || []),
          ],
        })
      );
      const pageInfo = {
        hasNextPage: (res.resources || []).length === 20,
        endCursor: null,
      };

      return {
        comics,
        maxPage: pageInfo.hasNextPage ? (page || 1) + 1 : (page || 1),
        endCursor: pageInfo.endCursor,
      };
    },
  };

  comic = {
    loadInfo: async (id) => {
      const res = await this.request(
        `${this.api_base}/v2/screens/comics/${id}`,
        this.headers,
      );
      const detail = res.resources?.detail;
      if (!detail) throw new Error("カドコミ详情数据为空，请稍后重试");

      const totalCount = res.resources?.episode_total_count || 0;
      let episodes = { resources: [] };
      for (let offset = 0; offset < totalCount; offset += 100) {
        const chunk = await this.request(
          `${this.api_base}/v1/comics/${id}/episodes?offset=${offset}&limit=100&sort=asc`,
          this.headers,
        );
        episodes.resources.push(...(chunk.resources || []));
      }

      const tags = new Map();

      if (detail.authors) {
        detail.authors.forEach((a) => {
          if (!tags.has(a.role)) tags.set(a.role, []);
          tags.get(a.role).push(a.name);
        });
      }

      if (detail.comic_labels) {
        detail.comic_labels.forEach((l) => {
          if (!tags.has("Labels")) tags.set("Labels", []);
          tags.get("Labels").push(l.name);
        });
      }

      if (detail.tags) {
        detail.tags.forEach((t) => {
          if (!tags.has(t.type)) tags.set(t.type, []);
          tags.get(t.type).push(t.name);
        });
      }

      const chapters = new Map();
      for (const ep of episodes.resources) {
        let canRent = false;
        const plans = (ep.plans || []).filter((plan) =>
      plan.type !== "paid"
        );
        if (Array.isArray(plans) && plans.length > 0) {
      canRent = true;
        }
        const title = canRent ? ep.title : `❌ ${ep.title}`;
        chapters.set(ep.id, title);
      }

      return new ComicDetails({
        title: detail.title,
        subtitle: detail.authors?.map((a) => a.name).join("・") || "",
        cover: detail.thumbnail_1x1 || "",
        description: detail.story?.replace(/<br\s*\/?>/gi, "\n") || "",
        tags,
        chapters,
        updateTime: detail.next_update_at,
        url: detail.share_url,
        maxPage: totalCount,
      });
    },

    loadEp: async (comicId, epId) => {
      let detail = await this.request(
        `${this.api_base}/v1/episodes/${epId}`,
        this.headers,
      );
      const plans = (detail.plans || []).filter((plan) =>
        // plan.type !== "daily_video_free" &&
        plan.type !== "paid"
      );
      if (
        !Array.isArray(plans) ||
        plans.length === 0
      ) {
        throw new Error("No available rental plans after filtering");
      }
      console.log(plans);
      const freePlan = plans.find((plan) => plan.type === "free");
      if (!freePlan) {
        const plan = plans[randomInt(0, plans.length - 1)];
        await this.request(
          `${this.api_base}/v1/users/me/rental_episodes`,
          this.headers,
          "POST",
          { episode_id: epId, reading_method: plan.type },
        );
      }
      let res = await this.request(
        `${this.api_base}/v1/screens/comics/${comicId}/episodes/${epId}/viewer`,
        this.headers,
      );
      const manuscripts = res.resources?.manuscripts || [];
      return {
        images: manuscripts.map((m) =>
          `${m.drm_image_url}&drm_hash=${m.drm_hash}`
        ),
      };
    },

    onImageLoad: (url) => {
      let drm_hash = null;
      let cleanUrl = url;
      const drmHashMatch = url.match(/[?&]drm_hash=([^&]+)/);
      if (drmHashMatch) {
        drm_hash = decodeURIComponent(drmHashMatch[1]);
        cleanUrl = url.replace(/([?&])drm_hash=[^&]+(&)?/, (match, p1, p2) => {
          if (p2) return p1;
          return "";
        }).replace(/[?&]$/, "");
      }
      cleanUrl = cleanUrl.replace(/([?&])weight=[^&]+(&)?/, (match, p1, p2) => {
        if (p2) return p1;
        return "";
      }).replace(/[?&]$/, "");

      cleanUrl = cleanUrl.replace(/([?&])height=[^&]+(&)?/, (match, p1, p2) => {
        if (p2) return p1;
        return "";
      }).replace(/[?&]$/, "");

      if (!drm_hash) {
        // 无 DRM 的直链图：不解密，也不带 API 头
        return {
          url: cleanUrl,
          headers: { "User-Agent": this.headers["User-Agent"] },
        };
      }
      if (drm_hash.length < 2) {
        throw new Error(
          "drm_hash must be at least 2 characters long",
        );
      }
      var version = drm_hash.slice(0, 2);
      if (version !== "01") {
        throw new Error("Unsupported version: " + version);
      }
      var key_part = drm_hash.slice(2);
      if (key_part.length < 16) {
        throw new Error(
          "Key part must be 16 characters long (8 hex numbers)",
        );
      }
      var key = [];
      for (var i = 0; i < 8; i++) {
        key.push(parseInt(key_part.slice(i * 2, i * 2 + 2), 16));
      }

      const keyArray = key;
      const onResponseScript = `
        function onResponse(buffer) {
          var key = [${keyArray.join(',')}];
          var view = new Uint8Array(buffer);
          for (var i = 0; i < view.length; i++) {
        view[i] ^= key[i % key.length];
          }
          return buffer;
        }
        onResponse;
      `;
      return {
        url: cleanUrl,
        // 图片在 cdn.comic-walker.com（CloudFront 签名 URL），不能带
        // API 的 this.headers：其中 Host: mobileapp.comic-walker.com
        // 与 CDN 域名不符会让签名校验 403，Authorization/api-key
        // 也不应发给 CDN。只保留 UA。
        headers: { "User-Agent": this.headers["User-Agent"] },
        onResponse: async (buffer)  => {
          return await compute(onResponseScript, buffer);
        }
      };
    },

    onClickTag: (namespace, tag) => {
      if (
        namespace === "漫画" || namespace === "原作" ||
        namespace === "キャラクター原案" || namespace === "著者"
      ) {
        return {
          action: "search",
          keyword: tag,
          param: null,
        };
      }
      throw "未支持此类Tag检索";
    },
  };
}
