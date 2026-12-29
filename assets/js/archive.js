// The archive and the article paths share the same site root.
const archiveRoot = new URL("./", location.href);
for (const row of document.querySelectorAll("main h3 + table tr")) {
    const link = row.querySelector("a");
    const path = decodeURIComponent(link.pathname.slice(archiveRoot.pathname.length));
    const stamp = window.articlePublished?.[path];
    const cell = row.insertCell(0);
    cell.className = "published";
    if (!stamp) continue;

    const time = document.createElement("time");
    time.dateTime = stamp;
    time.title = "首次发布";
    time.setAttribute("aria-label", "首次发布 " + stamp);
    time.textContent = stamp;
    cell.append(time);
}
