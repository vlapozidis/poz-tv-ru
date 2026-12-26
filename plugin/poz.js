// Search and favourites for the POZ-TV menu (Media Station X interaction plugin).
// Written in ES5 on purpose: older TV browsers do not know newer JavaScript.
// Favourites are kept only on the TV itself (localStorage), nothing is sent anywhere.
var ME = window.location.href.split("?")[0].split("#")[0];
var KEY = "poz-tv-favourites";
var RU = "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split("");
var EN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").concat("012345".split(""));
var LAT = [["shch", "щ"], ["sh", "ш"], ["ch", "ч"], ["zh", "ж"], ["kh", "х"], ["ts", "ц"], ["ya", "я"], ["yu", "ю"], ["yy", "ый"],
    ["a", "а"], ["b", "б"], ["c", "к"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["h", "х"], ["i", "и"], ["j", "й"], ["k", "к"], ["l", "л"], ["m", "м"],
    ["n", "н"], ["o", "о"], ["p", "п"], ["q", "к"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"], ["v", "в"], ["w", "в"], ["x", "кс"], ["y", "и"], ["z", "з"]];

function low(s) { return String(s || "").toLowerCase().replace(/ё/g, "е"); }
function cyr(s) { for (var i = 0; i < LAT.length; i++) { s = s.split(LAT[i][0]).join(LAT[i][1]); } return s; }
function copy(o) { return JSON.parse(JSON.stringify(o)); }

function PozHandler() {
    var cats = null, all = [], byId = {}, input = "", latin = false, memory = [];

    function load(done) {
        if (cats) { done(); return; }
        TVXServices.ajax.get("../menu.json?t=" + new Date().getTime(), {
            success: function (menu) {
                cats = [];
                for (var i = 0; i < menu.menu.length; i++) {
                    var c = menu.menu[i];
                    if (!c.data || !c.data.items) { continue; }
                    cats.push(c);
                    for (var j = 0; j < c.data.items.length; j++) {
                        var x = c.data.items[j], t = low(x.title);
                        byId[x.id] = x;
                        all.push({ item: x, text: t + " " + cyr(t) + " " + low(c.label) + " ", start: t });
                    }
                }
                done();
            },
            error: function (e) { TVXInteractionPlugin.error("Список не загрузился: " + e); done(); }
        });
    }
    function favs() {
        try { var v = window.localStorage.getItem(KEY); return v ? JSON.parse(v) : memory; } catch (e) { return memory; }
    }
    function save(list) {
        memory = list;
        try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { }
    }
    // a favourite keeps its own copy, so it still opens if the channel leaves the menu
    function find(id) {
        var f = favs();
        for (var i = 0; i < f.length; i++) { if (f[i].id === id) { return i; } }
        return -1;
    }
    function toggle(id) {
        var f = favs(), i = find(id);
        if (i >= 0) { f.splice(i, 1); save(f); return false; }
        if (!byId[id]) { return false; }
        var x = copy(byId[id]); delete x.live; f.push(x); save(f); return true;
    }
    function options() {
        return { headline: "{context:title}", template: { enumerate: false, type: "control", layout: "0,0,8,1" },
            items: [{ key: "yellow|3", icon: "star", label: "Избранное: добавить / убрать", action: "panel:request:interaction:ask:{context:id}@" + ME }] };
    }
    function template(size) {
        return { type: "default", layout: size || "0,0,6,1", color: "msx-glass", imageFiller: "cover", imageWidth: 1.6, options: options() };
    }
    function button(label, x, y, act) {
        return { type: "button", enumerate: false, layout: x + "," + y + ",1,1", label: label, action: "interaction:commit", data: { act: act } };
    }
    function result(x, col, row) {
        var o = copy(x);
        o.type = "default"; o.layout = col + "," + row + ",6,1"; o.color = "msx-glass"; o.imageFiller = "cover"; o.imageWidth = 1.6;
        return o;
    }
    function search() {
        var words = low(input).split(" "), hits = [], late = [], seen = {}, i, k, ok;
        if (low(input).replace(/ /g, "")) {
            for (i = 0; i < all.length; i++) {
                ok = true;
                for (k = 0; k < words.length; k++) { if (all[i].text.indexOf(words[k]) < 0) { ok = false; break; } }
                if (!ok || seen[all[i].item.action]) { continue; }
                seen[all[i].item.action] = 1;
                (all[i].start.indexOf(words[0]) === 0 || cyr(all[i].start).indexOf(words[0]) === 0 ? hits : late).push(all[i].item);
            }
            hits = hits.concat(late);
        }
        var keys = latin ? EN : RU, first = [];
        for (i = 0; i < 32; i++) { first.push(button(keys[i], i % 6, Math.floor(i / 6), "k:" + keys[i])); }
        first.push(button("{ico:space-bar}", 2, 5, "k: "));
        first.push(button(latin ? "АБВ" : "ABC", 3, 5, "lang"));
        first.push(button("{ico:backspace}", 4, 5, "back"));
        first.push(button("{ico:clear}", 5, 5, "clear"));
        for (i = 0; i < hits.length && i < 6; i++) { first.push(result(hits[i], 6, i)); }
        if (!hits.length) {
            first.push({ type: "space", layout: "6,0,6,3", headline: input ? "Ничего не найдено" : "Что ищем?",
                text: input ? "Попробуйте ввести меньше букв." : "Введите первые буквы: канал, сериал или фильм. Например: ЭЗЕЛЬ, НОВОСТИ, НТВ." });
        }
        var pages = [{ items: first }], page = null;
        for (i = 6; i < hits.length && i < 126; i++) {
            k = (i - 6) % 12;
            if (k === 0) { page = { items: [] }; pages.push(page); }
            page.items.push(result(hits[i], (k % 2) * 6, Math.floor(k / 2)));
        }
        for (i = 0; i < pages.length; i++) { for (k = 0; k < pages[i].items.length; k++) { if (pages[i].items[k].id) { pages[i].items[k].options = fixed(pages[i].items[k]); } } }
        return { cache: false, type: "list", important: true, headline: "{ico:search} " + (input || "Поиск"), extension: hits.length ? "Найдено: " + hits.length : null, pages: pages };
    }
    // items outside a template cannot use {context:...}, so their options are written out
    function fixed(x) {
        return { headline: x.title, template: { enumerate: false, type: "control", layout: "0,0,8,1" },
            items: [{ key: "yellow|3", icon: "star", label: "Избранное: добавить / убрать", action: "panel:request:interaction:ask:" + x.id + "@" + ME }] };
    }
    function favourites() {
        var f = favs(), items = [{ title: "Добавить или убрать", titleFooter: "Выберите каналы и сериалы", icon: "add", image: null, enumerate: false, options: null,
            action: "content:request:interaction:cats@" + ME }];
        for (var i = 0; i < f.length; i++) { items.push(copy(byId[f[i].id] || f[i])); }
        return { cache: false, type: "list", important: true, headline: "Избранное", template: template(), items: items };
    }
    function categories() {
        var items = [];
        for (var i = 0; i < cats.length; i++) {
            items.push({ icon: cats[i].icon, label: cats[i].label, extensionLabel: String(cats[i].data.items.length), action: "content:request:interaction:cat:" + i + "@" + ME });
        }
        return { cache: false, type: "list", headline: "Откуда добавить?", template: { type: "control", layout: "0,0,6,1", color: "msx-glass" }, items: items };
    }
    function picker(n) {
        var c = cats[n], items = [];
        for (var i = 0; c && i < c.data.items.length; i++) {
            var x = c.data.items[i];
            items.push({ id: x.id, title: x.title, image: x.image, titleFooter: mark(x.id), action: "interaction:commit", data: { act: "toggle:" + x.id } });
        }
        var t = template(); delete t.options;
        return { cache: false, type: "list", headline: (c ? c.label : "") + " · OK = добавить / убрать", template: t, items: items };
    }
    function mark(id) { return find(id) >= 0 ? "{txt:msx-yellow:★ В избранном}" : "Нажмите OK, чтобы добавить"; }
    function ask(id) {
        var on = find(id) >= 0, x = byId[id] || favs()[find(id)] || { title: "" };
        return { cache: false, headline: x.title, pages: [{ items: [
            { type: "button", layout: "0,0,8,1", label: on ? "{ico:star-border} Убрать из избранного" : "{ico:star} Добавить в избранное", action: "interaction:commit", data: { act: "ask:" + id } },
            { type: "button", layout: "0,1,8,1", label: "Отмена", action: "cleanup" }] }] };
    }

    this.init = function () { };
    this.ready = function () { };
    this.handleData = function (data) {
        var act = data && data.data && data.data.act ? data.data.act : "", id, on;
        if (act.indexOf("k:") === 0) { if (input.length < 24) { input += act.substr(2); } }
        else if (act === "back") { input = input.substr(0, input.length - 1); }
        else if (act === "clear") { input = ""; }
        else if (act === "lang") { latin = !latin; }
        else if (act.indexOf("toggle:") === 0) {
            id = act.substr(7); toggle(id);
            TVXInteractionPlugin.executeAction("update:content:" + id, { titleFooter: mark(id) });
            return;
        } else if (act.indexOf("ask:") === 0) {
            on = toggle(act.substr(4));
            TVXInteractionPlugin.executeAction("[cleanup|" + (on ? "success:Добавлено в избранное" : "info:Убрано из избранного") + "]");
            return;
        } else { return; }
        TVXInteractionPlugin.executeAction("reload:content");
    };
    this.handleRequest = function (dataId, data, callback) {
        load(function () {
            if (!cats) { callback({ type: "pages", headline: "Нет связи", pages: [] }); }
            else if (dataId === "search") { callback(search()); }
            else if (dataId === "fav") { callback(favourites()); }
            else if (dataId === "cats") { callback(categories()); }
            else if (dataId.indexOf("cat:") === 0) { callback(picker(parseInt(dataId.substr(4), 10))); }
            else if (dataId.indexOf("ask:") === 0) { callback(ask(dataId.substr(4))); }
            else { callback(); }
        });
    };
}

TVXPluginTools.onReady(function () {
    TVXInteractionPlugin.setupHandler(new PozHandler());
    TVXInteractionPlugin.init();
});
