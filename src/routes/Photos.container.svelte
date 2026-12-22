<!-- @component 사진 탭 배선: PhotoFinder(스톡 사진 찾기)를 Photos 화면에 잇고, 고른 사진의 큰 파일을 받아 PowerPoint에 넣거나 복사한다. 탭을 처음 열 때 인기 사진을 받는다. -->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    base64Of,
    cropTo,
    fetchPhoto,
    photoBox,
    photoKey,
    photoScale,
    pngOf,
    sizeOf,
    withCredit,
    searchPhotos,
    type Photo,
  } from "#lib/entities/photo/index.js";
  import { t, tError } from "#lib/shared/i18n/index.js";
  import Photos from "./Photos.view.svelte";
  import { OfficeHost } from "./office-host.svelte.js";
  import { PhotoFinder } from "./photo-finder.svelte.js";
  import { FavoritePhotos } from "./saved-lists.svelte.js";
  import SlideBar from "./SlideBar.view.svelte";
  import { slideLink } from "./slide-link.svelte.js";

  const favorites = new FavoritePhotos();
  const finder = new PhotoFinder(searchPhotos, () => favorites.items);
  const office = new OfficeHost();
  let scale = $state<number>(photoScale);
  /** 큰 파일을 받는 중. */
  let loading = $state(false);

  $effect(() => {
    office.connect();
    // 찾는 조건을 지켜보지 않게 한다. 지켜보면 조건이 바뀔 때마다 여기서도 한 번 더 찾는다.
    untrack(() => void finder.load());
  });

  /** 큰 파일. 출처를 꼭 적어야 하는 사진이면 적어서 준다. */
  async function fileOf(photo: Photo): Promise<Blob> {
    const file = await fetchPhoto(photo);
    return photo.credit ? withCredit(file, photo.credit) : file;
  }

  async function insert(photo: Photo | null = finder.picked): Promise<void> {
    if (!photo || loading || office.busy) return;
    // 체험 슬라이드에는 이미 보이는 그림을 얹는다. 제공처의 내려받기 한도를 쓰지 않는다.
    if (office.showPhoto(new URL(photo.preview, location.href).href, scale)) return;
    loading = true;
    office.error = null;
    try {
      const file = await fileOf(photo);
      // 받은 그림의 크기로 잰다. 제공처가 적은 크기는 없거나 반올림한 것일 수 있다.
      await office.insertImage(
        await base64Of(file),
        photoBox(await sizeOf(file), scale, slideLink.slide),
        { alt: altOf(photo) },
      );
    } catch (error) {
      office.error = tError(error, "photo.fileFailed");
    } finally {
      loading = false;
    }
  }

  const altOf = (photo: Photo) => photo.title || photo.author;

  /** 슬라이드에서 고른 틀: 속을 채울 도형(네모, 원)과, 바꿔 끼울 그림이나 빈 자리. */
  const frames = $derived(slideLink.picked.filter((shape) => shape.fillable || shape.picture));

  /** 고른 틀마다 그 비율로 사진을 잘라 채운다. 자리와 크기는 틀의 것이다. 도형의 속을 채울 수 없는 PowerPoint면 도형 위에 얹는다. */
  async function fillFrames(): Promise<void> {
    const photo = finder.picked;
    const targets = frames;
    if (!photo || loading || office.busy) return;
    loading = true;
    office.error = null;
    try {
      const file = await fetchPhoto(photo);
      for (const shape of targets) {
        const cropped = await cropTo(file, shape.width / shape.height);
        const base64 = await base64Of(
          photo.credit ? await withCredit(cropped, photo.credit) : cropped,
        );
        if (shape.fillable && slideLink.canFill) {
          if (!(await office.fillShape(shape.id, base64))) break;
          continue;
        }
        const placement = { alt: altOf(photo), box: boxOf(shape) };
        const made = await office.insertImage(base64, shape, placement);
        if (!made || (shape.picture && !(await office.removeShape(shape.id)))) break;
      }
    } catch (error) {
      office.error = tError(error, "photo.fileFailed");
    } finally {
      loading = false;
    }
    await slideLink.refresh();
  }
  const boxOf = ({ left, top, width, height }: (typeof frames)[number]) => ({
    left,
    top,
    width,
    height,
  });

  /** 즐겨찾기의 사진을 다른 사진 앞으로 옮긴다. */
  function reorder(key: string, before: string | null): void {
    const photo = favorites.find(key);
    if (photo) favorites.move(photo, before === null ? null : (favorites.find(before) ?? null));
  }

  async function copy(photo: Photo | null = finder.picked): Promise<void> {
    if (!photo || loading) return;
    loading = true;
    // 누른 순간에 클립보드를 잡아야 해서, 받는 중인 그림을 약속으로 넘긴다.
    await office.copyPng(fileOf(photo).then(pngOf));
    loading = false;
  }
</script>

{#snippet slideBar()}
  <SlideBar
    count={frames.length}
    actions={[
      {
        glyph: "frame",
        label: t("slide.fill"),
        hint: t("slide.fillHint"),
        run: () => void fillFrames(),
        disabled: !finder.picked || loading || office.busy,
      },
    ]}
  />
{/snippet}

<Photos
  slideBar={frames.length > 0 ? slideBar : undefined}
  favored={finder.favored}
  starred={(photo) => favorites.find(photoKey(photo)) !== undefined}
  favoriteCount={favorites.items.length}
  onFavored={finder.toggleFavored}
  onStar={favorites.toggle}
  onReorder={finder.favored ? reorder : undefined}
  onTopic={finder.browse}
  outside={office.state === "outside"}
  query={finder.query}
  kind={finder.kind}
  source={finder.source}
  roomy={finder.roomy}
  offered={finder.offered}
  items={finder.shown}
  busy={finder.renewing}
  failure={finder.favored ? null : finder.error}
  selected={finder.picked}
  {scale}
  canInsert={office.canInsert}
  working={loading || office.busy}
  error={office.error}
  copied={office.copied}
  onQuery={finder.search}
  onKind={finder.setKind}
  onSource={finder.setSource}
  onSelect={finder.select}
  onPick={(photo) => void (office.canInsert ? insert(photo) : copy(photo))}
  onMore={() => void finder.more()}
  onRetry={() => void finder.load()}
  onScale={(next) => (scale = next)}
  onInsert={() => void insert()}
  onCopy={() => void copy()}
/>
