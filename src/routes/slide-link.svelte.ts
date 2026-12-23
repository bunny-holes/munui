import { movedIcon, type IconLook, type OptionValues } from "#lib/entities/icon-set/index.js";
import { wideSlide, type Box, type Size } from "./slide-layout.js";

/** 넣은 아이콘에 달아 두는 꼬리표. 나중에 골랐을 때 무엇을 어떤 모양으로 넣었는지 안다. */
export interface IconTag {
  setId: string;
  name: string;
  values: OptionValues;
  look: IconLook;
}

/** 슬라이드에서 고른 도형 하나. */
export interface PickedShape extends Box {
  id: string;
  /** 무늬가 넣은 아이콘이면 그 꼬리표. */
  icon: IconTag | null;
  /** 바꿔 끼울 수 있는 그림(그림, SVG, 빈 자리)인지. */
  picture: boolean;
  /** 사진을 담을 수 있는 도형(네모, 원)인지. */
  fillable: boolean;
}

/** 새로 넣은 도형에 붙일 것. */
export interface Placement {
  /** 화면 낭독기가 읽을 설명. */
  alt: string;
  icon?: IconTag;
  box?: Box;
}

const tagKey = "MUNUI";
const themeKeys = [
  "Dark1",
  "Dark2",
  "Accent1",
  "Accent2",
  "Accent3",
  "Accent4",
  "Accent5",
  "Accent6",
] as const;
/** 고른 것이 바뀐 뒤 읽기까지 쉬는 시간(ms). 끌어 고르는 동안 거듭 읽지 않는다. */
const settle = 150;

export function readTag(value: string | undefined): IconTag | null {
  try {
    const tag = JSON.parse(value ?? "null") as Partial<IconTag> | null;
    return typeof tag?.setId === "string" &&
      typeof tag.name === "string" &&
      typeof tag.values === "object" &&
      typeof tag.look?.color === "string" &&
      typeof tag.look.background === "string"
      ? movedIcon(tag as IconTag)
      : null;
  } catch {
    return null;
  }
}

/**
 * 슬라이드와 잇는 곳: 고른 도형, 테마 색, 슬라이드 크기를 읽고, 넣은 도형의 자리와 꼬리표를 정한다. 작업창에 하나만 둔다.
 * 문서의 글은 읽지 않는다. 옛 PowerPoint에서 안 되는 것은 조용히 빼고 넣기만 한다.
 */
export class SlideLink {
  /** 슬라이드에서 고른 도형들. */
  picked = $state.raw<PickedShape[]>([]);
  /** 발표 자료의 테마 색(#rrggbb). 읽지 못하면 비어 있다. */
  theme = $state.raw<string[]>([]);
  slide = $state.raw<Size>(wideSlide);
  #watching = false;
  #timer: ReturnType<typeof setTimeout> | undefined;

  /** PowerPoint와 이어진 뒤에 한 번 부른다. */
  watch = (): void => {
    if (this.#watching || !can("1.5")) return;
    this.#watching = true;
    Office.context.document.addHandlerAsync(Office.EventType.DocumentSelectionChanged, () => {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => void this.refresh(), settle);
    });
    void this.refresh();
  };

  refresh = async (): Promise<void> => {
    if (!this.#watching) return;
    await this.#readPicked().catch(() => (this.picked = []));
    if (can("1.10")) await this.#readDesign().catch(() => {});
  };

  async #readPicked(): Promise<void> {
    await PowerPoint.run(async (context) => {
      const shapes = context.presentation.getSelectedShapes();
      shapes.load("items/id,items/type,items/left,items/top,items/width,items/height");
      await context.sync();
      const tags = shapes.items.map((shape) => shape.tags.getItemOrNullObject(tagKey));
      for (const tag of tags) tag.load("value");
      await context.sync();
      this.picked = shapes.items.map(({ id, type, left, top, width, height }, at) => ({
        id,
        left,
        top,
        width,
        height,
        icon: tags[at].isNullObject ? null : readTag(tags[at].value),
        picture: ["Image", "Graphic", "Placeholder"].includes(type),
        fillable: ["GeometricShape", "Freeform"].includes(type),
      }));
    });
  }

  async #readDesign(): Promise<void> {
    await PowerPoint.run(async (context) => {
      const { pageSetup } = context.presentation;
      pageSetup.load("slideWidth,slideHeight");
      const slides = context.presentation.getSelectedSlides();
      slides.load("items/id");
      await context.sync();
      this.slide = { width: pageSetup.slideWidth, height: pageSetup.slideHeight };
      const scheme = slides.items[0]?.themeColorScheme;
      if (!scheme) return;
      const colors = themeKeys.map((key) => scheme.getThemeColor(key));
      await context.sync();
      const read = colors.map((color) => `#${color.value.replace("#", "").toLowerCase()}`);
      this.theme = [...new Set(read)].filter((color) => /^#[0-9a-f]{6}$/.test(color));
    });
  }

  /**
   * `write`로 넣고, 새로 생긴 도형을 찾아 자리와 설명과 꼬리표를 단다. 넣기는 됐는데 뒤의 일을 못 하면 넣은 채로 둔다.
   * 새 도형의 id를, 찾지 못하면 null을 돌려준다.
   */
  place = async (
    write: () => Promise<void>,
    { alt, icon, box }: Placement,
  ): Promise<string | null> => {
    if (!can("1.5")) {
      await write();
      return null;
    }
    const before = new Set(await shapeIds().catch(() => []));
    await write();
    try {
      return await PowerPoint.run(async (context) => {
        const shapes = context.presentation.getSelectedSlides().getItemAt(0).shapes;
        shapes.load("items/id");
        await context.sync();
        const made = shapes.items.filter((shape) => !before.has(shape.id)).at(-1);
        if (!made) return null;
        if (box) Object.assign(made, box);
        if (icon) made.tags.add(tagKey, JSON.stringify(icon));
        if (can("1.10")) made.altTextDescription = alt;
        await context.sync();
        return made.id;
      });
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  /** 바꿔 끼운 것들을 다시 골라 둔다. 이어서 고칠 수 있다. */
  select = async (ids: string[]): Promise<void> => {
    if (ids.length > 0)
      await PowerPoint.run(async (context) => {
        context.presentation.getSelectedSlides().getItemAt(0).setSelectedShapes(ids);
        await context.sync();
      }).catch(console.error);
    await this.refresh();
  };

  remove = async (id: string): Promise<void> => {
    await PowerPoint.run(async (context) => {
      context.presentation.getSelectedSlides().getItemAt(0).shapes.getItem(id).delete();
      await context.sync();
    });
  };

  /** 도형의 속을 채울 수 있는 PowerPoint인지. PowerPoint 2024까지는 안 된다. */
  get canFill(): boolean {
    return can("1.8");
  }

  /** 도형의 속을 그림으로 채운다. 원이나 둥근 네모면 그 모양대로 잘려 보이고, 도형 안의 글은 그대로다. */
  fill = async (id: string, base64: string): Promise<void> => {
    await PowerPoint.run(async (context) => {
      const shape = context.presentation.getSelectedSlides().getItemAt(0).shapes.getItem(id);
      shape.fill.setImage(base64);
      await context.sync();
    });
  };
}

const can = (version: string): boolean =>
  typeof PowerPoint !== "undefined" &&
  Office.context.requirements.isSetSupported("PowerPointApi", version);

function shapeIds(): Promise<string[]> {
  return PowerPoint.run(async (context) => {
    const shapes = context.presentation.getSelectedSlides().getItemAt(0).shapes;
    shapes.load("items/id");
    await context.sync();
    return shapes.items.map((shape) => shape.id);
  });
}

/** 작업창 하나에 하나. 아이콘 탭과 사진 탭이 같이 쓴다. */
export const slideLink = new SlideLink();
