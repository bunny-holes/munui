// Iconify 형식 세트(`@iconify-json/<prefix>/icons.json`)를 무늬 목록으로 옮긴다. 아이콘 그림(body)도 함께 싣는다.
// 받는 곳은 jsDelivr다. Iconify 공개 API는 요청 수를 막아 작업창에서 아이콘마다 부를 수 없다.
import type { IconCatalog, IconEntry, IconifySpec } from "../../src/lib/entities/icon-set/index.js";

export const url = (spec: Pick<IconifySpec, "prefix">) =>
  `https://cdn.jsdelivr.net/npm/@iconify-json/${spec.prefix}/icons.json`;

/** 세트와 함께 받을 다른 판 묶음(`spec.merge`)의 주소. 순서는 `spec.merge`와 같다. */
export const mergeUrls = (spec: IconifySpec) => (spec.merge ?? []).map(url);

interface IconifyJson {
  icons: Record<string, { body: string; width?: number; height?: number; hidden?: boolean }>;
  width?: number;
  height?: number;
  categories?: Record<string, string[]>;
}

/**
 * 이름을 갈래로 묶는다. 이름 끝이 갈래(suffix)와 맞으면 그 갈래이고, 앞부분이 아이콘 이름이다. 기본 갈래가 없는
 * 아이콘은 뺀다. 갈래가 없는 아이콘은 inert(골라도 바뀌지 않는 값)로 적어 작업창이 그 값을 감춘다.
 */
export function parse(
  spec: IconifySpec,
  text: string,
  /** `spec.merge`의 묶음들을 받은 글. 이름 끝에 그 묶음의 끝을 붙여 합친다. */
  merged: readonly string[] = [],
): Omit<IconCatalog, "set" | "source"> {
  const json = JSON.parse(text) as IconifyJson;
  (spec.merge ?? []).forEach(({ suffix }, index) => {
    const other = JSON.parse(merged[index]) as IconifyJson;
    for (const [name, icon] of Object.entries(other.icons))
      json.icons[`${name}${suffix}`] = {
        ...icon,
        width: icon.width ?? other.width ?? 16,
        height: icon.height ?? other.height ?? 16,
      };
  });
  const size: [number, number] = [json.width ?? 16, json.height ?? 16];
  const variants = spec.variants ?? [{ value: "", label: "", suffix: "" }];
  // 긴 끝부터 맞춰 본다(`-24-filled`가 `-filled`보다 먼저).
  const bySuffix = [...variants].sort((a, b) => b.suffix.length - a.suffix.length);
  const category = new Map<string, string>();
  for (const [name, members] of Object.entries(json.categories ?? {}))
    for (const member of members) category.set(member, name);

  const groups = new Map<string, Set<string>>();
  for (const [full, icon] of Object.entries(json.icons)) {
    if (icon.hidden || spec.exclude?.test(full)) continue;
    const variant = bySuffix.find(
      (candidate) => candidate.suffix === "" || full.endsWith(candidate.suffix),
    );
    if (!variant) continue;
    const base = variant.suffix ? full.slice(0, -variant.suffix.length) : full;
    if (!base) continue;
    (groups.get(base) ?? groups.set(base, new Set()).get(base)!).add(variant.value);
  }

  const icons: IconEntry[] = [];
  const bodies: Record<string, string> = {};
  const sizes: Record<string, [number, number]> = {};
  for (const [base, present] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    if (!present.has(variants[0].value)) continue;
    const missing = variants.filter((variant) => !present.has(variant.value));
    const tag = category.get(`${base}${variants[0].suffix}`);
    icons.push({
      name: base,
      tags: tag ? [tag.toLowerCase()] : [],
      category: tag ?? "",
      popularity: 0,
      ...(spec.variants && missing.length > 0
        ? { inert: { style: missing.map((variant) => variant.value) } }
        : {}),
    });
    for (const variant of variants) {
      if (!present.has(variant.value)) continue;
      const full = `${base}${variant.suffix}`;
      const icon = json.icons[full];
      bodies[full] = icon.body;
      const own: [number, number] = [icon.width ?? size[0], icon.height ?? size[1]];
      if (own[0] !== size[0] || own[1] !== size[1]) sizes[full] = own;
    }
  }
  return { icons, bodies, size, ...(Object.keys(sizes).length > 0 ? { sizes } : {}) };
}
