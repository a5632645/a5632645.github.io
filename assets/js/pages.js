const dspPages = [
  {
    update_date: "2026-11-25",
    title: "RTPGHI 双向相位积分可视化",
    href: "dsp/pitch-shifting/rtpghi/index.html",
    img: "dsp/pitch-shifting/rtpghi/preview.png",
  },
  {
    update_date: "2026-11-22",
    title: "实时 pbshift 移调器",
    href: "dsp/pitch-shifting/pbshift/index.html",
  },
  {
    update_date: "2026-8-31",
    title: "实时PGHI移调器",
    href: "dsp/pitch-shifting/pghi/index.html",
  },
  {
    update_date: "2026-8-15",
    title: "插件逆向还原: Prosoniq Morph",
    href: "dsp/reverse-engineering/morph/index.html",
    img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSSB62kBFI_Dd7Jf2_KG9LhXnzFncpGR5HqsSZ31cfXU1T3s_GlxKW2MW3a&s=10"
  },
  {
    update_date: "2026-7-13",
    title: "DSP collection",
    href: "dsp/collection/index.html",
  },
  {
    update_date: "2025-12-11",
    title: "滤波器设计学习",
    href: "dsp/filters/filter-design/index.html",
    img: "dsp/filters/filter-design/pzmap-analog-cheb2.png"
  },
  {
    update_date: "2025-12-28",
    title: "TPT滤波器设计总结",
    href: "dsp/filters/tpt-filter/index.html",
    img: "dsp/filters/tpt-filter/1pole.png"
  },
  {
    update_date: "2025-11-1",
    title: "另一种频率响应计算",
    href: "dsp/filters/frequency-response/index.html",
    img: "dsp/filters/frequency-response/match_biquad_calc.png",
  },
  {
    update_date: "2026-4-25",
    title: "IIR滤波器的线性相位补偿",
    href: "dsp/filters/reverse-iir/index.html",
  },
  {
    update_date: "2025-6-1",
    title: "实时Burg线性预测",
    href: "dsp/linear-prediction/burg/index.html",
  },
];

const mcuPages = [
  {
    update_date: "2026-8-24",
    title: "滤波器频率计算",
    href: "mcu/calculator/index.html",
    img: "https://ts1.tc.mm.bing.net/th/id/OIP-C.0f7oZ4MGKp3tfmGSd8jkSAHaDk?r=0&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    update_date: "2026-5-5",
    title: "玩 rtthread titan mini",
    href: "mcu/titan-mini/index.html",
    img: "mcu/titan-mini/program_gui.png"
  },
  {
    update_date: "2026-5-13",
    title: "mcu工程模板",
    href: "mcu/template/index.html",
  },
  {
    update_date: "2026-1-10",
    title: "usb学习记录",
    href: "mcu/usb/index.html",
  },
  {
    update_date: "2025-12-15",
    title: "gd32h757hzmt6 IPA调教",
    href: "mcu/gd32-ipa/index.html",
    img: "mcu/gd32-ipa/lvgl_file.png"
  },
  {
    update_date: "2025-7-1",
    title: "制作一个usb-midi转换器",
    href: "mcu/usb-midi/index.html",
    img: "mcu/usb-midi/midi-rx.png"
  },
  {
    update_date: "2025-7-1",
    title: "单片机",
    href: "mcu/troubleshooting/index.html",
  },
];

const othersPages = [
  {
    update_date: "2025-11-1",
    title: "zed cmake 任务脚本",
    href: "misc/zed-cmake/index.html",
    img: "misc/zed-cmake/debug.png",
  },
  {
    update_date: "2026-8-4",
    title: "windows & vscode",
    href: "misc/tricks/index.html",
    img: "misc/tricks/vscode_bg.png"
  },
];

function renderCards(containerId, items) {
  const grid = document.getElementById(containerId);
  const sorted = [...items].sort((a, b) => {
    const [ay, am, ad] = a.update_date.split("-").map(Number);
    const [by, bm, bd] = b.update_date.split("-").map(Number);
    return (by - ay) || (bm - am) || (bd - ad);
  });

  for (const item of sorted) {
    const card = document.createElement("a");
    card.className = "dsp-card";
    card.href = item.href;

    const imgDiv = document.createElement("div");
    imgDiv.className = "dsp-card-img";
    if (item.img) {
      const img = document.createElement("img");
      img.src = item.img;
      img.alt = item.title;
      imgDiv.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "dsp-card-img-ph";
      ph.textContent = "no img";
      imgDiv.appendChild(ph);
    }
    card.appendChild(imgDiv);

    const body = document.createElement("div");
    body.className = "dsp-card-body";

    const name = document.createElement("div");
    name.className = "dsp-card-name";
    name.textContent = item.title;
    body.appendChild(name);

    const date = document.createElement("div");
    date.className = "dsp-card-date";
    date.textContent = item.update_date;
    body.appendChild(date);

    card.appendChild(body);
    grid.appendChild(card);
  }
}

// 各组配置：页面数据 + 标题
const groups = [
  { id: "dsp-grid", title: "DSP", pages: dspPages },
  { id: "mcu-grid", title: "MCU", pages: mcuPages },
  { id: "others-grid", title: "Others", pages: othersPages },
];

// 取一组中最新更新的日期（数值化便于比较）
function groupLatestDate(pages) {
  return Math.max(...pages.map((p) => {
    const [y, m, d] = p.update_date.split("-").map(Number);
    return y * 10000 + m * 100 + d;
  }));
}

// 按各组最新更新日期从新到旧创建 group；组内 page 排序由 renderCards 保持
function renderGroups() {
  const container = document.getElementById("groups-container");
  if (!container) return;
  const sorted = [...groups].sort(
    (a, b) => groupLatestDate(b.pages) - groupLatestDate(a.pages)
  );

  for (const group of sorted) {
    const win = document.createElement("div");
    win.className = "win-group";

    const title = document.createElement("div");
    title.className = "win-group-title";
    title.textContent = group.title;
    win.appendChild(title);

    const content = document.createElement("div");
    content.className = "section_content";

    const grid = document.createElement("div");
    grid.className = "dsp-card-grid";
    grid.id = group.id;
    content.appendChild(grid);
    win.appendChild(content);

    container.appendChild(win);
    renderCards(group.id, group.pages);
  }
}

renderGroups();
