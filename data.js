// どの罪？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、刑法（明治40年法律第45号）の条文だけ（e-Gov法令検索。2026-12-25 に読んだ。要点は共有フォルダ games/tsumi-research.md）。
// 使う条文：第130条（住居侵入等）・第204条（傷害）・第208条（暴行）・第222条（脅迫）・第230条（名誉毀損）・第235条（窃盗）・第236条（強盗）・第246条（詐欺）・第249条（恐喝）・第252条（横領）・第261条（器物損壊等）。
// 刑は条文のとおり「拘禁刑」（懲役・禁錮にかわった刑）で書く。判例で分かれる場面・法律相談になる場面は出さない。
// 1問は、場面から罪名（11）を選ぶか、条文の決まりの問いに答える。ふつう・むずかしいの罪名の問題と、やさしいの「物を取る罪」は、正解したら2段目「刑の重さは？」（6つ）も選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    law: ["e-Gov法令検索「刑法」（明治40年法律第45号）", "https://laws.e-gov.go.jp/law/140AC0000000045"],
  };

  // 1段目の答えになる罪名（番号で持つ）
  const TERMS = ["窃盗", "強盗", "詐欺", "恐喝", "横領", "傷害", "暴行", "脅迫", "器物損壊", "住居侵入", "名誉毀損"];
  const T = Object.fromEntries(TERMS.map((t, i) => [t, i]));

  // 2段目「刑の重さは？」の6つ。名前と sub に1段目の答え（罪名）の言葉を書かない。罪名ごとに1つ
  const GROUPS = {
    g0: { name: "2年以下の拘禁刑", sub: "例：罰金などもある" },
    g1: { name: "3年以下の拘禁刑", sub: "例：罰金や科料もある" },
    g2: { name: "5年以下の拘禁刑", sub: "例：罰金は書かれていない" },
    g3: { name: "10年以下の拘禁刑", sub: "例：10年が上限" },
    g4: { name: "15年以下の拘禁刑", sub: "例：罰金もある" },
    g5: { name: "5年以上の有期拘禁刑", sub: "例：下限が決まっている" },
  };
  const GK = Object.keys(GROUPS);
  const GOF = [3, 5, 3, 3, 2, 4, 0, 0, 1, 1, 1]; // 罪名の番号 → 刑の重さの番号
  const GWHY = [
    "条文で、拘禁刑の上限が2年です。罰金などもあります。",
    "条文で、拘禁刑の上限が3年です。罰金もあります（器物損壊は科料もあります）。",
    "条文で、拘禁刑の上限が5年で、罰金は書かれていません。",
    "条文で、拘禁刑の上限が10年です。罰金があるものとないものがあります。",
    "条文で、拘禁刑の上限が15年で、罰金もあります。",
    "条文で、5年以上の有期拘禁刑です。罰金は書かれていません。",
  ];
  const GSRC = Object.fromEntries(GK.map((g) => [g, ["law"]]));
  // 罪名ごとの条と条文（e-Gov 2026-12-26 に読み直した。長い所は…で略す）。正解の理由に出す。むずかしい言葉は（）で言いかえる
  const ART = [235, 236, 246, 249, 252, 204, 208, 222, 261, 130, 230];
  const LAWQ = [
    "他人の財物を窃取した者」（窃取＝こっそり取ること）",
    "暴行又は脅迫を用いて他人の財物を強取した者」（強取＝力で奪い取ること）",
    "人を欺いて財物を交付させた者」（欺く＝だますこと）",
    "人を恐喝して財物を交付させた者」",
    "自己の占有する他人の物を横領した者」（占有＝自分が持っていること）",
    "人の身体を傷害した者」",
    "暴行を加えた者が人を傷害するに至らなかったとき」",
    "生命、身体、自由、名誉又は財産に対し害を加える旨を告知して人を脅迫した者」",
    "他人の物を損壊し、又は傷害した者」",
    "正当な理由がないのに、人の住居…に侵入し…た者」",
    "公然と事実を摘示し、人の名誉を毀損した者」（摘示＝示すこと）",
  ];

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // 数の選び肢は「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。2026-12-25 の公開から）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { tori: "物をとる", hito: "人への行い", ie: "家・物・名誉", fact: "条文の決まり" };

  // 罪名を選ぶ問題の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手 p を必ず入れる。pool：選び肢の候補（番号）
  function distract(R, a, lv, p, pool) {
    const out = [], n = lv === 0 ? 2 : 3;
    if (lv === 2 && p != null) out.push(p);
    for (const i of shuffle(R, pool.filter((x) => x !== a && !out.includes(x)))) { if (out.length >= n) break; out.push(i); }
    return out;
  }
  // 場面の言い回し（罪名ごとに3つ）。使う言葉は、罪名ごとに決まった手がかり（qa/run.mjs の表）だけ
  const IT = ["財布", "スマホ", "腕時計", "ゲーム機", "カメラ", "傘", "上着", "本"];
  const PE = ["友人", "同級生", "近所の人", "同じ職場の人", "知り合い", "親せき"];
  const GD = ["パン", "本", "電池", "化粧品", "お菓子", "ノート"];
  const UU = ["必ずもうかる投資がある", "家族が事故にあってお金がいる", "口座が止まるので手続きが要る", "この券を買えば必ず当たる"];
  const FA = ["請求書", "当選通知", "手紙", "メール"];
  const TT = ["秘密をばらす", "SNSに写真をのせる", "学校に言いつける", "仲間はずれにする"];
  const HH = ["殴る", "家に火をつける", "痛い目にあわせる", "家族にけがをさせる"];
  const ZZ = ["万引きをした", "会社をクビになった", "借金で困っていた", "試験に落ちた"];
  const SCENE = [
    // 0 窃盗
    [(x) => `${x.P}の${x.I}を、気づかれないようにそっと持ち去った`, (x) => `お店の${x.G}を、代金を払わずに黙って持ち出した`, (x) => `${x.P}が席を外した間に、机の上の${x.I}を黙って持ち去った`],
    // 1 強盗
    [(x) => `${x.P}を力ずくで押さえつけて、${x.I}を奪い取った`, (x) => `夜道で${x.P}に襲いかかり、無理やり${x.I}を奪い取った`, (x) => `${x.P}を殴りつけて、お金を奪い取った`],
    // 2 詐欺
    [(x) => `「${x.U}」とうそを言って信じさせ、お金を受け取った`, (x) => `ニセの${x.F}を送りつけて、お金を振り込ませた`, (x) => `${x.P}に、売る気のない${x.I}を売ると言ってだまし、代金を受け取った`],
    // 3 恐喝
    [(x) => `「渡さないと${x.T}ぞ」とおどして、${x.P}からお金を渡させた`, (x) => `「${x.T}ぞ」と言っておどし、${x.P}に${x.I}を差し出させた`, (x) => `${x.P}の弱みをにぎり、「${x.T}ぞ」とおどして、お金を渡させた`],
    // 4 横領
    [(x) => `${x.P}から預かった${x.I}を、勝手に売ってお金にした`, (x) => `${x.P}に頼まれて預かっていた${x.I}を、自分のものにしてしまった`, (x) => `${x.P}から預かったお金を、自分の買い物に使ってしまった`],
    // 5 傷害
    [(x) => `${x.P}を殴って、全治${x.n}週間のけがをさせた`, (x) => `${x.P}を突き飛ばして、骨を折るけがをさせた`, (x) => `${x.P}を蹴って、${x.n}日間通院するけがをさせた`],
    // 6 暴行
    [(x) => `${x.P}を突き飛ばしたが、けがはなかった`, (x) => `${x.P}の胸ぐらをつかんで揺さぶったが、けがはなかった`, (x) => `${x.P}を平手で打ったが、あざもできなかった`],
    // 7 脅迫
    [(x) => `「${x.H}ぞ」と告げて${x.P}をおどしたが、お金や物は求めなかった`, (x) => `${x.P}に「${x.H}ぞ」と言って怖がらせた。何も渡させていない`, (x) => `メールで「${x.H}ぞ」と${x.P}に送りつけた。お金や物は求めなかった`],
    // 8 器物損壊
    [(x) => `${x.P}の${x.I}を、わざと壊した`, (x) => `${x.P}の${x.I}を、腹が立って踏みつけ、使えなくした`, (x) => `${x.P}の${x.I}を、わざと地面にたたきつけて壊した`],
    // 9 住居侵入
    [(x) => `正当な理由がないのに、${x.P}の家に勝手に入った`, (x) => `正当な理由がないのに、${x.P}の家の玄関から、黙って上がりこんだ`, (x) => `正当な理由がないのに、よその会社の建物に勝手に入りこんだ`],
    // 10 名誉毀損
    [(x) => `SNSに「${x.P}は昔${x.Z}」と書き、多くの人が見られるようにして、名誉を傷つけた`, (x) => `大勢の前で「${x.P}は昔${x.Z}」と事実を言いふらして、名誉を傷つけた`, (x) => `掲示板に「${x.P}は昔${x.Z}」という事実を書いて、公然と名誉を傷つけた`],
  ];
  // 場面を作る。呼ぶ回数は罪名によらず同じ（乱数 R を9回引く）
  function scene(R, a) {
    const x = { I: IT[ri(R, 0, IT.length - 1)], P: PE[ri(R, 0, PE.length - 1)], G: GD[ri(R, 0, GD.length - 1)], U: UU[ri(R, 0, UU.length - 1)], F: FA[ri(R, 0, FA.length - 1)], T: TT[ri(R, 0, TT.length - 1)], H: HH[ri(R, 0, HH.length - 1)], Z: ZZ[ri(R, 0, ZZ.length - 1)], n: ri(R, 2, 8) }, s = ri(R, 0, 2);
    return { q: SCENE[a][s](x), v: `${a}.${s}.${IT.indexOf(x.I)}${PE.indexOf(x.P)}${GD.indexOf(x.G)}${UU.indexOf(x.U)}${FA.indexOf(x.F)}${TT.indexOf(x.T)}${HH.indexOf(x.H)}${ZZ.indexOf(x.Z)}${x.n}` };
  }
  // 罪名を選ぶ問題。ans：答えになる罪名の候補（番号）、p：答えごとのまぎらわしい相手、pool：選び肢の候補
  function nameQ(col, ans, p, pool) {
    return (R, lv) => {
      const a = ans[ri(R, 0, ans.length - 1)], sc = scene(R, a), ds = distract(R, a, lv, p[a], pool);
      return { type: "act", media: MEDIA[col], q: sc.q, opts: shuffle(R, [a, ...ds]).map((i) => TERMS[i]), ans: TERMS[a], rev: false, v: `${sc.v}:${ds.join(".")}` };
    };
  }
  // 決まりの問題。pick(R)：{ q, ans, ws, v }
  function factQ(pick) {
    return (R, lv) => {
      const x = pick(R), ds = wrongOf(R, x.ans, x.ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: x.q, opts: shuffle(R, [x.ans, ...ds]), ans: x.ans, rev: false, v: `${x.v}:${ds.map((d) => x.ws.indexOf(d)).join(".")}` };
    };
  }
  // A：罪名を答える問題（grp は make で付く）。F：決まりの問題
  const A = (id, lv, col, name, look, key, why, make) => ({ id, lv, a: 0, ans: null, grp: lv > 0 || id === "toru", col, name, look, key, why, src: ["law"], make });
  const F = (id, lv, name, look, key, why, make) => ({ id, lv, a: -1, ans: null, grp: false, col: "fact", name, look, key, why, src: ["law"], make });
  const NL = "刑法では、";

  // 罪名ごとの拘禁刑の上限（年）。条文の「十年以下」などから
  const UP = { 窃盗: 10, 詐欺: 10, 恐喝: 10, 横領: 5, 傷害: 15, 暴行: 2, 脅迫: 2, 器物損壊: 3, 住居侵入: 3, 名誉毀損: 3 };
  const YEARS = ["1年", "2年", "3年", "5年", "10年", "15年", "20年"];

  const KINDS = [
    // ---- やさしい ----
    A("toru", 0, "tori", "他人の物をとる罪（窃盗・強盗・詐欺）", "こっそりか、力ずくか、だましてか。", "こっそり取るのが窃盗、力ずくが強盗、だますのが詐欺です。",
      NL + "他人の財物をこっそり取るのが窃盗、暴行や脅迫で奪うのが強盗、人をだまして渡させるのが詐欺です。",
      nameQ("tori", [0, 1, 2], {}, [0, 1, 2])),
    A("kane", 0, "tori", "渡させる・預かった物（恐喝・横領・詐欺）", "おどして渡させたか、預かった物か、だましたか。", "おどして渡させるのが恐喝、預かった物を勝手にするのが横領です。",
      NL + "人をおどして渡させるのが恐喝、預かっている他人の物を自分のものにするのが横領、だまして渡させるのが詐欺です。",
      nameQ("tori", [3, 4, 2], {}, [3, 4, 2])),
    A("karada", 0, "hito", "人にけが・おどし（傷害・暴行・脅迫）", "けがをしたか、けがは無いか、言葉でおどしたか。", "けがをさせれば傷害、けがが無ければ暴行、おどせば脅迫です。",
      NL + "人にけがをさせるのが傷害、暴力をふるってもけがが無ければ暴行、害を加えると告げておどすのが脅迫です。",
      nameQ("hito", [5, 6, 7], {}, [5, 6, 7])),
    // ---- ふつう ----
    A("toru2", 1, "tori", "物をとる・渡させる・預かる（窃盗・詐欺・恐喝・横領）", "どうやって手に入れたかを見ます。", "こっそり＝窃盗、だます＝詐欺、おどす＝恐喝、預かり＝横領です。",
      NL + "窃盗はこっそり取る、詐欺はだます、恐喝はおどして渡させる、横領は預かった物を自分のものにする罪です。",
      nameQ("tori", [0, 2, 3, 4], {}, [0, 1, 2, 3, 4])),
    A("karada2", 1, "hito", "けがとおどし・壊す（傷害・暴行・脅迫・器物損壊）", "人にしたことか、物にしたことかを見ます。", "人にけがは傷害、けがなしは暴行、おどしは脅迫、物を壊せば器物損壊です。",
      NL + "人にけがをさせれば傷害、けがが無ければ暴行、害を告げておどせば脅迫、他人の物を壊せば器物損壊です。",
      nameQ("hito", [5, 6, 7, 8], {}, [5, 6, 7, 8, 9, 10])),
    A("ie2", 1, "ie", "家・名誉・物（住居侵入・名誉毀損・器物損壊）", "入った・言いふらした・壊した、のどれかです。", "勝手に入れば住居侵入、事実で名誉を傷つければ名誉毀損です。",
      NL + "正当な理由なく人の家に入れば住居侵入、公然と事実を示して名誉を傷つければ名誉毀損、他人の物を壊せば器物損壊です。",
      nameQ("ie", [9, 10, 8], {}, [9, 10, 8, 5, 7, 0])),
    F("jougen", 1, "拘禁刑の上限（年）", "条文の「何年以下」です。", "窃盗・詐欺・恐喝は10年以下、横領は5年以下です。",
      NL + "窃盗・詐欺・恐喝は10年以下、横領は5年以下、傷害は15年以下、暴行・脅迫は2年以下の拘禁刑です。",
      factQ((R) => {
        const names = ["窃盗", "詐欺", "恐喝", "横領", "傷害", "暴行", "脅迫"], c = ri(R, 0, names.length - 1), s = ri(R, 0, 1), n = names[c];
        return { q: [`${n}の拘禁刑は、上限が何年？`, `${n}は、何年以下の拘禁刑？`][s], ans: `${UP[n]}年`, ws: YEARS, v: `${c}.${s}` };
      })),
    // ---- むずかしい ----
    A("gou", 2, "tori", "力ずくか、おどしか（強盗・恐喝・窃盗）", "暴力で奪ったか、おどして渡させたか、こっそりか。", "力ずくで奪えば強盗、おどして渡させれば恐喝です。",
      NL + "暴行や脅迫を使って奪い取るのが強盗、人をおどして財物を渡させるのが恐喝、こっそり取るのが窃盗です。",
      nameQ("tori", [1, 3, 0], { 1: 3, 3: 1, 0: 1 }, [0, 1, 2, 3, 4])),
    A("sagi2", 2, "tori", "だます・おどす・預かる（詐欺・恐喝・横領）", "手に入れた方法の言葉を見ます。", "だませば詐欺、おどせば恐喝、預かった物なら横領です。",
      NL + "人を欺いて渡させるのが詐欺、おどして渡させるのが恐喝、自分が預かっている他人の物を自分のものにするのが横領です。",
      nameQ("tori", [2, 3, 4], { 2: 3, 3: 2, 4: 0 }, [0, 1, 2, 3, 4])),
    A("kizu", 2, "hito", "けがをさせたか（傷害と暴行）", "けがをしたかどうかで分かれます。", "けがをさせたら傷害、けがに至らなければ暴行です。",
      NL + "人の身体を傷害すれば傷害、暴行を加えても人を傷害するに至らなければ暴行です。",
      nameQ("hito", [5, 6], { 5: 6, 6: 5 }, [5, 6, 7, 8, 1])),
    A("odoshi", 2, "hito", "おどすだけか、渡させたか（脅迫と恐喝）", "お金や物を渡させたかどうかで分かれます。", "おどして渡させたら恐喝、渡させていなければ脅迫です。",
      NL + "害を加えると告げておどすのが脅迫、おどして財物を渡させるのが恐喝です。渡させていなければ脅迫です。",
      nameQ("hito", [7, 3], { 7: 3, 3: 7 }, [7, 3, 1, 6, 5])),
    F("joken", 2, "条文の言葉", "条文の言い回しを思い出します。", "窃盗は財物を窃取、詐欺は人を欺いて交付させる罪です。",
      NL + "窃盗は他人の財物を窃取、横領は自己の占有する他人の物を横領、詐欺は人を欺いて財物を交付させる罪と書かれています。",
      factQ((R) => {
        const L = [
          { q: "窃盗は、他人の何を窃取する罪？", ans: "財物", ws: ["身体", "名誉", "住居", "自由"] },
          { q: "横領は、自己の何する他人の物を横領する罪？", ans: "占有", ws: ["所有", "使用", "購入", "相続"] },
          { q: "詐欺は、人をどうして財物を交付させる罪？", ans: "欺いて", ws: ["おどして", "預かって", "盗んで", "壊して"] },
          { q: "名誉毀損は、公然と何を摘示する罪？", ans: "事実", ws: ["住所", "金額", "約束", "電話番号"] },
          { q: "強盗は、暴行または何を用いて強取する罪？", ans: "脅迫", ws: ["だまし", "窃取", "無断使用", "放置"] },
          { q: "器物損壊は、他人の何を損壊する罪？", ans: "物", ws: ["名誉", "自由", "家族", "信用"] },
        ], i = ri(R, 0, L.length - 1);
        return { ...L[i], v: `${i}` };
      })),
    F("omosa", 2, "拘禁刑の上限をくらべる", "条文の「何年以下」をくらべます。", "傷害は15年以下、窃盗・詐欺・恐喝は10年以下、横領は5年以下です。",
      NL + "傷害は15年以下、窃盗・詐欺・恐喝は10年以下、横領は5年以下の拘禁刑です。",
      factQ((R) => {
        const ALL = Object.keys(UP), t = ri(R, 0, 6), s = ri(R, 0, 1);
        if (t < 5) { const a = ["傷害", "窃盗", "詐欺", "恐喝", "横領"][t], ws = ALL.filter((x) => UP[x] < UP[a]); return { q: ["次のうち、拘禁刑の上限がいちばん重いのは？", "拘禁刑の上限が最も長いのは？"][s], ans: a, ws, v: `a${t}.${s}` }; }
        const a = ["暴行", "脅迫"][t - 5], ws = ALL.filter((x) => UP[x] > UP[a]);
        return { q: ["次のうち、拘禁刑の上限がいちばん軽いのは？", "拘禁刑の上限が最も短いのは？"][s], ans: a, ws, v: `b${t}.${s}` };
      })),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "gou|2026-12-25:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv), grp = k.grp ? GK[GOF[TERMS.indexOf(p.ans)]] : null;
    const ti = p.type === "act" ? TERMS.indexOf(p.ans) : -1, why = ti >= 0 ? `「${p.ans}」は刑法第${ART[ti]}条。条文：「${LAWQ[ti]}` : k.why; // 罪名の問題は、答えの条と条文を理由に出す（種類ごとの一般の説明だと、この問いの答えの理由にならない）
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why, ...p, grp, gwhy: grp ? GWHY[GK.indexOf(grp)] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 上級の種類は前の日と重ならないよう回して選ぶ（公開の日から。むずかしい6種類から3つ）。今日のむずかしい1問は上級の3種類のほかから選ぶ
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2).filter((x) => !hardWin(date).includes(x)), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardWin(date).map((id, i) => `${id}|${date}:h${i}`); }

  const TSM = { KINDS, BY, GROUPS, GOF, GWHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = TSM; else root.TSM = TSM;
})(typeof self !== "undefined" ? self : this);
