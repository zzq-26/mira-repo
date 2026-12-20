/** @type {import('./_venera_.js')} */
class MH18 extends ComicSource {
  name = "18漫画"

  key = "mh18"

  version = "1.0.1"

  minAppVersion = "1.4.0"

  url = "https://cdn.jsdelivr.net/gh/zzq-26/mira-repo@master/mh18.js"

  settings = {
    domains: {
      title: "域名",
      type: "input",
      default: "18mh.org"
    }
  }

  get baseUrl() {
    let domain = (this.loadSetting("domains") || "18mh.org").trim();
    domain = domain.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return `https://${domain}`;
  }

  get headers() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0",
      "Referer": this.baseUrl,
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9"
    };
  }

  // 18mh.org 整站挂 Cloudflare 验证（2026-12-20 沙盒实测 www 返回
  // 403 "Just a moment..." 挑战页，真机探索页同样拿到挑战页导致
  // .pb-unit-md 选不到而空指针）。挑战页统一转可读提示，
  // 引导用户在源设置里用内置浏览器过一次验证拿 cf_clearance。
  async fetchHtml(url) {
    const res = await Network.get(url, this.headers);
    const body = res.body || "";
    if (body.indexOf("challenge-platform") !== -1 ||
        body.indexOf("__cf_chl_") !== -1 ||
        body.indexOf("Just a moment") !== -1) {
      throw "Cloudflare 验证拦截：请在漫画源设置中点击「登录」，用内置浏览器打开本站完成一次验证后再试；或换个节点/关代理用流量重试。";
    }
    if (res.status !== 200) {
      throw `加载失败，状态码：${res.status}（可能是当前网络/代理出口被站点拦截，请换节点或关代理用流量重试）`;
    }
    return body;
  }

  // 过 Cloudflare 验证：内置浏览器打开本站，验证通过后
  // cf_clearance cookie 同步给 Network 请求（同 mycomic 模式）
  account = {
    loginWithWebview: {
      url: "https://18mh.org",
      checkStatus: (url, title) => {
        if (!url || !title) return false;
        if (title.indexOf("moment") !== -1) return false;
        if (title.indexOf("Cloudflare") !== -1) return false;
        if (url.indexOf("18mh.org") !== -1) return true;
        return false;
      },
      onLoginSuccess: () => {
        console.log("[18漫画] Cloudflare 验证完成");
      },
    },
    logout: () => {
      Network.deleteCookies("https://18mh.org");
    },
    registerWebsite: null,
  }

  comicFromItem(item) {
    if (!item) return null;
    const link = item.querySelector("a");
    const titleEl = item.querySelector("h3");
    const img = item.querySelector("img");
    const href = (link && link.attributes["href"]) || item.attributes["href"];
    if (!href || !titleEl) return null;
    return new Comic({
      id: href,
      title: titleEl.text.trim(),
      cover: img ? (img.attributes["src"] || img.attributes["data-src"] || "") : ""
    });
  }

  parseComics(doc) {
    const result = [];
    if (!doc) return result;
    for (let item of doc.querySelectorAll(".pb-2")) {
      const comic = this.comicFromItem(item);
      if (comic) result.push(comic);
    }
    return result;
  }

  maxPageOf(document) {
    try {
      const buttons = document.querySelectorAll("button.text-small");
      if (!buttons || buttons.length === 0) return 1;
      const page = parseInt(buttons[buttons.length - 1].text.replaceAll("\n", "").replaceAll(" ", ""));
      return isNaN(page) ? 1 : page;
    } catch (_) {
      return 1;
    }
  }

  explore = [
    {
      title: this.name,
      type: "multiPartPage",
      load: async () => {
        const body = await this.fetchHtml(this.baseUrl);
        const document = new HtmlDocument(body);
        const result = [];
        const recent = { title: "近期更新", comics: [], viewMore: null };
        const unit = document.querySelector(".pb-unit-md");
        if (unit) {
          for (let item of unit.querySelectorAll(".slicarda")) {
            const comic = this.comicFromItem(item);
            if (comic) recent.comics.push(comic);
          }
        }
        if (recent.comics.length > 0) result.push(recent);
        const cardlists = document.querySelectorAll(".cardlist");
        const hometitles = document.querySelectorAll(".hometitle");
        for (let i = 0; i < hometitles.length; i++) {
          const titleEl = hometitles[i].querySelector("h2");
          const title = titleEl ? titleEl.text.trim() : "推荐";
          const comics = this.parseComics(cardlists[i]);
          if (comics.length === 0) continue;
          result.push({
            title: title,
            comics: comics,
            viewMore: {
              page: "category",
              attributes: {
                category: title,
                param: hometitles[i].attributes["href"]
              },
            }
          });
        }
        if (result.length === 0) {
          throw "探索页解析为空：站点可能改版或当前出口被拦截，请在源设置里点「登录」过一次验证，或换节点重试。";
        }
        return result;
      }
    }
  ]

  category = {
    title: this.name,
    parts: [
      {
        name: "类型",
        type: "fixed",
        categories: [
          "全部",
          "韓漫",
          "真人寫真",
          "日漫",
          "AI寫真",
          "熱門漫畫"
        ],
        itemType: "category",
        categoryParams: [
          "/manga",
          "/manga-genre/hanman",
          "/manga-genre/zhenrenxiezhen",
          "/manga-genre/riman",
          "/manga-genre/aixiezhen",
          "/manga-genre/hots"
        ],
      },
      {
        name: "标签",
        type: "fixed",
        categories: [
          "多人",
          "慾望",
          "正妹",
          "同居",
          "女學生",
          "劇情",
          "偷情",
          "校园",
          "逆襲",
          "办公室",
          "誘惑",
          "反转",
          "熟女",
          "人妻",
          "初戀",
          "少妇",
          "刺激",
          "女大学生",
          "治疗",
          "超能力",
          "浪漫校园",
          "戏剧",
          "学姐",
          "大学生",
          "泳衣",
          "暧昧",
          "写真",
          "女神",
          "大尺度",
          "纯情警察"
        ],
        itemType: "category",
        categoryParams: [
          "/manga-tag/duoren",
          "/manga-tag/yuwang",
          "/manga-tag/zhengmei",
          "/manga-tag/tongju",
          "/manga-tag/nxuesheng",
          "/manga-tag/juqing",
          "/manga-tag/touqing",
          "/manga-tag/xiaoyuan",
          "/manga-tag/nixi",
          "/manga-tag/bangongshi",
          "/manga-tag/youhuo",
          "/manga-tag/fanzhuan",
          "/manga-tag/shun",
          "/manga-tag/renqi",
          "/manga-tag/chulian",
          "/manga-tag/shaofu",
          "/manga-tag/ciji",
          "/manga-tag/ndaxuesheng",
          "/manga-tag/zhiliao",
          "/manga-tag/chaonengli",
          "/manga-tag/langmanxiaoyuan",
          "/manga-tag/xiju",
          "/manga-tag/xuejie",
          "/manga-tag/daxuesheng",
          "/manga-tag/yongyi",
          "/manga-tag/aimei",
          "/manga-tag/xiezhen",
          "/manga-tag/nshen",
          "/manga-tag/dachidu",
          "/manga-tag/chunqingjingcha"
        ],
      }
    ],
    enableRankingPage: false,
  }

  categoryComics = {
    load: async (category, params, options, page) => {
      const body = await this.fetchHtml(`${this.baseUrl}${params}/page/${page}`);
      const document = new HtmlDocument(body);
      return {
        comics: this.parseComics(document),
        maxPage: this.maxPageOf(document)
      };
    }
  }

  search = {
    load: async (keyword, options, page) => {
      const body = await this.fetchHtml(`${this.baseUrl}/s/${encodeURIComponent(keyword)}?page=${page}`);
      const document = new HtmlDocument(body);
      return {
        comics: this.parseComics(document),
        maxPage: this.maxPageOf(document)
      };
    },
    enableTagsSuggestions: false,
  }

  comic = {
    onThumbnailLoad: (url) => {
      return {
        headers: this.headers
      }
    },
    loadInfo: async (id) => {
      if (!id.startsWith("http")) {
        id = this.baseUrl + id;
      }
      const body = await this.fetchHtml(id);
      const document = new HtmlDocument(body);
      const titleEl = document.querySelector(".text-xl");
      const coverEl = document.querySelector(".object-cover");
      const descEl = document.querySelector("p.text-medium");
      const title = titleEl ? titleEl.text.trim().split("   ")[0] : "";
      const cover = coverEl ? (coverEl.attributes["src"] || "") : "";
      const description = descEl ? descEl.text : "";
      const infos = document.querySelectorAll("div.py-1");
      const tags = { "作者": [], "类型": [], "标签": [] };
      const collect = (index, selector, key, stripHash) => {
        if (!infos[index]) return;
        for (let el of infos[index].querySelectorAll(selector)) {
          let name = el.text.replaceAll("\n", "").trim();
          if (stripHash) name = name.replaceAll(" ", "").replace("#", "");
          if (name.endsWith(",")) name = name.slice(0, -1).trim();
          if (name) tags[key].push(name);
        }
      };
      collect(0, "a > span", "作者", false);
      collect(1, "a > span", "类型", false);
      collect(2, "a", "标签", true);
      const chapters = {};
      const chapterBox = document.querySelector("#mangachapters");
      const mangaId = chapterBox ? chapterBox.attributes["data-mid"] : null;
      if (mangaId) {
        const chapterBody = await this.fetchHtml(`${this.baseUrl}/manga/get?mid=${mangaId}&mode=all&t=${Date.now()}`);
        const chapterDoc = new HtmlDocument(chapterBody);
        for (let ch of chapterDoc.querySelectorAll(".chapteritem")) {
          const info = ch.querySelector("a");
          const titleEl2 = ch.querySelector(".chaptertitle");
          if (!info || !info.attributes["data-ms"] || !info.attributes["data-cs"]) continue;
          chapters[`${info.attributes["data-ms"]}@${info.attributes["data-cs"]}`] =
            titleEl2 ? titleEl2.text.trim() : "章节";
        }
      }
      const recommend = [];
      for (let item of document.querySelectorAll("div.cardlist > div.pb-2")) {
        const comic = this.comicFromItem(item);
        if (comic) recommend.push(comic);
      }
      return new ComicDetails({
        title: title,
        cover: cover,
        description: description,
        tags: tags,
        chapters: chapters,
        recommend: recommend,
      });
    },

    loadEp: async (comicId, epId) => {
      const ids = (epId || "").split("@");
      if (ids.length < 2) throw "章节参数无效，请返回详情页重新进入。";
      const body = await this.fetchHtml(`${this.baseUrl}/chapter/getcontent?m=${ids[0]}&c=${ids[1]}`);
      const document = new HtmlDocument(body);
      const images = [];
      const content = document.querySelector("#chapcontent");
      if (content) {
        for (let i of content.querySelectorAll("img")) {
          const src = i.attributes["data-src"] || i.attributes["src"];
          if (src) images.push(src);
        }
      }
      if (images.length === 0) {
        throw "章节图片解析为空：站点可能改版或当前出口被拦截，请过一次验证或换节点重试。";
      }
      return { images };
    },

    enableTagsTranslate: false,
  }
}
