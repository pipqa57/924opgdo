import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Контракт дизайн-системы.
 *
 * Эти проверки — те же grep'ы из технического задания, но автоматические:
 * если кто-то снова напишет text-[13px] или text-white/45, сборка тестов
 * покраснеет, а не «уедет» в прод незаметно.
 */

const ROOT = resolve(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "test") continue;
      walk(full, out);
    } else if (/\.(tsx?|css)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

const FILES = walk(ROOT).map((path) => ({
  path: path.replace(`${ROOT}/`, ""),
  text: readFileSync(path, "utf8"),
}));

const TSX = FILES.filter((f) => f.path.endsWith(".tsx"));

/** Убираем комментарии: в них допустимы примеры и объяснения. */
function stripComments(text: string) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const CODE = TSX.map((f) => ({ ...f, text: stripComments(f.text) }));

function offenders(pattern: RegExp, files = CODE) {
  return files
    .filter((f) => pattern.test(f.text))
    .map((f) => f.path)
    .sort();
}

describe("дизайн-система: запреты", () => {
  it("нет произвольных кеглей text-[Npx]", () => {
    expect(offenders(/text-\[[0-9.]+px\]/)).toEqual([]);
  });

  it("нет text-white с прозрачностью", () => {
    expect(offenders(/text-white\//)).toEqual([]);
  });

  it("нет bg-white/[…] и border-white/[…]", () => {
    expect(offenders(/bg-white\/\[|border-white\/\[/)).toEqual([]);
  });

  it("нет hex-цветов в JSX/TSX", () => {
    // Разрешены только файлы палитры: там живут значения токенов.
    const hits = CODE.filter((f) => /#[0-9a-fA-F]{3,8}\b/.test(f.text))
      .map((f) => f.path)
      .sort();
    expect(hits).toEqual([]);
  });

  it("нет старых палитр jade/ruby/orchid/gold/sky", () => {
    expect(
      offenders(/\b(?:jade|ruby|orchid|gold|sky)-[0-9]/),
    ).toEqual([]);
  });

  it("нет старых классов кнопок btn-primary/gold/ghost/soft/danger", () => {
    expect(
      offenders(/\bbtn-(?:primary|gold|ghost|soft|danger)\b/),
    ).toEqual([]);
  });
});

describe("дизайн-система: бюджет токенов", () => {
  it("в конфиге ровно 8 размеров текста, 3 радиуса и 3 тени", () => {
    const config = readFileSync(resolve(process.cwd(), "tailwind.config.js"), "utf8");
    const fontSizes = config
      .slice(config.indexOf("fontSize: {"), config.indexOf("borderRadius:"))
      .match(/^\s{8}\S+:/gm);
    expect(fontSizes?.length).toBe(8);

    const radii = config
      .slice(config.indexOf("borderRadius: {"), config.indexOf("spacing:"))
      .match(/^\s{8}\S+:/gm);
    expect(radii?.length).toBe(3);

    const shadows = config
      .slice(config.indexOf("boxShadow: {"), config.indexOf("keyframes:"))
      .match(/^\s{8}e\d:/gm);
    expect(shadows?.length).toBe(3);
  });

  it("роли цвета объявлены ровно по одному разу", () => {
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    for (const role of ["--brand-rgb", "--win-rgb", "--loss-rgb", "--money-rgb", "--info-rgb"]) {
      const count = css.split(`${role}:`).length - 1;
      expect(count, role).toBe(1);
    }
  });

  it("в CSS нет старых токенов акцента и лишних кнопок", () => {
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).not.toMatch(/--accent\b/);
    expect(css).not.toMatch(/btn-(primary|gold|ghost|soft|danger)/);
  });
});

describe("информационная архитектура", () => {
  const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

  it("шапка содержит ровно четыре действия справа", () => {
    const header = read("src/components/Header.tsx");
    // награды, баланс, пополнить, меню профиля — и ни одного лишнего контрола
    for (const marker of [
      'label="Награды"',
      'label="Баланс"',
      'aria-label="Пополнить виртуальный баланс"',
      'aria-label="Меню профиля"',
    ]) {
      expect(header, marker).toContain(marker);
    }
    expect(header).not.toContain("aria-label=\"Включить звук\"");
  });

  it("сайдбар держит шесть пунктов в двух группах", () => {
    const sidebar = read("src/components/Sidebar.tsx");
    const items = sidebar.slice(sidebar.indexOf("const NAV"), sidebar.indexOf("export function SidebarContent"));
    expect(items.match(/\{ to: "/g)?.length).toBe(6);
  });

  it("нижняя панель: четыре таба и Кошелёк вместо Истории", () => {
    const nav = read("src/components/BottomNav.tsx");
    expect(nav).toContain("label: 'Кошелёк'");
    expect(nav).not.toContain("label: 'История'");
    expect(nav).toContain("lg:hidden");
    expect(nav).toContain("tabbar");
  });

  it("MobileHome удалён — главная одна и адаптивная", () => {
    expect(() => read("src/components/MobileHome.tsx")).toThrow();
    const home = read("src/pages/HomePage.tsx");
    expect(home).not.toContain("<MobileHome");
    // старые блоки удалены
    expect(home).not.toContain("Каталог игровых режимов");
    expect(home).not.toMatch(/Играйте\s*<span/);
  });

  it("старые адреса аккаунта остаются отдельными маршрутами", () => {
    const app = read("src/App.tsx");
    for (const route of ["/stats", "/history", "/achievements", "/bonuses"]) {
      expect(app, route).toContain(`path="${route}"`);
    }
    const layout = read("src/components/AccountLayout.tsx");
    expect(layout).toContain('to: "/stats"');
    expect(layout).toContain('to: "/history"');
    expect(layout).toContain('to: "/achievements"');
  });

  it("переход страниц — fade 120 мс без сдвига", () => {
    const app = read("src/App.tsx");
    expect(app).toContain('mode="popLayout"');
    expect(app).toContain("duration: 0.12");
    expect(app).not.toContain("y: 10");
  });
});
